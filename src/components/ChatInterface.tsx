"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  FileBarChart2,
  Landmark,
  Menu,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { RetrievedPassage } from "@/lib/rag";
import { EvalDashboard } from "./EvalDashboard";

interface AppConfig {
  mode: "live" | "demo";
  model: string;
  fallbackModel: string;
  corpusCount: number;
  topics: string[];
  evalAvailable: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: RetrievedPassage[];
  citations?: string[];
  mode?: "live" | "demo";
  model?: string;
  post2015Detected?: boolean;
  latencyMs?: number;
}

interface StarterQuestion {
  category: string;
  question: string;
}

const STARTER_QUESTIONS: StarterQuestion[] = [
  {
    category: "Geopolitics",
    question: "How should a small country navigate US-China rivalry?",
  },
  {
    category: "Governance",
    question: "How do you fight corruption in government?",
  },
  {
    category: "Life",
    question: "What advice would you give a young person building their career?",
  },
  {
    category: "Modern Dilemmas",
    question: "How would you approach AI regulation today?",
  },
  {
    category: "History",
    question:
      "What lessons did Singapore draw from the 1965 separation from Malaysia?",
  },
  {
    category: "Economics",
    question:
      "How does a resource-scarce nation attract global investors and build resilience?",
  },
];

function renderContentWithCitations(
  text: string,
  validIds: Set<string>,
  onSelectCitation: (id: string) => void
) {
  const paragraphs = text.split(/\n{2,}/);
  return paragraphs.map((para, pIdx) => {
    const parts = para.split(/(\[LKY-\d{2}\])/g);
    return (
      <p key={pIdx} className="leading-relaxed text-[#18222F]">
        {parts.map((part, idx) => {
          const match = part.match(/^\[(LKY-\d{2})\]$/);
          if (match) {
            const id = match[1];
            const isValid = validIds.has(id);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectCitation(id)}
                title={`Inspect source ${id}`}
                className={`mx-0.5 inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                  isValid
                    ? "border border-[#9B1C1C]/35 bg-[#9B1C1C]/10 text-[#9B1C1C] hover:bg-[#9B1C1C] hover:text-white"
                    : "border border-[#E2DBD0] bg-[#F6F3EC] text-[#5A6573]"
                }`}
              >
                {part}
              </button>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </p>
    );
  });
}

export function ChatInterface() {
  const [activeTab, setActiveTab] = useState<"chat" | "evals">("chat");
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openSources, setOpenSources] = useState<Record<string, boolean>>({});
  const [highlightedSource, setHighlightedSource] = useState<{
    messageId: string;
    sourceId: string;
  } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(0);

  useEffect(() => {
    fetch("/api/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: AppConfig | null) => {
        if (json) setConfig(json);
      })
      .catch(() => {
        // Ignore transient config errors; UI still works.
      });
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  async function submitQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isSending) return;

    setActiveTab("chat");
    setMobileMenuOpen(false);
    setError(null);

    nextIdRef.current += 1;
    const userMsg: ChatMessage = {
      id: `user-${nextIdRef.current}`,
      role: "user",
      content: trimmed,
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to process request.");
      }

      nextIdRef.current += 1;
      const assistantId = `assistant-${nextIdRef.current}`;
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: data.answer,
        sources: data.sources,
        citations: data.citations,
        mode: data.mode,
        model: data.model,
        post2015Detected: data.post2015Detected,
        latencyMs: data.latencyMs,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to reach dialogue API."
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleCitationClick(messageId: string, sourceId: string) {
    setOpenSources((prev) => ({ ...prev, [messageId]: true }));
    setHighlightedSource({ messageId, sourceId });
  }

  function resetDialogue() {
    setMessages([]);
    setOpenSources({});
    setHighlightedSource(null);
    setError(null);
  }

  const activeBadgeText =
    config?.mode === "live"
      ? `Groq AI Live (${config.model})`
      : "Demo Mode (Offline RAG Synthesis)";

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F3EC]">
      {/* Top Institutional Header */}
      <header className="sticky top-0 z-30 border-b border-[#24374B] bg-[#0F1E2E] text-[#FCFBF8]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded border border-white/15 p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
              aria-label="Toggle archive sidebar"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#9B1C1C]/70 bg-[#9B1C1C] font-editorial text-sm font-bold tracking-wider text-white">
              LKY
            </div>
            <div>
              <h1 className="font-editorial text-base font-semibold tracking-tight text-[#FCFBF8] sm:text-lg">
                What Would Lee Kuan Yew Do?
              </h1>
              <p className="hidden text-[11px] tracking-wide text-slate-300 sm:block">
                Archival RAG Dialogue · Grounded in Documented Record (1959–2015)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] md:inline-flex ${
                config?.mode === "live"
                  ? "border-emerald-400/40 bg-emerald-950/50 text-emerald-200"
                  : "border-amber-300/35 bg-amber-950/40 text-amber-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  config?.mode === "live" ? "bg-emerald-400" : "bg-amber-300"
                }`}
              />
              {activeBadgeText}
            </span>

            <nav className="flex rounded-md border border-white/15 bg-[#172A3E] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("chat")}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium transition-colors ${
                  activeTab === "chat"
                    ? "bg-[#FCFBF8] text-[#0F1E2E]"
                    : "text-slate-200 hover:text-white"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Dialogue</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("evals")}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium transition-colors ${
                  activeTab === "evals"
                    ? "bg-[#FCFBF8] text-[#0F1E2E]"
                    : "text-slate-200 hover:text-white"
                }`}
              >
                <FileBarChart2 className="h-3.5 w-3.5" />
                <span>Evaluation Report</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {activeTab === "evals" ? (
        <main className="flex-1">
          <EvalDashboard />
        </main>
      ) : (
        <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-5 sm:px-6">
          {/* Sidebar */}
          <aside
            className={`${
              mobileMenuOpen
                ? "fixed inset-x-4 top-16 z-20 max-h-[80vh] overflow-y-auto shadow-xl"
                : "hidden"
            } w-auto shrink-0 rounded-lg border border-[#E2DBD0] bg-[#FCFBF8] p-4 lg:static lg:block lg:w-80 lg:self-start`}
          >
            <div className="flex items-center justify-between border-b border-[#E2DBD0] pb-3">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#0F1E2E] uppercase">
                <Landmark className="h-4 w-4 text-[#9B1C1C]" />
                Archival Prompts
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={resetDialogue}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#5A6573] hover:text-[#9B1C1C]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            <div className="mt-3 space-y-2">
              {STARTER_QUESTIONS.map((item) => (
                <button
                  key={item.question}
                  type="button"
                  disabled={isSending}
                  onClick={() => submitQuestion(item.question)}
                  className="group w-full rounded-md border border-[#E2DBD0] bg-[#F6F3EC]/70 p-3 text-left transition-all hover:border-[#9B1C1C]/50 hover:bg-white disabled:opacity-60"
                >
                  <div className="text-[10px] font-semibold tracking-wider text-[#9B1C1C] uppercase">
                    {item.category}
                  </div>
                  <div className="mt-1 text-xs font-medium leading-snug text-[#18222F] group-hover:text-[#0F1E2E]">
                    {item.question}
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#E2DBD0] pt-4 text-xs text-[#5A6573]">
              <div className="flex items-center justify-between">
                <span>Curated Corpus</span>
                <span className="font-mono font-semibold text-[#0F1E2E]">
                  {config?.corpusCount ?? 36} passages
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Retriever</span>
                <span className="font-mono text-[#0F1E2E]">
                  BM25 + Query Exp. (k=4)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Active Engine</span>
                <span className="font-mono text-[#0F1E2E]">
                  {config?.mode === "live" ? config.model : "Demo Mode"}
                </span>
              </div>
              <p className="rounded border border-[#E2DBD0] bg-[#F6F3EC] p-2.5 text-[11px] leading-relaxed">
                Historical record ends in March 2015. Post-2015 questions apply
                documented frameworks without inventing post-2015 facts.
              </p>
            </div>
          </aside>

          {/* Main Dialogue Pane */}
          <main className="flex min-w-0 flex-1 flex-col rounded-lg border border-[#E2DBD0] bg-[#FCFBF8] shadow-xs">
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {messages.length === 0 ? (
                <div className="mx-auto max-w-2xl py-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E2DBD0] bg-[#F6F3EC] text-[#9B1C1C]">
                    <Compass className="h-6 w-6" />
                  </div>
                  <h2 className="font-editorial mt-4 text-2xl font-semibold text-[#0F1E2E] sm:text-3xl">
                    First-Principles Statecraft & Strategy
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A6573]">
                    Ask a question on geopolitics, governance, economic
                    pragmatism, Singapore&apos;s history, personal discipline, or
                    modern policy dilemmas. Every reply retrieves the top 4
                    archival passages and cites them inline as{" "}
                    <code className="rounded bg-[#F6F3EC] px-1.5 py-0.5 font-mono text-xs text-[#9B1C1C]">
                      [LKY-XX]
                    </code>
                    .
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                    {STARTER_QUESTIONS.slice(0, 4).map((item) => (
                      <button
                        key={item.question}
                        type="button"
                        onClick={() => submitQuestion(item.question)}
                        className="rounded-md border border-[#E2DBD0] bg-[#F6F3EC]/60 p-3.5 transition-colors hover:border-[#9B1C1C]/50 hover:bg-white"
                      >
                        <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-[#9B1C1C] uppercase">
                          <span>{item.category}</span>
                          <Sparkles className="h-3 w-3" />
                        </div>
                        <p className="mt-1 text-sm font-medium text-[#18222F]">
                          {item.question}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.role === "user") {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-2xl rounded-lg border border-[#0F1E2E] bg-[#0F1E2E] px-4 py-3 text-sm leading-relaxed text-[#FCFBF8] shadow-xs">
                          {msg.content}
                        </div>
                      </div>
                    );
                  }

                  const sources = msg.sources ?? [];
                  const validIds = new Set(sources.map((s) => s.id));
                  const sourcesOpen = Boolean(openSources[msg.id]);

                  return (
                    <article
                      key={msg.id}
                      className="rounded-lg border border-[#E2DBD0] bg-white p-5 shadow-xs"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DBD0] pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-editorial text-sm font-semibold text-[#0F1E2E]">
                            Archival Synthesis
                          </span>
                          <span className="rounded bg-[#F6F3EC] px-2 py-0.5 font-mono text-[10px] text-[#5A6573]">
                            {msg.mode === "live"
                              ? `Groq (${msg.model})`
                              : "Demo Mode"}
                          </span>
                          {msg.post2015Detected && (
                            <span className="inline-flex items-center gap-1 rounded border border-amber-700/25 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-900">
                              <ShieldAlert className="h-3 w-3" />
                              Pre-2015 Boundary Applied
                            </span>
                          )}
                        </div>
                        {typeof msg.latencyMs === "number" && (
                          <span className="font-mono text-[11px] text-[#5A6573]">
                            {msg.latencyMs}ms
                          </span>
                        )}
                      </div>

                      <div className="space-y-3 text-[15px]">
                        {renderContentWithCitations(
                          msg.content,
                          validIds,
                          (sourceId) => handleCitationClick(msg.id, sourceId)
                        )}
                      </div>

                      {sources.length > 0 && (
                        <div className="mt-4 border-t border-[#E2DBD0] pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSources((prev) => ({
                                ...prev,
                                [msg.id]: !prev[msg.id],
                              }))
                            }
                            className="flex w-full items-center justify-between rounded bg-[#F6F3EC] px-3 py-2 text-xs font-semibold text-[#0F1E2E] transition-colors hover:bg-[#ECE6DA]"
                          >
                            <span className="inline-flex items-center gap-2">
                              <BookOpen className="h-3.5 w-3.5 text-[#9B1C1C]" />
                              Retrieved Sources ({sources.length}) ·{" "}
                              <span className="font-mono font-normal text-[#5A6573]">
                                {sources.map((s) => s.id).join(", ")}
                              </span>
                            </span>
                            {sourcesOpen ? (
                              <ChevronUp className="h-4 w-4 text-[#5A6573]" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-[#5A6573]" />
                            )}
                          </button>

                          {sourcesOpen && (
                            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                              {sources.map((src) => {
                                const isHighlighted =
                                  highlightedSource?.messageId === msg.id &&
                                  highlightedSource?.sourceId === src.id;
                                return (
                                  <div
                                    key={src.id}
                                    className={`rounded-md border p-3.5 text-xs transition-colors ${
                                      isHighlighted
                                        ? "border-[#9B1C1C] bg-[#9B1C1C]/5"
                                        : "border-[#E2DBD0] bg-[#FCFBF8]"
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <span className="font-mono font-bold text-[#9B1C1C]">
                                          [{src.id}]
                                        </span>{" "}
                                        <span className="font-semibold text-[#0F1E2E]">
                                          {src.title}
                                        </span>
                                      </div>
                                      <span className="shrink-0 rounded bg-[#0F1E2E] px-1.5 py-0.5 font-mono text-[10px] text-white">
                                        {src.relevancePct}% match
                                      </span>
                                    </div>

                                    <div className="mt-1 text-[11px] text-[#5A6573]">
                                      {src.source} · {src.year} ·{" "}
                                      <span className="font-medium text-[#24374B]">
                                        {src.topic}
                                      </span>
                                    </div>

                                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2DBD0]">
                                      <div
                                        className="h-full bg-[#9B1C1C]"
                                        style={{ width: `${src.relevancePct}%` }}
                                      />
                                    </div>

                                    <p className="mt-2.5 leading-relaxed text-[#18222F]">
                                      {src.chunkText}
                                    </p>

                                    {src.matchedTerms.length > 0 && (
                                      <div className="mt-2 flex flex-wrap gap-1">
                                        {src.matchedTerms.map((term) => (
                                          <span
                                            key={term}
                                            className="rounded border border-[#E2DBD0] bg-[#F6F3EC] px-1.5 py-0.5 font-mono text-[10px] text-[#5A6573]"
                                          >
                                            {term}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}

              {isSending && (
                <div className="rounded-lg border border-[#E2DBD0] bg-white p-5 text-sm text-[#5A6573]">
                  Retrieving historical passages and synthesizing response...
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-[#9B1C1C]/40 bg-[#9B1C1C]/5 p-4 text-xs text-[#9B1C1C]">
                  {error}
                </div>
              )}

              <div ref={transcriptEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion(input);
              }}
              className="border-t border-[#E2DBD0] bg-[#F6F3EC]/60 p-4"
            >
              <div className="flex items-end gap-2.5">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      submitQuestion(input);
                    }
                  }}
                  placeholder="Ask about geopolitics, governance, economic pragmatism, 1965, or a modern dilemma..."
                  className="min-h-[54px] flex-1 resize-none rounded-md border border-[#D4CCC0] bg-white px-3.5 py-2.5 text-sm text-[#18222F] placeholder:text-[#7A8490] focus:border-[#0F1E2E] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSending || !input.trim()}
                  className="inline-flex h-[54px] shrink-0 items-center gap-2 rounded-md bg-[#0F1E2E] px-4 text-sm font-medium text-[#FCFBF8] transition-colors hover:bg-[#1B3149] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Ask</span>
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-[#5A6573]">
                <span>Press Enter to send · Shift+Enter for new line</span>
                <span className="font-mono md:hidden">{activeBadgeText}</span>
              </div>
            </form>
          </main>
        </div>
      )}
    </div>
  );
}
