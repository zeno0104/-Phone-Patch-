package com.phonepatch.usagestats

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * 단체협약(엄지근로기준법) 중 감시 서비스가 알아야 하는 숫자들.
 * 앱(JS)이 꺼져 있어도 서비스가 읽을 수 있게 SharedPreferences에 JSON으로 둔다.
 */
data class WatchConfig(
  val apps: Set<String>,
  /** 제2조 휴게: 연속 근로 몇 분에 요구서 */
  val restMin: Int,
  /** 요구서를 묵살한 뒤 단계별 시각 (세션 시작부터 분) */
  val picketMin: Int,
  val strikeMin: Int,
  val committeeMin: Int,
  /** 제3조 야간근로 "HH:mm" */
  val nightStart: String,
  val nightEnd: String,
  /** 제1조 법정근로 / 연장 포함 상한 (분) */
  val dailyLegalMin: Int,
  val dailyMaxMin: Int,
  /** 피켓 시위 오버레이를 띄울지 (투쟁 강도 설정) */
  val picket: Boolean,
) {
  companion object {
    fun fromJson(json: String): WatchConfig {
      val o = JSONObject(json)
      val arr = o.getJSONArray("apps")
      return WatchConfig(
        apps = (0 until arr.length()).map { arr.getString(it) }.toSet(),
        restMin = o.optInt("restMin", 25),
        picketMin = o.optInt("picketMin", 35),
        strikeMin = o.optInt("strikeMin", 45),
        committeeMin = o.optInt("committeeMin", 60),
        nightStart = o.optString("nightStart", "23:00"),
        nightEnd = o.optString("nightEnd", "07:00"),
        dailyLegalMin = o.optInt("dailyLegalMin", 120),
        dailyMaxMin = o.optInt("dailyMaxMin", 180),
        picket = o.optBoolean("picket", true),
      )
    }
  }
}

/** 오버레이에서 누른 버튼이나 투쟁 사건 기록 (JS가 읽어서 노사 기록을 만든다) */
data class UnionEvent(val id: String, val type: String, val at: Long, val app: String?)

object WatchPrefs {
  private const val NAME = "phonepatch_watch"
  private const val MAX_AGE_MS = 35L * 24 * 60 * 60_000

  private fun prefs(c: Context) = c.getSharedPreferences(NAME, Context.MODE_PRIVATE)

  fun saveConfig(c: Context, json: String) {
    WatchConfig.fromJson(json) // 잘못된 값이면 여기서 예외
    prefs(c).edit().putString("config", json).putBoolean("enabled", true).apply()
  }

  fun config(c: Context): WatchConfig? {
    val p = prefs(c)
    if (!p.getBoolean("enabled", false)) return null
    val json = p.getString("config", null) ?: return null
    return try {
      WatchConfig.fromJson(json)
    } catch (_: Exception) {
      null
    }
  }

  fun disable(c: Context) {
    prefs(c).edit().putBoolean("enabled", false).apply()
  }

  /** 휴게를 수락한 시각. 이 시각 이전에 시작한 세션에는 더 이상 아무것도 띄우지 않는다 */
  fun lastRestAt(c: Context): Long = prefs(c).getLong("lastRestAt", 0L)

  fun setLastRestAt(c: Context, at: Long) {
    prefs(c).edit().putLong("lastRestAt", at).apply()
  }

  /** '5분 휴게 수락'을 누른 시각 (휴게 중 근로 판례 패러디용) */
  fun lastBreakAt(c: Context): Long = prefs(c).getLong("lastBreakAt", 0L)

  fun setLastBreakAt(c: Context, at: Long) {
    prefs(c).edit().putLong("lastBreakAt", at).apply()
  }

  /** 하루 한 번만 하는 일 (연장근로 동의서, 성명서) 기록: key → "yyyyMMdd" */
  fun doneToday(c: Context, key: String, day: String): Boolean = prefs(c).getString("day_$key", null) == day

  fun markToday(c: Context, key: String, day: String) {
    prefs(c).edit().putString("day_$key", day).apply()
  }

  fun addEvent(c: Context, type: String, app: String?) {
    val now = System.currentTimeMillis()
    val arr = JSONArray()
    for (e in events(c)) {
      if (now - e.at < MAX_AGE_MS) arr.put(toJson(e))
    }
    arr.put(toJson(UnionEvent("$type-$now", type, now, app)))
    prefs(c).edit().putString("events", arr.toString()).apply()
  }

  fun events(c: Context): List<UnionEvent> {
    val raw = prefs(c).getString("events", null) ?: return emptyList()
    val arr = JSONArray(raw)
    return (0 until arr.length()).map {
      val o = arr.getJSONObject(it)
      UnionEvent(o.getString("id"), o.getString("type"), o.getLong("at"), o.optString("app").ifEmpty { null })
    }
  }

  private fun toJson(e: UnionEvent) = JSONObject()
    .put("id", e.id).put("type", e.type).put("at", e.at).put("app", e.app ?: "")

  /** "HH:mm" → 하루 중 분 */
  fun toMin(hhmm: String): Int {
    val (h, m) = hhmm.split(":").map { it.toInt() }
    return h * 60 + m
  }

  /** 지금이 야간근로 시간인가 (자정을 넘는 경우 포함) */
  fun isNight(cfg: WatchConfig, minuteOfDay: Int): Boolean {
    val s = toMin(cfg.nightStart)
    val e = toMin(cfg.nightEnd)
    return if (s < e) minuteOfDay in s until e else minuteOfDay >= s || minuteOfDay < e
  }
}
