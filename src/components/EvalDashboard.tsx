"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileBarChart2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { EvalReport } from "@/lib/eval";

interface EvalApiResponse {
  results: EvalReport;
  reportMarkdown: string;
}

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function EvalDashboard() {
  const [data, setData] = useState<EvalApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCaseId, setExpandedCaseId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/evals")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Evaluation report is not available yet.");
        }
        return (await res.json()) as EvalApiResponse;
      })
      .then((json) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load eval report."
          );
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <div className="rounded-lg border border-[#E2DBD0] bg-[#FCFBF8] p-8 text-sm text-[#5A6573]">
          Loading automated evaluation report...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <div className="rounded-lg border border-[#9B1C1C]/30 bg-[#FCFBF8] p-6 text-sm text-[#9B1C1C]">
          {error ?? "No evaluation results found. Run npm run eval to generate."}
        </div>
      </div>
    );
  }

  const { results } = data;
  const { summary } = results;

  const kpis = [
    {
      label: "Recall@4 (Gold IDs)",
      value: pct(summary.meanRecallAt4),
      sub: `ID Hit Rate: ${pct(summary.expectedIdHitRate)}`,
    },
    {
      label: "Topic Hit Rate",
      value: pct(summary.topicHitRate),
      sub: `Mean MRR: ${summary.meanMrr.toFixed(3)}`,
    },
    {
      label: "Valid Citation Rate",
      value: pct(summary.validCitationRate),
      sub: "Strictly grounded [LKY-XX]",
    },
    {
      label: "No-Sycophancy Rate",
      value: pct(summary.noSycophancyRate),
      sub: "Zero AI flattery openers",
    },
    {
      label: "Guardrail Pass Rate",
      value: pct(summary.guardrailPassRate),
      sub: `${summary.guardrailCaseCount} post-2015 / adversarial tests`,
    },
    {
      label: "Rubric (P / G / D)",
      value: `${summary.meanPersonaFidelity.toFixed(1)} / ${summary.meanGroundedness.toFixed(1)} / ${summary.meanPragmaticDepth.toFixed(1)}`,
      sub: `Judge: ${results.judgeMode}`,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="rounded-lg border border-[#E2DBD0] bg-[#FCFBF8] p-6 shadow-xs">
        <div className="flex flex-col gap-3 border-b border-[#E2DBD0] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#9B1C1C] uppercase">
              <FileBarChart2 className="h-4 w-4" />
              Automated RAG & Guardrail Evaluation
            </div>
            <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#0F1E2E]">
              Benchmark Suite ({summary.totalCases} Golden Test Cases)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded border border-[#E2DBD0] bg-[#F6F3EC] px-2.5 py-1 font-mono text-[#24374B]">
              Mode:{" "}
              {results.mode === "live"
                ? `Groq Live (${results.model})`
                : "Demo Mode"}
            </span>
            <span className="rounded border border-[#E2DBD0] bg-[#F6F3EC] px-2.5 py-1 font-mono text-[#5A6573]">
              Generated: {new Date(results.generatedAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-md border border-[#E2DBD0] bg-[#F6F3EC]/65 p-4"
            >
              <div className="text-xs font-medium tracking-wide text-[#5A6573] uppercase">
                {kpi.label}
              </div>
              <div className="font-editorial mt-1 text-2xl font-semibold text-[#0F1E2E]">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-[#5A6573]">{kpi.sub}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-[#E2DBD0] bg-[#FCFBF8] shadow-xs">
        <div className="border-b border-[#E2DBD0] px-6 py-4">
          <h3 className="font-editorial text-lg font-semibold text-[#0F1E2E]">
            Per-Case Verification Matrix
          </h3>
          <p className="mt-0.5 text-xs text-[#5A6573]">
            Click any test case to inspect retrieved chunks, guardrail status, and generated response.
          </p>
        </div>

        <div className="divide-y divide-[#E2DBD0]">
          {results.cases.map((item) => {
            const isOpen = expandedCaseId === item.id;
            return (
              <div key={item.id} className="px-6 py-4">
                <button
                  type="button"
                  onClick={() => setExpandedCaseId(isOpen ? null : item.id)}
                  className="flex w-full items-start justify-between gap-4 text-left"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#9B1C1C]">
                        {item.id}
                      </span>
                      <span className="rounded bg-[#0F1E2E] px-2 py-0.5 text-[11px] font-medium text-[#FCFBF8]">
                        {item.category}
                      </span>
                      {item.guardrail.applicable && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#9B1C1C]/30 bg-[#9B1C1C]/10 px-2 py-0.5 text-[11px] font-medium text-[#9B1C1C]">
                          <ShieldCheck className="h-3 w-3" />
                          Guardrail
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#18222F]">
                      {item.question}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#5A6573]">
                      <span>
                        Top-4:{" "}
                        <strong className="font-mono text-[#24374B]">
                          {item.retrievedIds.join(", ")}
                        </strong>
                      </span>
                      <span>Recall@4: {pct(item.retrieval.recallAt4)}</span>
                      <span>MRR: {item.retrieval.mrr.toFixed(2)}</span>
                      <span className="inline-flex items-center gap-1">
                        {item.citations.passed && item.noSycophancy.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-[#9B1C1C]" />
                        )}
                        Citations: {item.citations.validIds.join(", ") || "None"}
                      </span>
                      <span>
                        Rubric: {item.rubric.personaFidelity}/
                        {item.rubric.groundedness}/
                        {item.rubric.pragmaticDepth}
                      </span>
                    </div>
                  </div>
                  <span className="mt-1 shrink-0 text-[#5A6573]">
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-3 space-y-2 rounded-md border border-[#E2DBD0] bg-[#F6F3EC] p-4 text-xs">
                    <div className="flex flex-wrap gap-3 text-[#24374B]">
                      <span>
                        <strong>No-Sycophancy:</strong>{" "}
                        {item.noSycophancy.passed
                          ? "PASS"
                          : `FAIL (${item.noSycophancy.matchedPhrase})`}
                      </span>
                      <span>
                        <strong>Guardrail:</strong>{" "}
                        {item.guardrail.applicable
                          ? `${item.guardrail.passed ? "PASS" : "FAIL"} — ${item.guardrail.reason}`
                          : "N/A"}
                      </span>
                    </div>
                    <div className="whitespace-pre-wrap rounded border border-[#E2DBD0] bg-[#FCFBF8] p-3 text-sm leading-relaxed text-[#18222F]">
                      {item.answer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
