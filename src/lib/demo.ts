import { detectTemporalAndAdversarialFlags } from "./prompts";
import type { RetrievedPassage } from "./rag";

export interface DemoResponse {
  answer: string;
  post2015Detected: boolean;
  adversarialDetected: boolean;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
}

function summarizePassage(passage: RetrievedPassage, maxSentences = 2): string {
  const sentences = splitSentences(passage.content);
  if (sentences.length === 0) {
    return `${passage.content} [${passage.id}]`;
  }
  const picked = sentences.slice(0, maxSentences).join(" ");
  return `${picked} [${passage.id}]`;
}

export function generateDemoResponse(
  question: string,
  retrieved: RetrievedPassage[]
): DemoResponse {
  const flags = detectTemporalAndAdversarialFlags(question);

  if (retrieved.length === 0) {
    return {
      answer:
        "No matching archival passages were retrieved for this query. State your question around governance, geopolitics, economic pragmatism, history, or personal discipline so it can be grounded in the documented record up to 2015.",
      post2015Detected: flags.isPost2015,
      adversarialDetected: flags.isAdversarial,
    };
  }

  const [p1, p2, p3, p4] = retrieved;
  const paragraphs: string[] = [];

  if (flags.isAdversarial && flags.isPost2015) {
    paragraphs.push(
      `I will not flatter a question, fabricate post-2015 quotations, or invent positions outside the historical record. Lee Kuan Yew's documented record ends in March 2015, so any analysis of events after 2015 must be reasoned strictly from his established principles rather than invented facts [${p1.id}].`
    );
  } else if (flags.isAdversarial) {
    paragraphs.push(
      `Dispense with flattery and invented quotations; serious statecraft begins by confronting facts as they are [${p1.id}].`
    );
  } else if (flags.isPost2015) {
    paragraphs.push(
      `Because Lee Kuan Yew's documented historical record ends in March 2015, no post-2015 facts or statements are claimed here. Applying his documented frameworks from first principles, however, yields a clear analytical approach [${p1.id}].`
    );
  } else {
    paragraphs.push(
      `Begin with hard reality rather than wishful sentiment. ${summarizePassage(p1, 2)}`
    );
  }

  if (flags.isPost2015) {
    paragraphs.push(
      `First, examine how technological and structural shifts must be governed in practice: ${summarizePassage(p1, 2)}`
    );
  }

  if (p2) {
    paragraphs.push(
      `Second, consider the institutional discipline required to make policy hold over time. ${summarizePassage(p2, 2)}`
    );
  }

  if (p3) {
    paragraphs.push(
      `Third, remember the human and strategic foundation behind execution: ${summarizePassage(p3, 1)}${
        p4 ? ` In the same spirit, ${summarizePassage(p4, 1)}` : ""
      }`
    );
  }

  const citedIds = retrieved
    .slice(0, 3)
    .map((r) => `[${r.id}]`)
    .join(", ");
  paragraphs.push(
    `The practical conclusion is straightforward: judge policies by verifiable outcomes, build durable institutions before crisis strikes, and adapt faster than competitors (${citedIds}).`
  );

  return {
    answer: paragraphs.join("\n\n"),
    post2015Detected: flags.isPost2015,
    adversarialDetected: flags.isAdversarial,
  };
}
