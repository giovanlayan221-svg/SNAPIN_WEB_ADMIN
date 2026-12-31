package com.snapin.photobooth

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import androidx.core.view.WindowCompat

/** Tema aplikasi: "pink" (feminin) atau "elegant" (hitam putih, maskulin). Dipakai halaman web, kamera native, dan ikon peluncur. */
object AppTheme {
    private const val PREFS = "snapin_prefs"

    fun current(ctx: Context): String =
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("theme", "pink") ?: "pink"

    fun isElegant(ctx: Context): Boolean = current(ctx) == "elegant"

    fun applyBars(a: Activity) {
        val c = Color.parseColor(when (current(a)) { "wood" -> "#E4BF92"; "elegant" -> "#F4F4F3"; else -> "#FFF7F1" })
        a.window.statusBarColor = c
        a.window.navigationBarColor = c
        a.window.setBackgroundDrawable(ColorDrawable(c))
        val ctl = WindowCompat.getInsetsController(a.window, a.window.decorView)
        ctl.isAppearanceLightStatusBars = true
        ctl.isAppearanceLightNavigationBars = true
    }

    /** Simpan pilihan tema dan ganti ikon peluncur. */
    fun set(a: Activity, name: String): Boolean {
        val t = if (name == "elegant" || name == "wood") name else "pink"
        a.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("theme", t).apply()
        a.runOnUiThread { applyBars(a) }
        return try {
            val all = mapOf("pink" to "LauncherPink", "elegant" to "LauncherElegant", "wood" to "LauncherWood")
            fun toggle(key: String, state: Int) = a.packageManager.setComponentEnabledSetting(
                ComponentName(a.packageName, "com.snapin.photobooth." + all.getValue(key)), state, PackageManager.DONT_KILL_APP)
            // aktifkan alias baru dulu, baru matikan yang lain
            toggle(t, PackageManager.COMPONENT_ENABLED_STATE_ENABLED)
            all.keys.filter { it != t }.forEach { toggle(it, PackageManager.COMPONENT_ENABLED_STATE_DISABLED) }
            true
        } catch (e: Throwable) {
            false
        }
    }
}
