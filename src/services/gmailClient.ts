export interface GmailMessageSummary {
  id: string;
  threadId: string;
  messageIdHeader?: string;
  from: string;
  replyToEmail: string;
  subject: string;
  date: string;
  snippet: string;
  body: string;
  unread: boolean;
}

interface GmailHeader {
  name: string;
  value: string;
}

interface GmailPayloadPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPayloadPart[];
  headers?: GmailHeader[];
}

function decodeBase64UrlUtf8(data: string): string {
  try {
    const normalized = data.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    return "";
  }
}

function encodeBase64UrlUtf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function stripHtmlToPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

function extractBodyFromPayload(part?: GmailPayloadPart): string {
  if (!part) return "";
  if (part.mimeType === "text/plain" && part.body?.data) {
    return decodeBase64UrlUtf8(part.body.data).trim();
  }
  if (Array.isArray(part.parts)) {
    for (const child of part.parts) {
      if (child.mimeType === "text/plain" && child.body?.data) {
        const text = decodeBase64UrlUtf8(child.body.data).trim();
        if (text) return text;
      }
    }
    for (const child of part.parts) {
      const nested = extractBodyFromPayload(child);
      if (nested) return nested;
    }
  }
  if (part.mimeType === "text/html" && part.body?.data) {
    return stripHtmlToPlainText(decodeBase64UrlUtf8(part.body.data));
  }
  if (part.body?.data) {
    return decodeBase64UrlUtf8(part.body.data).trim();
  }
  return "";
}

function extractEmailAddress(fromHeader: string): string {
  const match = fromHeader.match(/<([^>]+)>/);
  if (match && match[1]) return match[1].trim();
  return fromHeader.trim();
}

export async function fetchGmailInbox(
  accessToken: string,
  maxResults = 10
): Promise<GmailMessageSummary[]> {
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=${encodeURIComponent("in:inbox")}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (listRes.status === 401 || listRes.status === 403) {
    throw new Error("Gmail session expired or missing permission. Please reconnect Gmail.");
  }
  if (!listRes.ok) {
    throw new Error(`Gmail API error (${listRes.status}) while loading inbox.`);
  }

  const listJson = (await listRes.json()) as { messages?: { id: string }[] };
  const ids = (listJson.messages || []).map((m) => m.id).slice(0, maxResults);
  if (ids.length === 0) return [];

  const details = await Promise.all(
    ids.map(async (id): Promise<GmailMessageSummary | null> => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (!msgRes.ok) return null;
      const msg = (await msgRes.json()) as {
        id: string;
        threadId: string;
        snippet?: string;
        labelIds?: string[];
        payload?: GmailPayloadPart;
      };
      const headers = msg.payload?.headers || [];
      const getH = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";
      const from = getH("From") || "Unknown Sender";
      const subject = getH("Subject") || "(No Subject)";
      const date = getH("Date") || "";
      const messageIdHeader = getH("Message-ID") || undefined;
      const body = extractBodyFromPayload(msg.payload) || msg.snippet || "";

      return {
        id: msg.id,
        threadId: msg.threadId,
        messageIdHeader,
        from,
        replyToEmail: extractEmailAddress(from),
        subject,
        date,
        snippet: msg.snippet || "",
        body,
        unread: Array.isArray(msg.labelIds) && msg.labelIds.includes("UNREAD"),
      };
    })
  );

  return details.filter((item): item is GmailMessageSummary => item !== null);
}

export async function sendGmailReply(params: {
  accessToken: string;
  to: string;
  subject: string;
  threadId?: string;
  inReplyTo?: string;
  body: string;
}): Promise<void> {
  const cleanSubject = params.subject.toLowerCase().startsWith("re:")
    ? params.subject
    : `Re: ${params.subject}`;

  const mimeLines = [
    `To: ${params.to}`,
    `Subject: ${cleanSubject}`,
    "Content-Type: text/plain; charset=UTF-8",
    "MIME-Version: 1.0",
  ];
  if (params.inReplyTo) {
    mimeLines.push(`In-Reply-To: ${params.inReplyTo}`);
    mimeLines.push(`References: ${params.inReplyTo}`);
  }
  mimeLines.push("", params.body);

  const raw = encodeBase64UrlUtf8(mimeLines.join("\r\n"));

  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      raw,
      ...(params.threadId ? { threadId: params.threadId } : {}),
    }),
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error("Gmail send permission expired. Reconnect Gmail and try again.");
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to send Gmail reply (${res.status}): ${errText.slice(0, 140)}`);
  }
}
