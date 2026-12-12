package com.mylife.ai.ui.screens

import android.accounts.AccountManager
import android.app.Activity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.PersonOutline
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.ui.components.BrandLogo
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.theme.LocalIsDarkTheme
import com.mylife.ai.ui.theme.MyLifeColors

@Composable
fun WelcomeScreen(
    darkTheme: Boolean,
    initialName: String,
    iconDesign: String = "orbit",
    accentPalette: String = "neon-duo",
    onToggleTheme: () -> Unit,
    onComplete: (userName: String, authMode: String, accountEmail: String) -> Unit
) {
    val isDark = LocalIsDarkTheme.current
    var showGuestForm by remember { mutableStateOf(false) }
    var guestName by remember(initialName) {
        mutableStateOf(if (initialName == "Explorer") "" else initialName)
    }
    var statusMessage by remember { mutableStateOf<String?>(null) }

    val googleAccountLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val email = result.data?.getStringExtra(AccountManager.KEY_ACCOUNT_NAME)?.trim().orEmpty()
            if (email.isNotEmpty()) {
                val derivedName = email.substringBefore('@')
                    .split('.', '_', '-')
                    .filter { it.isNotBlank() }
                    .joinToString(" ") { part ->
                        part.replaceFirstChar { ch -> ch.uppercase() }
                    }
                    .ifBlank { "Explorer" }
                onComplete(derivedName, "google", email)
            } else {
                statusMessage = "No Google account was returned. Please try again or continue as Guest."
            }
        } else {
            statusMessage = "Google account selection was cancelled. You can pick an account or continue as Guest."
        }
    }

    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(20.dp)
    ) {
        MyLifeCard(modifier = Modifier.widthIn(max = 440.dp)) {
            Row(
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    BrandLogo(size = 44.dp, design = iconDesign, palette = accentPalette)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(
                            text = "MyLife AI",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "Your Life. Your Intelligence.",
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = if (isDark) MyLifeColors.GlassSubCardDark else MyLifeColors.GlassSubCardLight,
                    border = BorderStroke(1.dp, if (isDark) MyLifeColors.GlassBorderDark else MyLifeColors.GlassBorderLight)
                ) {
                    IconButton(onClick = onToggleTheme) {
                        Icon(
                            imageVector = if (darkTheme) Icons.Default.LightMode else Icons.Default.DarkMode,
                            contentDescription = "Toggle theme",
                            tint = MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(22.dp))

            Text(
                text = "Choose how to begin",
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Sign in with a Google account on this device or start right away in private Guest mode.",
                fontSize = 13.sp,
                lineHeight = 19.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Spacer(modifier = Modifier.height(20.dp))

            // Primary: Continue with Google (Native Android Google Account Chooser)
            Button(
                onClick = {
                    statusMessage = null
                    runCatching {
                        val intent = AccountManager.newChooseAccountIntent(
                            null,
                            null,
                            arrayOf("com.google"),
                            null,
                            null,
                            null,
                            null
                        )
                        googleAccountLauncher.launch(intent)
                    }.onFailure {
                        statusMessage = "Google account picker is unavailable on this device. Please continue as Guest."
                    }
                },
                shape = RoundedCornerShape(18.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (isDark) Color.White else Color(0xFF0F172A),
                    contentColor = if (isDark) Color(0xFF0F172A) else Color.White
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                GoogleMark(modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(10.dp))
                Text("Continue with Google", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            }

            Spacer(modifier = Modifier.height(14.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
            ) {
                HorizontalDivider(
                    modifier = Modifier.weight(1f),
                    color = MaterialTheme.colorScheme.outlineVariant
                )
                Text(
                    text = "  OR  ",
                    fontSize = 11.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                HorizontalDivider(
                    modifier = Modifier.weight(1f),
                    color = MaterialTheme.colorScheme.outlineVariant
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            if (!showGuestForm) {
                OutlinedButton(
                    onClick = { showGuestForm = true },
                    shape = RoundedCornerShape(18.dp),
                    border = BorderStroke(1.dp, if (isDark) MyLifeColors.GlassBorderDark else MaterialTheme.colorScheme.outline),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                ) {
                    Icon(Icons.Default.PersonOutline, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Continue as Guest", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                }
            } else {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = if (isDark) MyLifeColors.GlassSubCardDark else MyLifeColors.GlassSubCardLight,
                    border = BorderStroke(1.dp, if (isDark) MyLifeColors.GlassBorderDark else MyLifeColors.GlassBorderLight),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        OutlinedTextField(
                            value = guestName,
                            onValueChange = { guestName = it },
                            label = { Text("Display Name (optional)") },
                            placeholder = { Text("Explorer") },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    onComplete(guestName.ifBlank { "Explorer" }, "guest", "")
                                },
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Text("Enter App")
                                Spacer(modifier = Modifier.width(6.dp))
                                Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(16.dp))
                            }
                            OutlinedButton(
                                onClick = { showGuestForm = false },
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Text("Back")
                            }
                        }
                    }
                }
            }

            statusMessage?.let { msg ->
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = msg,
                    fontSize = 12.sp,
                    color = MyLifeColors.NeonCyan
                )
            }

            Spacer(modifier = Modifier.height(16.dp))
            Text(
                text = "Your tasks, memories, documents, and trackers remain stored locally on this device.",
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun GoogleMark(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val stroke = size.width * 0.22f
        val style = Stroke(width = stroke, cap = StrokeCap.Butt)
        drawArc(color = Color(0xFFEA4335), startAngle = -140f, sweepAngle = 95f, useCenter = false, style = style)
        drawArc(color = Color(0xFFFBBC05), startAngle = 145f, sweepAngle = 75f, useCenter = false, style = style)
        drawArc(color = Color(0xFF34A853), startAngle = 45f, sweepAngle = 100f, useCenter = false, style = style)
        drawArc(color = Color(0xFF4285F4), startAngle = -45f, sweepAngle = 90f, useCenter = false, style = style)
        drawLine(
            color = Color(0xFF4285F4),
            start = Offset(size.width * 0.52f, size.height * 0.5f),
            end = Offset(size.width * 0.94f, size.height * 0.5f),
            strokeWidth = stroke
        )
    }
}
