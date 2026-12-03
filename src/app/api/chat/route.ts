import { NextResponse } from "next/server";
import { generateDemoResponse } from "@/lib/demo";
import { evaluateCitations } from "@/lib/eval";
import {
  callGroqChat,
  getGroqConfig,
  type ChatHistoryTurn,
} from "@/lib/groq";
import {
  detectTemporalAndAdversarialFlags,
  loadPromptTemplates,
  renderUserPrompt,
} from "@/lib/prompts";
import { retrievePassages } from "@/lib/rag";

interface ChatRequestBody {
  message?: unknown;
  history?: unknown;
}

function sanitizeHistory(raw: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  const valid: ChatHistoryTurn[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      "role" in item &&
      "content" in item &&
      (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string" &&
      item.content.trim().length > 0
    ) {
      valid.push({
        role: item.role,
        content: item.content.slice(0, 1800),
      });
    }
  }
  return valid.slice(-6);
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const message =
    typeof body.message === "string" ? body.message.trim() : "";

  if (!message) {
    return NextResponse.json(
      { error: "Message is required." },
      { status: 400 }
    );
  }

  if (message.length > 2000) {
    return NextResponse.json(
      { error: "Message exceeds 2000 character limit." },
      { status: 400 }
    );
  }

  const history = sanitizeHistory(body.history);
  const retrieved = retrievePassages(message, 4);
  const flags = detectTemporalAndAdversarialFlags(message);
  const groqConfig = getGroqConfig();

  let answer = "";
  let usedModel = groqConfig.model;
  let fallbackUsed = false;
  let mode: "live" | "demo" = groqConfig.mode;

  if (groqConfig.hasApiKey) {
    try {
      const templates = loadPromptTemplates();
      const userPrompt = renderUserPrompt(
        templates.userPromptTemplate,
        retrieved,
        message,
        flags.notice
      );
      const groqResult = await callGroqChat({
        systemPrompt: templates.systemPrompt,
        userPrompt,
        history,
      });
      answer = groqResult.text;
      usedModel = groqResult.model;
      fallbackUsed = groqResult.fallbackUsed;
      mode = "live";
    } catch (error) {
      console.error("Groq API call failed, falling back to Demo Mode:", error);
      const demo = generateDemoResponse(message, retrieved);
      answer = demo.answer;
      mode = "demo";
      fallbackUsed = true;
    }
  } else {
    const demo = generateDemoResponse(message, retrieved);
    answer = demo.answer;
    mode = "demo";
  }

  const citationEval = evaluateCitations(
    answer,
    retrieved.map((r) => r.id)
  );

  return NextResponse.json({
    answer,
    sources: retrieved,
    citations: citationEval.validIds,
    mode,
    model: mode === "live" ? usedModel : "demo-rag-synthesizer",
    fallbackUsed,
    post2015Detected: flags.isPost2015,
    adversarialDetected: flags.isAdversarial,
    latencyMs: Date.now() - startedAt,
  });
}
