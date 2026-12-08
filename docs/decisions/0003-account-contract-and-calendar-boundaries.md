# Account contract and calendar boundaries

Status — Accepted on December 8, 2026 for the Phase 9.3 parts of D04, D05, D06, D11 and D13.

- The account and authentication endpoints use the OpenAPI payloads and first-party Sanctum cookie sessions. V1 has no separate email verification flow. Password recovery uses configured mail and returns a generic acknowledgement. A credential change rotates the current session where applicable. Sanctum rejects other authenticated sessions after their stored password hash no longer matches.
- An account mutation increments its version once when data changes. A version-matching no-op preserves it. A stale version still conflicts.
- A timezone change starts at the next local day boundary in the recorded timezone rules. A pending target scheduled after the timezone boundary is recalculated using the new zone and the preceding target's frequency. Changes due at the same instant activate there. Activated history remains authoritative.
- The boundary is the first UTC instant that starts the new local day under the applicable archived rules. If midnight or the whole local date is skipped, move forward to the first valid instant. If midnight repeats, use the earlier occurrence. Historical local-date filters resolve to the union of matching UTC segments.
- A request to set the current or already-pending timezone is a no-op. Pending changes do not have a cancellation endpoint.

The [original decision register](0001-open-decisions.md) still governs later endpoint refinements and the implementation of historical date filters.
