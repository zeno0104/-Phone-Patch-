package com.phonepatch.usagestats

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * 엄지노조 감시 서비스 (포그라운드 서비스).
 *
 * 화면이 켜져 있는 동안만 10초마다 사용 기록을 읽고, 엄지근로기준법에 따라 투쟁 단계를 진행한다.
 * 사용자에게 보이는 규칙은 두 개: ① 오래 쓰면 쉬자고 요청 ② 무시하면 엄지 군단이 몰려옴.
 *   야간근로 시간에 갈망 앱 → 엄지 퇴근 시간 카드
 *   연속 restMin분      → 쉬는 시간 요구 카드 [5분 쉬기 / 무시하기]
 *   무시 후 picketMin분  → 엄지 군단 10명 (터치 통과, 5초)
 *   무시 후 strikeMin분  → 엄지 군단 16명 + 농성 띠 + 진동
 *   무시 후 committeeMin분 → 엄지 군단 24명 (총출동) + 진동
 *   오늘 누적이 기본 시간을 넘으면 → 기본 시간 끝 카드 (하루 한 번)
 *   오늘 누적이 상한을 넘으면 → 엄지 군단 22명 + 성명서 사건 기록 (하루 한 번)
 * 사건 이름(picket/strike/committee)은 옛 기록과 맞추려고 그대로 둔다.
 * 휴게를 수락하면 그 세션은 끝. 어떤 단계도 폰을 막지 않는다.
 */
class WatcherService : Service() {
  companion object {
    private const val CHANNEL = "union_watch"
    private const val NOTIF_ID = 1201
    private const val TICK_MS = 10_000L
    private const val DAILY_EVERY_MS = 60_000L
    private const val LOOKBACK_MS = 3 * 60 * 60_000L
    private const val BREAK_MS = 5 * 60_000L
    private const val ALERT_CHANNEL = "union_alert"
    private const val ALERT_ID = 1202
    private const val EXTRA_ACTION = "union_action"

    /** 알림의 '휴게 수락'으로 휴게실이 열렸을 때 JS가 부른다 */
    fun recordRest(c: Context) {
      val now = System.currentTimeMillis()
      WatchPrefs.addEvent(c, "rest", null)
      WatchPrefs.setLastRestAt(c, now)
      WatchPrefs.setLastBreakAt(c, now)
      (c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(ALERT_ID)
    }

    @Volatile var running = false
      private set

    fun start(c: Context) {
      val i = Intent(c, WatcherService::class.java)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(i) else c.startService(i)
    }

    fun stop(c: Context) {
      c.stopService(Intent(c, WatcherService::class.java))
    }
  }

  private val handler = Handler(Looper.getMainLooper())
  private lateinit var overlay: Overlay
  private var ticking = false

  // 지금 세션에서 이미 한 일 (키 = 세션 시작 시각)
  private var nightAskedFor = -1L
  private var demandShownFor = -1L
  private var ignoredFor = -1L
  private var picketFor = -1L
  private var strikeFor = -1L
  private var committeeFor = -1L
  private var lastDailyCheck = 0L
  private var breakFlaggedFor = -1L
  private var currentApp: String? = null

  private val tick = object : Runnable {
    override fun run() {
      try {
        check()
      } catch (e: Exception) {
        // 한 번 실패해도 서비스는 계속 돈다
        android.util.Log.w("UnionWatch", "check 실패", e)
      }
      handler.postDelayed(this, TICK_MS)
    }
  }

  private val screenReceiver = object : BroadcastReceiver() {
    override fun onReceive(c: Context, intent: Intent) {
      when (intent.action) {
        Intent.ACTION_SCREEN_OFF -> {
          stopTicking()
          overlay.hideAll()
        }
        Intent.ACTION_SCREEN_ON, Intent.ACTION_USER_PRESENT -> startTicking()
      }
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    overlay = Overlay(this)
    overlay.onAction = { type, goHome -> onDocAction(type, goHome) }
    overlay.onBannerRest = { onDocAction("rest", true) }
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_USER_PRESENT)
    }
    registerReceiver(screenReceiver, filter)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    startAsForeground()
    running = true
    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
    if (pm.isInteractive) startTicking()
    // 알림 버튼으로 들어온 선택 (오버레이 권한이 없을 때)
    intent?.getStringExtra(EXTRA_ACTION)?.let { type ->
      (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(ALERT_ID)
      onDocAction(type, false)
    }
    return START_STICKY
  }

  // ── 오버레이 권한이 없을 때는 알림으로 (ADR-0004 대안) ─────────

  private fun deliverDoc(doc: Overlay.Doc, label: String, minutes: Int, nightRange: String, cfg: WatchConfig) {
    if (overlay.canShow()) {
      overlay.showDoc(
        doc, label, minutes, nightRange, cfg.dailyLegalMin, cfg.dailyMaxMin - cfg.dailyLegalMin,
        cfg.bossTitle, cfg.picketMin - cfg.restMin, cfg.look,
      )
      return
    }
    when (doc) {
      Overlay.Doc.DEMAND -> notifyAlert(
        "쉬는 시간 요구!", "${cfg.bossTitle}, 엄지가 ${minutes}분째 쉬지 않고 일하고 있어요. ($label)",
        listOf("5분 쉬기" to null, "무시하기" to "ignore"),
      )
      Overlay.Doc.NIGHT -> notifyAlert(
        "엄지 퇴근 시간!", "${cfg.bossTitle}, 지금은 엄지 퇴근 시간($nightRange)이에요. 계속하면 야근 수당 1.5배가 명세서에 쌓여요.",
        listOf("엄지 퇴근시키기" to "night_off", "야근 시키기" to "night_force"),
      )
      Overlay.Doc.OVERTIME -> notifyAlert(
        "오늘 기본 시간 끝!", "${cfg.bossTitle}, 오늘 기본 ${if (cfg.dailyLegalMin >= 60) "${cfg.dailyLegalMin / 60}시간" else "${cfg.dailyLegalMin}분"}을 다 썼어요.",
        listOf("오늘은 그만" to "overtime_off", "연장하기" to "overtime_ok"),
      )
    }
  }

  /** 엄지 군단 출동. 군단 화면을 꺼 뒀으면 띠로, 오버레이 권한이 없으면 알림으로 */
  private fun deliverSwarm(count: Int, message: String, cfg: WatchConfig) {
    vibrateSwarm()
    if (overlay.canShow() && cfg.picket) {
      overlay.showSwarm(count, cfg.look, message)
      return
    }
    if (overlay.canShow()) {
      overlay.showBanner(message)
      return
    }
    notifyAlert("엄지 군단 출동! 멈춰!", message, listOf("5분 쉬기" to null))
  }

  private fun deliverBanner(message: String, withRest: Boolean = true) {
    if (overlay.canShow()) {
      overlay.showBanner(message)
      return
    }
    notifyAlert("전국엄지노동조합", message, if (withRest) listOf("5분 휴게 수락" to null) else emptyList())
  }

  /**
   * 버튼 (글자, 이벤트). 이벤트가 null이면 '휴게 수락' = 앱의 휴게실을 바로 연다.
   * (안드로이드 12부터 알림 버튼에서 서비스를 거쳐 화면을 여는 건 막혀 있어서, 휴게실은 직접 연다)
   */
  private fun notifyAlert(title: String, text: String, actions: List<Pair<String, String?>>) {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      nm.createNotificationChannel(NotificationChannel(ALERT_CHANNEL, "노조 요구서", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "협약을 어겼을 때 오는 요구서와 파업 소식"
      })
    }
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(this, ALERT_CHANNEL) else {
      @Suppress("DEPRECATION") Notification.Builder(this)
    }
    builder.setSmallIcon(applicationInfo.icon)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(Notification.BigTextStyle().bigText(text))
      .setOnlyAlertOnce(true)
      .setAutoCancel(true)
    actions.forEachIndexed { i, (label, type) ->
      val pi = if (type == null) {
        val room = Intent(Intent.ACTION_VIEW, Uri.parse("phonepatch://breakroom?notif=rest")).setPackage(packageName)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        PendingIntent.getActivity(this, 100 + i, room, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
      } else {
        val svc = Intent(this, WatcherService::class.java).putExtra(EXTRA_ACTION, type)
        PendingIntent.getService(this, 100 + i, svc, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
      }
      @Suppress("DEPRECATION")
      builder.addAction(Notification.Action.Builder(null, label, pi).build())
    }
    try {
      nm.notify(ALERT_ID, builder.build())
    } catch (_: Exception) {
      // 알림 권한이 없으면 조용히 넘어간다
    }
  }

  override fun onDestroy() {
    running = false
    stopTicking()
    overlay.hideAll()
    try {
      unregisterReceiver(screenReceiver)
    } catch (_: Exception) {
    }
    super.onDestroy()
  }

  private fun startTicking() {
    if (ticking) return
    ticking = true
    handler.post(tick)
  }

  private fun stopTicking() {
    ticking = false
    handler.removeCallbacks(tick)
  }

  private fun today(): String = SimpleDateFormat("yyyyMMdd", Locale.US).format(Date())

  private fun check() {
    val cfg = WatchPrefs.config(this)
    if (cfg == null) {
      stopSelf()
      return
    }
    if (!Sessions.hasPermission(this)) return

    val now = System.currentTimeMillis()
    val current = Sessions.compute(this, now - LOOKBACK_MS, now, cfg.apps, WatchPrefs.lastRestAt(this)).lastOrNull()?.takeIf { it.ongoing }

    if (current == null) {
      // 갈망 앱을 떠났으면 조용히 정리
      overlay.hideDoc()
      overlay.hideBanner()
      return
    }
    // 판례 패러디: 휴게 5분 안에 갈망 앱으로 돌아오면 "휴게 중 근로는 근로시간" (한 번만, 6초)
    val breakAt = WatchPrefs.lastBreakAt(this)
    if (breakAt > 0 && current.start > breakAt && current.start - breakAt < BREAK_MS && breakFlaggedFor != breakAt) {
      breakFlaggedFor = breakAt
      WatchPrefs.addEvent(this, "rest_break", current.apps.lastOrNull())
      deliverBanner("휴게 중 근로는 근로시간! (판례 2021다220062)", false)
      handler.postDelayed({ overlay.hideBanner() }, 6_000)
      return
    }
    // 휴게를 수락한 세션은 끝
    if (current.start <= WatchPrefs.lastRestAt(this)) return

    val s = current.start
    val minutes = ((now - s) / 60_000L).toInt()
    currentApp = current.apps.lastOrNull()
    val label = labelOf(currentApp)
    val cal = Calendar.getInstance()
    val minuteOfDay = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    val nightRange = "${cfg.nightStart}~${cfg.nightEnd}"

    if (overlay.cardShowing) return
    overlay.bannerLook = cfg.look

    // 야간근로 동의서: 야간에 갈망 앱을 열면 한 세션에 한 번
    if (WatchPrefs.isNight(cfg, minuteOfDay) && nightAskedFor != s) {
      nightAskedFor = s
      deliverDoc(Overlay.Doc.NIGHT, label, minutes, nightRange, cfg)
      return
    }

    // 하루 누적 (1분에 한 번만 계산)
    if (now - lastDailyCheck >= DAILY_EVERY_MS) {
      lastDailyCheck = now
      val day = today()
      val midnight = cal.clone() as Calendar
      midnight.set(Calendar.HOUR_OF_DAY, 0); midnight.set(Calendar.MINUTE, 0)
      midnight.set(Calendar.SECOND, 0); midnight.set(Calendar.MILLISECOND, 0)
      val from = midnight.timeInMillis
      val total = Sessions.compute(this, from, now, cfg.apps).sumOf { (minOf(it.end, now) - maxOf(it.start, from)).coerceAtLeast(0) } / 60_000L
      // 먼저 연장근로 동의서, 그다음(상한을 넘으면) 성명서
      if (total >= cfg.dailyLegalMin && !WatchPrefs.doneToday(this, "overtime", day)) {
        WatchPrefs.markToday(this, "overtime", day)
        deliverDoc(Overlay.Doc.OVERTIME, label, minutes, nightRange, cfg)
        return
      }
      if (total >= cfg.dailyMaxMin && !WatchPrefs.doneToday(this, "statement", day)) {
        WatchPrefs.markToday(this, "statement", day)
        WatchPrefs.addEvent(this, "statement", currentApp)
        deliverSwarm(22, "${cfg.bossTitle}, 오늘 한도 초과! 노조 성명서 발표", cfg)
        return
      }
    }

    // 1단계: 근로개선 요구서
    if (minutes >= cfg.restMin && demandShownFor != s) {
      demandShownFor = s
      deliverDoc(Overlay.Doc.DEMAND, label, minutes, nightRange, cfg)
      return
    }
    if (ignoredFor != s) return

    // 2단계: 엄지 군단 (무시할수록 더 많이)
    if (minutes >= cfg.committeeMin && committeeFor != s) {
      committeeFor = s
      strikeFor = s
      picketFor = s
      WatchPrefs.addEvent(this, "committee", currentApp)
      deliverSwarm(24, "엄지 총출동!! ${minutes}분째예요", cfg)
    } else if (minutes >= cfg.strikeMin && strikeFor != s) {
      strikeFor = s
      picketFor = s
      WatchPrefs.addEvent(this, "strike", currentApp)
      deliverSwarm(16, "엄지들이 더 몰려왔어요 · ${minutes}분째", cfg)
    } else if (minutes >= cfg.picketMin && picketFor != s) {
      picketFor = s
      WatchPrefs.addEvent(this, "picket", currentApp)
      deliverSwarm(10, "${cfg.bossTitle}, 엄지가 ${minutes}분째 못 쉬었어요!", cfg)
    }
    // 두 번째 출동부터는 위쪽 농성 띠를 걸어 둔다 ('5분 쉬기' 버튼)
    when {
      committeeFor == s -> deliverBanner("엄지 총출동 · ${minutes}분째")
      strikeFor == s -> deliverBanner("엄지 농성 중 · ${minutes}분째")
    }
  }

  private fun onDocAction(type: String, goHome: Boolean) {
    val now = System.currentTimeMillis()
    WatchPrefs.addEvent(this, type, currentApp)
    when (type) {
      // 휴게·퇴근: 이 세션은 끝
      "rest", "night_off", "overtime_off" -> WatchPrefs.setLastRestAt(this, now)
      "ignore" -> ignoredFor = demandShownFor
      // 야근 강행·연장 동의: 투쟁 단계는 그대로 이어진다. 야간에 묵살로 친다
      "night_force" -> ignoredFor = nightAskedFor
    }
    overlay.hideDoc()
    if (type == "rest") {
      overlay.hideBanner()
      overlay.hideSwarm()
      WatchPrefs.setLastBreakAt(this, now)
      // 휴게는 홈 화면이 아니라 노조 휴게실로
      val room = Intent(Intent.ACTION_VIEW, Uri.parse("phonepatch://breakroom")).apply {
        setPackage(packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK
      }
      try {
        startActivity(room)
        return
      } catch (_: Exception) {
        // 못 열면 아래에서 홈으로
      }
    }
    if (goHome) {
      // 오버레이 권한이 있으면 백그라운드에서도 홈 화면을 띄울 수 있다
      val home = Intent(Intent.ACTION_MAIN).apply {
        addCategory(Intent.CATEGORY_HOME)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK
      }
      try {
        startActivity(home)
      } catch (_: Exception) {
      }
    }
  }

  /** 다다다닥 몰려오는 발소리 */
  private fun vibrateSwarm() = vibratePattern(longArrayOf(0, 70, 50, 70, 50, 70, 50, 70, 50, 70, 160, 450))

  /** "투-쟁!" 진동 */
  private fun vibrate() = vibratePattern(longArrayOf(0, 220, 120, 520))

  private fun vibratePattern(pattern: LongArray) {
    try {
      val v = if (Build.VERSION.SDK_INT >= 31) {
        (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
      } else {
        @Suppress("DEPRECATION") getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
      }
      if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(pattern, -1))
      else @Suppress("DEPRECATION") v.vibrate(pattern, -1)
    } catch (_: Exception) {
    }
  }

  private fun labelOf(pkg: String?): String {
    if (pkg == null) return "갈망 앱"
    return try {
      packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
    } catch (_: Exception) {
      pkg
    }
  }

  private fun startAsForeground() {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val ch = NotificationChannel(CHANNEL, "엄지노조 사무실", NotificationManager.IMPORTANCE_MIN).apply {
        description = "협약을 어길 때만 노조가 움직여요"
        setShowBadge(false)
      }
      nm.createNotificationChannel(ch)
    }
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val pi = launch?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(this, CHANNEL) else {
      @Suppress("DEPRECATION") Notification.Builder(this)
    }
    val notif = builder
      .setSmallIcon(applicationInfo.icon)
      .setContentTitle("전국엄지노동조합 사무실 운영 중")
      .setContentText("협약을 지키는 동안 노조는 조용히 있어요")
      .setOngoing(true)
      .setContentIntent(pi)
      .build()
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIF_ID, notif)
    }
  }
}
