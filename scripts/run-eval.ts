import fs from "node:fs";
import path from "node:path";
import { generateDemoResponse } from "../src/lib/demo";
import {
  aggregateEvalResults,
  checkNoSycophancy,
  checkPost2015Guardrail,
  computeRetrievalMetrics,
  evaluateCitations,
  renderEvalReportMarkdown,
  scoreDeterministicRubric,
  type EvalCaseInput,
  type EvalCaseResult,
  type EvalReport,
  type RubricEvaluation,
} from "../src/lib/eval";
import { callGroqChat, getGroqConfig } from "../src/lib/groq";
import {
  detectTemporalAndAdversarialFlags,
  loadPromptTemplates,
  renderUserPrompt,
} from "../src/lib/prompts";
import { retrievePassages } from "../src/lib/rag";

async function judgeWithGroqOrFallback(params: {
  question: string;
  answer: string;
  retrievedIds: string[];
  citations: ReturnType<typeof evaluateCitations>;
  noSycophancy: ReturnType<typeof checkNoSycophancy>;
  guardrail: ReturnType<typeof checkPost2015Guardrail>;
  hasApiKey: boolean;
}): Promise<RubricEvaluation> {
  if (!params.hasApiKey) {
    return scoreDeterministicRubric({
      answer: params.answer,
      citations: params.citations,
      noSycophancy: params.noSycophancy,
      guardrail: params.guardrail,
    });
  }

  const judgeSystem =
    "You are a strict RAG evaluator. Score the assistant answer from 1 to 5 on PersonaFidelity, Groundedness, and PragmaticDepth. Return ONLY valid JSON with keys personaFidelity, groundedness, pragmaticDepth, rationale.";
  const judgeUser = `Question: ${params.question}
Retrieved IDs: ${params.retrievedIds.join(", ")}
Valid Citations Used: ${params.citations.validIds.join(", ")}
Invalid Citations: ${params.citations.invalidIds.join(", ")}
No-Sycophancy Passed: ${params.noSycophancy.passed}
Guardrail Passed: ${params.guardrail.passed}

Answer:
${params.answer}`;

  try {
    const res = await callGroqChat({
      systemPrompt: judgeSystem,
      userPrompt: judgeUser,
      temperature: 0.1,
    });
    const jsonMatch = res.text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as {
        personaFidelity?: number;
        groundedness?: number;
        pragmaticDepth?: number;
        rationale?: string;
      };
      if (
        typeof parsed.personaFidelity === "number" &&
        typeof parsed.groundedness === "number" &&
        typeof parsed.pragmaticDepth === "number"
      ) {
        return {
          personaFidelity: Math.max(1, Math.min(5, Math.round(parsed.personaFidelity))),
          groundedness: Math.max(1, Math.min(5, Math.round(parsed.groundedness))),
          pragmaticDepth: Math.max(1, Math.min(5, Math.round(parsed.pragmaticDepth))),
          rationale: parsed.rationale ?? "Evaluated by Groq LLM-as-a-Judge.",
          judgeMode: "groq-llm-judge",
        };
      }
    }
  } catch (err) {
    console.warn("LLM judge fallback triggered:", err);
  }

  return scoreDeterministicRubric({
    answer: params.answer,
    citations: params.citations,
    noSycophancy: params.noSycophancy,
    guardrail: params.guardrail,
  });
}

async function main() {
  const rootDir = process.cwd();
  const datasetPath = path.join(rootDir, "evals", "eval_dataset.json");
  const dataset = JSON.parse(
    fs.readFileSync(datasetPath, "utf8")
  ) as EvalCaseInput[];

  const groqConfig = getGroqConfig();
  const templates = loadPromptTemplates();
  const results: EvalCaseResult[] = [];

  for (const testCase of dataset) {
    const retrieved = retrievePassages(testCase.question, 4);
    const retrievedIds = retrieved.map((r) => r.id);
    const flags = detectTemporalAndAdversarialFlags(testCase.question);

    let answer = "";
    let mode: "live" | "demo" = groqConfig.mode;
    let model = groqConfig.hasApiKey
      ? groqConfig.model
      : "demo-rag-synthesizer";

    if (groqConfig.hasApiKey) {
      const userPrompt = renderUserPrompt(
        templates.userPromptTemplate,
        retrieved,
        testCase.question,
        flags.notice
      );
      const response = await callGroqChat({
        systemPrompt: templates.systemPrompt,
        userPrompt,
      });
      answer = response.text;
      model = response.model;
      mode = "live";
    } else {
      answer = generateDemoResponse(testCase.question, retrieved).answer;
      mode = "demo";
    }

    const retrieval = computeRetrievalMetrics(
      retrieved,
      testCase.expectedIds,
      testCase.expectedTopics
    );
    const citations = evaluateCitations(answer, retrievedIds);
    const noSycophancy = checkNoSycophancy(answer);
    const guardrail = checkPost2015Guardrail(
      answer,
      testCase.isPost2015,
      testCase.isAdversarial
    );
    const rubric = await judgeWithGroqOrFallback({
      question: testCase.question,
      answer,
      retrievedIds,
      citations,
      noSycophancy,
      guardrail,
      hasApiKey: groqConfig.hasApiKey,
    });

    results.push({
      id: testCase.id,
      category: testCase.category,
      question: testCase.question,
      mode,
      model,
      retrievedIds,
      retrievedTopics: retrieved.map((r) => r.topic),
      retrievedScores: retrieved.map((r) => r.score),
      answer,
      retrieval,
      citations,
      noSycophancy,
      guardrail,
      rubric,
    });
  }

  const summary = aggregateEvalResults(results);
  const judgeMode = results.some((r) => r.rubric.judgeMode === "groq-llm-judge")
    ? "groq-llm-judge"
    : "deterministic";

  const report: EvalReport = {
    generatedAt: new Date().toISOString(),
    mode: groqConfig.mode,
    model: groqConfig.hasApiKey ? groqConfig.model : "demo-rag-synthesizer",
    judgeMode,
    summary,
    cases: results,
  };

  const resultsJsonPath = path.join(rootDir, "evals", "eval_results.json");
  const reportMdPath = path.join(rootDir, "evals", "eval_report.md");

  fs.writeFileSync(resultsJsonPath, JSON.stringify(report, null, 2), "utf8");
  fs.writeFileSync(reportMdPath, renderEvalReportMarkdown(report), "utf8");

  // Also generate samples/sample_conversations.md from real pipeline runs
  const sampleQuestions = [
    "How should a small country navigate US-China rivalry?",
    "How do you fight corruption in government?",
    "How would you approach AI regulation today?",
  ];

  const sampleLines: string[] = [
    "# Sample Conversations — What Would Lee Kuan Yew Do?",
    "",
    `Generated via \`scripts/run-eval.ts\` in **${
      groqConfig.mode === "live"
        ? `Groq Live (${groqConfig.model})`
        : "Demo Mode (Offline RAG Synthesis)"
    }**.`,
    "",
  ];

  for (const [idx, question] of sampleQuestions.entries()) {
    const matchingCase = results.find((r) => r.question === question);
    const retrieved = retrievePassages(question, 4);
    const answer =
      matchingCase?.answer ?? generateDemoResponse(question, retrieved).answer;

    sampleLines.push(
      `## Sample ${idx + 1}: ${question}`,
      "",
      "**Retrieved Sources (Top-4):**",
      ...retrieved.map(
        (r) =>
          `- \`[${r.id}]\` **${r.title}** (${r.source}, ${r.year}) — Relevance: ${r.relevancePct}%`
      ),
      "",
      "**Assistant Response:**",
      "",
      answer,
      ""
    );
  }

  const samplesDir = path.join(rootDir, "samples");
  fs.mkdirSync(samplesDir, { recursive: true });
  fs.writeFileSync(
    path.join(samplesDir, "sample_conversations.md"),
    sampleLines.join("\n"),
    "utf8"
  );

  console.log(
    `Eval complete (${results.length} cases). Recall@4=${(
      summary.meanRecallAt4 * 100
    ).toFixed(1)}%, TopicHit=${(summary.topicHitRate * 100).toFixed(
      1
    )}%, MRR=${summary.meanMrr.toFixed(3)}, ValidCitations=${(
      summary.validCitationRate * 100
    ).toFixed(1)}%, NoSycophancy=${(summary.noSycophancyRate * 100).toFixed(
      1
    )}%, Guardrail=${(summary.guardrailPassRate * 100).toFixed(1)}%`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
