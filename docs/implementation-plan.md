# SupportFlow v2 implementation plan

This plan translates the proposed PRD into an initial repo layout and vertical delivery sequence. Time ranges are the PRD's part-time estimates, not commitments. The initial setup creates directories only; phase deliverables below remain planned until implemented and measured.

## Delivery principles

- Ship deployable vertical slices and keep a single modular backend rather than splitting into microservices.
- Establish tenant context in trusted backend code for every request, worker, checkpoint, retrieval query, and tool call.
- Treat retrieved documents as untrusted data; enforce authorization and tool allowlists outside the model.
- Build evaluation and security evidence before tuning or making quality claims.
- Keep refund approval mandatory, transitions atomic, and side effects idempotent through retries and crashes.
- Report measured targets with conditions; do not present proposed targets as guarantees.

## Phases

1. **Walking skeleton (weeks 1-3):** Docker and CI, auth, tenant-scoped endpoint with PostgreSQL RLS, streamed chat shell, deployed model response.
2. **Knowledge and evaluations (weeks 4-8):** async PDF/Markdown/text ingestion, tenant-filtered pgvector retrieval and citations, evaluation harness v1 and baseline.
3. **Agent and handoff (weeks 9-12):** versioned single LangGraph agent, fixed validated tools, ticket creation, inbox and ownership state machine.
4. **Approval workflow (weeks 13-16):** isolated mock store, deterministic refund checks, pending approval interrupt and resume, atomic review, idempotent execution, transactional outbox.
5. **Hardening (weeks 17-20):** adversarial tenant isolation and injection tests, failure injection, load testing, OpenTelemetry/Langfuse, redaction, quotas and cost controls.
6. **Polish (weeks 21-24):** hybrid retrieval/reranker comparison, architecture and threat-model docs, demo, and published evaluation report.

If schedule slips, defer P1 features first. Preserve evaluations, tenant isolation, and the P0 approval workflow.

## Evidence gates

- **Identity and tenancy:** RLS runs on all tenant tables; application DB role is not a superuser; adversarial tenant A/B suite proves isolation, including retrieval, caches, checkpoints, and object paths.
- **Knowledge and answers:** labeled source chunks, unanswerable cases, citation checks, correct refusals, and prompt-injection documents in the evaluation set.
- **Tools and refunds:** Pydantic argument validation; server-injected identity; no model database or arbitrary URL access; tests prove no refund without an approved record and exactly one refund under retries, duplicate approvals, crashes, and replay.
- **Handoff:** ownership state machine blocks agent output while a human owns the conversation; takeover cancels generation and discards partial output.
- **Operations:** redacted traces and audit events; bounded retries, quotas, token and step limits; measured p95 and cost reports; backup restore and documented deployment.

## Decisions to record as ADRs

LLM provider and budget; LiteLLM versus LangChain chat integration; local/hosted embedding model; Arq versus Dramatiq; ECS Fargate versus a single VM with Compose/Caddy; hosted chat page versus an MVP widget; and evaluation thresholds after the baseline run.
