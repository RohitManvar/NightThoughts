package com.nightthoughts

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "NightThoughts"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    // Discard saved view state: react-native-screens cannot restore its fragments.
    super.onCreate(null)
    // A recreated activity, or one reopened from Recents, still carries the old
    // tile intent. Only a fresh tap may start recording.
    val fromHistory = (intent?.flags ?: 0) and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
    if (savedInstanceState == null && !fromHistory) handleQuickRecordIntent(intent)
  }

  override fun onNewIntent(intent: Intent?) {
    super.onNewIntent(intent)
    setIntent(intent)
    handleQuickRecordIntent(intent)
  }

  /**
   * MainActivity is singleTask, so its show-when-locked flag survives across
   * launches. Every launch sets it explicitly so a normal one never inherits it.
   */
  private fun handleQuickRecordIntent(intent: Intent?) {
    val isQuickRecord = intent?.action == QuickRecordModule.ACTION_QUICK_RECORD
    setLockScreenAccess(isQuickRecord)
    if (isQuickRecord) QuickRecordModule.handleIntent(intent)
  }

  /**
   * Lets the capture screen appear over the lock screen. JS turns this off as
   * soon as that screen closes, so saved notes are never readable while locked.
   */
  fun setLockScreenAccess(enabled: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(enabled)
      setTurnScreenOn(enabled)
    } else {
      @Suppress("DEPRECATION")
      val flags =
          WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
              WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
      if (enabled) window.addFlags(flags) else window.clearFlags(flags)
    }
  }
}
