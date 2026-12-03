import { describe, expect, it } from "vitest";
import { chunkPassages, loadCorpus, retrievePassages, tokenize } from "../src/lib/rag";

describe("Hybrid RAG Engine", () => {
  it("loads a valid curated corpus of 30–40 historical passages", () => {
    const corpus = loadCorpus();
    expect(corpus.length).toBeGreaterThanOrEqual(30);
    expect(corpus.length).toBeLessThanOrEqual(40);

    const ids = new Set<string>();
    for (const item of corpus) {
      expect(item.id).toMatch(/^LKY-\d{2}$/);
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(item.year).toBeLessThanOrEqual(2015);
      expect(item.tags.length).toBeGreaterThanOrEqual(3);
      expect(item.content.length).toBeGreaterThan(100);
    }
  });

  it("chunks longer passages with deterministic overlap", () => {
    const corpus = loadCorpus();
    const chunks = chunkPassages(corpus, 50, 15);
    expect(chunks.length).toBeGreaterThan(corpus.length);
    expect(chunks[0]?.chunkId).toBe(`${corpus[0]?.id}#0`);
  });

  it("tokenizes queries while preserving domain acronyms and years", () => {
    const tokens = tokenize("How should US-China rivalry work in 1965 with AI?");
    expect(tokens).toContain("us");
    expect(tokens).toContain("china");
    expect(tokens).toContain("1965");
    expect(tokens).toContain("ai");
  });

  it("retrieves relevant top-4 passages for core domain queries", () => {
    const usChina = retrievePassages(
      "How should a small country navigate US-China rivalry?",
      4
    );
    expect(usChina).toHaveLength(4);
    expect(usChina[0]?.id).toBe("LKY-01");

    const corruption = retrievePassages(
      "How do you fight corruption in government?",
      4
    );
    expect(corruption.map((r) => r.id)).toContain("LKY-07");

    const separation = retrievePassages(
      "What happened during the 1965 separation from Malaysia?",
      4
    );
    expect(separation.map((r) => r.id)).toContain("LKY-28");

    const ai = retrievePassages("How would you approach AI regulation today?", 4);
    expect(ai.map((r) => r.id)).toContain("LKY-17");
  });
});
