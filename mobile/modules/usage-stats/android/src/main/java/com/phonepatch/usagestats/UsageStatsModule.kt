package com.phonepatch.usagestats

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

/**
 * JS에서 부르는 창구. 이름은 "UsageStats" (`requireNativeModule("UsageStats")`).
 * 시간 값은 JS number와 맞추려고 Double(밀리초)로 주고받는다.
 */
class UsageStatsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context가 없어요")

  override fun definition() = ModuleDefinition {
    Name("UsageStats")

    // ── 권한 ──────────────────────────────
    Function("hasUsagePermission") { Sessions.hasPermission(context) }

    Function("openUsageSettings") {
      context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    Function("canDrawOverlays") { Settings.canDrawOverlays(context) }

    Function("openOverlaySettings") {
      val i = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))
      context.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    // ── 사용 기록 ──────────────────────────
    /** 최근 days일 동안 많이 쓴 앱 (런처에 보이는 앱만, 많은 순) */
    AsyncFunction("getRecentAppUsage") { days: Int ->
      val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val end = System.currentTimeMillis()
      val start = end - days * 24L * 60 * 60_000
      val pm = context.packageManager
      val launcher = pm.queryIntentActivities(
        Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0,
      ).map { it.activityInfo.packageName }.toSet()

      usm.queryAndAggregateUsageStats(start, end)
        .filter { (pkg, s) -> pkg in launcher && pkg != context.packageName && s.totalTimeInForeground > 60_000 }
        .map { (pkg, s) ->
          mapOf(
            "packageName" to pkg,
            "label" to labelOf(pkg),
            "totalMinutes" to (s.totalTimeInForeground / 60_000.0),
          )
        }
        .sortedByDescending { it["totalMinutes"] as Double }
        .take(30)
    }

    /** [from, to]와 겹치는 갈망 앱 세션 */
    AsyncFunction("getSessions") { from: Double, to: Double, apps: List<String> ->
      Sessions.compute(context, from.toLong(), to.toLong(), apps.toSet()).map {
        mapOf(
          "start" to it.start.toDouble(),
          "end" to it.end.toDouble(),
          "ongoing" to it.ongoing,
          "apps" to it.apps.toList(),
        )
      }
    }

    Function("getAppLabels") { pkgs: List<String> -> pkgs.associateWith { labelOf(it) } }

    /** [from, to] 동안 잠금 해제 횟수 (제5조 무단 호출) */
    AsyncFunction("getUnlockCount") { from: Double, to: Double ->
      val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val events = usm.queryEvents(from.toLong(), to.toLong())
      val e = UsageEvents.Event()
      var n = 0
      while (events.hasNextEvent()) {
        events.getNextEvent(e)
        if (e.eventType == UsageEvents.Event.KEYGUARD_HIDDEN) n++
      }
      n
    }

    // ── 감시 서비스 ────────────────────────
    /** 단체협약 숫자들을 JSON으로 받아 저장하고 서비스를 켠다 (WatchConfig.fromJson 참고) */
    Function("startWatcher") { configJson: String ->
      WatchPrefs.saveConfig(context, configJson)
      WatcherService.start(context)
    }

    Function("stopWatcher") {
      WatchPrefs.disable(context)
      WatcherService.stop(context)
    }

    Function("isWatcherRunning") { WatcherService.running }

    /** 설정 화면의 미리보기: 지금 바로 다른 앱 위로 엄지 군단을 띄운다 (창은 메인 스레드에서만 붙일 수 있다) */
    Function("previewSwarm") { lookJson: String, boss: String ->
      val look = try {
        Look.fromJson(JSONObject(lookJson))
      } catch (_: Exception) {
        Look()
      }
      val title = if (boss.isBlank()) "사장님" else "$boss 사장님"
      val app = context.applicationContext
      Handler(Looper.getMainLooper()).post {
        Overlay(app).showSwarm(14, look, "$title, 이게 무시하면 오는 엄지들이에요!")
      }
    }

    /** 알림의 '휴게 수락'으로 휴게실이 열렸을 때 휴게를 기록 */
    Function("recordRest") { WatcherService.recordRest(context) }

    /** 노조 사건 기록 (최근 35일) */
    Function("getUnionEvents") {
      WatchPrefs.events(context).map {
        mapOf("id" to it.id, "type" to it.type, "at" to it.at.toDouble(), "app" to it.app)
      }
    }
  }

  private fun labelOf(pkg: String): String = try {
    val pm = context.packageManager
    pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString()
  } catch (_: Exception) {
    pkg
  }
}
