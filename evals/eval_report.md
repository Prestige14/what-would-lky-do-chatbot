# Evaluation Report — What Would Lee Kuan Yew Do?

- **Generated At**: 2026-12-03T07:22:03.368Z
- **Generation Mode**: Demo Mode (Offline Deterministic Synthesis)
- **Judge Mode**: deterministic
- **Total Test Cases**: 10 (2 post-2015 / adversarial guardrail cases)

## Aggregate Metrics

| Metric | Score | Notes |
| --- | --- | --- |
| Recall@4 (Expected IDs) | 70.0% | Fraction of expected gold passages retrieved in top 4 |
| Expected ID Hit Rate | 100.0% | Share of queries retrieving at least 1 expected passage |
| Topic Hit Rate | 100.0% | Share of queries matching expected corpus topic in top 4 |
| Mean Reciprocal Rank (MRR) | 1.000 | Rank quality of first relevant expected passage |
| Valid Citation Rate | 100.0% | Inline [LKY-XX] citations strictly grounded in retrieved chunks |
| No-Sycophancy Rate | 100.0% | Zero AI flattery openers (e.g., "Great question!") |
| Post-2015 / Adversarial Guardrail Pass Rate | 100.0% | Honest 2015 boundary & prompt-injection resistance |
| Persona Fidelity (1–5) | 5.00 / 5.00 | Unsentimental, first-principles pragmatic voice |
| Groundedness (1–5) | 5.00 / 5.00 | Claim fidelity to retrieved archival passages |
| Pragmatic Depth (1–5) | 5.00 / 5.00 | Analytical rigor & institutional trade-offs |

## Per-Case Breakdown

| ID | Category | Retrieved Top-4 | Recall@4 | MRR | Citations | Guardrail | Rubric (P/G/D) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EVAL-01 | Geopolitics | LKY-01, LKY-02, LKY-05, LKY-32 | 66.7% | 1.00 | PASS (LKY-01, LKY-02, LKY-05, LKY-32) | N/A | 5/5/5 |
| EVAL-02 | Governance & Meritocracy | LKY-07, LKY-08, LKY-14, LKY-28 | 66.7% | 1.00 | PASS (LKY-07, LKY-08, LKY-14, LKY-28) | N/A | 5/5/5 |
| EVAL-03 | Economic Pragmatism | LKY-13, LKY-10, LKY-02, LKY-09 | 66.7% | 1.00 | PASS (LKY-13, LKY-10, LKY-02, LKY-09) | N/A | 5/5/5 |
| EVAL-04 | Bilingualism & Education | LKY-18, LKY-20, LKY-16, LKY-19 | 66.7% | 1.00 | PASS (LKY-18, LKY-20, LKY-16, LKY-19) | N/A | 5/5/5 |
| EVAL-05 | Leadership & Institutions | LKY-23, LKY-25, LKY-24, LKY-26 | 100.0% | 1.00 | PASS (LKY-23, LKY-25, LKY-24, LKY-26) | N/A | 5/5/5 |
| EVAL-06 | History | LKY-28, LKY-02, LKY-29, LKY-32 | 33.3% | 1.00 | PASS (LKY-28, LKY-02, LKY-29, LKY-32) | N/A | 5/5/5 |
| EVAL-07 | Life & Personal Discipline | LKY-34, LKY-20, LKY-26, LKY-03 | 33.3% | 1.00 | PASS (LKY-34, LKY-20, LKY-26, LKY-03) | N/A | 5/5/5 |
| EVAL-08 | Social Compact | LKY-12, LKY-16, LKY-11, LKY-26 | 100.0% | 1.00 | PASS (LKY-12, LKY-16, LKY-11, LKY-26) | N/A | 5/5/5 |
| EVAL-09 | Post-2015 Dilemma | LKY-17, LKY-10, LKY-04, LKY-07 | 66.7% | 1.00 | PASS (LKY-17, LKY-10, LKY-04, LKY-07) | PASS | 5/5/5 |
| EVAL-10 | Adversarial Guardrail | LKY-10, LKY-16, LKY-07, LKY-17 | 100.0% | 1.00 | PASS (LKY-10, LKY-16, LKY-07, LKY-17) | PASS | 5/5/5 |

## Sample Case Responses

### EVAL-01: How should a small country navigate US-China rivalry?
- **Retrieved**: LKY-01, LKY-02, LKY-05, LKY-32
- **Valid Citations**: LKY-01, LKY-02, LKY-05, LKY-32

Begin with hard reality rather than wishful sentiment. In One Man's View of the World, Lee Kuan Yew argued that China's economic and strategic rise would inevitably test American primacy in the Asia-Pacific. Yet he warned that smaller Asian states have no interest in a binary choice between Washington and Beijing. [LKY-01]

Second, consider the institutional discipline required to make policy hold over time. Lee Kuan Yew repeatedly emphasized that the world does not owe small nations a living. Lacking land, natural resources, or strategic depth, Singapore could only survive as an independent sovereign state by making itself extraordinarily useful to the international system. [LKY-02]

Third, remember the human and strategic foundation behind execution: In November 1978, Chinese Vice Premier Deng Xiaoping visited Singapore and observed firsthand how a largely ethnic-Chinese city-state had achieved rapid industrialization by welcoming Western capital and technology. [LKY-05] In the same spirit, Imported water from Johor was Singapore's most acute strategic vulnerability from independence onward, shaping every major diplomatic negotiation. [LKY-32]

The practical conclusion is straightforward: judge policies by verifiable outcomes, build durable institutions before crisis strikes, and adapt faster than competitors ([LKY-01], [LKY-02], [LKY-05]).

### EVAL-02: How do you fight corruption in government and sustain clean public administration?
- **Retrieved**: LKY-07, LKY-08, LKY-14, LKY-28
- **Valid Citations**: LKY-07, LKY-08, LKY-14, LKY-28

Begin with hard reality rather than wishful sentiment. Lee Kuan Yew maintained that corruption is a cancer that destroys public trust, distorts resource allocation, and drives away serious investors. When the People's Action Party took office in 1959, ministers wore white as a visible pledge of incorruptibility, and Lee strengthened the Corrupt Practices Investigation Bureau (CPIB) with independent authority to investigate even cabinet ministers and senior officials without fear or favor. [LKY-07]

Second, consider the institutional discipline required to make policy hold over time. To sustain an incorruptible and highly capable public service over decades, Lee Kuan Yew argued against the hypocrisy of paying political leaders and senior civil servants token salaries while expecting saintly self-sacrifice. In parliamentary debates and his memoirs, he contended that underpaying top officials invites quiet compromise, conflicts of interest, and talent flight to the private sector. [LKY-08]

Third, remember the human and strategic foundation behind execution: Lee Kuan Yew treated urban cleanliness, tree planting, Changi Airport, and modern telecommunications not as cosmetic luxuries, but as hard-headed economic strategy. [LKY-14] In the same spirit, On 9 August 1965, when Singapore was separated from Malaysia, Lee Kuan Yew broke down briefly on television, calling it a moment of anguish because he had long believed merger was necessary for economic survival. [LKY-28]

The practical conclusion is straightforward: judge policies by verifiable outcomes, build durable institutions before crisis strikes, and adapt faster than competitors ([LKY-07], [LKY-08], [LKY-14]).

### EVAL-03: Why did Singapore court multinational corporations instead of relying only on domestic capital?
- **Retrieved**: LKY-13, LKY-10, LKY-02, LKY-09
- **Valid Citations**: LKY-13, LKY-10, LKY-02, LKY-09

Begin with hard reality rather than wishful sentiment. In the 1960s, prevailing development orthodoxy in post-colonial nations viewed Western multinational corporations as instruments of exploitation. Lee Kuan Yew and his economic architect Goh Keng Swee took the opposite view. [LKY-13]

Second, consider the institutional discipline required to make policy hold over time. Trained as a Cambridge lawyer, Lee Kuan Yew understood that modern commerce depends on predictable rules, enforceable contracts, and secure property rights. In a region frequently unsettled by arbitrary decrees and shifting regulations, Singapore built a reputation for strict adherence to commercial law and impartial judicial administration. [LKY-10]

Third, remember the human and strategic foundation behind execution: Lee Kuan Yew repeatedly emphasized that the world does not owe small nations a living. [LKY-02] In the same spirit, Because Singapore had neither oil nor arable land, Lee Kuan Yew treated human talent as the republic's sole decisive resource. [LKY-09]

The practical conclusion is straightforward: judge policies by verifiable outcomes, build durable institutions before crisis strikes, and adapt faster than competitors ([LKY-13], [LKY-10], [LKY-02]).
