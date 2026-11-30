package com.phonepatch.usagestats

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Process

/** 갈망 앱 연속 사용 한 덩어리. 앱을 옮겨 다녀도 이어서 센다. */
data class Session(
  val start: Long,
  val end: Long,
  /** 지금도 쓰는 중인가 (조회 끝 시각까지 화면에 떠 있음) */
  val ongoing: Boolean,
  val apps: Set<String>,
)

/**
 * UsageEvents(앱이 화면에 올라옴/내려감, 화면 꺼짐)를 읽어서 세션으로 묶는다.
 *
 * 규칙 (CLAUDE.md 1장):
 * - 갈망 앱끼리 옮겨 다니면 하나의 세션으로 이어 붙인다.
 * - 1분 넘게 쉬거나 화면이 꺼지면 세션이 끊긴다.
 */
object Sessions {
  private const val GAP_MS = 60_000L
  /** 조회 시작 시각보다 앞에서 시작한 세션의 진짜 시작을 찾기 위해 더 거슬러 읽는 시간 */
  private const val LOOKBACK_MS = 3 * 60 * 60_000L

  fun hasPermission(context: Context): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = appOps.unsafeCheckOpNoThrow(
      AppOpsManager.OPSTR_GET_USAGE_STATS,
      Process.myUid(),
      context.packageName,
    )
    return mode == AppOpsManager.MODE_ALLOWED
  }

  private class Raw(val start: Long, val end: Long, val pkg: String, val breakBefore: Boolean)

  /**
   * [from, to] 구간과 겹치는 세션 목록 (시작 시각은 구간 밖일 수 있음).
   * cutAt: 이 시각(휴게·퇴근 수락)을 사이에 둔 구간은 1분 안에 이어져도 다른 세션으로 끊는다.
   */
  fun compute(context: Context, from: Long, to: Long, craving: Set<String>, cutAt: Long = 0L): List<Session> {
    if (craving.isEmpty()) return emptyList()
    val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val events = usm.queryEvents(from - LOOKBACK_MS, to) ?: return emptyList()

    val raws = mutableListOf<Raw>()
    var curPkg: String? = null
    var curStart = 0L
    // 화면이 꺼졌다 켜졌으면, 다음 갈망 앱 구간은 앞 세션과 이어 붙이지 않는다
    var pendingBreak = true

    fun close(t: Long) {
      val pkg = curPkg
      if (pkg != null && pkg in craving && t > curStart) {
        raws.add(Raw(curStart, t, pkg, pendingBreak))
        pendingBreak = false
      }
      curPkg = null
    }

    val e = UsageEvents.Event()
    while (events.hasNextEvent()) {
      events.getNextEvent(e)
      val t = e.timeStamp
      when (e.eventType) {
        UsageEvents.Event.ACTIVITY_RESUMED -> {
          if (curPkg != e.packageName) {
            close(t)
            curPkg = e.packageName
            curStart = t
          }
        }
        UsageEvents.Event.ACTIVITY_PAUSED -> {
          if (curPkg == e.packageName) close(t)
        }
        UsageEvents.Event.SCREEN_NON_INTERACTIVE,
        UsageEvents.Event.KEYGUARD_SHOWN,
        UsageEvents.Event.DEVICE_SHUTDOWN -> {
          close(t)
          pendingBreak = true
        }
      }
    }

    // 끝까지 화면에 떠 있는 갈망 앱 = 지금 쓰는 중
    val openPkg = curPkg
    val openRaw = if (openPkg != null && openPkg in craving) Raw(curStart, to, openPkg, pendingBreak) else null
    if (openRaw != null) raws.add(openRaw)

    val out = mutableListOf<Session>()
    for (r in raws) {
      val last = out.lastOrNull()
      val isOpen = r === openRaw
      // 휴게를 누르면 홈으로 나가면서 앱이 몇 ms 뒤에 닫히므로, '끝'이 아니라 '시작'으로 비교한다
      val crossesCut = cutAt > 0 && last != null && last.start <= cutAt && r.start > cutAt
      if (last != null && !r.breakBefore && !crossesCut && r.start - last.end <= GAP_MS) {
        out[out.lastIndex] = Session(last.start, maxOf(last.end, r.end), isOpen, last.apps + r.pkg)
      } else {
        out.add(Session(r.start, r.end, isOpen, setOf(r.pkg)))
      }
    }
    return out.filter { it.end >= from }
  }
}
