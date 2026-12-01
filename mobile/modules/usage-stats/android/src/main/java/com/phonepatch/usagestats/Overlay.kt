package com.phonepatch.usagestats

import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.animation.AccelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * 엄지노조 오버레이 세 가지.
 * 1) 서류 카드 (쉬자 요청·퇴근 시간·기본 시간 끝): 버튼 두 개 중 하나를 누르면 끝
 * 2) 엄지 군단: 화면 양옆과 아래에서 엄지들이 우르르 몰려와 "멈춰!"를 외치고 5초 뒤 흩어짐.
 *    터치가 그대로 통과된다 (FLAG_NOT_TOUCHABLE + 불투명도 0.8)
 * 3) 농성 띠: 화면 위쪽 띠. 띠 바깥은 터치가 통과됨
 * 어느 것도 폰 사용을 막지 않는다 (원칙 2).
 */
class Overlay(private val ctx: Context) {
  enum class Doc { DEMAND, NIGHT, OVERTIME }

  /** 카드 버튼 결과: (이벤트 타입, 홈으로 보낼지) */
  var onAction: ((type: String, goHome: Boolean) -> Unit)? = null

  private val wm = ctx.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private var card: View? = null
  private var swarm: View? = null
  private val handler = Handler(Looper.getMainLooper())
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

  fun showDoc(doc: Doc, appLabel: String, minutes: Int, nightRange: String, legalMin: Int, extraMin: Int, boss: String, nextMin: Int, look: Look) {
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
    val legal = if (legalMin >= 60) "${legalMin / 60}시간${if (legalMin % 60 > 0) " ${legalMin % 60}분" else ""}" else "${legalMin}분"
    when (doc) {
      Doc.DEMAND -> {
        title = "쉬는 시간 요구!"
        sub = "$boss, 엄지가 ${minutes}분째 쉬지 않고 일하고 있어요."
        rows = listOf("앱" to "$appLabel 연속 ${minutes}분", "요구" to "5분만 쉬어 주세요", "무시하면" to "${nextMin}분 뒤 엄지들이 몰려와요")
        yes = "5분 쉬기" to "rest"
        no = "무시하기" to "ignore"
        mood = "shout"
      }
      Doc.NIGHT -> {
        title = "엄지 퇴근 시간!"
        sub = "$boss, 지금은 엄지 퇴근 시간($nightRange)이에요."
        rows = listOf("앱" to appLabel, "계속하면" to "야근 수당 1.5배가 명세서에 쌓여요", "무시하면" to "엄지들이 몰려올 수 있어요")
        yes = "엄지 퇴근시키기" to "night_off"
        no = "야근 시키기" to "night_force"
        mood = "calm"
      }
      Doc.OVERTIME -> {
        title = "오늘 기본 시간 끝!"
        sub = "$boss, 오늘 기본 ${legal}을 다 썼어요."
        rows = listOf("연장 가능" to "+${extraMin}분까지", "넘으면" to "엄지 군단 출동 + 성명서")
        yes = "오늘은 그만" to "overtime_off"
        no = "연장하기" to "overtime_ok"
        mood = "calm"
      }
    }

    val head = LinearLayout(ctx).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    head.addView(ThumbView(ctx, mood, "위원장", null, bhs, look), LinearLayout.LayoutParams(dpi(64f), dpi(78f)))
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

  // ── 2) 엄지 군단 ─────────────────────────────

  /**
   * count명이 양옆·아래에서 몰려와 들썩들썩 "멈춰!" → 4.6초 뒤 아래로 흩어진다.
   * 뒷줄은 작고 위에, 앞줄은 크고 아래에 서서 군중처럼 보인다.
   * JS src/components/Swarm.tsx와 같은 배치 계산.
   */
  fun showSwarm(count: Int, look: Look, message: String) {
    if (!canShow() || swarm != null) return
    val dm = ctx.resources.displayMetrics
    val w = dm.widthPixels.toFloat()
    val h = dm.heightPixels.toFloat()
    val root = FrameLayout(ctx)
    val p = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, overlayType(),
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    ).apply {
      // 안드로이드 12+: 터치를 통과시키는 오버레이는 불투명도 0.8 이하여야 아래 앱이 터치를 받는다
      alpha = 0.8f
    }
    if (!add(root, p)) return
    swarm = root

    val perRow = 4
    val rows = (count + perRow - 1) / perRow
    val signs = listOf(look.signText ?: "멈춰!", "휴게 보장", "엄지도 사람", "쉬고 싶다")
    for (i in 0 until count) {
      val row = i / perRow
      val col = i % perRow
      val depth = if (rows == 1) 1f else row.toFloat() / (rows - 1)
      val size = w * (0.17f + depth * 0.09f)
      val tall = size * 1.24f
      val x = ((col + 0.5f) / perRow) * w - size / 2 + (rand(i, 1) - 0.5f) * size * 0.6f + (if (row % 2 == 1) size * 0.3f else 0f)
      val y = h * (0.38f + depth * 0.4f) - tall + (rand(i, 2) - 0.5f) * dp(20f)
      val side = i % 3
      val sign = if (i % 4 == 1) signs[(i / 4) % signs.size] else null
      val thumb = ThumbView(ctx, if (i % 3 == 0 || sign != null) "shout" else "calm", "단결", sign, bhs, look)
      root.addView(thumb, FrameLayout.LayoutParams(size.toInt(), tall.toInt()))
      thumb.translationX = when (side) {
        0 -> -size * 1.5f
        1 -> w + size * 0.5f
        else -> x
      }
      thumb.translationY = if (side == 2) h + size else y + (rand(i, 3) - 0.5f) * dp(80f)
      val delay = (rand(i, 4) * 550).toLong()
      thumb.animate().translationX(x).translationY(y).setStartDelay(delay).setDuration(650)
        .setInterpolator(DecelerateInterpolator(1.6f))
        .withEndAction { hop(thumb, y, size * 0.12f, i % 2 == 0) }.start()

      if (i % 3 == 0) {
        val bubble = text("멈춰!", 15f, red, display = true).apply {
          setPadding(dpi(8f), dpi(2f), dpi(8f), dpi(2f))
          background = GradientDrawable().apply {
            setColor(Color.WHITE)
            setStroke(dpi(2f), ink)
            cornerRadius = dp(14f)
          }
          scaleX = 0f
          scaleY = 0f
        }
        root.addView(bubble, FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT))
        bubble.translationX = x + size * 0.2f
        bubble.translationY = y - dp(26f)
        bubble.animate().scaleX(1f).scaleY(1f).setStartDelay(delay + 700).setDuration(320)
          .setInterpolator(OvershootInterpolator(3f)).start()
      }
    }

    // 가운데 큰 글씨 + 한 줄 설명
    val center = LinearLayout(ctx).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
    }
    center.addView(text("멈춰!!", 84f, red, display = true).apply {
      setShadowLayer(dp(8f), 0f, 0f, Color.WHITE)
      gravity = Gravity.CENTER
    })
    center.addView(text(message, 15f, Color.WHITE).apply {
      setTypeface(typeface, Typeface.BOLD)
      gravity = Gravity.CENTER
      setPadding(dpi(14f), dpi(7f), dpi(14f), dpi(7f))
      background = GradientDrawable().apply {
        setColor(Color.argb(220, 28, 23, 22))
        cornerRadius = dp(16f)
      }
    })
    root.addView(center, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT).apply {
      topMargin = (h * 0.14f).toInt()
    })
    center.alpha = 0f
    center.scaleX = 2.4f
    center.scaleY = 2.4f
    center.animate().alpha(1f).scaleX(1f).scaleY(1f).setStartDelay(800).setDuration(420)
      .setInterpolator(OvershootInterpolator(2.5f)).withEndAction { shake(center, 6) }.start()

    // 4.6초 뒤 아래로 흩어지기
    handler.postDelayed({
      if (swarm !== root) return@postDelayed
      center.animate().alpha(0f).setStartDelay(0).setDuration(250).start()
      for (k in 0 until root.childCount) {
        val v = root.getChildAt(k)
        if (v === center) continue
        v.animate().cancel()
        v.animate().translationY(h + dp(200f)).setStartDelay((k * 15).toLong()).setDuration(520)
          .setInterpolator(AccelerateInterpolator(1.4f)).start()
      }
      handler.postDelayed({ if (swarm === root) hideSwarm() }, 800)
    }, 4_600)
  }

  /** 제자리 들썩들썩 (군단이 떠 있는 동안 계속) */
  private fun hop(v: View, baseY: Float, jump: Float, left: Boolean) {
    if (swarm == null) return
    v.animate().translationY(baseY - jump).rotation(if (left) -7f else 7f).setStartDelay(0).setDuration(170)
      .setInterpolator(DecelerateInterpolator()).withEndAction {
        v.animate().translationY(baseY).rotation(if (left) 7f else -7f).setDuration(170)
          .setInterpolator(AccelerateInterpolator()).withEndAction { hop(v, baseY, jump, !left) }.start()
      }.start()
  }

  private fun shake(v: View, times: Int) {
    if (times <= 0 || swarm == null) {
      v.translationX = 0f
      return
    }
    v.animate().translationX(if (times % 2 == 0) dp(5f) else -dp(5f)).setStartDelay(0).setDuration(60)
      .withEndAction { shake(v, times - 1) }.start()
  }

  /** 같은 배치가 매번 나오게 하는 간단한 난수 */
  private fun rand(i: Int, k: Int): Float {
    val v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return (v - Math.floor(v)).toFloat()
  }

  fun hideSwarm() {
    remove(swarm)
    swarm = null
  }

  // ── 3) 농성 띠 ─────────────────────────────

  var onBannerRest: (() -> Unit)? = null
  /** 띠의 엄지가 입을 옷 */
  var bannerLook: Look = Look()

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
    bar.addView(ThumbView(ctx, "shout", "농성", null, bhs, bannerLook), LinearLayout.LayoutParams(dpi(34f), dpi(42f)))
    val t = text(message, 17f, Color.WHITE, display = true).apply { setPadding(dpi(10f), 0, dpi(8f), 0) }
    bar.addView(t, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    bar.addView(TextView(ctx).apply {
      text = "5분 쉬기"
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
    hideSwarm()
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
