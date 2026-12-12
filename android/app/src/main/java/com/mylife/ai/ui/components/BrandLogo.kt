package com.mylife.ai.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.mylife.ai.ui.theme.accentPalettePair

@Composable
fun BrandLogo(
    size: Dp = 36.dp,
    design: String = "orbit",
    palette: String = "neon-duo",
    modifier: Modifier = Modifier
) {
    val (primary, secondary) = accentPalettePair(palette)

    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val corner = w * 0.28f

        drawRoundRect(
            color = Color(0xFF182332),
            cornerRadius = CornerRadius(corner, corner)
        )

        when (design) {
            "prism" -> {
                drawArc(
                    color = secondary,
                    startAngle = 180f,
                    sweepAngle = 165f,
                    useCenter = false,
                    topLeft = Offset(w * 0.30f, h * 0.30f),
                    size = Size(w * 0.48f, h * 0.48f),
                    style = Stroke(width = w * 0.08f, cap = StrokeCap.Round)
                )
                val checkPath = Path().apply {
                    moveTo(w * 0.28f, h * 0.52f)
                    lineTo(w * 0.44f, h * 0.67f)
                    lineTo(w * 0.72f, h * 0.38f)
                }
                drawPath(
                    path = checkPath,
                    color = primary,
                    style = Stroke(width = w * 0.08f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                )
            }
            "pulse" -> {
                val pulsePath = Path().apply {
                    moveTo(w * 0.18f, h * 0.53f)
                    lineTo(w * 0.33f, h * 0.53f)
                    lineTo(w * 0.42f, h * 0.30f)
                    lineTo(w * 0.57f, h * 0.70f)
                    lineTo(w * 0.67f, h * 0.45f)
                    lineTo(w * 0.82f, h * 0.45f)
                }
                drawPath(
                    path = pulsePath,
                    color = primary,
                    style = Stroke(width = w * 0.075f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                )
            }
            "shield" -> {
                val shieldPath = Path().apply {
                    moveTo(w * 0.50f, h * 0.22f)
                    lineTo(w * 0.74f, h * 0.32f)
                    lineTo(w * 0.74f, h * 0.52f)
                    lineTo(w * 0.50f, h * 0.79f)
                    lineTo(w * 0.26f, h * 0.52f)
                    lineTo(w * 0.26f, h * 0.32f)
                    close()
                }
                drawPath(
                    path = shieldPath,
                    color = primary,
                    style = Stroke(width = w * 0.07f, join = StrokeJoin.Round)
                )
                drawCircle(
                    color = secondary,
                    radius = w * 0.09f,
                    center = center
                )
            }
            "spark" -> {
                val starPath = Path().apply {
                    moveTo(w * 0.50f, h * 0.20f)
                    lineTo(w * 0.58f, h * 0.42f)
                    lineTo(w * 0.80f, h * 0.50f)
                    lineTo(w * 0.58f, h * 0.58f)
                    lineTo(w * 0.50f, h * 0.80f)
                    lineTo(w * 0.42f, h * 0.58f)
                    lineTo(w * 0.20f, h * 0.50f)
                    lineTo(w * 0.42f, h * 0.42f)
                    close()
                }
                drawPath(
                    path = starPath,
                    color = primary,
                    style = Stroke(width = w * 0.065f, join = StrokeJoin.Round)
                )
                drawCircle(
                    color = secondary,
                    radius = w * 0.07f,
                    center = center
                )
            }
            else -> {
                drawCircle(
                    color = primary,
                    radius = w * 0.24f,
                    center = center,
                    style = Stroke(width = w * 0.075f)
                )
                drawCircle(
                    color = secondary,
                    radius = w * 0.085f,
                    center = center
                )
                drawCircle(
                    color = Color.White,
                    radius = w * 0.06f,
                    center = Offset(w * 0.71f, h * 0.29f)
                )
            }
        }
    }
}
