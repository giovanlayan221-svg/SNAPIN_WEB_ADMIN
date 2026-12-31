package com.snapin.photobooth

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import android.util.Base64
import android.widget.Toast
import androidx.activity.result.PickVisualMediaRequest
import java.io.ByteArrayOutputStream
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import java.io.File

/**
 * Snapin Photobooth — Android shell.
 *
 * The whole app (UI, filters, frames, stickers, layout, video, assets)
 * is the original single-file web app served from app assets over a
 * secure https:// origin (required for getUserMedia). The one piece the
 * web platform could never do reliably — reading the phone's physical
 * tilt — is provided natively by [TiltBridge] and injected into the page
 * as window.SnapinNative.getTilt(), using the OS-level fused gravity
 * sensor (the same source the built-in camera app uses).
 */
class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView

    /** Dipakai FileBridge untuk mengirim hasil (mis. wallpaper terpasang) kembali ke halaman web. */
    fun evalJs(js: String) {
        runOnUiThread { try { webView.evaluateJavascript(js, null) } catch (e: Throwable) { } }
    }
    private lateinit var tiltBridge: TiltBridge
    private var pendingRequest: PermissionRequest? = null

    // Pemilih file (upload foto dari galeri, upload bingkai/stiker) dari halaman web.
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val cb = fileCallback
            fileCallback = null
            val clip = result.data?.clipData
            cb?.onReceiveValue(
                if (result.resultCode == android.app.Activity.RESULT_OK && clip != null)
                    Array(clip.itemCount) { clip.getItemAt(it).uri }
                else WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
            )
        }

    // Foto dari galeri: pemilih foto bawaan Android, lalu diperkecil & diluruskan (EXIF) di sini
    // supaya foto resolusi besar atau format HEIC tetap aman diproses halaman web.
    private val galleryLauncher =
        registerForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(6)) { uris ->
            if (uris.isNullOrEmpty()) return@registerForActivityResult
            Toast.makeText(this, "Memproses " + uris.size + " foto...", Toast.LENGTH_SHORT).show()
            Thread {
                val list = ArrayList<String>()
                cleanOldGallery()
                var idx = 0
                for (u in uris.take(6)) {
                    val d = decodeGalleryToUrl(u, idx++)
                    if (d != null) list.add(d)
                }
                runOnUiThread {
                    if (list.isEmpty()) {
                        Toast.makeText(this, "Foto tidak dapat dibuka. Coba pilih foto lain atau tutup aplikasi lain dulu.", Toast.LENGTH_LONG).show()
                    } else {
                        CameraSession.photos.clear()
                        CameraSession.photos.addAll(list)
                        webView.evaluateJavascript(
                            "window.__onNativeGallery&&window.__onNativeGallery(" + list.size + ");", null
                        )
                    }
                }
            }.start()
        }

    private fun decodeGalleryImage(uri: Uri, maxSide: Int = 1800, keepAlpha: Boolean = false): String? {
        return try {
            val cr = contentResolver
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            cr.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
            var sample = 1
            while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
            val opts = BitmapFactory.Options().apply { inSampleSize = sample }
            var bmp = cr.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) } ?: return null
            val orientation = try {
                cr.openInputStream(uri)?.use {
                    ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
                } ?: ExifInterface.ORIENTATION_NORMAL
            } catch (e: Exception) {
                ExifInterface.ORIENTATION_NORMAL
            }
            val mx = Matrix()
            when (orientation) {
                ExifInterface.ORIENTATION_ROTATE_90 -> mx.postRotate(90f)
                ExifInterface.ORIENTATION_ROTATE_180 -> mx.postRotate(180f)
                ExifInterface.ORIENTATION_ROTATE_270 -> mx.postRotate(270f)
                ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> mx.postScale(-1f, 1f)
                ExifInterface.ORIENTATION_FLIP_VERTICAL -> mx.postScale(1f, -1f)
                ExifInterface.ORIENTATION_TRANSPOSE -> { mx.postRotate(90f); mx.postScale(-1f, 1f) }
                ExifInterface.ORIENTATION_TRANSVERSE -> { mx.postRotate(270f); mx.postScale(-1f, 1f) }
            }
            val longest = maxOf(bmp.width, bmp.height)
            if (longest > maxSide) {
                val k = maxSide.toFloat() / longest
                mx.postScale(k, k)
            }
            if (!mx.isIdentity) {
                val nb = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, mx, true)
                if (nb !== bmp) { bmp.recycle(); bmp = nb }
            }
            val out = ByteArrayOutputStream()
            val asPng = keepAlpha && bmp.hasAlpha()
            if (asPng) bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
            else bmp.compress(Bitmap.CompressFormat.JPEG, 90, out)
            bmp.recycle()
            (if (asPng) "data:image/png;base64," else "data:image/jpeg;base64,") +
                Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        } catch (e: Throwable) {
            null
        }
    }

    private fun decodeGalleryBytes(uri: Uri, maxSide: Int = 1800, keepAlpha: Boolean = false): Pair<ByteArray, Boolean>? {
        return try {
            val cr = contentResolver
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            cr.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
            var sample = 1
            while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
            val opts = BitmapFactory.Options().apply { inSampleSize = sample }
            var bmp = cr.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) } ?: return null
            val orientation = try {
                cr.openInputStream(uri)?.use {
                    ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
                } ?: ExifInterface.ORIENTATION_NORMAL
            } catch (e: Exception) {
                ExifInterface.ORIENTATION_NORMAL
            }
            val mx = Matrix()
            when (orientation) {
                ExifInterface.ORIENTATION_ROTATE_90 -> mx.postRotate(90f)
                ExifInterface.ORIENTATION_ROTATE_180 -> mx.postRotate(180f)
                ExifInterface.ORIENTATION_ROTATE_270 -> mx.postRotate(270f)
                ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> mx.postScale(-1f, 1f)
                ExifInterface.ORIENTATION_FLIP_VERTICAL -> mx.postScale(1f, -1f)
                ExifInterface.ORIENTATION_TRANSPOSE -> { mx.postRotate(90f); mx.postScale(-1f, 1f) }
                ExifInterface.ORIENTATION_TRANSVERSE -> { mx.postRotate(270f); mx.postScale(-1f, 1f) }
            }
            val longest = maxOf(bmp.width, bmp.height)
            if (longest > maxSide) {
                val k = maxSide.toFloat() / longest
                mx.postScale(k, k)
            }
            if (!mx.isIdentity) {
                val nb = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, mx, true)
                if (nb !== bmp) { bmp.recycle(); bmp = nb }
            }
            val out = ByteArrayOutputStream()
            val asPng = keepAlpha && bmp.hasAlpha()
            if (asPng) bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
            else bmp.compress(Bitmap.CompressFormat.JPEG, 90, out)
            bmp.recycle()
            Pair(out.toByteArray(), asPng)
        } catch (e: Throwable) {
            null
        }
    }


    /** Simpan foto galeri ke berkas sementara (bukan string besar lewat jembatan JS) supaya stabil di HP RAM kecil. */
    private fun decodeGalleryToUrl(uri: Uri, idx: Int): String? {
        var r: Pair<ByteArray, Boolean>? = null
        for (side in intArrayOf(1800, 1280, 900)) {
            r = try { decodeGalleryBytes(uri, side) } catch (e: Throwable) { null }
            if (r != null) break
            System.gc()
        }
        val bytes = r?.first ?: return null
        return try {
            val dir = File(cacheDir, "snapin_videos")
            dir.mkdirs()
            val name = "gal_" + System.currentTimeMillis() + "_" + idx + ".jpg"
            File(dir, name).writeBytes(bytes)
            "https://appassets.androidplatform.net/videos/" + name
        } catch (e: Throwable) {
            null
        }
    }

    private fun cleanOldGallery() {
        try {
            val dir = File(cacheDir, "snapin_videos")
            val now = System.currentTimeMillis()
            dir.listFiles()?.forEach { if (it.name.startsWith("gal_") && now - it.lastModified() > 3600_000L) it.delete() }
        } catch (e: Throwable) { }
    }

    // My Assets (bingkai / stiker): pemilih foto bawaan Android. PNG/WebP kecil dikirim apa adanya
    // supaya bagian transparannya tidak hilang; yang besar diperkecil dan tetap disimpan sebagai PNG.
    private val assetLauncher =
        registerForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(10)) { uris ->
            if (uris.isNullOrEmpty()) return@registerForActivityResult
            val kind = CameraSession.assetKind
            Toast.makeText(this, "Memproses " + uris.size + " gambar...", Toast.LENGTH_SHORT).show()
            Thread {
                val list = ArrayList<String>()
                for (u in uris.take(10)) {
                    val d = decodeAsset(u, if (kind == "frame") 2400 else 1200)
                    if (d != null) list.add(d)
                }
                runOnUiThread {
                    if (list.isEmpty()) {
                        Toast.makeText(this, "Gambar tidak dapat dibuka (format tidak didukung)", Toast.LENGTH_LONG).show()
                    } else {
                        CameraSession.assets.clear()
                        CameraSession.assets.addAll(list)
                        webView.evaluateJavascript(
                            "window.__onNativeAssets&&window.__onNativeAssets(" + list.size + ");", null
                        )
                    }
                }
            }.start()
        }

    private fun decodeAsset(uri: Uri, maxSide: Int): String? {
        try {
            val cr = contentResolver
            val mime = (cr.getType(uri) ?: "").lowercase()
            if (mime == "image/png" || mime == "image/webp") {
                val bytes = cr.openInputStream(uri)?.use { it.readBytes() }
                if (bytes != null && bytes.size <= 3_500_000) {
                    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
                    if (bounds.outWidth > 0 && maxOf(bounds.outWidth, bounds.outHeight) <= maxSide) {
                        return "data:" + mime + ";base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
                    }
                }
            }
        } catch (e: Throwable) {
            // lanjut ke jalur decode biasa
        }
        return decodeGalleryImage(uri, maxSide, true)
    }

    // Video dari galeri: disalin ke folder video aplikasi, lalu diperlakukan sama seperti hasil rekaman kamera.
    private val videoLauncher =
        registerForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
            if (uri == null) return@registerForActivityResult
            Toast.makeText(this, "Memuat video...", Toast.LENGTH_SHORT).show()
            Thread {
                var error: String? = null
                var outName: String? = null
                try {
                    val maxBytes = 300L * 1024 * 1024
                    val maxSeconds = 60
                    // cek durasi
                    val mmr = MediaMetadataRetriever()
                    try {
                        mmr.setDataSource(this, uri)
                        val ms = mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
                        if (ms > maxSeconds * 1000L + 500L) error = "Durasi video maksimal " + maxSeconds + " detik"
                    } finally {
                        try { mmr.release() } catch (e: Throwable) { }
                    }
                    if (error == null) {
                        val mime = (contentResolver.getType(uri) ?: "").lowercase()
                        val ext = if (mime.contains("webm")) "webm" else "mp4"
                        val dir = File(cacheDir, "snapin_videos")
                        if (!dir.exists()) dir.mkdirs()
                        dir.listFiles()?.forEach { try { it.delete() } catch (e: Throwable) { } }
                        val out = File(dir, "gallery_" + System.currentTimeMillis() + "." + ext)
                        var total = 0L
                        contentResolver.openInputStream(uri)?.use { input ->
                            out.outputStream().use { os ->
                                val buf = ByteArray(64 * 1024)
                                while (true) {
                                    val n = input.read(buf)
                                    if (n < 0) break
                                    total += n
                                    if (total > maxBytes) { error = "Ukuran video maksimal 300 MB"; break }
                                    os.write(buf, 0, n)
                                }
                            }
                        } ?: run { error = "Video tidak dapat dibuka" }
                        if (error != null) { try { out.delete() } catch (e: Throwable) { } } else outName = out.name
                        if (error == null && outName != null) CameraSession.videoPath = out.absolutePath
                    }
                } catch (e: Throwable) {
                    error = "Video tidak dapat dibuka"
                }
                runOnUiThread {
                    if (error != null || outName == null) {
                        Toast.makeText(this, error ?: "Video tidak dapat dibuka", Toast.LENGTH_LONG).show()
                    } else {
                        CameraSession.mode = "video"
                        webView.evaluateJavascript(
                            "window.__onNativeVideo&&window.__onNativeVideo('https://appassets.androidplatform.net/videos/" + outName + "');", null
                        )
                    }
                }
            }.start()
        }

    // Hasil foto/video dari layar kamera native (CameraX) dikirim balik ke halaman web.
    private val cameraLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            try { webView.evaluateJavascript("window.__nativeReturn&&window.__nativeReturn(" + (result.resultCode == Activity.RESULT_OK) + ");", null) } catch (e: Throwable) { }
            if (result.resultCode == Activity.RESULT_OK) {
                if (CameraSession.mode == "video") {
                    val path = CameraSession.videoPath
                    if (path != null) {
                        val url = "https://appassets.androidplatform.net/videos/" + File(path).name
                        webView.evaluateJavascript(
                            "window.__onNativeVideo&&window.__onNativeVideo('" + url + "');", null
                        )
                    }
                } else if (CameraSession.photos.isNotEmpty()) {
                    val n = CameraSession.photos.size
                    val aw = if (CameraSession.landscape) CameraSession.ph else CameraSession.pw
                    val ah = if (CameraSession.landscape) CameraSession.pw else CameraSession.ph
                    val js = "window.__onNativePhotos&&window.__onNativePhotos(" +
                        n + "," + aw + "," + ah + ",'" + CameraSession.facing + "');"
                    webView.evaluateJavascript(js, null)
                }
            }
        }

    private fun openNativeCamera(mode: String, count: Int, facing: String, w: Int, h: Int) {
        CameraSession.reset(mode, count, facing, w, h)
        cameraLauncher.launch(Intent(this, CameraActivity::class.java))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        AppTheme.applyBars(this)
        onBackPressedDispatcher.addCallback(this, backCallback)
        webView = WebView(this)
        setContentView(webView)
        // layar tidak mati saat video diproses (render video 1 menit butuh waktu sepanjang durasinya)
        window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WebView.setWebContentsDebuggingEnabled(true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true          // required for IndexedDB (My Assets)
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            loadWithOverviewMode = true
            useWideViewPort = true
        }

        tiltBridge = TiltBridge(this)
        webView.addJavascriptInterface(tiltBridge, "SnapinNative")
        webView.addJavascriptInterface(
            NativeCameraBridge(
                { m, c, f, w, h -> runOnUiThread { openNativeCamera(m, c, f, w, h) } },
                {
                    runOnUiThread {
                        try {
                            galleryLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        } catch (e: Exception) {
                            // pemilih bawaan tidak bisa dibuka: pakai pemilih file halaman web sebagai cadangan
                            Toast.makeText(this, "Galeri tidak dapat dibuka: " + (e.message ?: "kesalahan tidak diketahui"), Toast.LENGTH_LONG).show()
                            webView.evaluateJavascript("window.__galleryFallback&&window.__galleryFallback();", null)
                        }
                    }
                },
                { kind ->
                    runOnUiThread {
                        CameraSession.assetKind = if (kind == "sticker") "sticker" else "frame"
                        try {
                            assetLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        } catch (e: Exception) {
                            Toast.makeText(this, "Galeri tidak dapat dibuka: " + (e.message ?: "kesalahan tidak diketahui"), Toast.LENGTH_LONG).show()
                        }
                    }
                },
                {
                    runOnUiThread {
                        try {
                            videoLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly)
                            )
                        } catch (e: Exception) {
                            Toast.makeText(this, "Galeri video tidak dapat dibuka: " + (e.message ?: "kesalahan tidak diketahui"), Toast.LENGTH_LONG).show()
                        }
                    }
                },
                { path ->
                    try {
                        assets.open(path).use { it.readBytes() }
                    } catch (e: Exception) {
                        null
                    }
                }
            ),
            "SnapinCamera"
        )
        webView.addJavascriptInterface(FileBridge(this), "SnapinFiles")
        webView.addJavascriptInterface(object {
            @android.webkit.JavascriptInterface
            fun id(): String = android.provider.Settings.Secure.getString(contentResolver, android.provider.Settings.Secure.ANDROID_ID) ?: ""
        }, "SnapinId")

        // Serve the web app over a secure origin so getUserMedia is allowed.
        val videoDir = File(cacheDir, "snapin_videos")
        videoDir.mkdirs()
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/videos/", WebViewAssetLoader.InternalStoragePathHandler(this, videoDir))
            .build()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                val needsCam = request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
                val needsMic = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                val ok = (!needsCam || hasPermission(Manifest.permission.CAMERA)) &&
                        (!needsMic || hasPermission(Manifest.permission.RECORD_AUDIO))
                if (ok) request.grant(request.resources)
                else {
                    pendingRequest = request
                    ensurePermissions()
                }
            }

            override fun onPermissionRequestCanceled(request: PermissionRequest) {
                if (pendingRequest === request) pendingRequest = null
            }

            override fun onShowFileChooser(
                view: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: WebChromeClient.FileChooserParams
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = filePathCallback
                return try {
                    fileChooserLauncher.launch(fileChooserParams.createIntent().apply {
                        if (fileChooserParams.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE)
                            putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE, true)
                    })
                    true
                } catch (e: Exception) {
                    fileCallback = null
                    false
                }
            }
        }

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
        ensurePermissions()
    }

    private fun hasPermission(p: String) =
        ContextCompat.checkSelfPermission(this, p) == PackageManager.PERMISSION_GRANTED

    private fun ensurePermissions() {
        val missing = mutableListOf<String>()
        if (!hasPermission(Manifest.permission.CAMERA)) missing += Manifest.permission.CAMERA
        if (!hasPermission(Manifest.permission.RECORD_AUDIO)) missing += Manifest.permission.RECORD_AUDIO
        if (missing.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, missing.toTypedArray(), REQ_PERMISSIONS)
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != REQ_PERMISSIONS) return
        pendingRequest?.let { req ->
            val ok = req.resources.all { res ->
                when (res) {
                    PermissionRequest.RESOURCE_VIDEO_CAPTURE -> hasPermission(Manifest.permission.CAMERA)
                    PermissionRequest.RESOURCE_AUDIO_CAPTURE -> hasPermission(Manifest.permission.RECORD_AUDIO)
                    else -> true
                }
            }
            if (ok) req.grant(req.resources) else req.deny()
            pendingRequest = null
        }
    }

    override fun onResume() {
        super.onResume()
        tiltBridge.start()
    }

    override fun onPause() {
        tiltBridge.stop()
        super.onPause()
    }

    // Tombol back HP: diserahkan dulu ke halaman web (kembali satu langkah di dalam aplikasi).
    // Aplikasi hanya tertutup kalau halaman web bilang sudah tidak ada langkah mundur.
    private val backCallback = object : androidx.activity.OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
            if (!::webView.isInitialized) { finish(); return }
            webView.evaluateJavascript("(window.__snapinBack ? window.__snapinBack() : false)") { r ->
                if (r != "true") finish()
            }
        }
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    private companion object {
        const val REQ_PERMISSIONS = 1001
    }
}
