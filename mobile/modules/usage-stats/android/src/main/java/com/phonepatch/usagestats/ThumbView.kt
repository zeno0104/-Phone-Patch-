package com.phonepatch.usagestats

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View

/**
 * 엄지 노동자 그림. JS 쪽 `src/components/Thumb.tsx`(SVG)와 같은 좌표(가로 100, 세로 0~124)를 쓴다.
 * mood: calm | shout | cry | sly | hurt
 * band: 머리띠 글자 (null이면 머리띠 없음), sign: 피켓 글자 (null이면 피켓 없음)
 */
class ThumbView(
  context: Context,
  var mood: String = "calm",
  var band: String? = "단결",
  var sign: String? = null,
  private val font: Typeface? = null,
) : View(context) {
  private val skin = Color.parseColor("#F3C39F")
  private val skinDark = Color.parseColor("#D89A72")
  private val nail = Color.parseColor("#FFE7D6")
  private val ink = Color.parseColor("#2A1D18")
  private val red = Color.parseColor("#D7261E")

  private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
  private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
    color = ink
  }
  private val text = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    textAlign = Paint.Align.CENTER
    typeface = font ?: Typeface.DEFAULT_BOLD
  }

  override fun onDraw(canvas: Canvas) {
    // 그림 상자: 가로 100, 세로 124 (피켓이 위로 튀어나옴)
    val s = minOf(width / 100f, height / 124f)
    canvas.save()
    canvas.translate((width - 100 * s) / 2, (height - 124 * s) / 2)
    canvas.scale(s, s)

    sign?.let { drawSign(canvas, it) }

    // 그림자
    fill.color = Color.argb(38, 42, 29, 24)
    canvas.drawOval(RectF(24f, 112f, 76f, 120f), fill)
    // 몸 (둥근 막대)
    fill.color = skin
    canvas.drawRoundRect(RectF(22f, 22f, 78f, 116f), 28f, 28f, fill)
    // 마디 주름
    stroke.color = skinDark
    stroke.strokeWidth = 2.5f
    canvas.drawPath(Path().apply { moveTo(26f, 104f); quadTo(50f, 114f, 74f, 104f) }, stroke)
    // 손톱
    fill.color = nail
    canvas.drawRoundRect(RectF(30f, 26f, 70f, 48f), 11f, 11f, fill)
    stroke.strokeWidth = 1.5f
    canvas.drawRoundRect(RectF(30f, 26f, 70f, 48f), 11f, 11f, stroke)
    // 머리띠
    band?.let {
      fill.color = red
      canvas.drawRoundRect(RectF(22f, 44f, 78f, 55f), 3f, 3f, fill)
      text.color = Color.WHITE
      text.textSize = 9f
      canvas.drawText(it, 50f, 53f, text)
    }
    stroke.color = ink
    drawFace(canvas)
    canvas.restore()
  }

  private fun drawSign(c: Canvas, word: String) {
    fill.color = Color.parseColor("#8A5A3A")
    c.drawRect(66f, 6f, 70f, 76f, fill)
    fill.color = Color.WHITE
    c.drawRoundRect(RectF(52f, 0f, 98f, 28f), 2f, 2f, fill)
    stroke.color = ink
    stroke.strokeWidth = 2f
    c.drawRoundRect(RectF(52f, 0f, 98f, 28f), 2f, 2f, stroke)
    text.color = red
    text.textSize = if (word.length > 4) 8.5f else 10f
    c.drawText(word, 75f, 18f, text)
  }

  private fun drawFace(c: Canvas) {
    stroke.strokeWidth = 3f
    fill.color = ink
    when (mood) {
      "shout" -> {
        c.drawCircle(42f, 66f, 3.5f, fill)
        c.drawCircle(58f, 66f, 3.5f, fill)
        c.drawLine(36f, 58f, 46f, 62f, stroke)
        c.drawLine(64f, 58f, 54f, 62f, stroke)
        c.drawOval(RectF(44f, 73f, 56f, 87f), fill)
      }
      "cry" -> {
        c.drawPath(Path().apply { moveTo(38f, 66f); quadTo(42f, 62f, 46f, 66f) }, stroke)
        c.drawPath(Path().apply { moveTo(54f, 66f); quadTo(58f, 62f, 62f, 66f) }, stroke)
        stroke.color = Color.parseColor("#5AB8FF")
        c.drawPath(Path().apply { moveTo(40f, 70f); quadTo(38f, 78f, 41f, 82f) }, stroke)
        c.drawPath(Path().apply { moveTo(60f, 70f); quadTo(62f, 78f, 59f, 82f) }, stroke)
        stroke.color = ink
        c.drawPath(Path().apply { moveTo(44f, 80f); quadTo(50f, 85f, 56f, 80f) }, stroke)
      }
      "sly" -> {
        c.drawLine(37f, 66f, 46f, 66f, stroke)
        c.drawLine(54f, 66f, 63f, 66f, stroke)
        c.drawPath(Path().apply { moveTo(42f, 80f); quadTo(50f, 83f, 56f, 77f) }, stroke)
      }
      "hurt" -> {
        stroke.strokeWidth = 2.5f
        c.drawLine(38f, 64f, 45f, 68f, stroke); c.drawLine(38f, 68f, 45f, 64f, stroke)
        c.drawLine(55f, 64f, 62f, 68f, stroke); c.drawLine(55f, 68f, 62f, 64f, stroke)
        stroke.strokeWidth = 3f
        c.drawPath(Path().apply { moveTo(44f, 82f); quadTo(50f, 78f, 56f, 82f) }, stroke)
      }
      else -> { // calm
        c.drawCircle(42f, 66f, 3.5f, fill)
        c.drawCircle(58f, 66f, 3.5f, fill)
        c.drawPath(Path().apply { moveTo(44f, 79f); quadTo(50f, 83f, 56f, 79f) }, stroke)
      }
    }
  }
}
