# SupportFlow v2

SupportFlow v2 is a proposed multi-tenant AI support system for e-commerce merchants. A single tool-using agent answers policy questions from merchant documents with citations, looks up authenticated customers' orders, and can request refunds. A refund is never executed by the model: it pauses for a human reviewer, then resumes through an idempotent workflow that must execute the side effect exactly once.

This repository contains the initial runnable project shell and implementation plan: a FastAPI health API, a React/Vite starter page, database configuration and a starter migration, and local PostgreSQL/Redis services. Product workflows are not implemented yet. The PRD describes a development blueprint; its performance, quality, availability, and recovery figures are targets to measure and report, not guarantees.

## Product goals

- Ground policy answers in tenant-filtered documents, cite sources, and refuse when evidence is insufficient.
- Prevent cross-tenant data exposure through PostgreSQL Row-Level Security (RLS), scoped application context, and tenant-aware retrieval and caches.
- Require human approval for every refund and make execution idempotent across retries, crashes, and duplicate actions.
- Support customer handoff to a human, with conversation ownership preventing the agent from replying while a human owns the conversation.
- Bound model usage, steps, latency, and cost; capture redacted traces and audit events.
- Catch answer-quality, security, and workflow regressions with automated evaluations and tests.

## Scope

### MVP (P0)

Tenant and user identity with backend-enforced roles; PDF, Markdown, and text ingestion; tenant-filtered retrieval with citations; a versioned single agent and fixed tool allowlist; order lookup; refund request and approval inbox; streaming customer chat over SSE; human handoff and ticket ownership; audit logs, traces, quotas, evaluation harness, security suite, and deployment path.

### Later (P1)

Hybrid retrieval and reranking, handoff email notification, an embeddable widget, minimal agent configuration UI, conversation summaries, and a simple analytics page.

### Experiment (P2)

Benchmark a router-plus-specialists multi-agent variant against the stable single-agent system using the same tools and full evaluation set. The comparison and failure analysis are deliverables regardless of which performs better.

### Explicitly out of scope

Visual workflow builder, MCP integrations, billing and subscriptions, Google OAuth/SSO, multi-agent supervisor in the MVP, sentiment agent, general multilingual support, website/Word/CSV/Notion/Drive ingestion, branding customization, landing page, super-admin portal, and WCAG certification claims.

## Architecture and proposed stack

The PRD proposes a modular monolith with asynchronous workers, not microservices:

| Area | Proposed choice |
| --- | --- |
| Web | React, TypeScript, Vite, Tailwind, shadcn/ui, TanStack Query |
| API | Python, FastAPI, Pydantic, SQLAlchemy 2 async, Alembic |
| Data | PostgreSQL with pgvector; RLS on tenant-owned tables |
| Agent workflow | LangGraph with PostgresSaver checkpoints |
| Model access | LiteLLM or LangChain chat models; decision remains open |
| Embeddings | Small local model for development; hosted model for demo |
| Queue and cache | Redis with Arq or Dramatiq; decision remains open |
| Streaming | SSE for customer chat; Redis pub/sub for inbox events |
| Observability | OpenTelemetry and self-hosted Langfuse |
| Verification | Pytest, Vitest, Playwright, and k6 or Locust |
| Delivery | Docker and GitHub Actions; Terraform with ECS Fargate or one VM using Compose and Caddy |

The backend owns authentication, tenant context, business rules, tool validation, persistence, and side effects. Every tool call receives server-injected tenant and customer identity; the model cannot choose or override them and has no direct database or arbitrary URL access. Domain services are called from graph nodes; graph state and business logic stay in separate modules.

Refund requests create a pending approval and interrupt the LangGraph run. Reviewers approve or reject in the inbox. Approval transitions are atomic; execution uses an idempotency key and transactional outbox so retries or crashes cannot duplicate or lose the side effect. Customer-visible answers are guarded for citation presence and URL/image allowlists.

## Repository layout

```text
apps/web/                 React customer chat and reviewer/admin UI
backend/app/api/v1/        Versioned HTTP and SSE routes
backend/app/core/          Settings, auth dependencies, tenant context, limits
backend/app/db/            Database setup and shared persistence helpers
backend/app/modules/       Modular-monolith business domains
backend/app/agent/         LangGraph workflow, nodes, tools, output guardrails
backend/workers/           Ingestion, outbox, and approval-expiry workers
backend/alembic/           Database schema migrations
backend/tests/             Unit, integration, end-to-end, and security suites
evals/                     Labeled datasets, run results, and published reports
docs/                      Architecture, ADRs, security, and operations guidance
infra/                     Docker assets and deployment infrastructure
scripts/                   Local development and maintenance helpers
.github/workflows/         Initial backend lint and frontend build CI
```

The `.gitkeep` files preserve planned directories whose implementation belongs to later slices.

## Implementation plan

The PRD's part-time roadmap is approximately 4-6 months, organized as vertical slices. Weeks are estimates, not commitments. Keep each phase deployable and retain evaluation, tenant-isolation, and approval safeguards throughout.

| Phase | Approx. weeks | Deliverable |
| --- | --- | --- |
| 1. Walking skeleton | 1-3 | Docker and CI; auth; one tenant-scoped endpoint with RLS; streaming chat shell; deployed LLM reply |
| 2. Knowledge and evaluations | 4-8 | Document ingestion and retrieval with citations; evaluation harness v1; measured baseline |
| 3. Agent and handoff | 9-12 | Single agent with allowlisted tools; ticket creation; inbox and ownership state machine |
| 4. Approval workflow | 13-16 | Mock store; refund request; interrupt/resume; idempotent execution; transactional outbox |
| 5. Hardening | 17-20 | Security suite; failure injection; load test; observability and cost controls |
| 6. Polish | 21-24 | Hybrid search and reranker comparison; docs, ADRs, demo video, evaluation report |

If behind schedule, cut P1 features first. Do not cut the evaluation harness, tenant-isolation tests, or approval workflow.

## Evaluation and acceptance

Build the evaluation harness before tuning prompts or retrieval. The proposed dataset contains roughly 100-200 items: policy questions with expected source chunks, unanswerable questions, order and refund scenarios, handoff triggers, and injection/isolation attempts. Track retrieval recall@k and MRR, faithfulness, citation accuracy, correct-refusal rate, tool-call accuracy, resolution and handoff quality, cost, and latency. Run a smoke set on each pull request and the full set nightly or on demand; establish the baseline before setting merge thresholds.

Acceptance scenarios include searchable document onboarding, cited and refused answers, customer-scoped order lookup, approved and rejected refunds, duplicate approval and crash recovery, takeover during generation, zero cross-tenant reads under adversarial testing, injection and exfiltration resistance, safe budget-limit fallback, useful execution traces, and documented deployment.

The PRD proposes (and does not guarantee) p95 REST latency below 500 ms excluding agent runs, p95 first streamed token below 5 seconds at tested load, 50 concurrent conversations, and searchable processing of a 50-page PDF within a few minutes. Measure and publish results with test conditions; do not claim an availability SLA for the demo.

## Open decisions

Resolve and record decisions as ADRs before they shape implementation: LLM provider and budget, hosting target (ECS Fargate or one VM), embedding model, whether the MVP includes an embedded widget or hosted chat page, and evaluation thresholds after the first baseline. The PRD also leaves the chat-model integration option (LiteLLM or LangChain) and worker library (Arq or Dramatiq) open.

## Getting started

### Prerequisites

- Docker Desktop with Docker Compose
- Python 3.12 and [uv](https://docs.astral.sh/uv/)
- Node.js 22.12 or newer and npm

### Start local dependencies

From the repository root in PowerShell:

```powershell
Copy-Item .env.example .env
docker compose --env-file .env up -d postgres redis
uv sync --project backend --extra dev
Push-Location apps/web
npm install --no-audit --no-fund
Pop-Location
```

Or run `./scripts/setup.ps1` to perform those setup steps. The script keeps an existing `.env` file and uses the local-only credentials from `.env.example` only when creating a new one. The first dependency install creates `backend/uv.lock` and `apps/web/package-lock.json`; commit those generated lockfiles to pin the resolved dependency versions.

Start the API in one terminal:

```powershell
.\backend\.venv\Scripts\uvicorn.exe app.main:app --reload --app-dir backend
```

Start the web app in another terminal from the repository root:

```powershell
Set-Location apps/web
npm run dev
```

Open `http://127.0.0.1:5173`. The starter page checks the API at `/api/v1/health`; the API docs are at `http://127.0.0.1:8000/docs`. Apply database migrations with `& .\backend\.venv\Scripts\alembic.exe upgrade head` after local dependencies are running. `docker compose down` stops the local services; named volumes retain their data. Add `.env` secrets locally and never commit them.

The current starter does not yet implement authentication, tenant isolation, product tables, ingestion, agent tools, customer chat, or refund approvals. Those remain planned roadmap work. No LLM provider key is required for this shell.

## Source of truth

Product scope, requirements, roadmap, targets, acceptance criteria, and risks are based on the proposed SupportFlow v2 PRD. When requirements change, update the implementation plan and relevant architecture decision records alongside the product behavior.
