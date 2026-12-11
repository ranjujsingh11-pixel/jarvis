package com.mylife.ai.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object MyLifeColors {
    val DeepNavy = Color(0xFF050B18)
    val DarkBlue = Color(0xFF0B1530)
    val ElectricBlue = Color(0xFF1677FF)
    val NeonCyan = Color(0xFF00D9FF)
    val White = Color(0xFFFFFFFF)
    val SecondaryText = Color(0xFF9BAAC4)
    val HairlineBorder = Color(0xFF1B2B4B)
}

private val DarkScheme = darkColorScheme(
    primary = MyLifeColors.ElectricBlue,
    secondary = MyLifeColors.NeonCyan,
    background = MyLifeColors.DeepNavy,
    surface = MyLifeColors.DarkBlue,
    onPrimary = MyLifeColors.White,
    onBackground = MyLifeColors.White,
    onSurface = MyLifeColors.White,
    onSurfaceVariant = MyLifeColors.SecondaryText
)

private val LightScheme = lightColorScheme(
    primary = MyLifeColors.ElectricBlue,
    secondary = MyLifeColors.NeonCyan,
    background = Color(0xFFF8FAFC),
    surface = MyLifeColors.White,
    onPrimary = MyLifeColors.White,
    onBackground = Color(0xFF0F172A),
    onSurface = Color(0xFF0F172A),
    onSurfaceVariant = Color(0xFF475569)
)

@Composable
fun MyLifeTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkScheme else LightScheme,
        content = content
    )
}
