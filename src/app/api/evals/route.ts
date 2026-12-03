import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { connection } from "next/server";
import type { EvalReport } from "@/lib/eval";

export async function GET() {
  await connection();

  const resultsPath = path.join(process.cwd(), "evals", "eval_results.json");
  const reportPath = path.join(process.cwd(), "evals", "eval_report.md");

  if (!fs.existsSync(resultsPath)) {
    return NextResponse.json(
      { error: "Evaluation results have not been generated yet." },
      { status: 404 }
    );
  }

  const resultsRaw = fs.readFileSync(resultsPath, "utf8");
  const results = JSON.parse(resultsRaw) as EvalReport;
  const reportMarkdown = fs.existsSync(reportPath)
    ? fs.readFileSync(reportPath, "utf8")
    : "";

  return NextResponse.json({
    results,
    reportMarkdown,
  });
}
