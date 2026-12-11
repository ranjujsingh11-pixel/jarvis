import type { CitationRef, KnowledgeChunk, KnowledgeDocument } from "../types/mylife";

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of",
  "with", "by", "from", "is", "are", "was", "were", "be", "been", "being",
  "this", "that", "these", "those", "it", "its", "my", "your", "what", "when",
  "where", "who", "which", "how", "why", "can", "could", "should", "would",
  "do", "does", "did", "have", "has", "had", "about", "into", "over", "tell",
  "me", "please", "find", "show", "explain", "summarize", "document", "notes",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export function chunkDocumentContent(doc: Pick<KnowledgeDocument, "id" | "title" | "category" | "rawContent">): KnowledgeChunk[] {
  const normalized = doc.rawContent.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const maxChunkSize = 520;
  const overlap = 80;
  const chunks: KnowledgeChunk[] = [];
  let cursor = 0;
  let index = 0;

  while (cursor < normalized.length) {
    let end = Math.min(cursor + maxChunkSize, normalized.length);
    if (end < normalized.length) {
      const nextPeriod = normalized.lastIndexOf(".", end);
      const nextNewline = normalized.lastIndexOf("\n", end);
      const boundary = Math.max(nextPeriod, nextNewline);
      if (boundary > cursor + 180) {
        end = boundary + 1;
      }
    }

    const slice = normalized.slice(cursor, end).trim();
    if (slice.length > 0) {
      chunks.push({
        id: `${doc.id}_chunk_${index}`,
        docId: doc.id,
        docTitle: doc.title,
        category: doc.category,
        content: slice,
        index,
      });
      index += 1;
    }

    if (end >= normalized.length) break;
    cursor = Math.max(end - overlap, cursor + 120);
  }

  return chunks;
}

export function retrieveRelevantChunks(
  query: string,
  chunks: KnowledgeChunk[],
  limit = 4
): CitationRef[] {
  if (!query.trim() || chunks.length === 0) return [];

  const queryTokens = tokenize(query);
  const queryLower = query.toLowerCase();

  if (queryTokens.length === 0) {
    return [];
  }

  const scored = chunks
    .map((chunk) => {
      const contentLower = chunk.content.toLowerCase();
      const titleLower = chunk.docTitle.toLowerCase();
      const chunkTokens = tokenize(chunk.content);
      const tokenFreq = new Map<string, number>();
      for (const t of chunkTokens) {
        tokenFreq.set(t, (tokenFreq.get(t) || 0) + 1);
      }

      let score = 0;
      let matchedDistinct = 0;
      for (const qt of queryTokens) {
        const tf = tokenFreq.get(qt) || 0;
        if (tf > 0) {
          matchedDistinct += 1;
          score += 1 + Math.log(1 + tf);
        }
        if (titleLower.includes(qt)) {
          score += 2.2;
        }
        if (chunk.category.toLowerCase().includes(qt)) {
          score += 1.0;
        }
      }

      if (contentLower.includes(queryLower) && queryLower.length >= 4) {
        score += 4.5;
      }

      // Boost density of distinct query token coverage
      score += (matchedDistinct / queryTokens.length) * 2.5;

      return { chunk, score, matchedDistinct };
    })
    .filter((entry) => entry.score > 1.2 && entry.matchedDistinct > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map(({ chunk }) => ({
    docId: chunk.docId,
    docTitle: chunk.docTitle,
    category: chunk.category,
    snippet: chunk.content,
  }));
}
