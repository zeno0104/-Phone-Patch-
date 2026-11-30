package com.phonepatch.usagestats

import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.animation.LinearInterpolator
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * 엄지노조 오버레이 세 가지.
 * 1) 서류 카드 (요구서·야간근로 동의서·연장근로 동의서): 버튼 두 개 중 하나를 누르면 끝
 * 2) 피켓 시위: 화면 아래를 엄지들이 행진. 터치가 그대로 통과되고 15초 뒤 사라짐
 * 3) 총파업 띠: 화면 위쪽 띠. 띠 바깥은 터치가 통과됨
 * 어느 것도 폰 사용을 막지 않는다 (원칙 2).
 */
class Overlay(private val ctx: Context) {
  enum class Doc { DEMAND, NIGHT, OVERTIME }

  /** 카드 버튼 결과: (이벤트 타입, 홈으로 보낼지) */
  var onAction: ((type: String, goHome: Boolean) -> Unit)? = null

  private val wm = ctx.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private var card: View? = null
  private var picket: View? = null
  private var banner: View? = null
  private var bannerText: TextView? = null

  val cardShowing get() = card != null
  val bannerShowing get() = banner != null

  private val bhs: Typeface? = try {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.resources.getFont(R.font.bhs) else null
  } catch (_: Exception) {
    null
  }

  private val red = Color.parseColor("#D7261E")
  private val ink = Color.parseColor("#1C1716")
  private val muted = Color.parseColor("#6D5F5B")

  private fun dp(v: Float) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, ctx.resources.displayMetrics)
  private fun dpi(v: Float) = dp(v).toInt()

  fun canShow() = Settings.canDrawOverlays(ctx)

  private fun overlayType() = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
  } else {
    @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
  }

  private fun add(v: View, p: WindowManager.LayoutParams): Boolean = try {
    wm.addView(v, p)
    true
  } catch (_: Exception) {
    false
  }

  private fun remove(v: View?) {
    if (v == null) return
    try {
      wm.removeView(v)
    } catch (_: Exception) {
    }
  }

  // ── 1) 서류 카드 ─────────────────────────────

  fun showDoc(doc: Doc, appLabel: String, minutes: Int, nightRange: String, legalMin: Int, extraMin: Int) {
    if (!canShow() || card != null) return

    val dim = FrameLayout(ctx).apply {
      setBackgroundColor(Color.argb(150, 20, 12, 10))
      setOnTouchListener { _, e -> e.action == MotionEvent.ACTION_DOWN }
    }
    val box = LinearLayout(ctx).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dpi(20f), dpi(16f), dpi(20f), dpi(18f))
      background = GradientDrawable().apply {
        setColor(Color.WHITE)
        cornerRadius = dp(20f)
      }
    }

    val title: String
    val sub: String
    val rows: List<Pair<String, String>>
    val yes: Pair<String, String> // (버튼 글자, 이벤트)
    val no: Pair<String, String>
    val mood: String
    when (doc) {
      Doc.DEMAND -> {
        title = "근로개선 요구서"
        sub = "사장님, 엄지가 ${minutes}분째 쉬지 않고 일하고 있습니다."
        rows = listOf("근거" to "엄지근로기준법 제2조 (휴게)", "요구" to "5분 휴게 보장", "현장" to "$appLabel 연속 ${minutes}분")
        yes = "5분 휴게 수락" to "rest"
        no = "묵살하기" to "ignore"
        mood = "shout"
      }
      Doc.NIGHT -> {
        title = "야간근로 동의서"
        sub = "사장님, 지금은 야간근로 시간($nightRange)입니다."
        rows = listOf("근거" to "엄지근로기준법 제3조 (야간근로)", "수당" to "1.5배 (명세서에 체불 기록)", "현장" to appLabel)
        yes = "엄지 퇴근시키기" to "night_off"
        no = "야근 강행" to "night_force"
        mood = "calm"
      }
      Doc.OVERTIME -> {
        title = "연장근로 동의서"
        sub = "오늘 법정근로 ${if (legalMin >= 60) "${legalMin / 60}시간" else "${legalMin}분"}을 모두 채웠습니다."
        rows = listOf("근거" to "엄지근로기준법 제1조 (법정근로)", "연장 한도" to "+${extraMin}분까지", "넘으면" to "불법 연장근로, 노조 성명서 발표")
        yes = "오늘은 퇴근" to "overtime_off"
        no = "연장근로 동의" to "overtime_ok"
        mood = "calm"
      }
    }

    val head = LinearLayout(ctx).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    head.addView(ThumbView(ctx, mood, "위원장", null, bhs), LinearLayout.LayoutParams(dpi(64f), dpi(78f)))
    val headText = LinearLayout(ctx).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dpi(12f), 0, 0, 0)
    }
    headText.addView(text("전국엄지노동조합 위원장 김엄지", 12f, muted))
    headText.addView(text(title, 26f, red, display = true))
    head.addView(headText, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    box.addView(head)
    box.addView(text(sub, 15f, ink).apply { setPadding(0, dpi(8f), 0, dpi(10f)) })

    val table = LinearLayout(ctx).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dpi(14f), dpi(10f), dpi(14f), dpi(10f))
      background = GradientDrawable().apply {
        setColor(Color.parseColor("#FBF7F6"))
        setStroke(dpi(1f), Color.parseColor("#E8DFDC"))
        cornerRadius = dp(8f)
      }
    }
    rows.forEach { (k, v) -> table.addView(row(k, v)) }
    box.addView(table)

    box.addView(button(yes.first, true) { onAction?.invoke(yes.second, true) },
      LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dpi(54f)).apply { topMargin = dpi(14f) })
    box.addView(button(no.first, false) { onAction?.invoke(no.second, false) },
      LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dpi(48f)).apply { topMargin = dpi(8f) })

    dim.addView(box, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT).apply {
      gravity = Gravity.BOTTOM
      setMargins(dpi(12f), 0, dpi(12f), dpi(28f))
    })

    val p = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, overlayType(),
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    )
    if (!add(dim, p)) return
    card = dim
    // 서류가 아래에서 쾅 하고 올라온다
    box.translationY = dp(360f)
    box.animate().translationY(0f).setDuration(420).setInterpolator(OvershootInterpolator(1.3f)).start()
  }

  fun hideDoc() {
    remove(card)
    card = null
  }

  // ── 2) 피켓 시위 ─────────────────────────────

  fun showPicket() {
    if (!canShow() || picket != null) return
    val signs = listOf("휴게 보장", "엄지 존중", "투쟁!", "스크롤 OUT", "쉬고 싶다", "단결 투쟁")
    val screenW = ctx.resources.displayMetrics.widthPixels
    val one = dpi(70f)
    val row = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
    val thumbs = signs.mapIndexed { i, s -> ThumbView(ctx, if (i % 2 == 0) "shout" else "calm", "단결", s, bhs) }
    thumbs.forEach { row.addView(it, LinearLayout.LayoutParams(one, dpi(86f))) }

    val frame = FrameLayout(ctx)
    frame.addView(row, FrameLayout.LayoutParams(one * signs.size, dpi(86f)))
    val p = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT, dpi(96f), overlayType(),
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    ).apply {
      gravity = Gravity.BOTTOM
      y = dpi(70f)
      // 안드로이드 12+: 터치를 통과시키는 오버레이는 불투명도 0.8 이하여야 아래 앱이 터치를 받는다
      alpha = 0.8f
    }
    if (!add(frame, p)) return
    picket = frame

    // 왼쪽 밖에서 오른쪽 밖으로 15초 동안 행진, 한 명씩 들썩들썩
    row.translationX = -(one * signs.size).toFloat()
    row.animate().translationX(screenW.toFloat()).setDuration(15_000).setInterpolator(LinearInterpolator())
      .withEndAction { hidePicket() }.start()
    thumbs.forEachIndexed { i, t -> bob(t, i * 120L) }
  }

  private fun bob(v: View, delay: Long) {
    v.animate().translationY(-dp(6f)).setStartDelay(delay).setDuration(260).withEndAction {
      v.animate().translationY(0f).setStartDelay(0).setDuration(260).withEndAction {
        if (picket != null) bob(v, 0)
      }.start()
    }.start()
  }

  fun hidePicket() {
    remove(picket)
    picket = null
  }

  // ── 3) 총파업 띠 ─────────────────────────────

  var onBannerRest: (() -> Unit)? = null

  fun showBanner(message: String) {
    if (!canShow()) return
    if (banner != null) {
      bannerText?.text = message
      return
    }
    val bar = LinearLayout(ctx).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dpi(14f), dpi(8f), dpi(10f), dpi(8f))
      setBackgroundColor(red)
    }
    bar.addView(ThumbView(ctx, "shout", "파업", null, bhs), LinearLayout.LayoutParams(dpi(34f), dpi(42f)))
    val t = text(message, 17f, Color.WHITE, display = true).apply { setPadding(dpi(10f), 0, dpi(8f), 0) }
    bar.addView(t, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    bar.addView(TextView(ctx).apply {
      text = "휴게 수락"
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
      setTypeface(typeface, Typeface.BOLD)
      setTextColor(red)
      setPadding(dpi(12f), dpi(8f), dpi(12f), dpi(8f))
      background = GradientDrawable().apply {
        setColor(Color.WHITE)
        cornerRadius = dp(14f)
      }
      setOnClickListener { onBannerRest?.invoke() }
    })

    val p = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
      // 띠 바깥 터치는 아래 앱으로 그대로 간다
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
      PixelFormat.TRANSLUCENT,
    ).apply { gravity = Gravity.TOP }
    if (!add(bar, p)) return
    banner = bar
    bannerText = t
    bar.translationY = -dp(80f)
    bar.animate().translationY(0f).setDuration(380).setInterpolator(OvershootInterpolator(2f)).start()
  }

  fun hideBanner() {
    remove(banner)
    banner = null
    bannerText = null
  }

  fun hideAll() {
    hideDoc()
    hidePicket()
    hideBanner()
  }

  // ── 공통 ────────────────────────────────

  private fun text(s: String, sizeSp: Float, color: Int, display: Boolean = false) = TextView(ctx).apply {
    text = s
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
    setTextColor(color)
    if (display && bhs != null) typeface = bhs
  }

  private fun row(label: String, value: String) = LinearLayout(ctx).apply {
    orientation = LinearLayout.HORIZONTAL
    setPadding(0, dpi(3f), 0, dpi(3f))
    addView(text(label, 14f, muted), LinearLayout.LayoutParams(dpi(70f), LinearLayout.LayoutParams.WRAP_CONTENT))
    addView(text(value, 14f, ink).apply { setTypeface(typeface, Typeface.BOLD) },
      LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
  }

  private fun button(label: String, primary: Boolean, onClick: () -> Unit) = TextView(ctx).apply {
    text = label
    gravity = Gravity.CENTER
    setTextSize(TypedValue.COMPLEX_UNIT_SP, if (primary) 17f else 15f)
    setTypeface(typeface, Typeface.BOLD)
    setTextColor(if (primary) Color.WHITE else muted)
    background = GradientDrawable().apply {
      setColor(if (primary) red else Color.parseColor("#F3EEEC"))
      cornerRadius = dp(12f)
    }
    isClickable = true
    setOnTouchListener { v, e ->
      when (e.action) {
        MotionEvent.ACTION_DOWN -> v.animate().scaleX(0.96f).scaleY(0.92f).setDuration(80).start()
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL ->
          v.animate().scaleX(1f).scaleY(1f).setDuration(260).setInterpolator(OvershootInterpolator(3f)).start()
      }
      false
    }
    setOnClickListener { onClick() }
  }
}
