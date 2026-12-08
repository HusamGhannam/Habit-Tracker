# Habit API, idempotency, and status collisions

Status — Accepted on December 8, 2026 for the Phase 9.4 parts of D07, D11 and D16.

- The habit and target endpoints use the approved OpenAPI payloads. Version checks run under the user and, where applicable, habit row locks. Real changes increment the affected version. Adding, archiving, restoring, or reordering active habits increments the user's ordering revision.
- Creation fingerprints include the operation and validated request input. Object keys are sorted recursively and omissions remain distinct from explicit nulls. The user lock precedes idempotency lookup. A retained matching key replays the latest representation. A mismatched request conflicts. A missing processed resource returns 410. The habit, target, status event and key commit together.
- A status mutation whose timestamp equals the latest recorded event returns 409. It adds no event and leaves both revisions intact. The original timestamp and uniqueness constraint are preserved.
- Target versions are authoritative for the effective measurement unit. Before the first entry, measurement changes take effect at the same prospective boundary as target changes. A request matching an applicable or already-pending definition does not cancel a pending change.

The [original decision register](0001-open-decisions.md) continues to govern deferred decisions.
