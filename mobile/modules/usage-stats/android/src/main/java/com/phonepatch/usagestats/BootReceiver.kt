package com.phonepatch.usagestats

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

/**
 * 폰을 다시 켜거나 앱이 업데이트되면 노조가 다시 출근한다.
 * 협약을 체결한 적이 있고(설정이 켜져 있고) 사용 정보 권한이 있을 때만.
 */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (action != Intent.ACTION_BOOT_COMPLETED && action != Intent.ACTION_MY_PACKAGE_REPLACED) return
    val hasConfig = WatchPrefs.config(context) != null
    val hasPermission = Sessions.hasPermission(context)
    Log.i(TAG, "$action config=$hasConfig permission=$hasPermission")
    if (!hasConfig || !hasPermission) return
    try {
      WatcherService.start(context)
    } catch (e: Exception) {
      // 시스템이 막으면 다음에 앱을 열 때 켜진다
      Log.w(TAG, "노조 출근 실패: ${e.message}")
    }
  }

  companion object {
    private const val TAG = "UnionBoot"
  }
}
