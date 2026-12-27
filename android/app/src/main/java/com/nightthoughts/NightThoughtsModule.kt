package com.nightthoughts

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.view.WindowManager
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import java.io.File
import java.util.concurrent.Executors

/** Platform features the app needs that no installed library covers. */
class NightThoughtsModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  private val worker = Executors.newSingleThreadExecutor()
  private var savePromise: Promise? = null
  private var saveContent: String? = null

  private val activityListener: ActivityEventListener =
      object : BaseActivityEventListener() {
        override fun onActivityResult(
            activity: Activity?,
            requestCode: Int,
            resultCode: Int,
            data: Intent?,
        ) {
          if (requestCode == SAVE_REQUEST) finishSave(if (resultCode == Activity.RESULT_OK) data?.data else null)
        }
      }

  init {
    context.addActivityEventListener(activityListener)
  }

  override fun getName(): String = "NightThoughts"

  /** Decodes a recording into a temporary WAV that Whisper can read. */
  @ReactMethod
  fun decodeForWhisper(inputPath: String, promise: Promise) {
    worker.execute {
      val output = File(context.cacheDir, "whisper_${System.nanoTime()}.wav")
      try {
        AudioDecoder.toWhisperWav(File(inputPath.removePrefix("file://")), output)
        promise.resolve(output.absolutePath)
      } catch (e: Exception) {
        output.delete()
        promise.reject("decode_failed", e.message, e)
      }
    }
  }

  /** Android cuts the microphone soon after the screen turns off, so hold it on. */
  @ReactMethod
  fun setKeepAwake(enabled: Boolean) {
    UiThreadUtil.runOnUiThread {
      val window = currentActivity?.window ?: return@runOnUiThread
      if (enabled) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
  }

  /** Stop showing over the lock screen; a locked phone falls back to its keyguard. */
  @ReactMethod
  fun endLockScreenSession() {
    UiThreadUtil.runOnUiThread { (currentActivity as? MainActivity)?.setLockScreenAccess(false) }
  }

  /** Opens the system "Save as" sheet. Resolves false when the user cancels. */
  @ReactMethod
  fun saveTextFile(fileName: String, content: String, promise: Promise) {
    val activity = currentActivity
    if (activity == null || savePromise != null) {
      promise.reject("save_unavailable", "Cannot open the save dialog right now")
      return
    }
    savePromise = promise
    saveContent = content
    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "text/markdown"
      putExtra(Intent.EXTRA_TITLE, fileName)
    }
    try {
      activity.startActivityForResult(intent, SAVE_REQUEST)
    } catch (e: Exception) {
      savePromise = null
      saveContent = null
      promise.reject("save_unavailable", e.message, e)
    }
  }

  private fun finishSave(uri: Uri?) {
    val promise = savePromise ?: return
    val content = saveContent.orEmpty()
    savePromise = null
    saveContent = null
    if (uri == null) {
      promise.resolve(false)
      return
    }
    worker.execute {
      try {
        val stream = context.contentResolver.openOutputStream(uri) ?: error("Cannot open file")
        stream.use { it.write(content.toByteArray()) }
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("save_failed", e.message, e)
      }
    }
  }

  override fun invalidate() {
    context.removeActivityEventListener(activityListener)
    worker.shutdown()
    super.invalidate()
  }

  private companion object {
    const val SAVE_REQUEST = 7301
  }
}
