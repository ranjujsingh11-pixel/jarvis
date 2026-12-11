package com.mylife.ai.ui.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.ui.theme.MyLifeColors

enum class OrbState {
    IDLE, LISTENING, PROCESSING, SPEAKING, ERROR
}

@Composable
fun AiOrbView(
    state: OrbState,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "orb")
    val pulse by transition.animateFloat(
        initialValue = 0.94f,
        targetValue = 1.06f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = if (state == OrbState.IDLE) 2400 else 800),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulse"
    )
    val rotation by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(
                durationMillis = if (state == OrbState.PROCESSING) 1800 else 9000,
                easing = LinearEasing
            )
        ),
        label = "rotation"
    )

    val coreColors = when (state) {
        OrbState.IDLE -> listOf(MyLifeColors.ElectricBlue, MyLifeColors.DarkBlue)
        OrbState.LISTENING -> listOf(MyLifeColors.NeonCyan, MyLifeColors.ElectricBlue)
        OrbState.PROCESSING -> listOf(Color(0xFF38BDF8), Color(0xFF1E3A8A))
        OrbState.SPEAKING -> listOf(MyLifeColors.NeonCyan, Color(0xFF2563EB))
        OrbState.ERROR -> listOf(Color(0xFFEF4444), Color(0xFF7F1D1D))
    }

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = modifier
    ) {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .size(164.dp)
                .clip(CircleShape)
                .clickable(onClick = onClick)
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                val r = size.minDimension / 2f
                drawArc(
                    color = MyLifeColors.NeonCyan.copy(alpha = 0.65f),
                    startAngle = rotation,
                    sweepAngle = 220f,
                    useCenter = false,
                    style = Stroke(width = 4f, cap = StrokeCap.Round)
                )
                drawCircle(
                    brush = Brush.radialGradient(coreColors),
                    radius = r * 0.62f * pulse
                )
            }
        }
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = when (state) {
                OrbState.IDLE -> "Standby · Tap to speak"
                OrbState.LISTENING -> "Listening"
                OrbState.PROCESSING -> "Processing"
                OrbState.SPEAKING -> "Speaking"
                OrbState.ERROR -> "Error"
            },
            fontSize = 12.sp,
            color = MyLifeColors.SecondaryText
        )
    }
}
