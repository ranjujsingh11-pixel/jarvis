package com.mylife.ai.ai

import com.mylife.ai.database.KnowledgeChunkEntity
import kotlin.math.ln

object RagRetriever {
    private val stopWords = setOf(
        "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of",
        "with", "by", "from", "is", "are", "was", "were", "be", "been", "this",
        "that", "it", "my", "your", "what", "when", "where", "who", "how", "why"
    )

    private fun tokenize(text: String): List<String> =
        text.lowercase()
            .replace(Regex("[^a-z0-9\\s]"), " ")
            .split(Regex("\\s+"))
            .filter { it.length > 1 && it !in stopWords }

    fun chunkDocument(docId: String, docTitle: String, category: String, rawContent: String): List<KnowledgeChunkEntity> {
        val normalized = rawContent.replace("\r\n", "\n").trim()
        if (normalized.isEmpty()) return emptyList()
        val maxSize = 500
        val overlap = 80
        val chunks = mutableListOf<KnowledgeChunkEntity>()
        var cursor = 0
        var index = 0

        while (cursor < normalized.length) {
            var end = minOf(cursor + maxSize, normalized.length)
            if (end < normalized.length) {
                val period = normalized.lastIndexOf('.', end)
                val nl = normalized.lastIndexOf('\n', end)
                val boundary = maxOf(period, nl)
                if (boundary > cursor + 160) end = boundary + 1
            }
            val slice = normalized.substring(cursor, end).trim()
            if (slice.isNotEmpty()) {
                chunks.add(
                    KnowledgeChunkEntity(
                        id = "${docId}_chunk_$index",
                        docId = docId,
                        docTitle = docTitle,
                        category = category,
                        content = slice,
                        chunkIndex = index
                    )
                )
                index++
            }
            if (end >= normalized.length) break
            cursor = maxOf(end - overlap, cursor + 120)
        }
        return chunks
    }

    fun retrieve(query: String, chunks: List<KnowledgeChunkEntity>, limit: Int = 4): List<KnowledgeChunkEntity> {
        val queryTokens = tokenize(query)
        if (queryTokens.isEmpty() || chunks.isEmpty()) return emptyList()
        val qLower = query.lowercase()

        return chunks.mapNotNull { chunk ->
            val tokens = tokenize(chunk.content)
            val freq = tokens.groupingBy { it }.eachCount()
            val titleLower = chunk.docTitle.lowercase()
            var score = 0.0
            var matched = 0

            for (qt in queryTokens) {
                val tf = freq[qt] ?: 0
                if (tf > 0) {
                    matched++
                    score += 1.0 + ln(1.0 + tf)
                }
                if (titleLower.contains(qt)) score += 2.2
            }
            if (qLower.length >= 4 && chunk.content.lowercase().contains(qLower)) {
                score += 4.5
            }
            score += (matched.toDouble() / queryTokens.size) * 2.5

            if (score > 1.2 && matched > 0) chunk to score else null
        }
            .sortedByDescending { it.second }
            .take(limit)
            .map { it.first }
    }
}
