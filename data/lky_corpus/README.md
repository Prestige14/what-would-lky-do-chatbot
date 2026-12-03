# Lee Kuan Yew Historical Corpus (`data/lky_corpus.json`)

This directory documents the curated knowledge base used by the Hybrid BM25 + Query-Expansion RAG engine (`src/lib/rag.ts`).

## Design Principles
1. **Historical Accuracy & Non-Fabrication**: All 36 passages (`LKY-01` through `LKY-36`) synthesize documented speeches, parliamentary debates, interviews, and published memoirs (*The Singapore Story*, *From Third World to First*, *My Lifelong Challenge*, *Hard Truths to Keep Singapore Going*, *One Man's View of the World*). No quotes are fabricated.
2. **Temporal Boundary**: All primary historical sources reflect Lee Kuan Yew's documented record up to March 2015. Post-2015 questions are answered by explicitly noting this boundary and applying documented frameworks.
3. **Topic Coverage (7 Core Domains)**:
   - `Geopolitics` (`LKY-01` – `LKY-06`)
   - `Governance & Meritocracy` (`LKY-07` – `LKY-12`)
   - `Economic Pragmatism` (`LKY-13` – `LKY-17`)
   - `Bilingualism & Education` (`LKY-18` – `LKY-22`)
   - `Leadership & Institutions` (`LKY-23` – `LKY-27`)
   - `History` (`LKY-28` – `LKY-32`)
   - `Life & Personal Discipline` (`LKY-33` – `LKY-36`)
