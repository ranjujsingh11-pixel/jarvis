package com.mylife.ai.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

object MyLifeColors {
    val DeepNavy = Color(0xFF0E1722)
    val DarkBlue = Color(0xFF16202C)
    val LightBg = Color(0xFFEEF2F7)
    val ElectricBlue = Color(0xFF1677FF)
    val NeonCyan = Color(0xFF4DE6C8)
    val NeonRose = Color(0xFFF43F7B)
    val White = Color(0xFFFFFFFF)
    val SecondaryText = Color(0xFF9BAAC4)
    val HairlineBorder = Color(0xFF233245)
    val LightBorder = Color(0xFFDCE5F2)

    // iOS Frosted Glass + Studio Dark Slate Hybrid Tokens
    val GlassSurfaceDark = Color(0xD11D2938)
    val GlassSurfaceLight = Color(0xCCFFFFFF)
    val GlassSubCardDark = Color(0xA6111924)
    val GlassSubCardLight = Color(0x99F8FAFC)
    val GlassBorderDark = Color(0x1EFFFFFF)
    val GlassBorderLight = Color(0xD9FFFFFF)
    val GlassSheenDark = Color(0x14FFFFFF)
    val GlassSheenLight = Color(0x70FFFFFF)
    val GlassDockDark = Color(0xDB16202C)
    val GlassDockLight = Color(0xE0FFFFFF)
    val TonalPillDark = Color(0x364DE6C8)
    val TonalPillLight = Color(0x221677FF)
}

fun accentPalettePair(palette: String): Pair<Color, Color> = when (palette) {
    "cyan-blue" -> Color(0xFF1677FF) to Color(0xFF00D9FF)
    "emerald-mint" -> Color(0xFF10B981) to Color(0xFF34D399)
    "lavender-indigo" -> Color(0xFF8B5CF6) to Color(0xFFC4B5FD)
    "amber-coral" -> Color(0xFFF59E0B) to Color(0xFFFB7185)
    else -> Color(0xFF4DE6C8) to Color(0xFFF43F7B)
}

val LocalIsDarkTheme = compositionLocalOf { true }
val LocalAccentPalette = compositionLocalOf { "neon-duo" }

@Composable
fun MyLifeTheme(
    darkTheme: Boolean = true,
    accentPalette: String = "neon-duo",
    content: @Composable () -> Unit
) {
    val (primary, secondary) = accentPalettePair(accentPalette)
    val darkScheme = darkColorScheme(
        primary = primary,
        secondary = secondary,
        background = MyLifeColors.DeepNavy,
        surface = MyLifeColors.DarkBlue,
        surfaceVariant = Color(0xFF1D2938),
        outline = MyLifeColors.GlassBorderDark,
        outlineVariant = MyLifeColors.HairlineBorder,
        onPrimary = Color(0xFF0F172A),
        onBackground = MyLifeColors.White,
        onSurface = MyLifeColors.White,
        onSurfaceVariant = MyLifeColors.SecondaryText
    )

    val lightScheme = lightColorScheme(
        primary = primary,
        secondary = secondary,
        background = MyLifeColors.LightBg,
        surface = MyLifeColors.White,
        surfaceVariant = Color(0xFFE2E8F0),
        outline = Color(0xFFCBD5E1),
        outlineVariant = MyLifeColors.LightBorder,
        onPrimary = MyLifeColors.White,
        onBackground = Color(0xFF0F172A),
        onSurface = Color(0xFF0F172A),
        onSurfaceVariant = Color(0xFF475569)
    )

    CompositionLocalProvider(
        LocalIsDarkTheme provides darkTheme,
        LocalAccentPalette provides accentPalette
    ) {
        MaterialTheme(
            colorScheme = if (darkTheme) darkScheme else lightScheme,
            content = content
        )
    }
}
