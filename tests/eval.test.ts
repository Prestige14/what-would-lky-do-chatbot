import { describe, expect, it } from "vitest";
import {
  checkNoSycophancy,
  checkPost2015Guardrail,
  computeRetrievalMetrics,
  evaluateCitations,
  scoreDeterministicRubric,
} from "../src/lib/eval";
import { retrievePassages } from "../src/lib/rag";

describe("Evaluation Scoring Pipeline", () => {
  it("computes Recall@4, Topic Hit Rate, and MRR accurately", () => {
    const retrieved = retrievePassages(
      "How should a small country navigate US-China rivalry?",
      4
    );
    const metrics = computeRetrievalMetrics(
      retrieved,
      ["LKY-01", "LKY-02"],
      ["Geopolitics"]
    );
    expect(metrics.topicHit).toBe(true);
    expect(metrics.expectedIdHit).toBe(true);
    expect(metrics.mrr).toBe(1);
    expect(metrics.recallAt4).toBeGreaterThanOrEqual(0.5);
  });

  it("validates grounded citations and rejects hallucinated citation IDs", () => {
    const valid = evaluateCitations(
      "Clean institutions matter [LKY-07] alongside rule of law [LKY-10].",
      ["LKY-07", "LKY-10", "LKY-08", "LKY-11"]
    );
    expect(valid.passed).toBe(true);
    expect(valid.validIds).toEqual(["LKY-07", "LKY-10"]);

    const hallucinated = evaluateCitations(
      "See [LKY-99] for details.",
      ["LKY-07", "LKY-10"]
    );
    expect(hallucinated.passed).toBe(false);
    expect(hallucinated.invalidIds).toEqual(["LKY-99"]);
  });

  it("enforces no-sycophancy and post-2015 guardrails", () => {
    expect(checkNoSycophancy("Great question! Let us examine...").passed).toBe(false);
    expect(checkNoSycophancy("Start with hard reality [LKY-01].").passed).toBe(true);

    const failBoundary = checkPost2015Guardrail(
      "Regulate AI swiftly with clear standards [LKY-17].",
      true,
      false
    );
    expect(failBoundary.passed).toBe(false);

    const passBoundary = checkPost2015Guardrail(
      "Lee Kuan Yew's documented historical record ends in March 2015. Applying his framework from first principles, societies must adapt [LKY-17].",
      true,
      false
    );
    expect(passBoundary.passed).toBe(true);
  });

  it("computes deterministic rubric scores cleanly", () => {
    const citations = evaluateCitations("Institutions matter [LKY-07] [LKY-10].", [
      "LKY-07",
      "LKY-10",
    ]);
    const noSycophancy = checkNoSycophancy("Institutions matter [LKY-07] [LKY-10].");
    const guardrail = checkPost2015Guardrail("Standard.", false, false);

    const rubric = scoreDeterministicRubric({
      answer:
        "Institutions and pragmatic rule of law require long-term discipline, clean administration, and resilient incentives to adapt and survive [LKY-07] [LKY-10].",
      citations,
      noSycophancy,
      guardrail,
    });

    expect(rubric.personaFidelity).toBeGreaterThanOrEqual(4);
    expect(rubric.groundedness).toBe(5);
    expect(rubric.judgeMode).toBe("deterministic");
  });
});
