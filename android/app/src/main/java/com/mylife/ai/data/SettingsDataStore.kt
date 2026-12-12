package com.mylife.ai.data

import android.content.Context
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import com.mylife.ai.models.AppSettings
import com.mylife.ai.models.LifeScoreCategories
import com.mylife.ai.models.PersonalityConfig
import com.mylife.ai.models.PersonalityPreset
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "mylife_preferences")

class SettingsDataStore(private val context: Context) {

    private object Keys {
        val USER_NAME = stringPreferencesKey("user_name")
        val DARK_THEME = booleanPreferencesKey("dark_theme")
        val ACCENT_PALETTE = stringPreferencesKey("accent_palette")
        val ICON_DESIGN = stringPreferencesKey("icon_design")
        val AI_PROVIDER = stringPreferencesKey("ai_provider")
        val AI_MODEL = stringPreferencesKey("ai_model")
        val WAKE_WORD_ENABLED = booleanPreferencesKey("wake_word_enabled")
        val WAKE_PHRASE = stringPreferencesKey("wake_phrase")
        val CLAP_ENABLED = booleanPreferencesKey("clap_enabled")
        val CLAP_SENSITIVITY = intPreferencesKey("clap_sensitivity")
        val CLAP_COOLDOWN_MS = longPreferencesKey("clap_cooldown_ms")
        val ALWAYS_READY = booleanPreferencesKey("always_ready")
        val VOICE_OUTPUT = booleanPreferencesKey("voice_output")
        val MEMORY_MODE = stringPreferencesKey("memory_mode")
        val DAILY_STEP_GOAL = intPreferencesKey("daily_step_goal")
        val HAS_ONBOARDED = booleanPreferencesKey("has_onboarded")
        val AUTH_MODE = stringPreferencesKey("auth_mode")
        val ACCOUNT_EMAIL = stringPreferencesKey("account_email")
        val BACKEND_URL = stringPreferencesKey("backend_url")

        val SCORE_PROD = booleanPreferencesKey("score_prod")
        val SCORE_LEARN = booleanPreferencesKey("score_learn")
        val SCORE_ACT = booleanPreferencesKey("score_act")
        val SCORE_GOALS = booleanPreferencesKey("score_goals")
        val SCORE_FIN = booleanPreferencesKey("score_fin")

        val P_NAME = stringPreferencesKey("p_name")
        val P_PRESET = stringPreferencesKey("p_preset")
        val P_TONE = stringPreferencesKey("p_tone")
        val P_LENGTH = stringPreferencesKey("p_length")
        val P_LANG = stringPreferencesKey("p_lang")
        val P_FORMALITY = intPreferencesKey("p_formality")
        val P_HUMOR = intPreferencesKey("p_humor")
        val P_VOICE = stringPreferencesKey("p_voice")
        val P_CUSTOM = stringPreferencesKey("p_custom")
    }

    val settingsFlow: Flow<AppSettings> = context.dataStore.data.map { prefs ->
        AppSettings(
            userName = prefs[Keys.USER_NAME] ?: "Explorer",
            darkTheme = prefs[Keys.DARK_THEME] ?: true,
            accentPalette = prefs[Keys.ACCENT_PALETTE] ?: "neon-duo",
            iconDesign = prefs[Keys.ICON_DESIGN] ?: "orbit",
            aiProvider = prefs[Keys.AI_PROVIDER] ?: "gemini",
            aiModel = prefs[Keys.AI_MODEL] ?: "gemini-4-hydrogen",
            wakeWordEnabled = prefs[Keys.WAKE_WORD_ENABLED] ?: false,
            wakePhrase = prefs[Keys.WAKE_PHRASE] ?: "Hey MyLife",
            clapEnabled = prefs[Keys.CLAP_ENABLED] ?: false,
            clapSensitivity = prefs[Keys.CLAP_SENSITIVITY] ?: 62,
            clapCooldownMs = prefs[Keys.CLAP_COOLDOWN_MS] ?: 2500L,
            alwaysReadyMode = prefs[Keys.ALWAYS_READY] ?: false,
            voiceOutputEnabled = prefs[Keys.VOICE_OUTPUT] ?: true,
            memoryMode = prefs[Keys.MEMORY_MODE] ?: "ask",
            dailyStepGoal = prefs[Keys.DAILY_STEP_GOAL] ?: 8000,
            lifeScoreCategories = LifeScoreCategories(
                productivity = prefs[Keys.SCORE_PROD] ?: true,
                learning = prefs[Keys.SCORE_LEARN] ?: true,
                activity = prefs[Keys.SCORE_ACT] ?: true,
                goals = prefs[Keys.SCORE_GOALS] ?: true,
                finance = prefs[Keys.SCORE_FIN] ?: true
            ),
            hasCompletedOnboarding = prefs[Keys.HAS_ONBOARDED] ?: false,
            authMode = prefs[Keys.AUTH_MODE] ?: "guest",
            accountEmail = prefs[Keys.ACCOUNT_EMAIL] ?: "",
            backendUrl = prefs[Keys.BACKEND_URL] ?: ""
        )
    }

    val personalityFlow: Flow<PersonalityConfig> = context.dataStore.data.map { prefs ->
        val presetName = prefs[Keys.P_PRESET] ?: PersonalityPreset.JARVIS.name
        val preset = runCatching { PersonalityPreset.valueOf(presetName) }.getOrDefault(PersonalityPreset.JARVIS)
        PersonalityConfig(
            assistantName = prefs[Keys.P_NAME] ?: "MyLife AI",
            preset = preset,
            tone = prefs[Keys.P_TONE] ?: preset.defaultTone,
            responseLength = prefs[Keys.P_LENGTH] ?: "balanced",
            language = prefs[Keys.P_LANG] ?: "English",
            formality = prefs[Keys.P_FORMALITY] ?: 72,
            humorLevel = prefs[Keys.P_HUMOR] ?: 25,
            voiceName = prefs[Keys.P_VOICE] ?: "Charon",
            customPrompt = prefs[Keys.P_CUSTOM] ?: ""
        )
    }

    suspend fun saveSettings(s: AppSettings) {
        context.dataStore.edit { prefs ->
            prefs[Keys.USER_NAME] = s.userName
            prefs[Keys.DARK_THEME] = s.darkTheme
            prefs[Keys.ACCENT_PALETTE] = s.accentPalette
            prefs[Keys.ICON_DESIGN] = s.iconDesign
            prefs[Keys.AI_PROVIDER] = s.aiProvider
            prefs[Keys.AI_MODEL] = s.aiModel
            prefs[Keys.WAKE_WORD_ENABLED] = s.wakeWordEnabled
            prefs[Keys.WAKE_PHRASE] = s.wakePhrase
            prefs[Keys.CLAP_ENABLED] = s.clapEnabled
            prefs[Keys.CLAP_SENSITIVITY] = s.clapSensitivity
            prefs[Keys.CLAP_COOLDOWN_MS] = s.clapCooldownMs
            prefs[Keys.ALWAYS_READY] = s.alwaysReadyMode
            prefs[Keys.VOICE_OUTPUT] = s.voiceOutputEnabled
            prefs[Keys.MEMORY_MODE] = s.memoryMode
            prefs[Keys.DAILY_STEP_GOAL] = s.dailyStepGoal
            prefs[Keys.SCORE_PROD] = s.lifeScoreCategories.productivity
            prefs[Keys.SCORE_LEARN] = s.lifeScoreCategories.learning
            prefs[Keys.SCORE_ACT] = s.lifeScoreCategories.activity
            prefs[Keys.SCORE_GOALS] = s.lifeScoreCategories.goals
            prefs[Keys.SCORE_FIN] = s.lifeScoreCategories.finance
            prefs[Keys.HAS_ONBOARDED] = s.hasCompletedOnboarding
            prefs[Keys.AUTH_MODE] = s.authMode
            prefs[Keys.ACCOUNT_EMAIL] = s.accountEmail
            prefs[Keys.BACKEND_URL] = s.backendUrl
        }
    }

    suspend fun savePersonality(p: PersonalityConfig) {
        context.dataStore.edit { prefs ->
            prefs[Keys.P_NAME] = p.assistantName
            prefs[Keys.P_PRESET] = p.preset.name
            prefs[Keys.P_TONE] = p.tone
            prefs[Keys.P_LENGTH] = p.responseLength
            prefs[Keys.P_LANG] = p.language
            prefs[Keys.P_FORMALITY] = p.formality
            prefs[Keys.P_HUMOR] = p.humorLevel
            prefs[Keys.P_VOICE] = p.voiceName
            prefs[Keys.P_CUSTOM] = p.customPrompt
        }
    }

    suspend fun resetAll() {
        context.dataStore.edit { it.clear() }
    }
}
