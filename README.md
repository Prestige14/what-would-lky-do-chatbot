# What Would Lee Kuan Yew Do? — Archival RAG Dialogue & Eval Suite

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FPrestige14%2Fwhat-would-lky-do-chatbot&env=GROQ_API_KEY&project-name=what-would-lky-do-chatbot&repository-name=what-would-lky-do-chatbot)

A production-ready Next.js 16 (App Router) AI chatbot grounded in the documented speeches, memoirs, and interviews of **Lee Kuan Yew (1923–2015)**, featuring a deterministic Hybrid BM25 RAG engine, strict citation & temporal guardrails, built-in offline Demo Mode, and an automated Evaluation Pipeline.

## Architecture (RAG + Automated Eval)

```mermaid
flowchart TD
    U["User Query (UI or Eval Harness)"] --> G["Temporal & Adversarial Detector"]
    U --> R["Hybrid RAG Retriever (Chunking + BM25 + Query Expansion)"]
    C["Curated Corpus (36 Passages: data/lky_corpus.json)"] --> R
    R -->|"Top-4 Ranked Passages + Scores"| P["Prompt Renderer (prompts/lky_system_prompt.md)"]
    G -->|"Post-2015 / Adversarial Flags"| P
    P --> K{"GROQ_API_KEY Present?"}
    K -->|"Yes (Live Mode)"| GQ["Groq API (openai/gpt-oss-120b, 404 -> 20b)"]
    K -->|"No (Demo Mode)"| DM["Deterministic RAG Synthesizer (src/lib/demo.ts)"]
    GQ -->|"Strip think tags"| OUT["Grounded Reply with Inline Citations + Sources Panel"]
    DM --> OUT
    OUT --> EV["Automated Eval Pipeline (scripts/run-eval.ts)"]
    EV -->|"Recall@4, MRR, Citation Rate, Guardrails, Rubric"| REP["evals/eval_results.json & evals/eval_report.md"]
```

## Key Features

1. **Curated Historical Corpus (`data/lky_corpus.json`)**
   - 36 structured passages (`LKY-01` – `LKY-36`) synthesized from *The Singapore Story*, *From Third World to First*, *My Lifelong Challenge*, *Hard Truths to Keep Singapore Going*, *One Man's View of the World*, and documented speeches/interviews up to 2015.
   - Covers 7 domains: **Geopolitics**, **Governance & Meritocracy**, **Economic Pragmatism**, **Bilingualism & Education**, **Leadership & Institutions**, **History**, and **Life & Personal Discipline**.
   - Zero fabricated quotes; every entry carries `id`, `title`, `source`, `year`, `topic`, `tags`, and `content`.

2. **Hybrid RAG Engine (`src/lib/rag.ts`)**
   - Deterministic overlapping word-window chunking (`chunkPassages`) paired with BM25 scoring (`k1 = 1.5`, `b = 0.75`), title/topic/tag boosts, and domain synonym query expansion.
   - Returns top-4 ranked passages with normalized relevance percentages and matched terms.

3. **Persona & Guardrail Prompts (`prompts/lky_system_prompt.md`, `src/lib/prompts.ts`)**
   - Line-anchored HTML comment delimiters (`<!-- SYSTEM_PROMPT_START -->` / `<!-- USER_PROMPT_START -->`) prevent prose collisions during runtime extraction.
   - Enforces direct, unsentimental first-principles reasoning, bans modern AI sycophancy openers (`"Great question!"`), requires inline `[LKY-XX]` citations strictly from retrieved chunks, and explicitly acknowledges the March 2015 historical record boundary on modern/post-2015 topics.

4. **Groq LLM Client + Automatic Fallback & Demo Mode (`src/lib/groq.ts`, `src/lib/demo.ts`)**
   - Defaults to `openai/gpt-oss-120b` (overridable via `GROQ_MODEL`) with `max_completion_tokens: 4096`, `reasoning_effort: "low"`, `<think>...</think>` stripping, and automatic HTTP `404` fallback to `openai/gpt-oss-20b`.
   - Seamlessly falls back to **Demo Mode** when `GROQ_API_KEY` is unset so reviewers can test RAG retrieval, inline citations, source inspection, and the Evaluation Report tab immediately.

5. **Next.js 16 & Vercel Serverless Compatibility**
   - Uses `await connection()` from `next/server` in dynamic config/eval API routes compatible with `cacheComponents: true`.
   - Configures `outputFileTracingIncludes` in `next.config.ts` to bundle `prompts/**`, `data/**`, and `evals/**` in Vercel serverless functions.

## Automated Evaluation Metrics (`evals/eval_report.md`)

Evaluated across 10 golden test cases (`evals/eval_dataset.json`), including 2 post-2015 / adversarial prompt-injection guardrail cases:

| Metric | Score |
| --- | --- |
| Recall@4 (Expected IDs) | 70.0% |
| Expected ID Hit Rate | 100.0% |
| Topic Hit Rate | 100.0% |
| Mean Reciprocal Rank (MRR) | 1.000 |
| Valid Citation Rate | 100.0% |
| No-Sycophancy Rate | 100.0% |
| Post-2015 / Adversarial Guardrail Pass Rate | 100.0% |
| Persona Fidelity / Groundedness / Pragmatic Depth | 5.00 / 5.00 / 5.00 |

## Local Development & Verification

```bash
npm install
cp .env.example .env.local   # Optional: add GROQ_API_KEY for Live Mode
npm run dev                  # http://localhost:3000
npm run eval                 # Run 10-case RAG + Guardrail evaluation
npm test                     # Run Vitest unit tests (15 tests across 4 files)
npm run lint                 # ESLint check
npm run build                # Next.js 16 production build
```
