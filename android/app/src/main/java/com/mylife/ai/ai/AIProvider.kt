package com.mylife.ai.ai

import com.mylife.ai.BuildConfig
import com.mylife.ai.database.KnowledgeChunkEntity
import com.mylife.ai.database.MemoryEntity
import com.mylife.ai.models.PersonalityConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class ToolAction(
    val name: String,
    val args: JSONObject
)

data class AIResponse(
    val reply: String,
    val actions: List<ToolAction> = emptyList(),
    val citations: List<String> = emptyList(),
    val isOfflineOrError: Boolean = false
)

data class AIProviderStatus(
    val configured: Boolean,
    val message: String
)

interface AIProvider {
    val providerId: String
    suspend fun checkStatus(): AIProviderStatus
    suspend fun sendMessage(
        prompt: String,
        history: List<Pair<String, String>>,
        personality: PersonalityConfig,
        model: String,
        memories: List<MemoryEntity>,
        ragChunks: List<KnowledgeChunkEntity>,
        contextSummary: String
    ): AIResponse

    suspend fun generateInsights(
        summaryPayload: String,
        personality: PersonalityConfig,
        model: String
    ): List<String>

    suspend fun extractDocument(base64Data: String, mimeType: String, fileName: String): String
}

/**
 * Communicates strictly with the secure server-side Gemini proxy deployed on the Shared App URL
 * (or user-configured proxy URL in Settings). Never embeds secret API keys inside the Android APK.
 */
class BackendProxyGeminiProvider(
    private val customBaseUrlProvider: () -> String = { "" },
    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .build()
) : AIProvider {
    override val providerId: String = "gemini"

    private fun resolveBaseUrl(): String {
        val override = customBaseUrlProvider().trim().trimEnd('/')
        val base = if (override.startsWith("http://") || override.startsWith("https://")) {
            override
        } else {
            BuildConfig.AI_PROXY_BASE_URL.trim().trimEnd('/')
        }
        return base
    }

    override suspend fun checkStatus(): AIProviderStatus = withContext(Dispatchers.IO) {
        val baseUrl = resolveBaseUrl()
        runCatching {
            val req = Request.Builder()
                .url("$baseUrl/api/ai/status?provider=gemini")
                .get()
                .build()
            client.newCall(req).execute().use { resp ->
                if (resp.code == 404) {
                    return@use AIProviderStatus(
                        configured = false,
                        message = "Backend returned HTTP 404 (not published yet). Publish your AI Studio app or switch to Offline Local Mode in Settings."
                    )
                }
                val body = resp.body?.string().orEmpty().ifEmpty { "{}" }
                val json = runCatching { JSONObject(body) }.getOrNull() ?: JSONObject()
                AIProviderStatus(
                    configured = json.optBoolean("configured", false),
                    message = json.optString("message", "Unable to verify Gemini status (HTTP ${resp.code}).")
                )
            }
        }.getOrElse {
            AIProviderStatus(false, "Backend unreachable (${it.message ?: "offline"}). Local mode active.")
        }
    }

    override suspend fun sendMessage(
        prompt: String,
        history: List<Pair<String, String>>,
        personality: PersonalityConfig,
        model: String,
        memories: List<MemoryEntity>,
        ragChunks: List<KnowledgeChunkEntity>,
        contextSummary: String
    ): AIResponse = withContext(Dispatchers.IO) {
        val baseUrl = resolveBaseUrl()
        val payload = JSONObject().apply {
            put("providerId", "gemini")
            put("message", prompt)
            put("model", model)
            put("contextSummary", contextSummary)
            put("history", JSONArray(history.takeLast(10).map { (role, content) ->
                JSONObject().apply {
                    put("role", role)
                    put("content", content)
                }
            }))
            put("personality", JSONObject().apply {
                put("assistantName", personality.assistantName)
                put("preset", personality.preset.name.lowercase())
                put("tone", personality.tone)
                put("responseLength", personality.responseLength)
                put("language", personality.language)
                put("formality", personality.formality)
                put("humorLevel", personality.humorLevel)
                put("voiceName", personality.voiceName)
                put("customPrompt", personality.customPrompt)
            })
            put("memories", JSONArray(memories.take(15).map { m ->
                JSONObject().apply {
                    put("category", m.category)
                    put("title", m.title)
                    put("content", m.content)
                }
            }))
            put("ragChunks", JSONArray(ragChunks.map { c ->
                JSONObject().apply {
                    put("docId", c.docId)
                    put("docTitle", c.docTitle)
                    put("category", c.category)
                    put("snippet", c.content)
                }
            }))
        }

        val req = Request.Builder()
            .url("$baseUrl/api/ai/chat")
            .post(payload.toString().toRequestBody("application/json".toMediaType()))
            .build()

        runCatching {
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                val json = runCatching { JSONObject(bodyStr) }.getOrNull() ?: JSONObject()
                if (!resp.isSuccessful) {
                    val errMsg = if (resp.code == 404) {
                        "AI backend returned HTTP 404. Click Publish in AI Studio so the Shared URL is live, or set a custom server URL / Offline Local Mode in Settings."
                    } else {
                        json.optString("message", "").ifBlank { "AI service returned HTTP ${resp.code}" }
                    }
                    AIResponse(
                        reply = errMsg,
                        isOfflineOrError = true
                    )
                } else {
                    val actionsArr = json.optJSONArray("actions") ?: JSONArray()
                    val parsedActions = (0 until actionsArr.length()).mapNotNull { idx ->
                        val obj = actionsArr.optJSONObject(idx) ?: return@mapNotNull null
                        val name = obj.optString("name", "")
                        if (name.isEmpty()) null else ToolAction(name, obj.optJSONObject("args") ?: JSONObject())
                    }
                    val citationsArr = json.optJSONArray("citations") ?: JSONArray()
                    val parsedCitations = (0 until citationsArr.length()).mapNotNull { idx ->
                        citationsArr.optJSONObject(idx)?.optString("docTitle")?.takeIf { it.isNotEmpty() }
                    }.distinct()

                    AIResponse(
                        reply = json.optString("reply", ""),
                        actions = parsedActions,
                        citations = parsedCitations
                    )
                }
            }
        }.getOrElse { err ->
            AIResponse("Network unavailable: ${err.message ?: "check connection"}", isOfflineOrError = true)
        }
    }

    override suspend fun generateInsights(
        summaryPayload: String,
        personality: PersonalityConfig,
        model: String
    ): List<String> = withContext(Dispatchers.IO) {
        val baseUrl = resolveBaseUrl()
        val payload = JSONObject().apply {
            put("providerId", "gemini")
            put("summaryPayload", summaryPayload)
            put("model", model)
            put("personality", JSONObject().apply {
                put("preset", personality.preset.name.lowercase())
                put("tone", personality.tone)
            })
        }

        val req = Request.Builder()
            .url("$baseUrl/api/ai/insights")
            .post(payload.toString().toRequestBody("application/json".toMediaType()))
            .build()

        runCatching {
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use emptyList()
                val json = JSONObject(resp.body?.string().orEmpty())
                val arr = json.optJSONArray("insights") ?: return@use emptyList()
                (0 until arr.length()).mapNotNull { arr.optString(it).takeIf { s -> s.isNotBlank() } }
            }
        }.getOrDefault(emptyList())
    }

    override suspend fun extractDocument(
        base64Data: String,
        mimeType: String,
        fileName: String
    ): String = withContext(Dispatchers.IO) {
        val baseUrl = resolveBaseUrl()
        val payload = JSONObject().apply {
            put("base64Data", base64Data)
            put("mimeType", mimeType)
            put("fileName", fileName)
        }
        val req = Request.Builder()
            .url("$baseUrl/api/knowledge/extract")
            .post(payload.toString().toRequestBody("application/json".toMediaType()))
            .build()
        runCatching {
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) "" else JSONObject(resp.body?.string().orEmpty()).optString("text", "")
            }
        }.getOrDefault("")
    }

    suspend fun synthesizeSpeech(text: String, voiceName: String, style: String): String? = withContext(Dispatchers.IO) {
        val baseUrl = resolveBaseUrl()
        val payload = JSONObject().apply {
            put("text", text)
            put("voiceName", voiceName)
            put("style", style)
        }
        val req = Request.Builder()
            .url("$baseUrl/api/ai/tts")
            .post(payload.toString().toRequestBody("application/json".toMediaType()))
            .build()
        runCatching {
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) null
                else {
                    val json = JSONObject(resp.body?.string().orEmpty())
                    if (json.optBoolean("fallback", false)) null
                    else json.optString("audioBase64", "").takeIf { it.isNotBlank() && it != "null" }
                }
            }
        }.getOrNull()
    }
}
