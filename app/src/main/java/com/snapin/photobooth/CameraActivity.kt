package com.snapin.photobooth

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.hardware.camera2.CaptureRequest
import android.util.Range
import androidx.camera.camera2.interop.Camera2Interop
import androidx.camera.camera2.interop.ExperimentalCamera2Interop
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Base64
import android.util.TypedValue
import android.view.Choreographer
import android.view.Gravity
import android.animation.ValueAnimator
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.animation.PathInterpolator
import android.view.OrientationEventListener
import android.view.TextureView
import android.view.Surface
import android.view.View
import android.view.WindowManager
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.AspectRatio
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.video.FallbackStrategy
import androidx.camera.video.FileOutputOptions
import androidx.camera.video.Quality
import androidx.camera.video.QualitySelector
import androidx.camera.video.Recorder
import androidx.camera.video.Recording
import androidx.camera.video.VideoCapture
import androidx.camera.video.VideoRecordEvent
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.core.util.Consumer
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min

/**
 * Layar kamera native (CameraX / Camera2) untuk foto dan video. Rotasi diurus
 * lewat metadata kamera seperti aplikasi kamera bawaan.
 */
class CameraActivity : ComponentActivity() {

    private lateinit var previewView: PreviewView
    private lateinit var countText: TextView
    private lateinit var counterText: TextView
    private lateinit var flashView: View
    private lateinit var shutterView: View
    private var filterRow: LinearLayout? = null
    private var filterStrip: View? = null
    private var efekStrip: View? = null
    private var efekRow: LinearLayout? = null
    private var efekView: View? = null
    private var facePose: FloatArray? = null
    private val faceDetector by lazy {
        com.google.mlkit.vision.face.FaceDetection.getClient(
            com.google.mlkit.vision.face.FaceDetectorOptions.Builder()
                .setLandmarkMode(com.google.mlkit.vision.face.FaceDetectorOptions.LANDMARK_MODE_ALL)
                .setMinFaceSize(0.2f)
                .build()
        )
    }
    private val art = HashMap<Int, Bitmap>()
    private val faceLoop = Runnable { trackFace() }
    private var camera: Camera? = null
    private var landscapeUi = false
    private lateinit var flashPill: FrameLayout      // tombol ikon flash (vektor)
    private lateinit var timerPill: FrameLayout      // tombol ikon timer (vektor) + angka kecil
    private lateinit var timerBadge: TextView
    private lateinit var liveBtn: FrameLayout        // tombol ikon foto live
    private var zoomRow: LinearLayout? = null
    private lateinit var screenFlash: View

    private var imageCapture: ImageCapture? = null
    private var analysis: ImageAnalysis? = null

    // ---- foto live: ring buffer 1 detik terakhir + frame sesudah jepret ----
    private class LiveFrame(val ts: Long, val jpeg: ByteArray)
    private val liveLock = Any()
    private val liveRing = ArrayList<LiveFrame>()
    private var liveCollect: ArrayList<ByteArray>? = null
    private var liveCollectTs = ArrayList<Long>()      // waktu tiap frame di klip (untuk fps nyata)
    private var liveStillAt = 0
    private var liveStartTs = 0L
    private var lastLiveTs = 0L
    // pengolahan frame foto live berjalan di thread prioritas rendah supaya tidak mengganggu animasi zoom dan UI
    private val liveExecutor: java.util.concurrent.ExecutorService = java.util.concurrent.Executors.newSingleThreadExecutor { r ->
        Thread({
            android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND)
            r.run()
        }, "snapin-live")
    }
    private var videoCapture: VideoCapture<Recorder>? = null
    private var recording: Recording? = null
    private var recordStartAt = 0L

    private var currentRotation = Surface.ROTATION_0
    private var busy = false
    private var scaleDetector: ScaleGestureDetector? = null
    private lateinit var toolBox: FrameLayout
    private var menuScrim: View? = null
    private var menuPanel: View? = null
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var cameraExecutor: ExecutorService
    private var orientationListener: OrientationEventListener? = null

    private val isVideo: Boolean
        get() = CameraSession.mode == "video"

    private val permissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { _ ->
            if (hasCameraPermission()) {
                bindCamera()
            } else {
                toast("Izin kamera ditolak. Aktifkan izin kamera pada pengaturan perangkat.")
                finish()
            }
        }

    private val tick = object : Runnable {
        override fun run() {
            val s = ((SystemClock.elapsedRealtime() - recordStartAt) / 1000).toInt()
            counterText.text = "REC " + two(s / 60) + ":" + two(s % 60)
            if (s >= MAX_VIDEO_SECONDS) {
                stopRecording()
                return
            }
            handler.postDelayed(this, 250)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        applyPalette()
        // orientasi yang dipilih di Setup: Tegak / Landscape / Auto (ikut HP)
        requestedOrientation = sessionOrientation()
        cameraExecutor = Executors.newSingleThreadExecutor()
        buildUi()
        setupOrientationListener()
        onBackPressedDispatcher.addCallback(this, poseBackCb)
        if (!isVideo && CameraSession.pose && CameraSession.poseRefs.isNotEmpty() && CameraSession.orient == "landscape") {
            toast("Pose Match: pegang HP horizontal")
        }
        if (hasCameraPermission()) {
            bindCamera()
        } else if (isVideo) {
            permissionLauncher.launch(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO))
        } else {
            permissionLauncher.launch(arrayOf(Manifest.permission.CAMERA))
        }
    }

    private fun sessionOrientation(): Int = when (CameraSession.orient) {
        "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
        "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        else -> ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
    }

    private fun hasCameraPermission(): Boolean {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) ==
            PackageManager.PERMISSION_GRANTED
    }

    private fun hasAudioPermission(): Boolean {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED
    }

    private fun two(n: Int): String {
        return if (n < 10) "0" + n else n.toString()
    }

    private fun dp(v: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics
        ).toInt()
    }

    private fun circleButton(iconRes: Int): ImageView {
        val v = ImageView(this)
        val bg = GradientDrawable()
        bg.shape = GradientDrawable.OVAL
        bg.setColor(Color.rgb(232, 189, 136))
        v.background = bg
        v.setImageResource(iconRes)
        v.setPadding(dp(10), dp(10), dp(10), dp(10))
        v.elevation = dp(3).toFloat()
        v.setColorFilter(PLUM)
        return v
    }

    private fun buildUi() {
        val dm = resources.displayMetrics
        val sw = dm.widthPixels
        val sh = dm.heightPixels
        val landscape = sw > sh
        landscapeUi = landscape
        val s = CameraSession
        val spw = if (isVideo) 9 else s.pw
        val sph = if (isVideo) 16 else s.ph
        val portraitAr = spw.toFloat() / sph.toFloat()
        val boxAr = if (landscape) 1f / portraitAr else portraitAr

        // Pose Match: gambar contoh (hasil potongan kolase) selalu di SAMPING kotak rekam, untuk semua rasio.
        poseBitmaps = if (!isVideo && CameraSession.pose && CameraSession.poseRefs.isNotEmpty()) decodePoseRefs() else emptyList()
        val hasPose = poseBitmaps.isNotEmpty()
        val poseAr = if (hasPose) poseBitmaps.map { it.width.toFloat() / it.height.toFloat() }.average().toFloat().coerceIn(0.7f, 2.2f) else 1.5f
        val poseGap = dp(10)
        val poseLabelH = dp(34)
        // kolom kanan Pose Match (landscape): lebar menyesuaikan layar, tidak terlalu sempit / lebar
        val poseColW = if (hasPose && landscape) (sw * 0.32f).toInt().coerceIn(dp(232), dp(340)) else 0
        val availHFull = if (landscape) sh - dp(8) else sh - dp(60) - dp(150)
        val poseChPort = if (hasPose && !landscape) (availHFull * 0.2f).toInt().coerceIn(dp(100), dp(170)) else 0

        // Posisi tegak: pratinjau dibuat selebar/setinggi mungkin (seperti kamera bawaan),
        // hanya menyisakan ruang untuk tombol atas dan tombol jepret di bawah.
        var availW = if (landscape) sw - dp(185) else sw - dp(4)
        var availH = availHFull
        if (hasPose) {
            if (landscape) availW = sw - poseColW - dp(16)
            else availH = availHFull - poseChPort - poseLabelH - poseGap
        }
        var bw = availW
        var bh = (bw / boxAr).toInt()
        if (bh > availH) {
            bh = availH
            bw = (bh * boxAr).toInt()
        }

        val root = FrameLayout(this)
        if (AppTheme.current(this) == "wood") root.setBackgroundResource(R.drawable.kayu_jati) else root.setBackgroundColor(CREAM)
        poseRoot = root

        // kotak preview
        val box = FrameLayout(this)
        val boxBg = GradientDrawable()
        boxBg.setColor(Color.BLACK)
        boxBg.cornerRadius = dp(24).toFloat()
        box.background = boxBg
        box.clipToOutline = true
        val boxLp = FrameLayout.LayoutParams(bw, bh)
        var landscapeRow: LinearLayout? = null
        if (landscape) {
            // area preview = ruang di kiri panel kontrol; kotak preview selalu di TENGAH area itu
            val row = LinearLayout(this)
            row.orientation = LinearLayout.HORIZONTAL
            val area = FrameLayout(this)
            boxLp.gravity = Gravity.CENTER
            area.addView(box, boxLp)
            row.addView(area, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f))
            root.addView(
                row,
                FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            )
            landscapeRow = row
        } else {
            boxLp.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            val groupH = bh + (if (hasPose) poseGap + poseLabelH + poseChPort else 0)
            boxLp.topMargin = dp(60) + maxOf(0, (availHFull - groupH) / 2)
            root.addView(box, boxLp)
            if (hasPose) {
                // posisi tegak tidak punya ruang di samping: contoh ditaruh tepat di bawah kotak rekam
                val cw = min(sw - dp(24), max(dp(120), (poseChPort * poseAr).toInt()))
                val group = buildPoseGroup(cw, poseChPort)
                val clp = FrameLayout.LayoutParams(cw, ViewGroup.LayoutParams.WRAP_CONTENT)
                clp.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
                clp.topMargin = boxLp.topMargin + bh + poseGap
                root.addView(group, clp)
            }
        }

        previewView = PreviewView(this)
        previewView.implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        previewView.scaleType = PreviewView.ScaleType.FILL_CENTER
        box.addView(
            previewView,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        if (!isVideo) {
            val ev = object : View(this) {
                override fun onDraw(canvas: Canvas) { drawEfek(canvas, efek, facePose) }
            }
            efekView = ev
            box.addView(ev, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        }

        flashView = View(this)
        flashView.setBackgroundColor(Color.WHITE)
        flashView.alpha = 0f
        box.addView(
            flashView,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        countText = TextView(this)
        countText.textSize = 96f
        countText.setTextColor(Color.WHITE)
        countText.typeface = Typeface.DEFAULT_BOLD
        countText.setShadowLayer(12f, 0f, 4f, Color.argb(153, 0, 0, 0))
        countText.visibility = View.GONE
        box.addView(
            countText,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER
            )
        )

        // strip filter (geser kiri-kanan), hanya untuk foto
        if (!isVideo) {
            val scroll = HorizontalScrollView(this)
            scroll.isHorizontalScrollBarEnabled = false
            scroll.overScrollMode = View.OVER_SCROLL_NEVER
            scroll.setBackgroundColor(Color.argb(70, 0, 0, 0))
            val row = LinearLayout(this)
            row.orientation = LinearLayout.HORIZONTAL
            row.setPadding(dp(8), dp(8), dp(8), dp(8))
            for (i in FILTER_NAMES.indices) {
                val chip = TextView(this)
                chip.text = FILTER_NAMES[i]
                if (i >= 9) {
                    val icon = intArrayOf(R.drawable.ic_f_senja, R.drawable.ic_f_kopi, R.drawable.ic_f_kebun, R.drawable.ic_f_permen)[i - 9]
                    chip.setCompoundDrawablesWithIntrinsicBounds(icon, 0, 0, 0)
                    chip.compoundDrawablePadding = dp(6)
                }
                chip.textSize = 13f
                chip.typeface = Typeface.DEFAULT_BOLD
                chip.setPadding(dp(16), dp(8), dp(16), dp(8))
                chip.setOnClickListener {
                    CameraSession.filter = i
                    updateFilterChips()
                    applyPreviewFilter()
                }
                val clp = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT
                )
                clp.leftMargin = dp(4)
                clp.rightMargin = dp(4)
                row.addView(chip, clp)
            }
            filterRow = row
            scroll.addView(
                row,
                FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            )
            val scrollLp = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            scrollLp.gravity = Gravity.BOTTOM
            scroll.visibility = View.GONE
            filterStrip = scroll
            box.addView(scroll, scrollLp)
            updateFilterChips()

            // daftar efek, terpisah dari filter supaya keduanya bisa aktif bersamaan
            val es = HorizontalScrollView(this)
            es.isHorizontalScrollBarEnabled = false
            es.setBackgroundColor(Color.argb(70, 0, 0, 0))
            val er = LinearLayout(this)
            er.setPadding(dp(8), dp(8), dp(8), dp(8))
            for (i in EFEKS.indices) {
                val c = android.widget.ImageView(this)
                c.setImageBitmap(thumb(i))
                c.contentDescription = "Efek $i"
                c.setOnClickListener { efek = i; updateEfekChips(); efekView?.invalidate(); trackFace() }
                val lp = LinearLayout.LayoutParams(dp(58), dp(58))
                lp.leftMargin = dp(4); lp.rightMargin = dp(4)
                er.addView(c, lp)
            }
            efekRow = er
            muatEfekServer(er)
            es.addView(er)
            es.visibility = View.GONE
            efekStrip = es
            box.addView(es, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))
            updateEfekChips()
            trackFace()
        }

        val wrap = ViewGroup.LayoutParams.WRAP_CONTENT

        // baris ikon di tengah atas preview: flash (kiri) - foto live (tengah) - timer (kanan). Semua ikon vektor, bukan teks.
        flashPill = toolCircle(R.drawable.ic_flash_off, "Flash")
        flashPill.setOnClickListener { showFlashMenu() }

        CameraSession.timer = getSharedPreferences("snapin_prefs", MODE_PRIVATE).getInt("timer", 3)
        CameraSession.live = !isVideo && !CameraSession.pose && getSharedPreferences("snapin_prefs", MODE_PRIVATE).getBoolean("live", false)
        if (CameraSession.timer !in TIMERS) CameraSession.timer = 3
        val savedFlash = getSharedPreferences("snapin_prefs", MODE_PRIVATE).getInt(if (isVideo) "flash_video" else "flash_photo", 0)
        CameraSession.flash = if (savedFlash in 0..2) savedFlash else 0
        if (isVideo && CameraSession.flash == 2) CameraSession.flash = 1
        timerPill = toolCircle(R.drawable.ic_timer, "Timer")
        timerBadge = TextView(this)
        timerBadge.textSize = 10f
        timerBadge.typeface = Typeface.DEFAULT_BOLD
        timerBadge.setTextColor(Color.WHITE)
        timerBadge.gravity = Gravity.CENTER
        val badgeBg = GradientDrawable()
        badgeBg.shape = GradientDrawable.OVAL
        badgeBg.setColor(Color.parseColor("#6B3312"))
        timerBadge.background = badgeBg
        val badgeLp = FrameLayout.LayoutParams(dp(18), dp(18))
        badgeLp.gravity = Gravity.BOTTOM or Gravity.END
        timerPill.addView(timerBadge, badgeLp)
        timerPill.setOnClickListener { showTimerMenu() }

        liveBtn = toolCircle(R.drawable.ic_live_off, "Foto live")
        liveBtn.setOnClickListener { toggleLive() }
        updateLiveIcon()

        toolBox = box
        val sideM = dp(14)
        val flashLp = FrameLayout.LayoutParams(dp(42), dp(42))
        flashLp.gravity = Gravity.TOP or Gravity.START
        flashLp.topMargin = dp(12); flashLp.leftMargin = sideM
        box.addView(flashPill, flashLp)
        val liveLp = FrameLayout.LayoutParams(dp(42), dp(42))
        liveLp.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        liveLp.topMargin = dp(12)
        box.addView(liveBtn, liveLp)
        val timerLp = FrameLayout.LayoutParams(dp(42), dp(42))
        timerLp.gravity = Gravity.TOP or Gravity.END
        timerLp.topMargin = dp(12); timerLp.rightMargin = sideM
        box.addView(timerPill, timerLp)
        liveBtn.visibility = if (isVideo || CameraSession.pose) View.GONE else View.VISIBLE
        timerPill.visibility = if (isVideo) View.GONE else View.VISIBLE
        updateFlashLabel()
        updateTimerLabel()

        // tombol zoom 1x / 2x / 5x (tengah bawah preview)
        val zrow = LinearLayout(this)
        zrow.orientation = LinearLayout.HORIZONTAL
        for (z in ZOOMS) {
            val chip = TextView(this)
            chip.text = zoomLabel(z)
            chip.textSize = 13f
            chip.typeface = Typeface.DEFAULT_BOLD
            chip.gravity = Gravity.CENTER
            chip.setOnClickListener { setZoom(z) }
            val clp = LinearLayout.LayoutParams(dp(46), dp(34))
            clp.leftMargin = dp(4)
            clp.rightMargin = dp(4)
            zrow.addView(chip, clp)
        }
        zoomRow = zrow
        val zoomLp = FrameLayout.LayoutParams(wrap, wrap)
        zoomLp.gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
        zoomLp.bottomMargin = if (isVideo) dp(14) else dp(68)
        box.addView(zrow, zoomLp)
        if (!isVideo) {
            // Filter di kiri, Efek di kanan, sejajar dengan zoom
            for ((label, left) in listOf("Filter" to true, "Efek" to false)) {
                val b = sideChip(label)
                styleChip(b, false)
                b.setOnClickListener {
                    val mine = if (left) filterStrip else efekStrip
                    val other = if (left) efekStrip else filterStrip
                    other?.visibility = View.GONE
                    mine?.visibility = if (mine?.visibility == View.VISIBLE) View.GONE else View.VISIBLE
                }
                val lp = FrameLayout.LayoutParams(wrap, dp(34), Gravity.BOTTOM or (if (left) Gravity.START else Gravity.END))
                lp.bottomMargin = dp(68); lp.leftMargin = dp(10); lp.rightMargin = dp(10)
                box.addView(b, lp)
            }
        }
        lastChipKey = null
        updateZoomChips()
        setupPinchZoom()

        // ---- kontrol utama ----
        val back = circleButton(R.drawable.ic_back)
        back.setOnClickListener { finish() }
        val flip = circleButton(R.drawable.ic_flip)
        flip.setOnClickListener { onFlip() }

        // penghitung foto / timer video
        counterText = TextView(this)
        counterText.setTextColor(TEXT)
        counterText.textSize = 15f
        counterText.typeface = Typeface.DEFAULT_BOLD
        counterText.setPadding(dp(12), dp(8), dp(12), dp(8))
        val pill = GradientDrawable()
        pill.setColor(Color.rgb(232, 189, 136))
        pill.cornerRadius = dp(20).toFloat()
        counterText.background = pill
        updateCounter()

        // tombol jepret / rekam
        shutterView = View(this)
        shutterView.background = shutterDrawable(false)
        shutterView.setOnClickListener { onShutter() }

        if (landscape && hasPose) {
            // Pose Match landscape: kolom kanan = contoh pose + kontrol jepret (komponen yang sama, hanya ditata ulang)
            val rowRef = landscapeRow
            if (rowRef != null) {
                val col = buildPoseColumn(back, flip, shutterView, counterText)
                val colLp = LinearLayout.LayoutParams(poseColW, ViewGroup.LayoutParams.MATCH_PARENT)
                colLp.topMargin = dp(8)
                colLp.bottomMargin = dp(8)
                colLp.rightMargin = dp(8)
                rowRef.addView(col, colLp)
                updatePoseCard()
            }
        } else if (landscape) {
            // panel kanan rapi: semua tombol sejajar di satu garis tengah
            val panel = FrameLayout(this)
            val backLp = FrameLayout.LayoutParams(dp(44), dp(44))
            backLp.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            backLp.topMargin = dp(14)
            panel.addView(back, backLp)
            val counterLp = FrameLayout.LayoutParams(wrap, wrap)
            counterLp.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            counterLp.topMargin = dp(70)
            panel.addView(counterText, counterLp)
            val shutterLp = FrameLayout.LayoutParams(dp(76), dp(76))
            shutterLp.gravity = Gravity.CENTER
            panel.addView(shutterView, shutterLp)
            val flipLp = FrameLayout.LayoutParams(dp(44), dp(44))
            flipLp.gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
            flipLp.bottomMargin = dp(14)
            panel.addView(flip, flipLp)
            val rowRef = landscapeRow
            if (rowRef != null) {
                rowRef.addView(panel, LinearLayout.LayoutParams(dp(120), ViewGroup.LayoutParams.MATCH_PARENT))
            }
        } else {
            val backLp = FrameLayout.LayoutParams(dp(44), dp(44))
            backLp.gravity = Gravity.TOP or Gravity.START
            backLp.topMargin = dp(16)
            backLp.leftMargin = dp(16)
            root.addView(back, backLp)
            val flipLp = FrameLayout.LayoutParams(dp(44), dp(44))
            flipLp.gravity = Gravity.TOP or Gravity.END
            flipLp.topMargin = dp(16)
            flipLp.rightMargin = dp(16)
            root.addView(flip, flipLp)
            val counterLp = FrameLayout.LayoutParams(wrap, wrap)
            counterLp.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            counterLp.topMargin = dp(22)
            root.addView(counterText, counterLp)
            val shutterLp = FrameLayout.LayoutParams(dp(76), dp(76))
            shutterLp.gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
            shutterLp.bottomMargin = dp(52)
            root.addView(shutterView, shutterLp)
        }

        // lapisan putih penuh untuk flash layar (kamera depan)
        screenFlash = View(this)
        screenFlash.setBackgroundColor(Color.WHITE)
        screenFlash.alpha = 0f
        screenFlash.visibility = View.GONE
        root.addView(
            screenFlash,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        setContentView(root)
    }

    private fun updateFilterChips() {
        val row = filterRow ?: return
        for (j in 0 until row.childCount) {
            val chip = row.getChildAt(j) as TextView
            val bg = GradientDrawable()
            bg.cornerRadius = dp(18).toFloat()
            if (j == CameraSession.filter) {
                bg.setColor(PINK)
                chip.setTextColor(Color.WHITE)
            } else {
                bg.setColor(Color.argb(215, 255, 255, 255))
                chip.setTextColor(PLUM)
            }
            chip.background = bg
        }
    }

    private fun m(vararg v: Float): ColorMatrix {
        return ColorMatrix(v)
    }

    private fun contrastMatrix(c: Float): ColorMatrix {
        val t = 128f * (1f - c)
        return m(
            c, 0f, 0f, 0f, t,
            0f, c, 0f, 0f, t,
            0f, 0f, c, 0f, t,
            0f, 0f, 0f, 1f, 0f
        )
    }

    /** Matriks warna tiap filter. null = Normal. */
    private fun filterMatrix(index: Int): ColorMatrix? {
        return when (index) {
            1 -> m( // Pink
                1.08f, 0f, 0f, 0f, 8f,
                0f, 0.97f, 0f, 0f, 4f,
                0f, 0f, 1.05f, 0f, 10f,
                0f, 0f, 0f, 1f, 0f
            )
            2 -> m( // Warm
                1.10f, 0f, 0f, 0f, 10f,
                0f, 1.02f, 0f, 0f, 4f,
                0f, 0f, 0.88f, 0f, 0f,
                0f, 0f, 0f, 1f, 0f
            )
            3 -> m( // Cool
                0.92f, 0f, 0f, 0f, 0f,
                0f, 1.0f, 0f, 0f, 4f,
                0f, 0f, 1.10f, 0f, 8f,
                0f, 0f, 0f, 1f, 0f
            )
            4 -> { // B&W
                val bw = ColorMatrix()
                bw.setSaturation(0f)
                bw.postConcat(contrastMatrix(1.08f))
                bw
            }
            5 -> m( // Sepia
                0.393f, 0.769f, 0.189f, 0f, 0f,
                0.349f, 0.686f, 0.168f, 0f, 0f,
                0.272f, 0.534f, 0.131f, 0f, 0f,
                0f, 0f, 0f, 1f, 0f
            )
            6 -> { // Vivid
                val v = ColorMatrix()
                v.setSaturation(1.45f)
                v.postConcat(contrastMatrix(1.08f))
                v
            }
            7 -> { // Fade
                val f = ColorMatrix()
                f.setSaturation(0.8f)
                f.postConcat(
                    m(
                        0.92f, 0f, 0f, 0f, 24f,
                        0f, 0.92f, 0f, 0f, 24f,
                        0f, 0f, 0.92f, 0f, 24f,
                        0f, 0f, 0f, 1f, 0f
                    )
                )
                f
            }
            8 -> { // Vintage
                val vt = ColorMatrix()
                vt.setSaturation(0.7f)
                vt.postConcat(
                    m(
                        1.08f, 0f, 0f, 0f, 12f,
                        0f, 1.0f, 0f, 0f, 6f,
                        0f, 0f, 0.86f, 0f, 0f,
                        0f, 0f, 0f, 1f, 0f
                    )
                )
                vt.postConcat(contrastMatrix(1.06f))
                vt
            }
            9 -> m(1.14f, 0f, 0f, 0f, 14f,  0f, 1.02f, 0f, 0f, 4f,  0f, 0f, 0.86f, 0f, -4f,  0f, 0f, 0f, 1f, 0f)
            10 -> m(1.04f, 0f, 0f, 0f, 16f,  0f, 0.96f, 0f, 0f, 10f,  0f, 0f, 0.86f, 0f, 4f,  0f, 0f, 0f, 1f, 0f)
            11 -> m(0.94f, 0f, 0f, 0f, 0f,  0f, 1.12f, 0f, 0f, 6f,  0f, 0f, 0.95f, 0f, 0f,  0f, 0f, 0f, 1f, 0f)
            12 -> m(1.12f, 0f, 0f, 0f, 14f,  0f, 1.02f, 0f, 0f, 6f,  0f, 0f, 1.12f, 0f, 14f,  0f, 0f, 0f, 1f, 0f)
            else -> null
        }
    }

    private fun findTextureView(v: View): TextureView? {
        if (v is TextureView) return v
        if (v is ViewGroup) {
            for (i in 0 until v.childCount) {
                val r = findTextureView(v.getChildAt(i))
                if (r != null) return r
            }
        }
        return null
    }

    /** Terapkan filter ke preview langsung (TextureView di dalam PreviewView). */
    private fun applyPreviewFilter() {
        if (isVideo) return
        val tv = findTextureView(previewView) ?: return
        val cm = filterMatrix(CameraSession.filter)
        if (cm == null) {
            tv.setLayerPaint(null)
        } else {
            val paint = Paint()
            paint.colorFilter = ColorMatrixColorFilter(cm)
            tv.setLayerPaint(paint)
        }
    }

    private fun scheduleFilterApply() {
        if (isVideo) return
        handler.postDelayed({ applyPreviewFilter() }, 350)
        handler.postDelayed({ applyPreviewFilter() }, 900)
        handler.postDelayed({ applyPreviewFilter() }, 1800)
    }

    private fun sideChip(label: String): TextView {
        val t = TextView(this)
        t.text = label
        t.textSize = 13f
        t.typeface = Typeface.DEFAULT_BOLD
        t.gravity = Gravity.CENTER
        t.setPadding(dp(12), 0, dp(12), 0)
        return t
    }

    private fun styleChip(t: TextView, on: Boolean) {
        val g = GradientDrawable()
        g.cornerRadius = dp(18).toFloat()
        g.setColor(if (on) Color.parseColor("#6B3312") else Color.argb(130, 0, 0, 0))
        t.background = g
        t.setTextColor(Color.WHITE)
    }

    private fun updateEfekChips() {
        val r = efekRow ?: return
        for (i in 0 until r.childCount) {
            val g = GradientDrawable()
            g.cornerRadius = dp(14).toFloat()
            if (i == efek) g.setStroke(dp(3), Color.parseColor("#6B3312"))
            r.getChildAt(i).background = g
            r.getChildAt(i).setPadding(dp(3), dp(3), dp(3), dp(3))
        }
    }

    // Cari wajah di preview beberapa kali per detik selama efek aktif
    private fun trackFace() {
        handler.removeCallbacks(faceLoop)
        if (efek == 0 || isFinishing || isDestroyed) return
        val bmp = previewView.bitmap
        if (bmp == null) { handler.postDelayed(faceLoop, 300); return }
        // deteksi pada gambar kecil supaya jauh lebih cepat, hasilnya diskalakan balik
        val k = minOf(1f, 288f / bmp.width)
        val small = Bitmap.createScaledBitmap(bmp, (bmp.width * k).toInt(), (bmp.height * k).toInt(), false)
        faceDetector.process(com.google.mlkit.vision.common.InputImage.fromBitmap(small, 0))
            .addOnSuccessListener { faces ->
                facePose = poseOf(faces.maxByOrNull { it.boundingBox.width() })?.also { p ->
                    for (n in intArrayOf(0, 1, 2, 4)) p[n] /= k
                }?.let { p -> smoothPose(facePose, predictPose(p)) }
                efekView?.invalidate()
            }
            .addOnCompleteListener {
                handler.removeCallbacks(faceLoop)
                handler.postDelayed(faceLoop, 80)
            }
    }

    private var lastRawPose: FloatArray? = null
    // tebak sedikit ke depan supaya efek tidak tertinggal saat kepala bergerak
    private fun predictPose(p: FloatArray): FloatArray {
        val last = lastRawPose
        lastRawPose = p.clone()
        if (last == null || Math.hypot((p[0] - last[0]).toDouble(), (p[1] - last[1]).toDouble()) > p[2]) return p
        return FloatArray(p.size) { if (it < 2) p[it] + (p[it] - last[it]) * 0.6f else p[it] }
    }

    // haluskan getaran kecil, tapi langsung ikut saat kepala bergerak cepat
    private fun smoothPose(old: FloatArray?, new: FloatArray): FloatArray {
        if (old == null) return new
        val move = Math.hypot((new[0] - old[0]).toDouble(), (new[1] - old[1]).toDouble()).toFloat()
        val t = (0.35f + move / new[2]).coerceAtMost(1f)
        return FloatArray(new.size) { old[it] + (new[it] - old[it]) * t }
    }

    // [tengah mata x, y, jarak antar mata, kemiringan, jarak mata ke hidung]
    private fun poseOf(f: com.google.mlkit.vision.face.Face?): FloatArray? {
        if (f == null) return null
        val a = f.getLandmark(com.google.mlkit.vision.face.FaceLandmark.LEFT_EYE)?.position ?: return null
        val b = f.getLandmark(com.google.mlkit.vision.face.FaceLandmark.RIGHT_EYE)?.position ?: return null
        val l = if (a.x < b.x) a else b
        val r = if (a.x < b.x) b else a
        val d = Math.hypot((r.x - l.x).toDouble(), (r.y - l.y).toDouble()).toFloat()
        if (d < 1f) return null
        val cx = (l.x + r.x) / 2
        val cy = (l.y + r.y) / 2
        val rad = Math.atan2((r.y - l.y).toDouble(), (r.x - l.x).toDouble())
        val n = f.getLandmark(com.google.mlkit.vision.face.FaceLandmark.NOSE_BASE)?.position
        val ny = if (n == null) d * 0.65f else (-(n.x - cx) * Math.sin(rad) + (n.y - cy) * Math.cos(rad)).toFloat()
        return floatArrayOf(cx, cy, d, Math.toDegrees(rad).toFloat(), ny)
    }

    // Letakkan gambar: titik (ax, ay) pada gambar ditaruh di (x, y), semua dalam satuan jarak mata
    private fun put(c: Canvas, res: Int, d: Float, width: Float, x: Float, y: Float, ax: Float = 0.5f, ay: Float = 0.5f) {
        val bm = art.getOrPut(res) { android.graphics.BitmapFactory.decodeResource(resources, res) }
        val w = width * d
        val h = w * bm.height / bm.width
        val left = x * d - w * ax
        val top = y * d - h * ay
        c.drawBitmap(bm, null, android.graphics.RectF(left, top, left + w, top + h), Paint(Paint.FILTER_BITMAP_FLAG))
    }

    // Efek unduhan dari admin: id, kategori posisi, label "nama|ukuran|geser"
    private val efekServer = ArrayList<Triple<String, String, String>>()
    private val efekArt = HashMap<String, Bitmap>()
    private val apiEfek = "https://snapin-web-admin.giovanlayan221.workers.dev"
    private fun berkasEfek(id: String) = java.io.File(java.io.File(filesDir, "efek").apply { mkdirs() }, id)

    private fun muatEfekServer(row: LinearLayout) {
        val daftar = java.io.File(filesDir, "efek.json")
        fun isi(json: String) {
            val a = org.json.JSONArray(json)
            for (n in 0 until a.length()) {
                val o = a.getJSONObject(n)
                val id = o.getString("id").filter { it.isLetterOrDigit() }
                val cat = o.getString("cat")
                if (!cat.startsWith("efek_") || efekServer.any { it.first == id }) continue
                efekServer.add(Triple(id, cat, o.getString("label")))
                tombolEfek(row, id, o.getString("imageUrl"), EFEKS.size + efekServer.size - 1)
            }
        }
        try { if (daftar.exists()) isi(daftar.readText()) } catch (e: Exception) {}
        Thread {
            try {
                val t = java.net.URL("$apiEfek/api/stickers").readText()
                runOnUiThread { try { isi(t); daftar.writeText(t) } catch (e: Exception) {} }
            } catch (e: Exception) {}
        }.start()
    }

    private fun tombolEfek(row: LinearLayout, id: String, url: String, index: Int) {
        val v = android.widget.ImageView(this)
        fun tampil() {
            val f = berkasEfek(id)
            val bm = if (f.exists()) android.graphics.BitmapFactory.decodeFile(f.path) else null
            if (bm != null) { efekArt[id] = bm; v.setImageBitmap(bm) } else v.setImageResource(android.R.drawable.stat_sys_download_done)
        }
        tampil()
        v.contentDescription = "Efek unduhan"
        v.setOnClickListener {
            if (efekArt[id] != null) { efek = index; updateEfekChips(); efekView?.invalidate(); trackFace() }
            else {
                toast("Mengunduh efek...")
                Thread {
                    try {
                        val data = java.net.URL(url).readBytes()
                        val tmp = berkasEfek("$id.tmp"); tmp.writeBytes(data); tmp.renameTo(berkasEfek(id))
                        runOnUiThread { tampil(); toast("Efek siap, ketuk lagi") }
                    } catch (e: Exception) { runOnUiThread { toast("Gagal mengunduh efek") } }
                }.start()
            }
        }
        val lp = LinearLayout.LayoutParams(dp(58), dp(58)); lp.leftMargin = dp(4); lp.rightMargin = dp(4)
        row.addView(v, lp)
    }

    private fun gambarEfekServer(c: Canvas, n: Int, pose: FloatArray) {
        val (id, cat, label) = efekServer.getOrNull(n) ?: return
        val bm = efekArt[id] ?: return
        val d = pose[2]; val ny = pose[4] / d
        val p = label.split("|")
        val skala = (p.getOrNull(1)?.toFloatOrNull() ?: 100f) / 100f
        val geser = (p.getOrNull(2)?.toFloatOrNull() ?: 0f) / 100f
        val (lebar, y, ay) = when (cat) {
            "efek_kepala" -> Triple(3.2f, -0.75f, 0.75f)
            "efek_mata" -> Triple(2.25f, 0.05f, 0.5f)
            "efek_hidung" -> Triple(1.0f, ny, 0.5f)
            else -> Triple(1.5f, ny + 0.55f, 0.5f)
        }
        val w = lebar * skala * d; val h = w * bm.height / bm.width
        val top = (y + geser) * d - h * ay
        c.save(); c.translate(pose[0], pose[1]); c.rotate(pose[3])
        c.drawBitmap(bm, null, android.graphics.RectF(-w / 2, top, w / 2, top + h), Paint(Paint.FILTER_BITMAP_FLAG))
        c.restore()
    }

    // Dipakai untuk preview, hasil foto, dan kotak contoh
    private fun drawEfek(c: Canvas, index: Int, pose: FloatArray?) {
        if (index == 0 || pose == null) return
        if (index >= EFEKS.size) { gambarEfekServer(c, index - EFEKS.size, pose); return }
        val d = pose[2]
        val ny = pose[4] / d
        c.save()
        c.translate(pose[0], pose[1])
        c.rotate(pose[3])
        for (part in EFEKS[index]) when (part) {
            "kacamata" -> put(c, R.drawable.fx_kacamata, d, 2.25f, 0f, 0.05f)
            "kumis" -> put(c, R.drawable.fx_kumis, d, 1.5f, 0f, ny + 0.22f)
            "jenggot" -> put(c, R.drawable.fx_jenggot, d, 2.4f, 0f, ny + 0.22f, 0.5f, 0.33f)
            "topi_pink" -> put(c, R.drawable.fx_topi_pink, d, 3.2f, 0f, -0.75f, 0.59f, 0.75f)
            "topi_hitam" -> put(c, R.drawable.fx_topi_hitam, d, 3.2f, 0f, -0.75f, 0.59f, 0.75f)
            "kucing" -> {
                put(c, R.drawable.fx_kucing_kiri, d, 0.85f, -0.95f, -0.7f, 0.5f, 1f)
                put(c, R.drawable.fx_kucing_kanan, d, 0.85f, 0.95f, -0.7f, 0.5f, 1f)
                put(c, R.drawable.fx_kucing_hidung, d, 2.2f, 0f, ny, 0.5f, 0.42f)
            }
            "rubah" -> {
                put(c, R.drawable.fx_rubah_kiri, d, 0.85f, -0.95f, -0.7f, 0.5f, 1f)
                put(c, R.drawable.fx_rubah_kanan, d, 0.85f, 0.95f, -0.7f, 0.5f, 1f)
                put(c, R.drawable.fx_rubah_hidung, d, 1.0f, 0f, ny + 0.02f)
            }
        }
        c.restore()
    }

    // Kotak contoh: kepala polos yang dipasangi efek
    private fun thumb(index: Int): Bitmap {
        val bm = Bitmap.createBitmap(112, 112, Bitmap.Config.ARGB_8888)
        val c = Canvas(bm)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.color = Color.WHITE
        c.drawRoundRect(0f, 0f, 112f, 112f, 24f, 24f, p)
        if (index == 0) {
            p.color = Color.GRAY
            p.style = Paint.Style.STROKE
            p.strokeWidth = 7f
            c.drawCircle(56f, 56f, 28f, p)
            c.drawLine(36f, 76f, 76f, 36f, p)
            return bm
        }
        p.color = Color.rgb(240, 200, 170)
        c.drawOval(28f, 30f, 84f, 100f, p)
        p.color = Color.DKGRAY
        c.drawCircle(45f, 58f, 3f, p)
        c.drawCircle(67f, 58f, 3f, p)
        drawEfek(c, index, floatArrayOf(56f, 58f, 22f, 0f, 14f))
        return bm
    }

    private fun applyFilterToBitmap(src: Bitmap): Bitmap {
        val cm = filterMatrix(CameraSession.filter)
        if (cm == null && efek == 0) return src
        val result = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(result)
        val paint = Paint()
        if (cm != null) paint.colorFilter = ColorMatrixColorFilter(cm)
        canvas.drawBitmap(src, 0f, 0f, paint)
        if (efek != 0) {
            try {
                // dipanggil di thread latar, jadi boleh menunggu hasil deteksi
                val task = faceDetector.process(com.google.mlkit.vision.common.InputImage.fromBitmap(result, 0))
                val f = com.google.android.gms.tasks.Tasks.await(task, 2, java.util.concurrent.TimeUnit.SECONDS)
                    .maxByOrNull { it.boundingBox.width() }
                drawEfek(canvas, efek, poseOf(f))
            } catch (e: Exception) {
            }
        }
        src.recycle()
        return result
    }

    private var evIdx = 0
    private var evBase = 0
    private var brightenToken = 0

    /** Naikkan kecerahan (EV) supaya video tidak gelap. Mengembalikan indeks yang dipakai. */
    private fun boostExposure(cam: Camera, evStops: Float): Int {
        try {
            val st = cam.cameraInfo.exposureState
            if (!st.isExposureCompensationSupported) return 0
            val step = st.exposureCompensationStep.toFloat()
            if (step <= 0f) return 0
            val range = st.exposureCompensationRange
            var idx = Math.round(evStops / step)
            idx = max(range.lower, min(range.upper, idx))
            cam.cameraControl.setExposureCompensationIndex(idx)
            return idx
        } catch (e: Exception) {
            return 0
        }
    }

    /** Rata-rata kecerahan (0-255) dari gambar preview saat ini, atau -1 kalau belum bisa dibaca. */
    private fun previewLuma(): Int {
        val bmp = try { previewView.bitmap } catch (e: Exception) { null } ?: return -1
        try {
            val w = bmp.width
            val h = bmp.height
            if (w < 8 || h < 8) return -1
            var sum = 0L
            var n = 0
            val stepX = max(1, w / 24)
            val stepY = max(1, h / 24)
            var y = stepY / 2
            while (y < h) {
                var x = stepX / 2
                while (x < w) {
                    val p = bmp.getPixel(x, y)
                    sum += (Color.red(p) * 299 + Color.green(p) * 587 + Color.blue(p) * 114) / 1000
                    n++
                    x += stepX
                }
                y += stepY
            }
            return if (n == 0) -1 else (sum / n).toInt()
        } finally {
            bmp.recycle()
        }
    }

    /**
     * Penyesuaian kecerahan otomatis untuk video: kalau preview terlalu gelap (kamera belakang sering begini),
     * naikkan kompensasi eksposur bertahap sampai cukup terang. Berhenti sendiri setelah beberapa kali cek.
     */
    private fun autoBrighten() {
        if (!isVideo) return
        val token = ++brightenToken
        var tries = 0
        val task = object : Runnable {
            override fun run() {
                if (token != brightenToken || isFinishing) return
                val cam = camera ?: return
                tries++
                try {
                    val st = cam.cameraInfo.exposureState
                    if (st.isExposureCompensationSupported) {
                        val range = st.exposureCompensationRange
                        val step = max(0.1f, st.exposureCompensationStep.toFloat())
                        val luma = previewLuma()
                        // penyesuaian kecil di sekitar eksposur normal (maksimal 1 EV ke atas atau ke bawah)
                        val stepsOne = max(1, Math.round(1.0f / step))
                        val hi = min(range.upper, evBase + stepsOne)
                        val lo = max(range.lower, evBase - stepsOne)
                        val inc = max(1, Math.round(0.5f / step))
                        if (luma in 0..60 && evIdx < hi) {
                            evIdx = min(hi, evIdx + inc)
                            cam.cameraControl.setExposureCompensationIndex(evIdx)
                        } else if (luma > 175 && evIdx > lo) {
                            evIdx = max(lo, evIdx - inc)
                            cam.cameraControl.setExposureCompensationIndex(evIdx)
                        }
                    }
                } catch (e: Exception) {
                    return
                }
                if (tries < 20) handler.postDelayed(this, 700)
            }
        }
        handler.postDelayed(task, 900)
    }

    private fun updateCounter() {
        if (isVideo) {
            counterText.text = if (landscapeUi) "Siap merekam" else "Siap merekam (maksimal 60 detik)"
            return
        }
        val total = CameraSession.count
        val n = min(CameraSession.photos.size + 1, total)
        counterText.text = "Foto " + n + "/" + total
        updatePoseCard()
    }

    // ---- Pose Match: gambar contoh di layar kamera ----
    private var poseBitmaps: List<Bitmap> = emptyList()
    private var poseImage: ImageView? = null
    private var poseLabel: TextView? = null
    private var poseCard: FrameLayout? = null

    private fun decodePoseRefs(): List<Bitmap> {
        val out = ArrayList<Bitmap>()
        for (s in ArrayList(CameraSession.poseRefs)) {
            try {
                val b64 = s.substringAfter("base64,", "")
                if (b64.isEmpty()) continue
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                val bmp = android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                if (bmp != null) out.add(bmp)
            } catch (e: Throwable) {
                // lewati gambar yang rusak
            }
        }
        return out
    }

    private var poseRoot: FrameLayout? = null
    private var poseOverlay: FrameLayout? = null

    /** Ikon kecil digambar dari kode: kalau collapse=false tanda "perbesar" (empat sudut keluar), kalau true tanda "tutup/kecilkan". */
    private class PoseIconView(ctx: android.content.Context, private val collapse: Boolean) : View(ctx) {
        private val p = Paint(Paint.ANTI_ALIAS_FLAG)

        init {
            p.color = Color.WHITE
            p.style = Paint.Style.STROKE
            p.strokeCap = Paint.Cap.ROUND
        }

        override fun onDraw(c: Canvas) {
            val w = width.toFloat()
            val h = height.toFloat()
            val s = Math.min(w, h)
            p.strokeWidth = s * 0.085f
            p.strokeJoin = Paint.Join.ROUND
            val cx = w / 2f
            val cy = h / 2f
            val e = s * 0.22f
            val arm = s * 0.15f
            val left = cx - e
            val right = cx + e
            val top = cy - e
            val bottom = cy + e
            if (!collapse) {
                // tanda "perbesar": panah diagonal dua arah (kanan-atas dan kiri-bawah)
                c.drawLine(left, bottom, right, top, p)
                c.drawLine(right - arm, top, right, top, p)
                c.drawLine(right, top, right, top + arm, p)
                c.drawLine(left, bottom - arm, left, bottom, p)
                c.drawLine(left, bottom, left + arm, bottom, p)
            } else {
                // tanda tutup: silang
                c.drawLine(left, top, right, bottom, p)
                c.drawLine(right, top, left, bottom, p)
            }
        }
    }

    private fun poseIconButton(collapse: Boolean): View {
        val v = PoseIconView(this, collapse)
        val bg = GradientDrawable()
        bg.shape = GradientDrawable.OVAL
        bg.setColor(Color.argb(175, 0, 0, 0))
        v.background = bg
        return v
    }

    private fun poseLabelView(): TextView {
        val label = TextView(this)
        label.textSize = 12f
        label.typeface = Typeface.DEFAULT_BOLD
        label.setTextColor(Color.WHITE)
        label.gravity = Gravity.CENTER
        label.setPadding(dp(12), dp(4), dp(12), dp(4))
        val lbg = GradientDrawable()
        lbg.setColor(PINK)
        lbg.cornerRadius = dp(12).toFloat()
        label.background = lbg
        return label
    }

    /** Teks "Pose 1/4" di ATAS kartu (tidak menutup gambar), kartu contoh di bawahnya; ketuk kartu untuk memperbesar. */
    /** Kartu contoh: gambar (rasio asli, tidak ditarik), ikon "perbesar" di pojok, ketuk untuk memperbesar. */
    private fun buildPoseCardView(): FrameLayout {
        val card = FrameLayout(this)
        val bg = GradientDrawable()
        bg.setColor(Color.rgb(232, 189, 136))
        bg.cornerRadius = dp(18).toFloat()
        bg.setStroke(dp(2), PINK)
        card.background = bg
        card.clipToOutline = true
        card.elevation = dp(4).toFloat()
        card.contentDescription = "Perbesar contoh pose"

        val iv = ImageView(this)
        iv.scaleType = ImageView.ScaleType.FIT_CENTER
        iv.setPadding(dp(3), dp(3), dp(3), dp(3))
        card.addView(iv, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        poseImage = iv

        val icon = poseIconButton(false)
        val ilp = FrameLayout.LayoutParams(dp(30), dp(30))
        ilp.gravity = Gravity.BOTTOM or Gravity.END
        ilp.bottomMargin = dp(6)
        ilp.rightMargin = dp(6)
        card.addView(icon, ilp)
        card.setOnClickListener { showPoseEnlarged() }
        poseCard = card
        return card
    }

    /** Dipakai di posisi tegak (1:1): teks "Pose 1/4" di ATAS kartu, kartu di bawahnya. */
    private fun buildPoseGroup(cw: Int, ch: Int): LinearLayout {
        val group = LinearLayout(this)
        group.orientation = LinearLayout.VERTICAL
        group.gravity = Gravity.CENTER_HORIZONTAL

        val label = poseLabelView()
        val llp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        llp.bottomMargin = dp(6)
        group.addView(label, llp)
        poseLabel = label

        group.addView(buildPoseCardView(), LinearLayout.LayoutParams(cw, ch))
        return group
    }

    // ---- Pose Match landscape: kolom kanan (kembali, judul, contoh, indikator, petunjuk, jepret) ----
    private var poseHolder: FrameLayout? = null
    private var poseDots: LinearLayout? = null

    private fun currentPoseIndex(): Int {
        val n = poseBitmaps.size
        if (n == 0) return 0
        val raw = CameraSession.poseStart + CameraSession.photos.size
        return ((raw % n) + n) % n
    }

    private fun buildPoseColumn(back: View, flip: View, shutter: View, counter: TextView): LinearLayout {
        val wrap = ViewGroup.LayoutParams.WRAP_CONTENT
        val match = ViewGroup.LayoutParams.MATCH_PARENT
        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.gravity = Gravity.CENTER_HORIZONTAL
        val cbg = GradientDrawable()
        cbg.setColor(Color.rgb(232, 189, 136))
        cbg.cornerRadius = dp(26).toFloat()
        cbg.setStroke(dp(1), Color.parseColor("#9A5B2A"))
        col.background = cbg
        col.setPadding(dp(10), dp(8), dp(10), dp(8))

        // baris atas: tombol kembali, judul, indikator contoh
        val top = LinearLayout(this)
        top.orientation = LinearLayout.HORIZONTAL
        top.gravity = Gravity.CENTER_VERTICAL
        top.addView(back, LinearLayout.LayoutParams(dp(40), dp(40)))
        val title = TextView(this)
        title.text = "Pose Match"
        title.textSize = 16f
        title.typeface = Typeface.DEFAULT_BOLD
        title.setTextColor(TEXT)
        title.maxLines = 1
        val tlp = LinearLayout.LayoutParams(0, wrap, 1f)
        tlp.leftMargin = dp(8)
        tlp.rightMargin = dp(6)
        top.addView(title, tlp)
        val label = poseLabelView()
        poseLabel = label
        top.addView(label, LinearLayout.LayoutParams(wrap, wrap))
        col.addView(top, LinearLayout.LayoutParams(match, dp(44)))

        // kartu contoh di tengah: ukuran maksimum yang muat, rasio asli dipertahankan
        val holder = FrameLayout(this)
        poseHolder = holder
        val card = buildPoseCardView()
        holder.addView(card, FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER))
        holder.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> fitPoseCard() }
        col.addView(holder, LinearLayout.LayoutParams(match, 0, 1f))

        // indikator halaman + petunjuk
        val dots = LinearLayout(this)
        dots.orientation = LinearLayout.HORIZONTAL
        dots.gravity = Gravity.CENTER
        poseDots = dots
        col.addView(dots, LinearLayout.LayoutParams(match, dp(16)))
        val hint = TextView(this)
        hint.text = "Pose berikutnya muncul setelah foto diambil"
        hint.textSize = 11f
        hint.gravity = Gravity.CENTER
        hint.maxLines = 2
        hint.setTextColor(Color.argb(170, Color.red(TEXT), Color.green(TEXT), Color.blue(TEXT)))
        col.addView(hint, LinearLayout.LayoutParams(match, wrap))

        // baris bawah: ganti kamera, jepret (aksi utama), progres foto
        counter.textSize = 13f
        counter.setPadding(dp(10), dp(6), dp(10), dp(6))
        val bottom = LinearLayout(this)
        bottom.orientation = LinearLayout.HORIZONTAL
        bottom.gravity = Gravity.CENTER
        val flp = LinearLayout.LayoutParams(dp(44), dp(44))
        flp.rightMargin = dp(8)
        bottom.addView(flip, flp)
        bottom.addView(shutter, LinearLayout.LayoutParams(dp(76), dp(76)))
        val clp = LinearLayout.LayoutParams(wrap, wrap)
        clp.leftMargin = dp(8)
        bottom.addView(counter, clp)
        val blp = LinearLayout.LayoutParams(match, dp(84))
        blp.topMargin = dp(4)
        col.addView(bottom, blp)
        return col
    }

    /** Ukuran maksimum yang muat di ruang tengah kolom, rasio asli gambar dipertahankan (tanpa tarik). */
    private fun fitPoseCard() {
        val holder = poseHolder ?: return
        val card = poseCard ?: return
        if (poseBitmaps.isEmpty()) return
        val hw = holder.width - dp(4)
        val hh = holder.height - dp(4)
        if (hw <= 0 || hh <= 0) return
        val bmp = poseBitmaps[currentPoseIndex()]
        val ar = (bmp.width.toFloat() / bmp.height.toFloat()).coerceIn(0.5f, 2.4f)
        var w = hw
        var h = (w / ar).toInt()
        if (h > hh) {
            h = hh
            w = (h * ar).toInt()
        }
        val lp = card.layoutParams as? FrameLayout.LayoutParams ?: return
        if (lp.width != w || lp.height != h) {
            lp.width = w
            lp.height = h
            lp.gravity = Gravity.CENTER
            card.layoutParams = lp
        }
    }

    private fun updatePoseDots(idx: Int, n: Int) {
        val d = poseDots ?: return
        d.removeAllViews()
        for (i in 0 until n) {
            val v = View(this)
            val g = GradientDrawable()
            g.cornerRadius = dp(4).toFloat()
            g.setColor(if (i == idx) PINK else Color.parseColor("#9A5B2A"))
            v.background = g
            val lp = LinearLayout.LayoutParams(if (i == idx) dp(18) else dp(7), dp(7))
            lp.leftMargin = dp(3)
            lp.rightMargin = dp(3)
            d.addView(v, lp)
        }
    }

    private fun showPoseEnlarged() {
        val root = poseRoot ?: return
        if (poseOverlay != null || poseBitmaps.isEmpty()) return
        val n = poseBitmaps.size
        val idx = (((CameraSession.poseStart + CameraSession.photos.size) % n) + n) % n
        val bmp = poseBitmaps[idx]
        val dm = resources.displayMetrics
        val maxW = (dm.widthPixels * 0.9f).toInt()
        val maxH = (dm.heightPixels * 0.7f).toInt()
        val ar = bmp.width.toFloat() / bmp.height.toFloat()
        var w = maxW
        var h = (w / ar).toInt()
        if (h > maxH) {
            h = maxH
            w = (h * ar).toInt()
        }
        val ov = FrameLayout(this)
        ov.setBackgroundColor(Color.argb(215, 20, 8, 28))
        ov.isClickable = true
        ov.setOnClickListener { hidePoseEnlarged() }

        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.gravity = Gravity.CENTER_HORIZONTAL

        val lab = poseLabelView()
        lab.text = "Pose " + (idx + 1) + "/" + n
        val llp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        llp.bottomMargin = dp(8)
        col.addView(lab, llp)

        val big = FrameLayout(this)
        val bg = GradientDrawable()
        bg.setColor(Color.rgb(232, 189, 136))
        bg.cornerRadius = dp(20).toFloat()
        bg.setStroke(dp(2), PINK)
        big.background = bg
        big.clipToOutline = true
        val iv = ImageView(this)
        iv.scaleType = ImageView.ScaleType.FIT_CENTER
        iv.setPadding(dp(3), dp(3), dp(3), dp(3))
        iv.setImageBitmap(bmp)
        big.addView(iv, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        val close = poseIconButton(true)
        val clp = FrameLayout.LayoutParams(dp(34), dp(34))
        clp.gravity = Gravity.TOP or Gravity.END
        clp.topMargin = dp(8)
        clp.rightMargin = dp(8)
        big.addView(close, clp)
        col.addView(big, LinearLayout.LayoutParams(w, h))

        val hint = TextView(this)
        hint.text = "Ketuk di mana saja untuk menutup"
        hint.textSize = 11.5f
        hint.setTextColor(Color.argb(190, 255, 255, 255))
        val hlp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        hlp.topMargin = dp(10)
        col.addView(hint, hlp)

        val colLp = FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        colLp.gravity = Gravity.CENTER
        ov.addView(col, colLp)
        root.addView(ov, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        poseOverlay = ov
        poseBackCb.isEnabled = true
    }

    private fun hidePoseEnlarged() {
        val ov = poseOverlay ?: return
        (ov.parent as? ViewGroup)?.removeView(ov)
        poseOverlay = null
        poseBackCb.isEnabled = false
    }

    // tombol back menutup tampilan besar dulu (aktif hanya saat tampilan besar terbuka)
    private val poseBackCb = object : OnBackPressedCallback(false) {
        override fun handleOnBackPressed() {
            hidePoseEnlarged()
        }
    }

    private fun updatePoseCard() {
        val n = poseBitmaps.size
        if (n == 0) return
        val idx = currentPoseIndex()
        val bmp = poseBitmaps[idx]
        poseImage?.setImageBitmap(bmp)
        poseLabel?.text = "Pose " + (idx + 1) + "/" + n
        updatePoseDots(idx, n)
        fitPoseCard()
    }

    /** Cincin putih + isi merah/pink. Saat merekam: isi jadi kotak kecil membulat di tengah cincin (seperti kamera bawaan). */
    private fun shutterDrawable(recording: Boolean): Drawable {
        val accent = if (isVideo) RED else PINK
        val outer = GradientDrawable()
        outer.shape = GradientDrawable.OVAL
        outer.setColor(Color.rgb(232, 189, 136))
        outer.setStroke(dp(4), accent)
        val inner = GradientDrawable()
        if (recording) {
            inner.shape = GradientDrawable.RECTANGLE
            inner.cornerRadius = dp(7).toFloat()
        } else {
            inner.shape = GradientDrawable.OVAL
        }
        inner.setColor(accent)
        val layers = LayerDrawable(arrayOf<Drawable>(outer, inner))
        val inset = if (recording) dp(25) else dp(8)
        layers.setLayerInset(1, inset, inset, inset, inset)
        return layers
    }

    private fun setShutterRecording(on: Boolean) {
        shutterView.background = shutterDrawable(on)
        shutterView.animate().cancel()
        if (on) {
            // denyut halus supaya jelas sedang merekam
            shutterView.animate().scaleX(1.08f).scaleY(1.08f).setDuration(450).withEndAction { pulseShutter(false) }.start()
        } else {
            shutterView.scaleX = 1f
            shutterView.scaleY = 1f
        }
    }

    private fun recordingNow(): Boolean = recording != null

    private fun pulseShutter(up: Boolean) {
        if (!recordingNow()) return
        val t = if (up) 1.08f else 1f
        shutterView.animate().scaleX(t).scaleY(t).setDuration(450).withEndAction { pulseShutter(!up) }.start()
    }

    private fun setupOrientationListener() {
        orientationListener = object : OrientationEventListener(this) {
            override fun onOrientationChanged(orientation: Int) {
                if (orientation == OrientationEventListener.ORIENTATION_UNKNOWN) return
                val r = when {
                    orientation >= 315 || orientation < 45 -> Surface.ROTATION_0
                    orientation < 135 -> Surface.ROTATION_270
                    orientation < 225 -> Surface.ROTATION_180
                    else -> Surface.ROTATION_90
                }
                currentRotation = r
                if (CameraSession.rotationLock == null) {
                    imageCapture?.targetRotation = r
                }
                if (recording == null) {
                    videoCapture?.targetRotation = r
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        orientationListener?.enable()
    }

    override fun onPause() {
        orientationListener?.disable()
        super.onPause()
    }

    override fun onDestroy() {
        stopZoomMotion()
        Choreographer.getInstance().removeFrameCallback(zoomFrame)
        handler.removeCallbacksAndMessages(null)
        recording?.stop()
        cameraExecutor.shutdown()
        liveExecutor.shutdown()
        super.onDestroy()
    }

    private fun bindCamera() {
        val future = ProcessCameraProvider.getInstance(this)
        future.addListener(Runnable {
            if (isFinishing || isDestroyed) return@Runnable
            try {
                bindUseCases(future.get())
                scheduleFilterApply()
            } catch (e: Exception) {
                toast("Kamera tidak dapat dibuka: " + (e.message ?: e.javaClass.simpleName))
            }
        }, ContextCompat.getMainExecutor(this))
    }

    private fun bindUseCases(provider: ProcessCameraProvider) {
        val selector = if (CameraSession.facing == "user") {
            CameraSelector.DEFAULT_FRONT_CAMERA
        } else {
            CameraSelector.DEFAULT_BACK_CAMERA
        }

        if (isVideo) {
            bindVideo(provider, selector, 0)
            return
        } else {
            val preview = Preview.Builder().build()
            preview.setSurfaceProvider(previewView.surfaceProvider)
            val capture = ImageCapture.Builder()
                .setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
                .build()
            val lock = CameraSession.rotationLock
            capture.targetRotation = if (lock != null) lock else currentRotation
            var an: ImageAnalysis? = null
            if (CameraSession.live) {
                an = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                an.targetRotation = capture.targetRotation
                an.setAnalyzer(liveExecutor) { img -> onLiveFrame(img) }
            }
            synchronized(liveLock) { liveRing.clear(); liveCollect = null }
            provider.unbindAll()
            val cam = try {
                if (an != null) provider.bindToLifecycle(this, selector, preview, capture, an)
                else provider.bindToLifecycle(this, selector, preview, capture)
            } catch (e: Exception) {
                if (an == null) throw e
                // kamera ini tidak bisa memakai preview + foto + analisis sekaligus: lanjut tanpa foto live
                an = null
                CameraSession.live = false
                provider.unbindAll()
                runOnUiThread {
                    updateLiveIcon()
                    toast("Foto live belum didukung kamera ini")
                }
                provider.bindToLifecycle(this, selector, preview, capture)
            }
            camera = cam
            imageCapture = capture
            analysis = an
            videoCapture = null
        }
        afterBind()
    }

    /** Rentang FPS target untuk kamera depan yang memungkinkan eksposur lebih lama (lebih terang di tempat gelap). */
    private fun lowLightFpsRange(): Range<Int>? {
        try {
            val cm = getSystemService(android.content.Context.CAMERA_SERVICE) as CameraManager
            for (id in cm.cameraIdList) {
                val ch = cm.getCameraCharacteristics(id)
                if (ch.get(CameraCharacteristics.LENS_FACING) != CameraCharacteristics.LENS_FACING_FRONT) continue
                val ranges = ch.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES) ?: continue
                var best: Range<Int>? = null
                for (r in ranges) {
                    if (r.upper in 24..30 && r.lower <= 15) {
                        if (best == null || r.lower < best.lower) best = r
                    }
                }
                if (best != null) return best
            }
        } catch (e: Exception) {
            // abaikan
        }
        return null
    }

    @androidx.annotation.OptIn(ExperimentalCamera2Interop::class)
    private fun applyFpsRange(pb: Preview.Builder, r: Range<Int>) {
        try {
            Camera2Interop.Extender(pb).setCaptureRequestOption(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, r)
        } catch (e: Exception) {
            // abaikan
        }
    }

    @androidx.annotation.OptIn(ExperimentalCamera2Interop::class)
    private fun applyFpsRange(vb: VideoCapture.Builder<Recorder>, r: Range<Int>) {
        try {
            Camera2Interop.Extender(vb).setCaptureRequestOption(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, r)
        } catch (e: Exception) {
            // abaikan
        }
    }

    private var bindToken = 0

    /**
     * Membuka kamera untuk video dengan beberapa tingkat cadangan. Kamera depan di sejumlah HP gagal
     * (layar hitam, wajah tidak tampil) bila memakai rasio 16:9, kualitas HD, atau mode cermin bawaan CameraX,
     * jadi: tingkat 0 = HD 16:9, tingkat 1 = SD tanpa rasio khusus, tingkat 2 = kualitas terendah.
     * Mode cermin bawaan tidak dipakai lagi. Bila preview tidak mengalir dalam beberapa detik, otomatis turun satu tingkat.
     */
    private fun bindVideo(provider: ProcessCameraProvider, selector: CameraSelector, level: Int) {
        val token = ++bindToken
        try {
            val pb = Preview.Builder()
            if (level == 0) pb.setTargetAspectRatio(AspectRatio.RATIO_16_9)
            val fpsRange = if (isFront() && level < 2) lowLightFpsRange() else null
            if (fpsRange != null) applyFpsRange(pb, fpsRange)
            val preview = pb.build()
            preview.setSurfaceProvider(previewView.surfaceProvider)
            val quality = when (level) {
                0 -> QualitySelector.from(
                    Quality.HD,
                    FallbackStrategy.lowerQualityOrHigherThan(Quality.SD)
                )
                1 -> QualitySelector.from(
                    Quality.SD,
                    FallbackStrategy.lowerQualityOrHigherThan(Quality.SD)
                )
                else -> QualitySelector.from(
                    Quality.LOWEST,
                    FallbackStrategy.higherQualityThan(Quality.LOWEST)
                )
            }
            val recorder = Recorder.Builder().setQualitySelector(quality).build()
            val vcb = VideoCapture.Builder<Recorder>(recorder)
            if (fpsRange != null) applyFpsRange(vcb, fpsRange)
            val vc = vcb.build()
            vc.targetRotation = currentRotation
            provider.unbindAll()
            val cam = provider.bindToLifecycle(this, selector, preview, vc)
            // eksposur awal normal (0 EV, sama seperti mode foto); autoBrighten hanya menyesuaikan sedikit kalau terlalu gelap / terlalu terang
            evIdx = boostExposure(cam, 0f)
            evBase = evIdx
            camera = cam
            videoCapture = vc
            imageCapture = null
            autoBrighten()
            afterBind()
            // pengawas: kalau gambar kamera belum tampil, coba tingkat berikutnya
            handler.postDelayed({
                if (token != bindToken || isFinishing || isDestroyed || recording != null) return@postDelayed
                val st = previewView.previewStreamState.value
                if (st != PreviewView.StreamState.STREAMING && level < 2) {
                    bindVideo(provider, selector, level + 1)
                }
            }, 2800)
        } catch (e: Exception) {
            if (level < 2) {
                bindVideo(provider, selector, level + 1)
            } else {
                toast("Kamera tidak dapat dibuka")
            }
        }
    }

    /** Terapkan lagi flash dan zoom setiap kali kamera dibuka / dibalik. */
    private fun afterBind() {
        refreshFlashUi()
        applyFlash()
        if (CameraSession.zoom != 1f) {
            setZoom(CameraSession.zoom)
        } else {
            updateZoomChips()
        }
    }

    private fun isFront(): Boolean {
        return CameraSession.facing == "user"
    }

    private fun toolCircle(res: Int, desc: String): FrameLayout {
        val f = FrameLayout(this)
        val bg = GradientDrawable()
        bg.shape = GradientDrawable.OVAL
        bg.setColor(Color.argb(130, 0, 0, 0))
        f.background = bg
        f.contentDescription = desc
        val iv = ImageView(this)
        iv.setImageResource(res)
        f.addView(iv, FrameLayout.LayoutParams(dp(22), dp(22), Gravity.CENTER))
        return f
    }

    private fun updateTimerLabel() {
        val t = CameraSession.timer
        (timerPill.getChildAt(0) as ImageView).setImageResource(if (t <= 0) R.drawable.ic_timer_off else R.drawable.ic_timer)
        timerBadge.text = if (t <= 0) "" else t.toString()
        timerBadge.visibility = if (t <= 0) View.GONE else View.VISIBLE
        timerPill.contentDescription = if (t <= 0) "Timer nonaktif" else "Timer " + t + " detik"
    }

    private fun updateLiveIcon() {
        val on = CameraSession.live
        (liveBtn.getChildAt(0) as ImageView).setImageResource(if (on) R.drawable.ic_live_on else R.drawable.ic_live_off)
        liveBtn.contentDescription = if (on) "Foto live aktif" else "Foto live nonaktif"
        (liveBtn.background as? GradientDrawable)?.setColor(if (on) PINK else Color.argb(130, 0, 0, 0))
    }

    /** Foto live direkam di kamera ini juga (tidak pindah layar): 1 detik sebelum + 1 detik sesudah jepret. */
    private fun toggleLive() {
        if (busy) return
        CameraSession.live = !CameraSession.live
        getSharedPreferences("snapin_prefs", MODE_PRIVATE).edit().putBoolean("live", CameraSession.live).apply()
        updateLiveIcon()
        bindCamera()
        toast(if (CameraSession.live) "Foto live aktif: gerakan 2 detik direkam di tiap jepretan" else "Foto live nonaktif")
    }

    /**
     * Merekam frame foto live TERUS, termasuk saat animasi zoom berjalan, supaya klip membawa gerakan zoom
     * (1 detik sebelum + 1 detik sesudah jepret). Tidak ada frame yang dilewati atau dibuang karena zoom.
     */
    private fun onLiveFrame(image: ImageProxy) {
        try {
            val now = SystemClock.elapsedRealtime()
            if (now - lastLiveTs < 55) return          // sekitar 15 fps
            lastLiveTs = now
            val jpeg = liveFrameJpeg(image) ?: return
            synchronized(liveLock) {
                val col = liveCollect
                if (col != null) {
                    col.add(jpeg)
                    liveCollectTs.add(now)
                } else {
                    liveRing.add(LiveFrame(now, jpeg))
                    while (liveRing.isNotEmpty() && now - liveRing[0].ts > LIVE_PRE_MS) liveRing.removeAt(0)
                }
            }
        } catch (e: Throwable) {
            // lewati frame ini
        } finally {
            image.close()
        }
    }

    /** Frame kecil (sisi panjang LIVE_SIDE): putar, potong ke rasio foto, filter, cermin kamera depan. */
    private fun liveFrameJpeg(image: ImageProxy): ByteArray? {
        val src = image.toBitmap()
        val deg = image.imageInfo.rotationDegrees
        var bmp: Bitmap = src
        if (deg != 0) {
            val m = Matrix()
            m.postRotate(deg.toFloat())
            bmp = Bitmap.createBitmap(src, 0, 0, src.width, src.height, m, true)
            if (bmp !== src) src.recycle()
        }
        val s = CameraSession
        val portraitAr = s.pw.toFloat() / s.ph.toFloat()
        val targetAr = if (bmp.width >= bmp.height) 1f / portraitAr else portraitAr
        val srcAr = bmp.width.toFloat() / bmp.height.toFloat()
        var cw = bmp.width
        var ch = bmp.height
        if (srcAr > targetAr) cw = (bmp.height * targetAr).toInt() else ch = (bmp.width / targetAr).toInt()
        cw = max(1, cw)
        ch = max(1, ch)
        val cropped = Bitmap.createBitmap(bmp, (bmp.width - cw) / 2, (bmp.height - ch) / 2, cw, ch)
        if (cropped !== bmp) bmp.recycle()
        var out: Bitmap = cropped
        val longSide = max(cw, ch)
        if (longSide > LIVE_SIDE) {
            val scale = LIVE_SIDE.toFloat() / longSide.toFloat()
            out = Bitmap.createScaledBitmap(cropped, max(1, (cw * scale).toInt()), max(1, (ch * scale).toInt()), true)
            if (out !== cropped) cropped.recycle()
        }
        out = applyFilterToBitmap(out)
        if (CameraSession.facing == "user") {
            val mm = Matrix()
            mm.postScale(-1f, 1f)
            val mirrored = Bitmap.createBitmap(out, 0, 0, out.width, out.height, mm, true)
            if (mirrored !== out) out.recycle()
            out = mirrored
        }
        val bos = ByteArrayOutputStream()
        out.compress(Bitmap.CompressFormat.JPEG, 72, bos)
        out.recycle()
        return bos.toByteArray()
    }

    private fun liveBegin() {
        synchronized(liveLock) {
            val pre = ArrayList<ByteArray>()
            val ts = ArrayList<Long>()
            for (f in liveRing) {
                pre.add(f.jpeg)
                ts.add(f.ts)
            }
            liveRing.clear()
            liveStillAt = pre.size
            liveCollect = pre
            liveCollectTs = ts
            liveStartTs = SystemClock.elapsedRealtime()
        }
    }

    private fun liveAbort() {
        synchronized(liveLock) { liveCollect = null }
    }

    private fun liveFinish() {
        synchronized(liveLock) {
            val col = liveCollect ?: ArrayList()
            val ts = liveCollectTs
            liveCollect = null
            val ok = col.size >= 4
            CameraSession.clips.add(if (ok) col else ArrayList())
            CameraSession.clipStills.add(liveStillAt)
            var fps = 0
            if (ok && ts.size == col.size && ts.size >= 2) {
                val dur = (ts[ts.size - 1] - ts[0]).toFloat()
                if (dur > 0f) fps = Math.round((col.size - 1) * 1000f / dur)
            }
            CameraSession.clipFps.add(fps.coerceIn(0, 30))
        }
    }


    // ---- menu dropdown flash / timer (animasi turun dari tombol) ----
    private fun dismissMenu(animate: Boolean = true) {
        val p = menuPanel; val sc = menuScrim
        menuPanel = null; menuScrim = null
        if (sc != null) toolBox.removeView(sc)
        if (p != null) {
            if (animate) p.animate().alpha(0f).scaleY(0.6f).setDuration(120).withEndAction { toolBox.removeView(p) }.start()
            else toolBox.removeView(p)
        }
    }

    private fun showMenu(fromEnd: Boolean, items: List<Triple<Int, String, Boolean>>, onPick: (Int) -> Unit) {
        if (busy) return
        if (menuPanel != null) { dismissMenu(); return }
        val scrim = View(this)
        scrim.setOnClickListener { dismissMenu() }
        toolBox.addView(scrim, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        val panel = LinearLayout(this)
        panel.orientation = LinearLayout.VERTICAL
        val bg = GradientDrawable()
        bg.cornerRadius = dp(18).toFloat()
        bg.setColor(Color.argb(235, 28, 22, 34))
        panel.background = bg
        panel.setPadding(dp(6), dp(6), dp(6), dp(6))
        for ((i, it) in items.withIndex()) {
            val row = LinearLayout(this)
            row.orientation = LinearLayout.HORIZONTAL
            row.gravity = Gravity.CENTER_VERTICAL
            row.setPadding(dp(12), 0, dp(14), 0)
            val rb = GradientDrawable()
            rb.cornerRadius = dp(13).toFloat()
            rb.setColor(if (it.third) Color.parseColor("#6B3312") else Color.TRANSPARENT)
            row.background = rb
            if (it.first != 0) {
                val iv = ImageView(this)
                iv.setImageResource(it.first)
                row.addView(iv, LinearLayout.LayoutParams(dp(20), dp(20)))
            }
            val tv = TextView(this)
            tv.text = it.second
            tv.textSize = 14f
            tv.typeface = Typeface.DEFAULT_BOLD
            tv.setTextColor(Color.WHITE)
            val tlp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            tlp.leftMargin = if (it.first != 0) dp(10) else 0
            row.addView(tv, tlp)
            row.setOnClickListener { dismissMenu(); onPick(i) }
            panel.addView(row, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(42)))
        }
        val lp = FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        lp.gravity = Gravity.TOP or (if (fromEnd) Gravity.END else Gravity.START)
        lp.topMargin = dp(12 + 42 + 8)
        if (fromEnd) lp.rightMargin = dp(14) else lp.leftMargin = dp(14)
        toolBox.addView(panel, lp)
        panel.post {
            panel.pivotY = 0f
            panel.pivotX = if (fromEnd) panel.width.toFloat() else 0f
        }
        panel.alpha = 0f; panel.scaleY = 0.6f; panel.scaleX = 0.9f
        panel.animate().alpha(1f).scaleY(1f).scaleX(1f).setDuration(170).start()
        menuScrim = scrim; menuPanel = panel
    }

    private fun showFlashMenu() {
        val canAuto = !isVideo && !isFront()
        val cur = CameraSession.flash
        val items = ArrayList<Triple<Int, String, Boolean>>()
        items.add(Triple(R.drawable.ic_flash_off, "Mati", cur == 0))
        items.add(Triple(R.drawable.ic_flash_on, "Nyala", cur == 1))
        if (canAuto) items.add(Triple(R.drawable.ic_flash_auto, "Otomatis", cur == 2))
        showMenu(false, items) { idx ->
            CameraSession.flash = if (idx == 0) 0 else if (idx == 1) 1 else 2
            saveFlashPref()
            updateFlashLabel()
            applyFlash()
        }
    }

    private fun showTimerMenu() {
        val items = ArrayList<Triple<Int, String, Boolean>>()
        for (t in TIMERS) items.add(Triple(if (t <= 0) R.drawable.ic_timer_off else R.drawable.ic_timer, if (t <= 0) "Mati" else "$t detik", CameraSession.timer == t))
        showMenu(true, items) { idx ->
            CameraSession.timer = TIMERS[idx]
            getSharedPreferences("snapin_prefs", MODE_PRIVATE).edit().putInt("timer", CameraSession.timer).apply()
            updateTimerLabel()
        }
    }

    /** Ketuk ikon flash: mati -> nyala -> otomatis (otomatis hanya kamera belakang untuk foto) -> mati. */
    private fun cycleFlash() {
        if (busy) return
        val canAuto = !isVideo && !isFront()
        CameraSession.flash = when (CameraSession.flash) {
            0 -> 1
            1 -> if (canAuto) 2 else 0
            else -> 0
        }
        saveFlashPref()
        updateFlashLabel()
        applyFlash()
    }

    /** Ingat pilihan flash di perangkat (terpisah untuk foto dan video), seperti timer. */
    private fun saveFlashPref() {
        getSharedPreferences("snapin_prefs", MODE_PRIVATE).edit().putInt(if (isVideo) "flash_video" else "flash_photo", CameraSession.flash).apply()
    }

    /** Ketuk ikon timer: berputar 0, 3, 5, 10 detik dan diingat di perangkat. */
    private fun cycleTimer() {
        if (busy) return
        val i = TIMERS.indexOf(CameraSession.timer)
        CameraSession.timer = TIMERS[(i + 1) % TIMERS.size]
        getSharedPreferences("snapin_prefs", MODE_PRIVATE).edit().putInt("timer", CameraSession.timer).apply()
        updateTimerLabel()
        toast(if (CameraSession.timer <= 0) "Timer nonaktif" else "Timer " + CameraSession.timer + " detik")
    }

    private fun updateFlashLabel() {
        val res = when (CameraSession.flash) {
            1 -> R.drawable.ic_flash_on
            2 -> R.drawable.ic_flash_auto
            else -> R.drawable.ic_flash_off
        }
        (flashPill.getChildAt(0) as ImageView).setImageResource(res)
        flashPill.contentDescription = when (CameraSession.flash) {
            1 -> "Flash aktif"
            2 -> "Flash otomatis"
            else -> "Flash nonaktif"
        }
    }

    /** Kamera belakang: lampu flash. Kamera depan (foto): flash layar. Video: lampu belakang saja. */
    private fun refreshFlashUi() {
        val cam = camera
        val hasUnit = cam != null && cam.cameraInfo.hasFlashUnit()
        val visible = if (isFront()) !isVideo else hasUnit
        flashPill.visibility = if (visible) View.VISIBLE else View.INVISIBLE
        if ((isVideo || isFront()) && CameraSession.flash == 2) {
            CameraSession.flash = 1
        }
        updateFlashLabel()
    }

    private fun applyFlash() {
        val rear = !isFront()
        val cap = imageCapture
        if (cap != null) {
            cap.flashMode = if (rear) {
                when (CameraSession.flash) {
                    1 -> ImageCapture.FLASH_MODE_ON
                    2 -> ImageCapture.FLASH_MODE_AUTO
                    else -> ImageCapture.FLASH_MODE_OFF
                }
            } else {
                ImageCapture.FLASH_MODE_OFF
            }
        }
        val cam = camera
        if (isVideo && cam != null) {
            try {
                cam.cameraControl.enableTorch(rear && CameraSession.flash == 1)
            } catch (e: Exception) {
                // abaikan
            }
        }
    }

    private fun zoomLabel(z: Float): String {
        return z.toInt().toString() + "\u00D7"
    }

    private var lastChipKey: String? = null
    private var zoomInFlight = false

    private fun updateZoomChips() {
        val row = zoomRow ?: return
        val cur = CameraSession.zoom
        var best = 0
        for (i in ZOOMS.indices) {
            if (Math.abs(ZOOMS[i] - cur) < Math.abs(ZOOMS[best] - cur)) best = i
        }
        val key = best.toString() + "|" + Math.round(cur * 10f)
        if (key == lastChipKey) return
        lastChipKey = key
        for (i in 0 until row.childCount) {
            val chip = row.getChildAt(i) as TextView
            val bg = GradientDrawable()
            bg.cornerRadius = dp(17).toFloat()
            val active = i == best
            if (active) {
                bg.setColor(PINK)
                chip.text = if (Math.abs(cur - ZOOMS[i]) < 0.05f) zoomLabel(ZOOMS[i]) else String.format(java.util.Locale.US, "%.1f", cur) + "\u00D7"
            } else {
                bg.setColor(Color.argb(130, 0, 0, 0))
                chip.text = zoomLabel(ZOOMS[i])
            }
            chip.background = bg
            chip.setTextColor(Color.WHITE)
            val target = if (active) 1.12f else 1f
            if (chip.scaleX != target) chip.animate().scaleX(target).scaleY(target).setDuration(160).start()
        }
    }

    // ---- Zoom halus: pegas teredam kritis di domain logaritmik (rasio konstan), nilai dikirim ke kamera tiap frame layar ----
    // Pegas menjaga kecepatan saat target berubah di tengah gerakan (tap berturut-turut / cubit) sehingga tidak ada hentakan.
    private var zoomLog = 0f
    private var zoomVel = 0f
    private var zoomTargetLog = 0f
    private var zoomOmega = 12f
    private var zoomMoving = false
    private var zoomLastSent = -1f
    private var zoomLastFrameNs = 0L
    private var zoomChipNs = 0L
    private var zoomTicking = false

    private val zoomFrame = object : Choreographer.FrameCallback {
        override fun doFrame(nowNs: Long) {
            zoomTicking = false
            val cam = camera
            if (cam == null || isFinishing || isDestroyed) {
                zoomMoving = false
                zoomLastFrameNs = 0L
                return
            }
            val dt = (if (zoomLastFrameNs == 0L) 1f / 60f else (nowNs - zoomLastFrameNs) / 1e9f).coerceIn(0.001f, 0.05f)
            zoomLastFrameNs = nowNs
            if (zoomMoving) {
                var left = dt
                val h = 1f / 240f
                while (left > 0f) {
                    val step = min(h, left)
                    left -= step
                    val acc = -2f * zoomOmega * zoomVel - zoomOmega * zoomOmega * (zoomLog - zoomTargetLog)
                    zoomVel += acc * step
                    zoomLog += zoomVel * step
                }
                if (Math.abs(zoomLog - zoomTargetLog) < 0.0006f && Math.abs(zoomVel) < 0.01f) {
                    zoomLog = zoomTargetLog
                    zoomVel = 0f
                    zoomMoving = false
                }
            }
            val cur = Math.exp(zoomLog.toDouble()).toFloat()
            CameraSession.zoom = cur
            val diff = if (zoomLastSent <= 0f) 1.0 else Math.abs(Math.log((cur / zoomLastSent).toDouble()))
            if (zoomLastSent <= 0f || (cur != zoomLastSent && (diff > 0.0004 || !zoomMoving))) sendZoom(cam, cur)
            if (!zoomMoving || nowNs - zoomChipNs > 120_000_000L) {
                zoomChipNs = nowNs
                updateZoomChips()
            }
            if (zoomMoving || cur != zoomLastSent) scheduleZoomFrame() else zoomLastFrameNs = 0L
        }
    }

    private fun scheduleZoomFrame() {
        if (zoomTicking) return
        zoomTicking = true
        Choreographer.getInstance().postFrameCallback(zoomFrame)
    }

    /** Kirim tiap frame layar tanpa menunggu balasan: kamera memakai nilai terbaru saat membuat frame sensor, jadi kecepatan zoom rata. */
    private fun sendZoom(cam: Camera, r: Float) {
        zoomLastSent = r
        try {
            cam.cameraControl.setZoomRatio(r)
        } catch (e: Exception) {
            // kamera sedang ditutup
        }
    }

    private fun stopZoomMotion() {
        zoomMoving = false
        zoomVel = 0f
        zoomLastFrameNs = 0L
    }

    private fun zoomRange(): Pair<Float, Float> {
        val st = camera?.cameraInfo?.zoomState?.value
        return Pair(st?.minZoomRatio ?: 1f, st?.maxZoomRatio ?: 1f)
    }

    /** Tap 1x/2x/5x: gerak halus ke target, kecepatan gerakan sebelumnya dilanjutkan. */
    private fun animateZoom(target: Float) {
        if (camera == null) return
        if (!zoomMoving) {
            val cur = if (CameraSession.zoom > 0f) CameraSession.zoom else 1f
            zoomLog = Math.log(cur.toDouble()).toFloat()
            zoomVel = 0f
        }
        zoomTargetLog = Math.log(target.toDouble()).toFloat()
        // lompatan besar digerakkan lebih lambat supaya tiap frame kamera (30 fps) berubah sedikit saja
        zoomOmega = (11.5f - 2.5f * Math.abs(zoomTargetLog - zoomLog)).coerceIn(7.5f, 12f)
        if (Math.abs(zoomTargetLog - zoomLog) < 0.0006f) {
            zoomLog = zoomTargetLog
            zoomLastSent = -1f
        }
        zoomMoving = true
        scheduleZoomFrame()
    }

    private fun setZoom(z: Float) {
        val cam = camera
        if (cam == null) {
            CameraSession.zoom = z
            updateZoomChips()
            return
        }
        val st = cam.cameraInfo.zoomState.value
        if (st != null && (z > st.maxZoomRatio + 0.001f || z < st.minZoomRatio - 0.001f)) {
            toast("Zoom " + z.toInt() + "x tidak didukung kamera ini")
            return
        }
        animateZoom(z)
    }

    /** Cubit dua jari di preview untuk zoom bebas. */
    private fun setupPinchZoom() {
        val sd = ScaleGestureDetector(this, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScaleBegin(detector: ScaleGestureDetector): Boolean {
                if (!zoomMoving) {
                    zoomLog = Math.log((if (CameraSession.zoom > 0f) CameraSession.zoom else 1f).toDouble()).toFloat()
                    zoomVel = 0f
                    zoomTargetLog = zoomLog
                }
                return true
            }

            override fun onScale(detector: ScaleGestureDetector): Boolean {
                val cam = camera ?: return true
                val st = cam.cameraInfo.zoomState.value ?: return true
                val base = if (zoomMoving) zoomTargetLog else zoomLog
                val lo = Math.log(st.minZoomRatio.toDouble()).toFloat()
                val hi = Math.log(st.maxZoomRatio.toDouble()).toFloat()
                zoomTargetLog = (base + Math.log(detector.scaleFactor.toDouble()).toFloat()).coerceIn(lo, hi)
                zoomOmega = 26f
                zoomMoving = true
                scheduleZoomFrame()
                return true
            }
        })
        scaleDetector = sd
        previewView.setOnTouchListener { v, ev ->
            sd.onTouchEvent(ev)
            if (ev.actionMasked == MotionEvent.ACTION_UP) v.performClick()
            true
        }
    }

    private fun showScreenFlash() {
        val lp = window.attributes
        lp.screenBrightness = 1f
        window.attributes = lp
        screenFlash.visibility = View.VISIBLE
        screenFlash.animate().alpha(0.95f).setDuration(150).start()
    }

    private fun hideScreenFlash() {
        val lp = window.attributes
        lp.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
        window.attributes = lp
        screenFlash.animate().alpha(0f).setDuration(200).withEndAction {
            screenFlash.visibility = View.GONE
        }.start()
    }

    private fun onFlip() {
        if (busy || recording != null) return
        CameraSession.facing = if (CameraSession.facing == "user") "environment" else "user"
        stopZoomMotion()
        CameraSession.zoom = 1f
        zoomLog = 0f
        zoomLastSent = -1f
        if (CameraSession.flash == 2) CameraSession.flash = 1
        bindCamera()
    }

    private fun onShutter() {
        if (isVideo) {
            if (recording != null) {
                stopRecording()
            } else if (!busy) {
                busy = true
                startRecording()
            }
            return
        }
        if (busy) return
        busy = true
        shutterView.alpha = 0.5f
        runCountdown(CameraSession.timer)
    }

    // ---------------- VIDEO ----------------

    @SuppressLint("MissingPermission")
    private fun startRecording() {
        val vc = videoCapture
        if (vc == null) {
            toast("Kamera belum siap digunakan")
            busy = false
            return
        }
        try {
            val dir = File(cacheDir, "snapin_videos")
            dir.mkdirs()
            val old = dir.listFiles()
            if (old != null) {
                for (f in old) f.delete()
            }
            val file = File(dir, "snapin_" + System.currentTimeMillis() + ".mp4")
            val opts = FileOutputOptions.Builder(file).build()
            var pending = vc.output.prepareRecording(this, opts)
            if (hasAudioPermission()) {
                pending = pending.withAudioEnabled()
            }
            vc.targetRotation = currentRotation
            // kunci layar selama merekam supaya activity tidak dibuat ulang saat HP diputar
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_LOCKED
            recording = pending.start(
                ContextCompat.getMainExecutor(this),
                Consumer<VideoRecordEvent> { event -> onVideoEvent(event, file) }
            )
            setShutterRecording(true)
            recordStartAt = SystemClock.elapsedRealtime()
            counterText.text = "REC 00:00"
            handler.postDelayed(tick, 250)
        } catch (e: Exception) {
            toast("Gagal memulai perekaman")
            requestedOrientation = sessionOrientation()
            recording = null
            busy = false
        }
    }

    private var processingView: View? = null

    /** Layar "Memproses..." di atas kamera supaya tidak terlihat seperti glitch saat kamera menutup. */
    private fun showProcessing(text: String) {
        if (processingView != null) return
        val wrap = FrameLayout(this)
        wrap.setBackgroundColor(Color.argb(200, 24, 16, 30))
        wrap.isClickable = true
        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.gravity = Gravity.CENTER_HORIZONTAL
        val pb = android.widget.ProgressBar(this)
        pb.isIndeterminate = true
        pb.indeterminateTintList = android.content.res.ColorStateList.valueOf(Color.parseColor("#6B3312"))
        col.addView(pb, LinearLayout.LayoutParams(dp(44), dp(44)))
        val tv = TextView(this)
        tv.text = text
        tv.textSize = 16f
        tv.typeface = Typeface.DEFAULT_BOLD
        tv.setTextColor(Color.WHITE)
        tv.gravity = Gravity.CENTER
        val tlp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        tlp.topMargin = dp(14)
        col.addView(tv, tlp)
        val sub = TextView(this)
        sub.text = "Mohon tunggu sebentar"
        sub.textSize = 12.5f
        sub.setTextColor(Color.argb(180, 255, 255, 255))
        val slp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        slp.topMargin = dp(4)
        col.addView(sub, slp)
        val clp = FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        clp.gravity = Gravity.CENTER
        wrap.addView(col, clp)
        wrap.alpha = 0f
        addContentView(wrap, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        wrap.animate().alpha(1f).setDuration(180).start()
        processingView = wrap
    }


    private fun stopRecording() {
        handler.removeCallbacks(tick)
        shutterView.alpha = 0.5f
        counterText.text = "Menyimpan video..."
        showProcessing("Memproses video...")
        recording?.stop()
    }

    private fun onVideoEvent(event: VideoRecordEvent, file: File) {
        if (event is VideoRecordEvent.Finalize) {
            handler.removeCallbacks(tick)
            recording = null
            if (isDestroyed) return
            val ok = file.exists() && (!event.hasError() || file.length() > 50000)
            if (ok) {
                CameraSession.videoPath = file.absolutePath
                setResult(RESULT_OK)
                finish()
            } else {
                toast("Gagal merekam video. Silakan coba lagi.")
                requestedOrientation = sessionOrientation()
                setShutterRecording(false)
                updateCounter()
                resetShutter()
            }
        }
    }

    // ---------------- FOTO ----------------

    private fun runCountdown(n: Int) {
        if (n <= 0) {
            countText.visibility = View.GONE
            takePhoto()
            return
        }
        countText.text = n.toString()
        countText.visibility = View.VISIBLE
        handler.postDelayed({ runCountdown(n - 1) }, 1000)
    }

    private fun resetShutter() {
        busy = false
        shutterView.alpha = 1f
    }

    private fun takePhoto() {
        val capture = imageCapture
        if (capture == null) {
            toast("Kamera belum siap digunakan")
            resetShutter()
            return
        }
        val front = CameraSession.facing == "user"
        if (CameraSession.live && analysis != null) liveBegin()
        if (front && CameraSession.flash == 1) {
            showScreenFlash()
            handler.postDelayed({ performCapture(capture, front) }, 450)
        } else {
            performCapture(capture, front)
        }
    }

    private fun performCapture(capture: ImageCapture, front: Boolean) {
        val rot = capture.targetRotation
        capture.takePicture(cameraExecutor, object : ImageCapture.OnImageCapturedCallback() {
            override fun onCaptureSuccess(image: ImageProxy) {
                val result: String? = try {
                    processImage(image, front)
                } catch (e: Exception) {
                    null
                } catch (e: OutOfMemoryError) {
                    null
                } finally {
                    image.close()
                }
                runOnUiThread { onShot(result, rot) }
            }

            override fun onError(exception: ImageCaptureException) {
                runOnUiThread { onShot(null, rot) }
            }
        })
    }

    private fun onShot(dataUrl: String?, rot: Int) {
        if (screenFlash.visibility == View.VISIBLE) hideScreenFlash()
        if (dataUrl == null) {
            liveAbort()
            toast("Gagal mengambil foto. Silakan coba lagi.")
            resetShutter()
            return
        }
        flashView.alpha = 1f
        flashView.animate().alpha(0f).setDuration(320).start()

        if (CameraSession.rotationLock == null) {
            CameraSession.rotationLock = rot
            CameraSession.landscape = (rot == Surface.ROTATION_90 || rot == Surface.ROTATION_270)
        }
        CameraSession.photos.add(dataUrl)
        updateCounter()
        if (CameraSession.photos.size >= CameraSession.count) showProcessing(if (liveCollect != null) "Memproses foto live..." else "Memproses foto...")

        val proceed = {
            if (CameraSession.photos.size >= CameraSession.count) {
                handler.postDelayed({
                    setResult(RESULT_OK)
                    finish()
                }, 450)
            } else {
                handler.postDelayed({ resetShutter() }, 700)
            }
        }
        if (liveCollect != null) {
            // tunggu sampai 1 detik sesudah jepret terekam, baru lanjut
            val wait = max(0L, LIVE_POST_MS - (SystemClock.elapsedRealtime() - liveStartTs))
            handler.postDelayed({ liveFinish(); proceed() }, wait)
        } else {
            CameraSession.clips.add(ArrayList())
            CameraSession.clipStills.add(0)
            CameraSession.clipFps.add(0)
            proceed()
        }
    }

    /** Putar sesuai sensor, potong ke rasio, kecilkan, cerminkan kamera depan. */
    private fun processImage(image: ImageProxy, front: Boolean): String {
        val src = image.toBitmap()
        val deg = image.imageInfo.rotationDegrees
        var bmp: Bitmap = src
        if (deg != 0) {
            val m = Matrix()
            m.postRotate(deg.toFloat())
            bmp = Bitmap.createBitmap(src, 0, 0, src.width, src.height, m, true)
            if (bmp !== src) src.recycle()
        }

        val s = CameraSession
        val portraitAr = s.pw.toFloat() / s.ph.toFloat()
        val targetAr = if (bmp.width >= bmp.height) 1f / portraitAr else portraitAr
        val srcAr = bmp.width.toFloat() / bmp.height.toFloat()
        var cw = bmp.width
        var ch = bmp.height
        if (srcAr > targetAr) {
            cw = (bmp.height * targetAr).toInt()
        } else {
            ch = (bmp.width / targetAr).toInt()
        }
        cw = max(1, cw)
        ch = max(1, ch)
        val cx = (bmp.width - cw) / 2
        val cy = (bmp.height - ch) / 2
        val cropped = Bitmap.createBitmap(bmp, cx, cy, cw, ch)
        if (cropped !== bmp) bmp.recycle()

        val longSide = max(cw, ch)
        var out: Bitmap = cropped
        if (longSide > MAX_SIDE) {
            val scale = MAX_SIDE.toFloat() / longSide.toFloat()
            val nw = max(1, (cw * scale).toInt())
            val nh = max(1, (ch * scale).toInt())
            out = Bitmap.createScaledBitmap(cropped, nw, nh, true)
            if (out !== cropped) cropped.recycle()
        }

        out = applyFilterToBitmap(out)

        if (front) {
            val mm = Matrix()
            mm.postScale(-1f, 1f)
            val mirrored = Bitmap.createBitmap(out, 0, 0, out.width, out.height, mm, true)
            if (mirrored !== out) out.recycle()
            out = mirrored
        }

        val bos = ByteArrayOutputStream()
        out.compress(Bitmap.CompressFormat.JPEG, 90, bos)
        out.recycle()
        return "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
    }

    /** Warna kamera mengikuti tema aplikasi: pink (feminin) atau hitam putih (elegan). */
    private fun applyPalette() {
        val c = when (AppTheme.current(this)) {
            "wood" -> listOf("#C2864C", "#1F0D02", "#5A2A0E")
            "elegant" -> listOf("#F4F4F3", "#0D0D0C", "#0D0D0C")
            else -> listOf("#FFF7F1", "#3A2145", "#FF6FA0")
        }
        CREAM = Color.parseColor(c[0])
        PLUM = Color.parseColor(c[1])
        PINK = Color.parseColor(c[2])
        TEXT = PLUM
        AppTheme.applyBars(this)
    }

    private fun toast(msg: String) {
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show()
    }

    private companion object {
        const val MAX_SIDE = 1600
        const val LIVE_SIDE = 480
        const val LIVE_PRE_MS = 1000L
        const val LIVE_POST_MS = 1000L
        const val MAX_VIDEO_SECONDS = 60
        val ZOOMS = floatArrayOf(1f, 2f, 5f)
        val TIMERS = intArrayOf(0, 3, 5, 10)
        var efek = 0
        val EFEKS = listOf(
            listOf<String>(), listOf("kacamata"), listOf("topi_pink"), listOf("topi_hitam"),
            listOf("kumis"), listOf("jenggot"), listOf("kucing"), listOf("rubah"),
            listOf("kacamata", "topi_pink"), listOf("kacamata", "topi_hitam"),
            listOf("kumis", "topi_pink"), listOf("kumis", "topi_hitam"), listOf("kacamata", "jenggot")
        )
        val FILTER_NAMES = arrayOf("Normal", "Pink", "Warm", "Cool", "B&W", "Sepia", "Vivid", "Fade", "Vintage", "Senja", "Kopi Susu", "Kebun", "Permen")
        var CREAM: Int = Color.parseColor("#FFF7F2")
        var PLUM: Int = Color.parseColor("#3B2447")
        var PINK: Int = Color.parseColor("#6B3312")
        var TEXT: Int = Color.parseColor("#3B2447")
        val RED: Int = Color.parseColor("#EF4444")
    }
}
