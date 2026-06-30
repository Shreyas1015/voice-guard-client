# VoiceGuard — Product Brief

> **Product:** VoiceGuard — a real-time, multi-agent AI compliance supervisor for Indian BFSI call centres.
> **Owner:** Shreyas (Engineering) · **Last updated:** 2026-06-19
> **Status:** Committed stack (production-grade architecture, built on hosted NVIDIA NIM free credits).
> **Hackathon:** Track A — Agentic Workflows (NVIDIA agentic AI stack). Online kickoff Jul 16; in-person build + judging Jul 24–25, Bangalore.

---

## 1. What VoiceGuard Is (one paragraph)

Indian banks and NBFCs are legally required to record 100% of customer calls, but compliance teams can
only review ~5% of them — leaving a massive blind spot where RBI/SEBI/IRDAI violations happen undetected
until a regulatory fine arrives. **VoiceGuard listens to every call in real time** in Hindi, English, and
Hinglish, runs a panel of specialised AI agents over the live transcript, **detects compliance violations
within ~400 ms**, nudges the agent before the damage is done, flags the supervisor, and writes a complete,
timestamped audit trail. It runs on **NVIDIA NIM** for sub-500 ms GPU inference. At ~₹4 per call, a single
caught violation saves more than the annual subscription costs.

---

## 2. The Problem

A large Indian contact centre handles ~50,000 calls/day. A 20-person QA team can review maybe 2,000
calls/week — a ~4% sample. The other ~96% are never heard. Violations inside them become customer
complaints, regulatory notices, and fines. NBFC penalties rose ~3× between FY2023 and FY2025, and the
average penalty per serious incident is ₹50 lakh–₹5 crore.

The rules that get broken, every day, at scale:

- No calls before 8am or after 7pm.
- No threats or abusive language (RBI Fair Practices Code).
- No promises the bank didn't authorise (SEBI mis-selling, IRDAI mis-representation).
- Mandatory self-identification + bank name + disclosures at call start.
- No disclosure of one customer's PII during another customer's call (DPDPA).

VoiceGuard is the AI supervisor that catches these **in real time, before the call ends** — and proves to
RBI that a functioning compliance culture exists (which reduces penalty severity).

---

## 3. How It Works — One Call, Walked Through

It's 11:23am. Agent Rahul at an NBFC's Mumbai centre calls Meera Sharma, whose EMI is 45 days overdue.
Frustrated, he says: _"Madam, agar aapne kal tak payment nahi kiya, toh hum aapke ghar aayenge aur property
attach karenge."_ ("…we will come to your house and attach your property.") — an **illegal threat under
RBI's Fair Practices Code.**

Within ~400 ms of those words, three things happen simultaneously:

- **On Rahul's screen:** a non-intrusive nudge — _"⚠️ Possible RBI FPC violation — property-attachment
  threats are prohibited. Suggested: 'I understand this is difficult. Let me connect you with our
  restructuring team.'"_
- **On the supervisor's dashboard:** a red flag appears against Rahul's name on the live call; the
  supervisor can listen in or join.
- **In the background:** the violation is logged with a timestamp, the exact transcript segment, a severity
  level, and a link to the relevant RBI circular. If Rahul continues after the warning, an incident ticket
  auto-files in the bank's ITSM (ServiceNow/Jira).

The supervisor intervenes before damage is done, and the bank holds a complete, defensible audit trail.

---

## 4. The Five Agents (run in parallel during every call)

Pitch framing is "5 NVIDIA NIM-powered agents." **Build reality: one shared reasoning LLM serves four
agent roles via different prompts + RAG, plus two purpose-built specialists.** Running five separate large
models under a 400 ms budget is neither feasible nor affordable; the PII detector must be deterministic
(not an LLM) for speed and accuracy.

| #   | Agent                     | Role                                                                                                                                                                                                     | Engine                                                    |
| --- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | **Regulator**             | Detects RBI FPC / SEBI mis-selling / IRDAI violations; distinguishes "performed well historically" (fine) from "will definitely give 15% returns" (illegal promise). Grounds + cites the exact circular. | Nemotron 3 Super + RAG over the circular knowledge base   |
| 2   | **Script Auditor**        | Checks the agent followed the bank's approved script — self-ID, bank name, disclosures, in order — and flags deviations.                                                                                 | Nemotron 3 Super (checklist prompt)                       |
| 3   | **PII Watchdog**          | DPDPA guard — detects spoken Aadhaar, account numbers, balances, addresses; redacts before anything is persisted.                                                                                        | Microsoft Presidio (deterministic, CPU)                   |
| 4   | **Sentiment Tracker**     | Tracks emotional trajectory; raises an escalation-risk score when a borrower turns distressed or an agent turns aggressive.                                                                              | Lightweight per-chunk classifier (+ Safety Guard)         |
| 5   | **Post-Call Synthesiser** | On call end, auto-generates a compliance score, a summary, follow-up commitments, and an incident decision in ~8 s (vs ~15 min of manual QA).                                                            | Nemotron 3 Super (over the accurate post-call transcript) |

A dedicated **Safety Guard** (Llama 3.1 Nemotron Safety Guard 8B, Hindi-capable) runs alongside to score
abuse/threat language, feeding the Regulator's verdict and the severity aggregator.

---

## 5. Committed Tech Stack

All inference runs on **hosted NVIDIA NIM endpoints at `build.nvidia.com`** (free credits,
OpenAI-compatible API, zero infra) — self-hostable later on prize GPUs for the DPDPA on-prem narrative.

| Layer                          | Committed choice                                                  | Why                                                                                                                                                                   |
| ------------------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ASR — streaming**            | **NVIDIA Riva Parakeet RNNT Multilingual NIM** (`hi-IN`)          | Real-time streaming + Hindi + NVIDIA-native; available on hosted NIM                                                                                                  |
| **ASR — post-call**            | **NVIDIA Riva Canary NIM** (batch)                                | Higher accuracy + Hindi→English translation for the post-call summary path                                                                                            |
| **Reasoning LLM**              | **Nemotron 3 Super** (MoE 120b-a12b) NIM                          | Strongest agentic-reasoning profile; MoE → ~12B active params, fast enough for the latency budget; NVIDIA-native (judged by NVIDIA). Nemotron 3 Nano = speed fallback |
| **Abuse / threat**             | **Llama 3.1 Nemotron Safety Guard 8B** NIM                        | Purpose-built multilingual content moderation, Hindi supported; clean per-dimension confidence score                                                                  |
| **PII / DPDPA**                | **Microsoft Presidio**                                            | Deterministic, CPU, instant, free (MIT); an LLM is the wrong tool for "was an Aadhaar just spoken"                                                                    |
| **Sentiment**                  | Lightweight per-chunk classifier                                  | Cheap, low-latency, runs every chunk                                                                                                                                  |
| **Embeddings**                 | **NVIDIA Nemotron RAG embedding** NIM                             | Multilingual; handles Hindi+English code-mixing                                                                                                                       |
| **Vector DB**                  | **Qdrant**                                                        | Dedicated vector DB with metadata filtering for circular citations; production shape                                                                                  |
| **Streaming bus + live state** | **Redis Streams + Redis**                                         | Sub-100 ms transcript chunk bus + live call-state store (risk score, disclosures, sentiment)                                                                          |
| **System of record**           | **PostgreSQL**                                                    | Durable, queryable audit trail — violations, incidents, scores, summaries                                                                                             |
| **Agent orchestration**        | **LangGraph + FastAPI**, wrapped in **NVIDIA NeMo Agent Toolkit** | Stateful graph + parallel fan-out; NeMo Agent Toolkit adds profiling/observability and onboards LangGraph natively                                                    |
| **Synthetic demo data**        | **NVIDIA NeMo SDG**                                               | Hindi/Hinglish violation scenarios, zero real PII / legal exposure                                                                                                    |
| **Frontend** (separate repo)   | **Next.js 14 (App Router) + Socket.IO**                           | SSR dashboard + real-time WebSocket alerts                                                                                                                            |
| **Deployment**                 | **Docker Compose**                                                | Simple; supports the DPDPA on-prem / data-residency story                                                                                                             |

> **Production note:** **Gnani.ai Vachana STT** is the preferred ASR for a production BFSI deployment
> (sponsor alignment, BFSI tuning, 150 BFSI clients). The committed build runs on **Riva Parakeet** via
> free NVIDIA credits so we are never blocked; the downstream pipeline is identical either way.

---

## 6. Three Data Stores, Three Jobs (don't conflate them)

| Store                     | Engine         | Job                                                                                                                                                                                    |
| ------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vector DB**             | **Qdrant**     | RBI/SEBI/IRDAI circulars (2018–2025) as embeddings → RAG retrieval that grounds and **cites** the Regulator's verdict. Metadata filtering selects the right regulator/year/topic.      |
| **Hot path / live state** | **Redis**      | (a) **Redis Streams** = the real-time transcript chunk bus fanning out to the agent graph. (b) **Redis** = live call state: current risk score, disclosures spoken, running sentiment. |
| **System of record**      | **PostgreSQL** | Durable and queryable: violations, incidents, audit trail, compliance scores, post-call summaries — the "show RBI our audit log" data.                                                 |

---

## 7. End-to-End Data Flow

```
Live / synthetic call audio
  → Riva Parakeet NIM (streaming STT, hi-IN)            real-time transcript chunks
  → Redis Stream (chunk bus, <100 ms)
  → PII Watchdog (Presidio) redacts PII before persistence
  → LangGraph graph (shared call state) fans out per 2–4 s window:
       ├─ Regulator      → Nemotron 3 Super + RAG(Qdrant)  → cites RBI/SEBI/IRDAI circular
       ├─ Script Auditor → Nemotron 3 Super (checklist prompt)
       ├─ Sentiment      → per-chunk classifier
       └─ Safety Guard   → abuse/threat detection (Hindi)
  → Aggregator: combine agent findings → compute alert severity
  → Socket.IO → agent-desktop nudge (<400 ms) + supervisor live dashboard
  → On call end:
       Riva Canary (accurate transcript) + Nemotron 3 Super (summary)
       → write violations + summary + compliance score to PostgreSQL
       → auto-file incident ticket (ServiceNow/Jira) if warranted
```

### Latency strategy (how we hit <400 ms)

- **Don't run LLM agents on every word.** Buffer a **2–4 second transcript window**, then fire the LLM
  agents on that window.
- **Per-chunk (cheap, every chunk):** Presidio PII + sentiment classifier.
- **Per-window (expensive, batched):** Nemotron LLM agents + Safety Guard.
- This bounds the GPU work while keeping alerts real-time.

---

## 8. Integration & Why It's a Product, Not a Project

VoiceGuard plugs into what contact centres already run — phone systems (Genesys/Avaya/Cisco), CRMs
(Salesforce/home-built), RBI-mandated call recording, web agent desktops. It taps the audio stream, analyses
it, and pushes alerts back into the existing desktop. No rip-and-replace — adoption friction drops from
"massive project" to "a few APIs."

- **Regulation forces the sale.** RBI is the one doing the selling; every compliance head is already anxious.
  This is relief from a known, growing pain, not a created need.
- **The pricing math sells itself.** ~₹4/call; a bank doing 50,000 calls/day spends ~₹6 crore/year — but a
  single serious caught violation (₹50 lakh–₹5 crore avg penalty) pays for the subscription.
- **The data flywheel is real.** Every analysed call yields labelled Indian-BFSI examples — defensible IP a
  new competitor can't replicate quickly.

---

## 9. Business Impact

| Impact area                             | Without VoiceGuard               | With VoiceGuard                |
| --------------------------------------- | -------------------------------- | ------------------------------ |
| QA coverage                             | 3–5% of calls reviewed           | 100% of calls analysed         |
| Violation detection speed               | Weeks to months (post-complaint) | ~400 ms during the live call   |
| Annual penalty exposure (mid-size NBFC) | ₹2–8 crore in fines              | Reduced 60–80%                 |
| QA headcount for full coverage          | 50–80 analysts                   | 5–8 analysts (exceptions only) |
| Post-call disposition time              | 10–20 min/call manual            | ~8 s automated                 |
| Audit-trail completeness                | Sampled, incomplete              | 100% timestamped, searchable   |

**Revenue math:** ₹4/call × 50,000 calls/day × 300 days = **₹6 crore/bank/year** → 10 mid-size banks in
Year 1 ≈ **₹60 crore ARR**; 50 by Year 3 ≈ **₹300 crore ARR**.

**Competitive gap:** NICE CXone Enlighten (English-first, no Indian regulations), Verint (post-call,
Western), Gnani aura365 (analytics, not real-time intervention), manual QA (5% coverage). **Nobody does
real-time, Indian-language-native, RBI/SEBI/IRDAI-specific agentic compliance enforcement.**

---

## 10. Hackathon Build Plan (2-day MVP)

Build a working demo of the core loop — don't build everything.

**Day 1 — one agent end-to-end:**

- Riva Parakeet NIM ingesting (simulated) call audio → Redis Stream chunk bus.
- The **RBI Regulator** agent (Nemotron 3 Super + RAG over Qdrant) running on the transcript windows.
- A basic alert appearing on a web dashboard when a violation is detected.

**Day 2 — widen + close the loop:**

- Add the **Script Auditor** + **Sentiment / Safety Guard** agents.
- Supervisor dashboard with a live risk score.
- Post-call auto-summary + compliance score.
- 3 demo scenarios ready: **clean call, borderline case, clear violation** (generated with NeMo SDG).

**Principles:** build against hosted NIM (free credits), never self-host GPUs for the MVP; use only synthetic
Hindi/Hinglish data (zero real PII); get the Regulator working first, then clone the pattern for the others.

---

## 11. The One-Paragraph Pitch

> "Indian banks must record 100% of customer calls but can only review ~5% — a blind spot where regulatory
> violations go undetected until an RBI fine arrives. VoiceGuard is a multi-agent AI layer that listens to
> every call in real time in Hindi, English, and Hinglish, detects RBI Fair Practices Code and SEBI
> violations within 400 ms, and nudges the agent before the damage is done. It runs on NVIDIA NIM for
> sub-500 ms GPU inference. At ₹4 per call, one caught violation saves more than the annual subscription."

---

## 12. Sources (verified 2026-06-17)

- NVIDIA Nemotron models — https://developer.nvidia.com/nemotron
- Llama Nemotron NIM family (Nano/Super/Ultra) — https://docs.nvidia.com/nemo/microservices/latest/fine-tune/models/llama-nemotron.html
- Riva ASR support matrix (Parakeet / Canary, `hi-IN`) — https://docs.nvidia.com/nim/speech/latest/reference/support-matrix/asr.html
- Parakeet TDT model card — https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3
- Llama 3.1 Nemotron Safety Guard 8B NIM (Hindi) — https://docs.nvidia.com/nim/llama-3-1-nemotron-safety-guard-8b/latest
- NeMo Guardrails (PII / content safety) — https://docs.nvidia.com/nemo/guardrails/latest/
- NeMo Agent Toolkit + LangGraph — https://developer.nvidia.com/agent-intelligence-toolkit
- Qdrant (vector DB) — https://qdrant.tech/documentation/
- Microsoft Presidio (PII) — https://microsoft.github.io/presidio/
