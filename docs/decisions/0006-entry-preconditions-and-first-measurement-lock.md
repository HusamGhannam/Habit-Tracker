# Entry preconditions and first measurement lock

Status — Accepted on December 8, 2026 for the Phase 9.6 parts of D06, D07 and D11 and the pending-measurement case under D02.

- Entry mutations use the approved OpenAPI payloads and include the habit summary evaluated in a consistent read after the mutation commits. A version-matching no-op edit preserves the revision and registration time. The entry detail returns a strong ETag bound to its identity and revision. Deletion requires that tag.
- The first entry freezes the measurement definition in force at registration. A backdated entry uses the historical definition in force at its performed instant for amount validation. This preserves earlier definitions and avoids reopening an already activated unit change.
- If a measurement change is still pending at the first entry, retain the locked unit and precision. Retain the scheduled frequency and any amount compatible with that precision. Use the current amount if the pending quantity is incompatible, and withdraw a pending definition that would then be identical to the current one.
- The creation fingerprint includes the concrete habit path and the validated payload, with omitted timestamp and note distinct from explicit values. The original successful default timestamp is reused on replay. Deletion leaves the key until its seven-day expiry.

The [original decision register](0001-open-decisions.md) continues to govern deferred decisions.
