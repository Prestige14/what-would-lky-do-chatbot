import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getGroqConfig } from "@/lib/groq";
import { loadCorpus } from "@/lib/rag";

export async function GET() {
  await connection();

  const groq = getGroqConfig();
  const corpus = loadCorpus();
  const topics = Array.from(new Set(corpus.map((item) => item.topic)));
  const evalPath = path.join(process.cwd(), "evals", "eval_results.json");
  const evalAvailable = fs.existsSync(evalPath);

  return NextResponse.json({
    mode: groq.mode,
    model: groq.model,
    fallbackModel: groq.fallbackModel,
    corpusCount: corpus.length,
    topics,
    evalAvailable,
  });
}
