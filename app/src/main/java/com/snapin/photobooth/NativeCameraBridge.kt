package com.snapin.photobooth

import android.webkit.JavascriptInterface
import org.json.JSONObject

/**
 * Jembatan web -> kamera native. Di web dipanggil sebagai window.SnapinCamera.
 */
class NativeCameraBridge(
    private val onOpen: (String, Int, String, Int, Int) -> Unit,
    private val onPickGallery: () -> Unit,
    private val onPickAssets: (String) -> Unit = {},
    private val onPickVideo: () -> Unit = {},
    private val readAsset: (String) -> ByteArray? = { null }
) {

    @JavascriptInterface
    fun isAvailable(): Boolean = true

    @JavascriptInterface
    fun open(json: String) {
        try {
            val o = JSONObject(json)
            val mode = o.optString("mode", "photo")
            val count = o.optInt("count", 4)
            val facing = o.optString("facing", "user")
            val w = o.optInt("w", 3)
            val h = o.optInt("h", 4)
            val orient = o.optString("orient", "auto")
            CameraSession.orient = if (orient == "portrait" || orient == "landscape") orient else "auto"
            CameraSession.pose = o.optBoolean("pose", false)
            CameraSession.poseStart = Math.max(0, o.optInt("poseStart", 0))
            onOpen(mode, count, facing, w, h)
        } catch (e: Exception) {
            // abaikan
        }
    }

    /** Buka pemilih foto galeri bawaan Android (Photo Picker), maksimal 6 foto. */
    @JavascriptInterface
    fun pickGallery() {
        onPickGallery()
    }

    /** Buka pemilih video galeri bawaan Android. Hasilnya dikirim ke halaman lewat __onNativeVideo. */
    @JavascriptInterface
    fun pickVideo() {
        onPickVideo()
    }

    /** Pemilih foto bawaan Android untuk My Assets (bingkai / stiker). PNG/WebP transparan tetap utuh. */
    @JavascriptInterface
    fun pickAssets(kind: String) {
        onPickAssets(kind)
    }

    @JavascriptInterface
    fun getAsset(index: Int): String {
        return if (index >= 0 && index < CameraSession.assets.size) CameraSession.assets[index] else ""
    }

    @JavascriptInterface
    fun clearAssets() {
        CameraSession.assets.clear()
    }

    @JavascriptInterface
    fun getPhoto(index: Int): String {
        return if (index >= 0 && index < CameraSession.photos.size) CameraSession.photos[index] else ""
    }

    /** Foto live: "jumlahFrame,fps,indeksFrameFotoUtama" untuk foto ke-index. */
    @JavascriptInterface
    fun clipInfo(index: Int): String {
        if (index < 0 || index >= CameraSession.clips.size) return "0,0,0"
        val n = CameraSession.clips[index].size
        val real = if (index < CameraSession.clipFps.size) CameraSession.clipFps[index] else 0
        val fps = if (real > 0) Math.max(6, Math.min(20, real)) else Math.max(6, Math.min(15, Math.round(n / 2.0).toInt()))
        val still = if (index < CameraSession.clipStills.size) CameraSession.clipStills[index] else 0
        return "$n,$fps,$still"
    }

    @JavascriptInterface
    fun clipFrame(index: Int, frame: Int): String {
        if (index < 0 || index >= CameraSession.clips.size) return ""
        val list = CameraSession.clips[index]
        if (frame < 0 || frame >= list.size) return ""
        return android.util.Base64.encodeToString(list[frame], android.util.Base64.NO_WRAP)
    }

    @JavascriptInterface
    fun liveEnabled(): Boolean = CameraSession.live

    @JavascriptInterface
    fun poseCount(): Int = CameraSession.poseRefs.size

    @JavascriptInterface
    fun getPose(index: Int): String {
        return if (index >= 0 && index < CameraSession.poseRefs.size) CameraSession.poseRefs[index] else ""
    }

    @JavascriptInterface
    fun clearPose() {
        CameraSession.poseRefs.clear()
    }

    /** Pose Match: muat template bawaan (assets/www/pose/<id>/1.jpg ... N.jpg) sebagai contoh di layar kamera. Mengembalikan jumlah pose. */
    @JavascriptInterface
    fun setPoseTemplate(id: String, count: Int): Int {
        if (!id.matches(Regex("[a-z0-9_]+"))) return 0
        val list = ArrayList<String>()
        for (i in 1..Math.max(1, Math.min(8, count))) {
            val bytes = readAsset("www/pose/" + id + "/" + i + ".jpg") ?: break
            list.add("data:image/jpeg;base64," + android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP))
        }
        CameraSession.poseRefs.clear()
        CameraSession.poseRefs.addAll(list)
        return list.size
    }
}
