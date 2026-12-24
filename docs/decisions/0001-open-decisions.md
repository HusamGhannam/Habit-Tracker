# Decision register — unresolved implementation refinements

Approved architecture is not permission to invent business semantics. The following are explicitly open or proposed engineering defaults, not user-approved changes. Resolve before affected implementation. Record outcome as an ADR and update schema/API/tests together.

| ID | Issue | Proposed resolution / gate |
|---|---|---|
| D01 | Original BR-01–20 wording not recovered | CORE semantic consolidation is provided; reconcile original text if available before claiming exact traceability. |
| D02 | Unit change before first entry can reinterpret historical targets | Add unit/precision metadata to target versions and define prospective change semantics; agree eligibility/streak effect and precision compatibility before migrations. No silent rewriting. |
| D03 | Timezone rule database updates alter reconstructed past | Pin/record timezone rule version or persist authoritative boundary metadata; decide reproducibility mechanism before temporal implementation. |
| D04 | Pending target vs pending timezone changes | Specify recalculation of unactivated boundaries, simultaneous activation ordering, interrupted weekly/monthly windows; never rewrite activated history. |
| D05 | Repeated local dates, skipped days, DST ambiguous input | Resolve historical date filters as union of matching UTC segments; require explicit offset for timestamp input, test repeated dates; define period identity and exact boundary policy. |
| D06 | Version increments | Proposed user version increments on profile/timezone/order and active membership change; habit version on definition/lifecycle/target/unit lock/order changes; entry version on edits; confirm no-op/retry behavior and version exposure. |
| D07 | Idempotency canonicalization and reservation | Hash canonical operation/path/body including omission markers; user-level lock before lookup; insert completed key in same transaction; cleanup races tested; 200 replay current resource, 410 deleted. |
| D08 | Archived current streak and provisional longest | Propose no live current streak on archived, longest historical preserved; distinguish provisional current extension and longest record status; approve precise wire behavior. |
| D09 | Exact arithmetic | Select verified decimal library or integer thousandths with overflow-safe accumulation; round only presentation. |
| D10 | Runtime/cloud compatibility | Verify Laravel 13 PHP, PostgreSQL extensions, Sanctum, Pest, deployment and scheduler before install. |
| D11 | API fine-grained schema | OpenAPI includes proposed defaults/response shape refinements; approve them, especially cancellation of pending changes (not an endpoint), version fields, max limits, analytics series and null semantics. |
| D12 | Deletion | Cascade policy proposed for permanent parent deletion; no user-facing permanent habit/account deletion use case approved. Confirm policy and backup retention. |
| D13 | Authentication | Same-site deployment assumed; decide email verification (not a V1 use case), login/register session response, password-change session invalidation and recovery email delivery. Personal installations can opt into owner provisioning and one-time recovery codes. See [Render setup](../RENDER.md). |
| D14 | Performance | Rate limits, page size 100, p95 targets provisional; define range/bucket response bounds and benchmark. |
| D15 | Frontend | React/Vue choice and exact deployment topology deferred. |
| D16 | Status timestamp collision | Use monotonic event order under lock; ensure timestamp uniqueness without changing actual historical semantics. |

No application code, migrations, automated tests or benchmarks executed. OpenAPI structural checks only are reported in package validation note. These decisions are not blockers to reading/design or unrelated scaffolding; they are gates for affected functionality.
