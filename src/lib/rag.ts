import fs from "node:fs";
import path from "node:path";

export interface CorpusPassage {
  id: string;
  title: string;
  source: string;
  year: number;
  topic: string;
  tags: string[];
  content: string;
}

export interface PassageChunk {
  chunkId: string;
  passage: CorpusPassage;
  chunkIndex: number;
  text: string;
  tokens: string[];
  titleTopicTokens: Set<string>;
  tagTokens: Set<string>;
}

export interface RetrievedPassage extends CorpusPassage {
  chunkText: string;
  score: number;
  relevancePct: number;
  matchedTerms: string[];
}

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "been",
  "being",
  "but",
  "by",
  "can",
  "could",
  "did",
  "do",
  "does",
  "for",
  "from",
  "had",
  "has",
  "have",
  "he",
  "her",
  "his",
  "how",
  "i",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "may",
  "might",
  "more",
  "most",
  "must",
  "my",
  "no",
  "not",
  "of",
  "on",
  "or",
  "our",
  "out",
  "own",
  "should",
  "so",
  "some",
  "such",
  "than",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "to",
  "up",
  "very",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
]);

const SYNONYM_EXPANSIONS: Record<string, string[]> = {
  us: ["america", "american", "united", "washington", "china", "rivalry", "hedging"],
  usa: ["america", "american", "united", "washington", "china", "rivalry"],
  america: ["united", "washington", "us-china", "west", "mnc"],
  china: ["beijing", "deng", "us-china", "rivalry", "asia", "hedging"],
  beijing: ["china", "us-china", "rivalry"],
  rivalry: ["us-china", "hedging", "balance", "geopolitics", "small-state"],
  small: ["small-state", "survival", "relevance", "vulnerability", "sovereignty"],
  country: ["state", "nation", "small-state", "singapore", "sovereignty"],
  nation: ["state", "country", "republic", "sovereignty"],
  corrupt: ["corruption", "cpib", "graft", "integrity", "bribery", "salaries", "clean"],
  corruption: ["cpib", "graft", "integrity", "bribery", "salaries", "accountability", "clean"],
  bribe: ["corruption", "cpib", "graft", "integrity"],
  graft: ["corruption", "cpib", "salaries", "integrity"],
  pay: ["salaries", "compensation", "ministers", "incentives"],
  salary: ["salaries", "compensation", "ministers", "corruption"],
  merit: ["meritocracy", "talent", "human-capital", "fairness", "scholarships"],
  meritocracy: ["talent", "human-capital", "civil-service", "fairness", "education"],
  housing: ["hdb", "home", "ownership", "cpf", "cohesion"],
  hdb: ["housing", "home", "ownership", "cpf", "social-compact"],
  cpf: ["savings", "housing", "hdb", "self-reliance", "reserves"],
  welfare: ["entitlement", "self-reliance", "reserves", "fiscal-discipline", "cpf"],
  econom: ["economic", "economy", "mnc", "edb", "trade", "growth", "industrial"],
  economy: ["mnc", "edb", "industrialization", "restructuring", "fiscal-discipline", "tripartism"],
  business: ["mnc", "edb", "investors", "contracts", "rule-of-law"],
  invest: ["investors", "mnc", "edb", "rule-of-law", "clean-and-green", "infrastructure"],
  union: ["tripartism", "ntuc", "labor", "strikes", "productivity"],
  labor: ["tripartism", "ntuc", "unions", "productivity", "workers"],
  bilingual: ["bilingualism", "english", "mother-tongue", "language", "mandarin"],
  language: ["bilingualism", "english", "mother-tongue", "mandarin", "learning"],
  educat: ["education", "bilingualism", "stem", "vocational", "skills", "schools"],
  school: ["education", "bilingualism", "stem", "multiracialism", "curriculum"],
  leader: ["leadership", "succession", "conviction", "institutions", "helicopter-quality"],
  leadership: ["succession", "conviction", "institutions", "helicopter-quality", "integrity"],
  succession: ["leadership", "renewal", "cabinet", "institutions", "continuity"],
  popul: ["populism", "conviction", "polls", "courage"],
  separat: ["separation", "1965", "malaysia", "independence", "anguish"],
  1965: ["separation", "malaysia", "independence", "konfrontasi", "survival"],
  malaysia: ["1965", "separation", "water", "independence"],
  water: ["newater", "desalination", "johor", "vulnerability", "sustainability"],
  british: ["withdrawal", "east-of-suez", "dockyards", "bases", "transition"],
  japan: ["japanese-occupation", "wwii", "self-reliance", "power"],
  indonesia: ["konfrontasi", "asean", "suharto", "macdonald-house"],
  young: ["youth", "career", "advice", "skills", "adaptability", "work-ethic"],
  youth: ["young", "career", "advice", "skills", "education", "adaptability"],
  career: ["youth", "advice", "skills", "work-ethic", "adaptability", "learning"],
  life: ["discipline", "fitness", "career", "character", "failure", "perspective"],
  health: ["fitness", "stamina", "discipline", "routine", "longevity"],
  fail: ["failure", "mistakes", "ego", "objectivity", "resilience"],
  ai: ["technology", "automation", "restructuring", "regulation", "adaptation", "rule-of-law", "skills"],
  artificial: ["technology", "automation", "restructuring", "regulation", "adaptation"],
  intelligence: ["technology", "automation", "restructuring", "regulation"],
  chatgpt: ["technology", "automation", "restructuring", "regulation", "education", "skills"],
  llm: ["technology", "automation", "restructuring", "regulation"],
  crypto: ["regulation", "rule-of-law", "contracts", "reserves", "fiscal-discipline"],
  cryptocurrency: ["regulation", "rule-of-law", "contracts", "reserves", "investors"],
  bitcoin: ["regulation", "rule-of-law", "reserves", "investors"],
  climate: ["clean-and-green", "water", "newater", "sustainability", "infrastructure"],
  pandemic: ["reserves", "institutions", "facts", "discipline", "self-reliance"],
  covid: ["reserves", "institutions", "facts", "discipline", "self-reliance"],
  tech: ["technology", "restructuring", "innovation", "regulation", "stem"],
  regul: ["regulation", "rule-of-law", "pragmatism", "institutions", "innovation"],
  defence: ["defense", "national-service", "deterrence", "security", "poison-shrimp"],
  defense: ["defence", "national-service", "deterrence", "security", "poison-shrimp"],
  military: ["defence", "national-service", "deterrence", "british-withdrawal"],
};

let cachedCorpus: CorpusPassage[] | null = null;
let cachedChunks: PassageChunk[] | null = null;

export function stemToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 5) return token.slice(0, -3) + "y";
  if (token.endsWith("ing") && token.length > 6) return token.slice(0, -3);
  if (token.endsWith("ed") && token.length > 5) return token.slice(0, -2);
  if (token.endsWith("es") && token.length > 5) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && token.length > 4) {
    return token.slice(0, -1);
  }
  return token;
}

export function tokenize(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9-]+/g, " ");

  const rawParts = normalized.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];

  for (const part of rawParts) {
    const subParts = part.includes("-") ? [part, ...part.split("-")] : [part];
    for (const sub of subParts) {
      if (!sub) continue;
      if (sub.length === 1 && !/^\d$/.test(sub)) continue;
      if (STOPWORDS.has(sub)) continue;
      tokens.push(stemToken(sub));
    }
  }

  return tokens;
}

export function expandQueryTerms(
  tokens: string[],
  rawQuery: string
): Map<string, number> {
  const weights = new Map<string, number>();

  for (const token of tokens) {
    weights.set(token, Math.max(weights.get(token) ?? 0, 1.0));
  }

  const lower = rawQuery.toLowerCase();
  const candidates = new Set<string>([...tokens]);

  if (/\bu\.?s\.?\b/.test(lower) || /\bunited states\b/.test(lower)) {
    candidates.add("us");
  }
  if (/\bus[-\s]?china\b/.test(lower)) {
    candidates.add("us");
    candidates.add("china");
    candidates.add("rivalry");
  }
  if (/\bai\b/.test(lower) || /\bartificial intelligence\b/.test(lower)) {
    candidates.add("ai");
  }

  for (const term of candidates) {
    for (const [key, expansions] of Object.entries(SYNONYM_EXPANSIONS)) {
      if (term === key || term.startsWith(key)) {
        for (const expansion of expansions) {
          for (const expToken of tokenize(expansion)) {
            const existing = weights.get(expToken) ?? 0;
            if (existing < 0.45) {
              weights.set(expToken, 0.45);
            }
          }
        }
      }
    }
  }

  return weights;
}

export function chunkPassages(
  passages: CorpusPassage[],
  maxWords = 80,
  overlapWords = 20
): PassageChunk[] {
  const chunks: PassageChunk[] = [];
  const step = Math.max(1, maxWords - overlapWords);

  for (const passage of passages) {
    const words = passage.content.trim().split(/\s+/);
    const titleTopicTokens = new Set(tokenize(`${passage.title} ${passage.topic}`));
    const tagTokens = new Set(tokenize(passage.tags.join(" ")));

    if (words.length <= maxWords) {
      chunks.push({
        chunkId: `${passage.id}#0`,
        passage,
        chunkIndex: 0,
        text: passage.content,
        tokens: tokenize(passage.content),
        titleTopicTokens,
        tagTokens,
      });
      continue;
    }

    let index = 0;
    for (let start = 0; start < words.length; start += step) {
      const slice = words.slice(start, start + maxWords);
      const text = slice.join(" ");
      chunks.push({
        chunkId: `${passage.id}#${index}`,
        passage,
        chunkIndex: index,
        text,
        tokens: tokenize(text),
        titleTopicTokens,
        tagTokens,
      });
      index += 1;
      if (start + maxWords >= words.length) break;
    }
  }

  return chunks;
}

export function loadCorpus(corpusPath?: string): CorpusPassage[] {
  if (!corpusPath && cachedCorpus) {
    return cachedCorpus;
  }

  const raw = corpusPath
    ? fs.readFileSync(/*turbopackIgnore: true*/ corpusPath, "utf8")
    : fs.readFileSync(
        path.join(process.cwd(), "data", "lky_corpus.json"),
        "utf8"
      );
  const parsed = JSON.parse(raw) as CorpusPassage[];

  if (!corpusPath) {
    cachedCorpus = parsed;
    cachedChunks = null;
  }

  return parsed;
}

function getChunks(passages?: CorpusPassage[]): PassageChunk[] {
  if (passages) {
    return chunkPassages(passages);
  }
  if (!cachedChunks) {
    cachedChunks = chunkPassages(loadCorpus());
  }
  return cachedChunks;
}

export function retrievePassages(
  query: string,
  topK = 4,
  passages?: CorpusPassage[]
): RetrievedPassage[] {
  const cleanQuery = query.trim();
  const chunks = getChunks(passages);
  if (!cleanQuery || chunks.length === 0) {
    return [];
  }

  const queryTokens = tokenize(cleanQuery);
  const queryWeights = expandQueryTerms(queryTokens, cleanQuery);

  const numDocs = chunks.length;
  const avgDocLen =
    chunks.reduce((sum, c) => sum + c.tokens.length, 0) / Math.max(1, numDocs);

  const docFreq = new Map<string, number>();
  for (const chunk of chunks) {
    const unique = new Set([
      ...chunk.tokens,
      ...chunk.titleTopicTokens,
      ...chunk.tagTokens,
    ]);
    for (const tok of unique) {
      docFreq.set(tok, (docFreq.get(tok) ?? 0) + 1);
    }
  }

  const k1 = 1.5;
  const b = 0.75;
  const lowerQuery = cleanQuery.toLowerCase();

  const perPassage = new Map<
    string,
    {
      passage: CorpusPassage;
      bestChunkText: string;
      bestScore: number;
      hitCount: number;
      matchedTerms: Set<string>;
    }
  >();

  for (const chunk of chunks) {
    const tfMap = new Map<string, number>();
    for (const tok of chunk.tokens) {
      tfMap.set(tok, (tfMap.get(tok) ?? 0) + 1);
    }

    const docLen = Math.max(1, chunk.tokens.length);
    let score = 0;
    const matchedTerms = new Set<string>();

    for (const [term, qWeight] of queryWeights.entries()) {
      const df = docFreq.get(term) ?? 0;
      if (df === 0) continue;

      const idf = Math.log(1 + (numDocs - df + 0.5) / (df + 0.5));
      const tf = tfMap.get(term) ?? 0;

      if (tf > 0) {
        const tfNorm =
          (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docLen / avgDocLen)));
        score += qWeight * idf * tfNorm;
        matchedTerms.add(term);
      }

      if (chunk.titleTopicTokens.has(term)) {
        score += qWeight * idf * 1.45;
        matchedTerms.add(term);
      }

      if (chunk.tagTokens.has(term)) {
        score += qWeight * idf * 1.25;
        matchedTerms.add(term);
      }
    }

    // Exact tag phrase bonus for multi-word tags like "us-china" or "rule-of-law"
    for (const tag of chunk.passage.tags) {
      const normalizedTag = tag.replace(/-/g, " ");
      if (normalizedTag.length > 3 && lowerQuery.includes(normalizedTag)) {
        score += 2.2;
        matchedTerms.add(tag);
      }
    }

    if (score <= 0) continue;

    const existing = perPassage.get(chunk.passage.id);
    if (!existing) {
      perPassage.set(chunk.passage.id, {
        passage: chunk.passage,
        bestChunkText: chunk.text,
        bestScore: score,
        hitCount: 1,
        matchedTerms,
      });
    } else {
      existing.hitCount += 1;
      for (const term of matchedTerms) existing.matchedTerms.add(term);
      if (score > existing.bestScore) {
        existing.bestScore = score;
        existing.bestChunkText = chunk.text;
      }
    }
  }

  let ranked = Array.from(perPassage.values()).map((entry) => ({
    ...entry,
    finalScore: entry.bestScore * (entry.hitCount > 1 ? 1.08 : 1.0),
  }));

  // Deterministic fallback if query contained zero overlapping tokens
  if (ranked.length === 0) {
    const sourcePassages = passages ?? loadCorpus();
    return sourcePassages.slice(0, topK).map((p, idx) => ({
      ...p,
      chunkText: p.content,
      score: Number((1 / (idx + 1)).toFixed(4)),
      relevancePct: Math.max(35, 60 - idx * 8),
      matchedTerms: [],
    }));
  }

  ranked.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    return a.passage.id.localeCompare(b.passage.id);
  });

  ranked = ranked.slice(0, topK);
  const topScore = ranked[0]?.finalScore ?? 1;

  return ranked.map((entry, idx) => {
    const ratio = topScore > 0 ? entry.finalScore / topScore : 0;
    const relevancePct = Math.max(
      28,
      Math.min(99, Math.round(ratio * 94 - idx * 1.5))
    );
    return {
      ...entry.passage,
      chunkText: entry.bestChunkText,
      score: Number(entry.finalScore.toFixed(4)),
      relevancePct,
      matchedTerms: Array.from(entry.matchedTerms).slice(0, 8),
    };
  });
}
