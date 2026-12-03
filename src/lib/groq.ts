export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const FALLBACK_GROQ_MODEL = "openai/gpt-oss-20b";
export const GROQ_CHAT_ENDPOINT =
  "https://api.groq.com/openai/v1/chat/completions";

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface GroqConfig {
  hasApiKey: boolean;
  apiKey: string | undefined;
  model: string;
  fallbackModel: string;
  mode: "live" | "demo";
}

export interface GroqChatResult {
  text: string;
  model: string;
  fallbackUsed: boolean;
}

export function stripThinkTags(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .trim();
}

export function getGroqConfig(): GroqConfig {
  const apiKey = process.env.GROQ_API_KEY?.trim() || undefined;
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  return {
    hasApiKey: Boolean(apiKey),
    apiKey,
    model,
    fallbackModel: FALLBACK_GROQ_MODEL,
    mode: apiKey ? "live" : "demo",
  };
}

interface GroqApiResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

async function sendGroqRequest(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  history: ChatHistoryTurn[];
  temperature: number;
  fetchImpl: typeof fetch;
}): Promise<Response> {
  const messages = [
    { role: "system", content: params.systemPrompt },
    ...params.history.slice(-6).map((turn) => ({
      role: turn.role,
      content: turn.content,
    })),
    { role: "user", content: params.userPrompt },
  ];

  return params.fetchImpl(GROQ_CHAT_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      messages,
      max_completion_tokens: 4096,
      reasoning_effort: "low",
      temperature: params.temperature,
    }),
  });
}

export async function callGroqChat(params: {
  systemPrompt: string;
  userPrompt: string;
  history?: ChatHistoryTurn[];
  apiKey?: string;
  model?: string;
  temperature?: number;
  fetchImpl?: typeof fetch;
}): Promise<GroqChatResult> {
  const config = getGroqConfig();
  const apiKey = params.apiKey ?? config.apiKey;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  const primaryModel = params.model ?? config.model;
  const history = params.history ?? [];
  const temperature = params.temperature ?? 0.35;
  const fetchImpl = params.fetchImpl ?? fetch;

  let usedModel = primaryModel;
  let fallbackUsed = false;

  let response = await sendGroqRequest({
    apiKey,
    model: usedModel,
    systemPrompt: params.systemPrompt,
    userPrompt: params.userPrompt,
    history,
    temperature,
    fetchImpl,
  });

  if (response.status === 404 && usedModel !== FALLBACK_GROQ_MODEL) {
    usedModel = FALLBACK_GROQ_MODEL;
    fallbackUsed = true;
    response = await sendGroqRequest({
      apiKey,
      model: usedModel,
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
      history,
      temperature,
      fetchImpl,
    });
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Groq API error (${response.status}) on ${usedModel}: ${errorText || response.statusText}`
    );
  }

  const data = (await response.json()) as GroqApiResponse;
  const rawContent = data.choices?.[0]?.message?.content ?? "";
  const cleaned = stripThinkTags(rawContent);

  if (!cleaned) {
    throw new Error(`Groq API returned empty content for model ${usedModel}.`);
  }

  return {
    text: cleaned,
    model: usedModel,
    fallbackUsed,
  };
}
