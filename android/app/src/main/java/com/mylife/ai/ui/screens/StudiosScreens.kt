package com.mylife.ai.ui.screens

import android.net.Uri
import android.provider.OpenableColumns
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.ai.RagRetriever
import com.mylife.ai.models.AppSettings
import com.mylife.ai.models.PersonalityConfig
import com.mylife.ai.models.PersonalityPreset
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.components.SubScreenTopBar
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState

@Composable
fun PersonalityStudioScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onSavePersonality: (PersonalityConfig) -> Unit,
    onPreviewVoice: (PersonalityConfig) -> Unit
) {
    var draft by remember(state.personality) { mutableStateOf(state.personality) }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("Personality Studio", "Customize assistant identity, tone & voice", onBack)
        }

        item {
            MyLifeCard {
                Text("Presets", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(PersonalityPreset.entries) { preset ->
                        FilterChip(
                            selected = draft.preset == preset,
                            onClick = {
                                draft = draft.copy(
                                    preset = preset,
                                    tone = preset.defaultTone,
                                    formality = preset.defaultFormality,
                                    humorLevel = preset.defaultHumor
                                )
                            },
                            label = { Text(preset.label) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(6.dp))
                Text(draft.preset.desc, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        item {
            MyLifeCard {
                OutlinedTextField(
                    value = draft.assistantName,
                    onValueChange = { draft = draft.copy(assistantName = it) },
                    label = { Text("Assistant Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedTextField(
                    value = draft.tone,
                    onValueChange = { draft = draft.copy(tone = it) },
                    label = { Text("Communication Tone") },
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(10.dp))

                Text("Response Length", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("concise", "balanced", "detailed").forEach { len ->
                        FilterChip(
                            selected = draft.responseLength == len,
                            onClick = { draft = draft.copy(responseLength = len) },
                            label = { Text(len.replaceFirstChar { it.uppercase() }) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))
                Text("Language", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("English", "Spanish", "French", "German", "Hindi", "Japanese")) { lang ->
                        FilterChip(
                            selected = draft.language == lang,
                            onClick = { draft = draft.copy(language = lang) },
                            label = { Text(lang) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))
                Text("Voice Profile", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Charon", "Fenrir", "Kore", "Aoede", "Puck")) { v ->
                        FilterChip(
                            selected = draft.voiceName == v,
                            onClick = { draft = draft.copy(voiceName = v) },
                            label = { Text(v) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))
                Text("Formality: ${draft.formality}%", fontSize = 13.sp, fontFamily = FontFamily.Monospace)
                Slider(
                    value = draft.formality.toFloat(),
                    onValueChange = { draft = draft.copy(formality = it.toInt()) },
                    valueRange = 0f..100f
                )

                Text("Humor Level: ${draft.humorLevel}%", fontSize = 13.sp, fontFamily = FontFamily.Monospace)
                Slider(
                    value = draft.humorLevel.toFloat(),
                    onValueChange = { draft = draft.copy(humorLevel = it.toInt()) },
                    valueRange = 0f..100f
                )

                if (draft.preset == PersonalityPreset.CUSTOM) {
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = draft.customPrompt,
                        onValueChange = { draft = draft.copy(customPrompt = it) },
                        label = { Text("Custom System Instructions") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Button(
                        onClick = { onSavePersonality(draft) },
                        modifier = Modifier.weight(1f)
                    ) { Text("Save Personality") }
                    OutlinedButton(onClick = { onPreviewVoice(draft) }) {
                        Icon(Icons.Default.VolumeUp, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Preview")
                    }
                }
            }
        }
    }
}

@Composable
fun MemoryScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onUpdateSettings: (AppSettings) -> Unit,
    onSaveMemory: (String?, String, String, String) -> Unit,
    onDeleteMemory: (String) -> Unit
) {
    var filterCat by remember { mutableStateOf("all") }
    var search by remember { mutableStateOf("") }
    var editingId by remember { mutableStateOf<String?>(null) }
    var memCat by remember { mutableStateOf("personal") }
    var memTitle by remember { mutableStateOf("") }
    var memContent by remember { mutableStateOf("") }

    val filtered = state.memories.filter { m ->
        val catOk = filterCat == "all" || m.category == filterCat
        val qOk = search.isBlank() || m.title.contains(search, true) || m.content.contains(search, true)
        catOk && qOk
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("AI Memory", "Inspect, edit, or delete what the assistant remembers", onBack)
        }

        item {
            MyLifeCard {
                Text("Memory Saving Mode", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("auto" to "Auto", "ask" to "Ask First", "manual" to "Manual Only").forEach { (id, label) ->
                        FilterChip(
                            selected = state.settings.memoryMode == id,
                            onClick = { onUpdateSettings(state.settings.copy(memoryMode = id)) },
                            label = { Text(label) }
                        )
                    }
                }
            }
        }

        item {
            MyLifeCard {
                Text(if (editingId == null) "Add Memory" else "Edit Memory", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("personal", "activity", "learning", "conversation")) { c ->
                        FilterChip(
                            selected = memCat == c,
                            onClick = { memCat = c },
                            label = { Text(c.replaceFirstChar { it.uppercase() }) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = memTitle,
                    onValueChange = { memTitle = it },
                    label = { Text("Title (e.g. Morning Routine)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = memContent,
                    onValueChange = { memContent = it },
                    label = { Text("Memory details") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = {
                            onSaveMemory(editingId, memCat, memTitle, memContent)
                            editingId = null
                            memTitle = ""
                            memContent = ""
                        },
                        modifier = Modifier.weight(1f)
                    ) { Text(if (editingId == null) "Save Memory" else "Update") }
                    if (editingId != null) {
                        OutlinedButton(onClick = {
                            editingId = null
                            memTitle = ""
                            memContent = ""
                        }) { Text("Cancel") }
                    }
                }
            }
        }

        item {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                placeholder = { Text("Search memories...") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(8.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("all", "personal", "activity", "learning", "conversation")) { c ->
                    FilterChip(
                        selected = filterCat == c,
                        onClick = { filterCat = c },
                        label = { Text(c.replaceFirstChar { it.uppercase() }) }
                    )
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                MyLifeCard {
                    Text(
                        text = "No memories stored yet in this view.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(filtered, key = { it.id }) { mem ->
                MyLifeCard {
                    Row(verticalAlignment = Alignment.Top) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "${mem.category.uppercase()} · ${mem.source}",
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace,
                                color = MyLifeColors.NeonCyan
                            )
                            Text(mem.title, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(mem.content, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        IconButton(onClick = {
                            editingId = mem.id
                            memCat = mem.category
                            memTitle = mem.title
                            memContent = mem.content
                        }) { Icon(Icons.Default.Edit, contentDescription = "Edit") }
                        IconButton(onClick = { onDeleteMemory(mem.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun KnowledgeHubScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onAddDocument: (String, String, String, String, Int) -> Unit,
    onImportBase64Doc: (String, String, String, String) -> Unit,
    onDeleteDocument: (String) -> Unit,
    onAskAiWithKnowledge: (String) -> Unit
) {
    val context = LocalContext.current
    var category by remember { mutableStateOf("Notes") }
    var manualTitle by remember { mutableStateOf("") }
    var manualContent by remember { mutableStateOf("") }
    var query by remember { mutableStateOf("") }

    val filePicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        val resolver = context.contentResolver
        val mime = resolver.getType(uri) ?: "text/plain"
        var fileName = "Document"
        resolver.query(uri, null, null, null, null)?.use { cursor ->
            val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            if (idx >= 0 && cursor.moveToFirst()) {
                fileName = cursor.getString(idx) ?: fileName
            }
        }
        val bytes = resolver.openInputStream(uri)?.use { it.readBytes() } ?: return@rememberLauncherForActivityResult
        if (mime == "application/pdf" || fileName.endsWith(".pdf", true)) {
            val b64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
            onImportBase64Doc(fileName, "application/pdf", category, b64)
        } else {
            val text = bytes.toString(Charsets.UTF_8)
            val ext = fileName.substringAfterLast('.', "txt")
            onAddDocument(fileName, category, ext, text, bytes.size)
        }
    }

    val hits = remember(query, state.knowledgeChunks) {
        if (query.isBlank()) emptyList() else RagRetriever.retrieve(query, state.knowledgeChunks, 4)
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("Knowledge Hub", "Local chunking & retrieval for Gemini RAG", onBack)
        }

        item {
            MyLifeCard {
                Text("Import Document or Note", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Notes", "Study", "Work", "Research", "Personal")) { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { category = cat },
                            label = { Text(cat) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                Button(
                    onClick = {
                        filePicker.launch(arrayOf("text/plain", "text/markdown", "text/csv", "application/json", "application/pdf"))
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.UploadFile, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Pick TXT, MD, CSV, JSON, or PDF")
                }

                Spacer(modifier = Modifier.height(12.dp))
                OutlinedTextField(
                    value = manualTitle,
                    onValueChange = { manualTitle = it },
                    label = { Text("Or enter note title") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = manualContent,
                    onValueChange = { manualContent = it },
                    label = { Text("Paste knowledge content") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedButton(
                    onClick = {
                        onAddDocument(manualTitle, category, "note", manualContent, manualContent.length)
                        manualTitle = ""
                        manualContent = ""
                    },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Index Note Locally") }
            }
        }

        item {
            MyLifeCard {
                Text("Test Retrieval & Ask AI", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                    placeholder = { Text("Search indexed knowledge...") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (query.isNotBlank()) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Button(
                        onClick = { onAskAiWithKnowledge(query) },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Ask Assistant About This") }
                }
                hits.forEach { hit ->
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(hit.docTitle, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MyLifeColors.NeonCyan)
                    Text(hit.content.take(220), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }

        if (state.knowledgeDocs.isEmpty()) {
            item {
                MyLifeCard {
                    Text(
                        text = "No documents uploaded yet. Files are chunked locally and retrieved during AI questions.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(state.knowledgeDocs, key = { it.id }) { doc ->
                MyLifeCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(doc.title, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                            Text(
                                text = "${doc.category} · ${doc.fileType.uppercase()} · ${doc.chunkCount} chunks",
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace,
                                color = MyLifeColors.NeonCyan
                            )
                        }
                        IconButton(onClick = { onDeleteDocument(doc.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete")
                        }
                    }
                }
            }
        }
    }
}
