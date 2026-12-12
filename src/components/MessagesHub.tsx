import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { connectGmailWithGoogle, getGmailAccessToken } from "../firebase";
import { triageMessageViaAI } from "../services/aiClient";
import {
  fetchGmailInbox,
  type GmailMessageSummary,
  sendGmailReply,
} from "../services/gmailClient";
import type {
  AppSettings,
  PersonalityConfig,
  WhatsAppMessageItem,
} from "../types/mylife";

interface MessagesHubProps {
  settings: AppSettings;
  personality: PersonalityConfig;
  aiConfigured: boolean;
  whatsappInbox: WhatsAppMessageItem[];
  onAddWhatsAppMessage: (item: Omit<WhatsAppMessageItem, "id" | "receivedAt" | "status">) => void;
  onUpdateWhatsAppMessage: (item: WhatsAppMessageItem) => void;
  onDeleteWhatsAppMessage: (id: string) => void;
  onRecordTriageUsage: (minutesSaved?: number) => void;
  onNotify: (msg: string) => void;
}

export const MessagesHub: React.FC<MessagesHubProps> = ({
  settings,
  personality,
  aiConfigured,
  whatsappInbox,
  onAddWhatsAppMessage,
  onUpdateWhatsAppMessage,
  onDeleteWhatsAppMessage,
  onRecordTriageUsage,
  onNotify,
}) => {
  const [channel, setChannel] = useState<"gmail" | "whatsapp">("gmail");

  // Gmail state (token strictly in-memory via firebase.ts)
  const [gmailToken, setGmailToken] = useState<string | null>(() => getGmailAccessToken());
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [emails, setEmails] = useState<GmailMessageSummary[]>([]);
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [emailTriageMap, setEmailTriageMap] = useState<
    Record<string, { priority: "urgent" | "normal" | "low"; summary: string; draft: string }>
  >({});
  const [triagingEmailId, setTriagingEmailId] = useState<string | null>(null);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  // WhatsApp state
  const [waSender, setWaSender] = useState("");
  const [waPhone, setWaPhone] = useState("");
  const [waBody, setWaBody] = useState("");
  const [selectedWaId, setSelectedWaId] = useState<string | null>(
    whatsappInbox[0]?.id || null
  );
  const [triagingWaId, setTriagingWaId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedEmail = emails.find((e) => e.id === selectedEmailId) || emails[0] || null;
  const selectedWa =
    whatsappInbox.find((w) => w.id === selectedWaId) || whatsappInbox[0] || null;

  const loadInbox = async (tokenOverride?: string) => {
    const token = tokenOverride || gmailToken || getGmailAccessToken();
    if (!token) return;
    setGmailLoading(true);
    setGmailError(null);
    try {
      const items = await fetchGmailInbox(token, 12);
      setEmails(items);
      if (items.length > 0 && !selectedEmailId) {
        setSelectedEmailId(items[0].id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not fetch Gmail inbox.";
      setGmailError(msg);
      if (msg.toLowerCase().includes("expired") || msg.toLowerCase().includes("permission")) {
        setGmailToken(null);
      }
    } finally {
      setGmailLoading(false);
    }
  };

  useEffect(() => {
    const token = getGmailAccessToken();
    if (token) {
      setGmailToken(token);
      if (emails.length === 0) {
        void loadInbox(token);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConnectGmail = async () => {
    setGmailError(null);
    setGmailLoading(true);
    try {
      const { accessToken } = await connectGmailWithGoogle();
      setGmailToken(accessToken);
      onNotify("Gmail connected for this session.");
      await loadInbox(accessToken);
    } catch (err) {
      setGmailError(
        err instanceof Error ? err.message : "Google Gmail authorization was cancelled."
      );
    } finally {
      setGmailLoading(false);
    }
  };

  const handleTriageEmail = async (email: GmailMessageSummary) => {
    if (!aiConfigured || settings.aiProvider === "offline-demo") {
      onNotify("Enable Gemini AI in Settings to triage and draft email replies.");
      return;
    }
    setTriagingEmailId(email.id);
    try {
      const res = await triageMessageViaAI({
        providerId: settings.aiProvider,
        channel: "gmail",
        sender: email.from,
        subject: email.subject,
        body: email.body || email.snippet,
        personality,
        model: settings.aiModel,
        userName: settings.userName,
      });
      setEmailTriageMap((prev) => ({
        ...prev,
        [email.id]: {
          priority: res.priority,
          summary: res.summary,
          draft: res.suggestedReply,
        },
      }));
      onRecordTriageUsage(4);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to triage email.");
    } finally {
      setTriagingEmailId(null);
    }
  };

  const handleConfirmSendGmail = async () => {
    if (!selectedEmail) return;
    const token = gmailToken || getGmailAccessToken();
    const draft = emailTriageMap[selectedEmail.id]?.draft?.trim() || "";
    if (!token || !draft) return;

    setSendingEmail(true);
    try {
      await sendGmailReply({
        accessToken: token,
        to: selectedEmail.replyToEmail,
        subject: selectedEmail.subject,
        threadId: selectedEmail.threadId,
        inReplyTo: selectedEmail.messageIdHeader,
        body: draft,
      });
      setConfirmSendOpen(false);
      onNotify(`Email reply sent to ${selectedEmail.replyToEmail}.`);
      onRecordTriageUsage(6);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to send email.");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleAddWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waSender.trim() || !waBody.trim()) return;
    onAddWhatsAppMessage({
      sender: waSender.trim(),
      phone: waPhone.trim(),
      message: waBody.trim(),
    });
    setWaSender("");
    setWaPhone("");
    setWaBody("");
  };

  const handleTriageWhatsApp = async (item: WhatsAppMessageItem) => {
    if (!aiConfigured || settings.aiProvider === "offline-demo") {
      onNotify("Enable Gemini AI in Settings to draft WhatsApp replies.");
      return;
    }
    setTriagingWaId(item.id);
    try {
      const res = await triageMessageViaAI({
        providerId: settings.aiProvider,
        channel: "whatsapp",
        sender: item.sender,
        body: item.message,
        personality,
        model: settings.aiModel,
        userName: settings.userName,
      });
      onUpdateWhatsAppMessage({
        ...item,
        priority: res.priority,
        aiSummary: res.summary,
        suggestedReply: res.suggestedReply,
      });
      onRecordTriageUsage(3);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "WhatsApp triage failed.");
    } finally {
      setTriagingWaId(null);
    }
  };

  const handleCopyText = async (id: string, text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      onNotify("Clipboard copy unavailable.");
    }
  };

  const buildWhatsAppLink = (phone: string, text: string) => {
    const digits = phone.replace(/[^\d]/g, "");
    const encoded = encodeURIComponent(text);
    return digits
      ? `https://wa.me/${digits}?text=${encoded}`
      : `https://api.whatsapp.com/send?text=${encoded}`;
  };

  const priorityBadge = (priority?: "urgent" | "normal" | "low") => {
    if (priority === "urgent") {
      return "bg-rose-500/15 text-rose-500 border-rose-500/30";
    }
    if (priority === "low") {
      return "bg-slate-500/15 text-slate-400 border-slate-500/30";
    }
    return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
  };

  const activeDraft = selectedEmail ? emailTriageMap[selectedEmail.id]?.draft || "" : "";

  return (
    <div className="space-y-6">
      {/* Header + Segmented Channel Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Messages &amp; Smart Triage
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
            Summarize incoming Gmail threads and WhatsApp chats, draft replies with AI, and approve before sending.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl glass-subcard self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setChannel("gmail")}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              channel === "gmail"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 dark:text-[#9BAAC4]"
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Gmail Inbox ({emails.length})
          </button>
          <button
            type="button"
            onClick={() => setChannel("whatsapp")}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              channel === "whatsapp"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 dark:text-[#9BAAC4]"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            WhatsApp Triage ({whatsappInbox.filter((w) => w.status === "pending").length})
          </button>
        </div>
      </div>

      {/* GMAIL VIEW */}
      {channel === "gmail" ? (
        !gmailToken ? (
          <div className="glass-card p-8 text-center space-y-4 max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-rose-500/15 text-rose-400">
              <Mail className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Connect Your Gmail Inbox
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#9BAAC4] max-w-md mx-auto leading-relaxed">
              Sign in with Google to read recent inbox messages, run Gemini priority triage, and send replies only after your explicit confirmation. Tokens stay strictly in memory for this session.
            </p>
            {gmailError && (
              <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-2.5">
                {gmailError}
              </p>
            )}
            <button
              type="button"
              onClick={handleConnectGmail}
              disabled={gmailLoading}
              className="min-h-[44px] px-6 rounded-2xl bg-white text-slate-900 font-semibold text-sm shadow-sm hover:bg-slate-100 inline-flex items-center gap-2 cursor-pointer"
            >
              <Mail className="w-4 h-4 text-[#1677FF]" />
              {gmailLoading ? "Connecting Gmail..." : "Connect Google Gmail"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Inbox Thread List */}
            <div className="lg:col-span-5 glass-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Inbox
                </h2>
                <button
                  type="button"
                  onClick={() => void loadInbox()}
                  disabled={gmailLoading}
                  className="min-h-[34px] px-3 rounded-xl glass-subcard text-xs font-medium inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${gmailLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>

              {gmailError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-400">
                  {gmailError}
                </div>
              )}

              {emails.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500 dark:text-[#9BAAC4]">
                  {gmailLoading ? "Loading your Gmail inbox..." : "No inbox messages found."}
                </p>
              ) : (
                <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                  {emails.map((email) => {
                    const active = selectedEmail?.id === email.id;
                    const triage = emailTriageMap[email.id];
                    return (
                      <button
                        key={email.id}
                        type="button"
                        onClick={() => setSelectedEmailId(email.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer space-y-1.5 ${
                          active
                            ? "bg-white text-slate-900 border-white shadow-sm"
                            : "glass-subcard text-slate-900 dark:text-white hover:border-white/25"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate">
                            {email.from.replace(/<[^>]+>/g, "").trim()}
                          </span>
                          {triage ? (
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityBadge(
                                triage.priority
                              )}`}
                            >
                              {triage.priority}
                            </span>
                          ) : email.unread ? (
                            <span className="w-2 h-2 rounded-full bg-[#F43F7B] shrink-0" />
                          ) : null}
                        </div>
                        <p className="text-xs font-medium truncate opacity-90">{email.subject}</p>
                        <p className="text-[11px] opacity-65 line-clamp-2">{email.snippet}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected Email + AI Triage & Confirmed Reply Composer */}
            <div className="lg:col-span-7 glass-card p-6 space-y-5">
              {selectedEmail ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200/60 dark:border-white/10">
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {selectedEmail.subject}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-[#9BAAC4] truncate">
                        From: {selectedEmail.from}
                      </p>
                      {selectedEmail.date && (
                        <p className="text-[11px] text-slate-400 dark:text-[#9BAAC4]/70">
                          {selectedEmail.date}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleTriageEmail(selectedEmail)}
                      disabled={triagingEmailId === selectedEmail.id}
                      style={{ backgroundColor: "var(--accent-primary)", color: "#0F172A" }}
                      className="min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {triagingEmailId === selectedEmail.id
                        ? "Drafting..."
                        : "AI Triage & Draft"}
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl glass-subcard text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                    {selectedEmail.body || selectedEmail.snippet}
                  </div>

                  {emailTriageMap[selectedEmail.id]?.summary && (
                    <div className="p-3.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                        AI Summary · {emailTriageMap[selectedEmail.id].priority} priority
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-100 leading-relaxed">
                        {emailTriageMap[selectedEmail.id].summary}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                      Reply to {selectedEmail.replyToEmail}
                    </label>
                    <textarea
                      rows={4}
                      value={activeDraft}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEmailTriageMap((prev) => ({
                          ...prev,
                          [selectedEmail.id]: {
                            priority: prev[selectedEmail.id]?.priority || "normal",
                            summary: prev[selectedEmail.id]?.summary || "",
                            draft: val,
                          },
                        }));
                      }}
                      placeholder="Write a reply or click AI Triage & Draft above..."
                      className="w-full p-3.5 rounded-2xl glass-subcard text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-[11px] text-slate-500 dark:text-[#9BAAC4]">
                        You will review and confirm before the email is sent.
                      </span>
                      <button
                        type="button"
                        disabled={!activeDraft.trim()}
                        onClick={() => setConfirmSendOpen(true)}
                        style={{ backgroundColor: "var(--accent-secondary)" }}
                        className="min-h-[40px] px-4 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Review &amp; Send
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-[#9BAAC4]">
                  Select an email from the inbox to triage or draft a reply.
                </div>
              )}
            </div>
          </div>
        )
      ) : (
        /* WHATSAPP TRIAGE & SMART REPLY HUB */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Intake + Queue */}
          <div className="lg:col-span-5 space-y-5">
            <form onSubmit={handleAddWhatsApp} className="glass-card p-5 space-y-3.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Log Incoming WhatsApp Message
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={waSender}
                  onChange={(e) => setWaSender(e.target.value)}
                  placeholder="Contact Name"
                  required
                  className="min-h-[40px] px-3 rounded-xl glass-subcard text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="tel"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="Phone (+1555... optional)"
                  className="min-h-[40px] px-3 rounded-xl glass-subcard text-xs text-slate-900 dark:text-white"
                />
              </div>
              <textarea
                rows={3}
                value={waBody}
                onChange={(e) => setWaBody(e.target.value)}
                placeholder="Paste the WhatsApp message you received..."
                required
                className="w-full p-3 rounded-xl glass-subcard text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                style={{ backgroundColor: "var(--accent-primary)", color: "#0F172A" }}
                className="w-full min-h-[40px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add to WhatsApp Triage Queue
              </button>
            </form>

            <div className="glass-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                WhatsApp Queue ({whatsappInbox.length})
              </h2>
              {whatsappInbox.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-[#9BAAC4]">
                  No WhatsApp messages queued yet. Paste one above to generate an instant smart reply.
                </p>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {whatsappInbox.map((item) => {
                    const active = selectedWa?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedWaId(item.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer space-y-1 ${
                          active
                            ? "bg-white text-slate-900 border-white shadow-sm"
                            : "glass-subcard text-slate-900 dark:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate">{item.sender}</span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityBadge(
                              item.priority
                            )}`}
                          >
                            {item.status === "replied" ? "replied" : item.priority || "pending"}
                          </span>
                        </div>
                        <p className="text-xs opacity-75 line-clamp-2">{item.message}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Smart Reply Editor & WhatsApp Handoff */}
          <div className="lg:col-span-7 glass-card p-6 space-y-5">
            {selectedWa ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/60 dark:border-white/10">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {selectedWa.sender}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                      {selectedWa.phone || "No phone number attached"} ·{" "}
                      {new Date(selectedWa.receivedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleTriageWhatsApp(selectedWa)}
                      disabled={triagingWaId === selectedWa.id}
                      style={{ backgroundColor: "var(--accent-primary)", color: "#0F172A" }}
                      className="min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {triagingWaId === selectedWa.id ? "Drafting..." : "AI Smart Reply"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteWhatsAppMessage(selectedWa.id)}
                      aria-label="Delete WhatsApp item"
                      className="min-h-[38px] min-w-[38px] rounded-xl glass-subcard flex items-center justify-center text-slate-500 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl glass-subcard text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                  {selectedWa.message}
                </div>

                {selectedWa.aiSummary && (
                  <div className="p-3.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                      AI Triage · {selectedWa.priority || "normal"} priority
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-100">
                      {selectedWa.aiSummary}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                    Smart Reply Draft
                  </label>
                  <textarea
                    rows={4}
                    value={selectedWa.suggestedReply || ""}
                    onChange={(e) =>
                      onUpdateWhatsAppMessage({
                        ...selectedWa,
                        suggestedReply: e.target.value,
                      })
                    }
                    placeholder="Click AI Smart Reply or compose your response..."
                    className="w-full p-3.5 rounded-2xl glass-subcard text-sm text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWhatsAppMessage({
                        ...selectedWa,
                        status: selectedWa.status === "replied" ? "pending" : "replied",
                      })
                    }
                    className="min-h-[40px] px-3.5 rounded-xl glass-subcard text-xs font-medium inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {selectedWa.status === "replied" ? "Marked Replied" : "Mark as Replied"}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!selectedWa.suggestedReply?.trim()}
                      onClick={() =>
                        void handleCopyText(selectedWa.id, selectedWa.suggestedReply || "")
                      }
                      className="min-h-[40px] px-3.5 rounded-xl glass-subcard text-xs font-medium inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 disabled:opacity-45 cursor-pointer"
                    >
                      {copiedId === selectedWa.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === selectedWa.id ? "Copied" : "Copy Reply"}
                    </button>

                    <a
                      href={buildWhatsAppLink(
                        selectedWa.phone,
                        selectedWa.suggestedReply || ""
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onUpdateWhatsAppMessage({ ...selectedWa, status: "replied" })
                      }
                      style={{ backgroundColor: "var(--accent-secondary)" }}
                      className="min-h-[40px] px-4 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open in WhatsApp
                    </a>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-[#9BAAC4]">
                Add or select a WhatsApp message to analyze and generate a reply.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Explicit Confirmation Dialog before Gmail Send (Required Security/Trust Gate) */}
      {confirmSendOpen && selectedEmail && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Confirm Sending Gmail Reply
              </h3>
              <button
                type="button"
                onClick={() => setConfirmSendOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-2xl glass-subcard space-y-1 text-xs">
              <p className="text-slate-600 dark:text-[#9BAAC4]">
                <strong className="text-slate-900 dark:text-white">To:</strong>{" "}
                {selectedEmail.replyToEmail}
              </p>
              <p className="text-slate-600 dark:text-[#9BAAC4]">
                <strong className="text-slate-900 dark:text-white">Subject:</strong> Re:{" "}
                {selectedEmail.subject}
              </p>
            </div>
            <div className="p-4 rounded-2xl glass-subcard text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap max-h-48 overflow-y-auto">
              {activeDraft}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSendOpen(false)}
                className="min-h-[40px] px-4 rounded-xl glass-subcard text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingEmail}
                onClick={() => void handleConfirmSendGmail()}
                style={{ backgroundColor: "var(--accent-secondary)" }}
                className="min-h-[40px] px-5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingEmail ? "Sending..." : "Confirm & Send Email"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
