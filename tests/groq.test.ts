import { afterEach, describe, expect, it, vi } from "vitest";
import {
  callGroqChat,
  DEFAULT_GROQ_MODEL,
  FALLBACK_GROQ_MODEL,
  getGroqConfig,
  stripThinkTags,
} from "../src/lib/groq";

describe("Groq Client & Think-Tag Stripping", () => {
  const originalKey = process.env.GROQ_API_KEY;
  const originalModel = process.env.GROQ_MODEL;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;

    if (originalModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = originalModel;
  });

  it("strips closed and unclosed <think> tags cleanly", () => {
    const raw = `<think>Internal chain of thought\nmultiple lines</think>\nDirect answer [LKY-01].`;
    expect(stripThinkTags(raw)).toBe("Direct answer [LKY-01].");

    const unclosed = `Answer start [LKY-02]. <think>truncated reasoning`;
    expect(stripThinkTags(unclosed)).toBe("Answer start [LKY-02].");
  });

  it("uses openai/gpt-oss-120b by default and allows GROQ_MODEL override", () => {
    delete process.env.GROQ_API_KEY;
    delete process.env.GROQ_MODEL;
    const def = getGroqConfig();
    expect(def.mode).toBe("demo");
    expect(def.model).toBe(DEFAULT_GROQ_MODEL);
    expect(def.fallbackModel).toBe(FALLBACK_GROQ_MODEL);

    process.env.GROQ_API_KEY = "gsk_test_123";
    process.env.GROQ_MODEL = "openai/custom-model";
    const custom = getGroqConfig();
    expect(custom.mode).toBe("live");
    expect(custom.model).toBe("openai/custom-model");
  });

  it("sends required reasoning parameters and falls back on HTTP 404 to openai/gpt-oss-20b", async () => {
    const calls: Array<{ model: string; max_completion_tokens: number; reasoning_effort: string }> = [];

    const mockFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body)) as {
        model: string;
        max_completion_tokens: number;
        reasoning_effort: string;
      };
      calls.push({
        model: payload.model,
        max_completion_tokens: payload.max_completion_tokens,
        reasoning_effort: payload.reasoning_effort,
      });

      if (payload.model === DEFAULT_GROQ_MODEL) {
        return new Response(JSON.stringify({ error: { message: "Model not found" } }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: "<think>checking citation</think>Pragmatism requires clean institutions [LKY-07].",
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const result = await callGroqChat({
      systemPrompt: "System",
      userPrompt: "User",
      apiKey: "gsk_test_123",
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(2);
    expect(calls[0]).toEqual({
      model: DEFAULT_GROQ_MODEL,
      max_completion_tokens: 4096,
      reasoning_effort: "low",
    });
    expect(calls[1]?.model).toBe(FALLBACK_GROQ_MODEL);
    expect(result.fallbackUsed).toBe(true);
    expect(result.model).toBe(FALLBACK_GROQ_MODEL);
    expect(result.text).toBe("Pragmatism requires clean institutions [LKY-07].");
  });
});
