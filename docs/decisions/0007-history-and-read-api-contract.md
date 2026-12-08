# History and read API contract

Status — Accepted on December 8, 2026 for the Phase 9.7 parts of D08, D11 and D14.

- Activity history defaults to 20 entries and caps a page at 100. Archived entries are included unless the client requests otherwise. The cursor is authenticated and bound to the owner, collection, and filters. Timestamp and ID provide a stable order when records are unchanged. The cursor does not retain a database snapshot across requests.
- Inclusive local dates are resolved against the timezone and archived rules in force at the entry's performed time. Repeated dates may map to multiple UTC intervals. Period history selects whole periods intersecting those intervals. Entry history selects only the entries that fall inside them.
- The detail response's lifetime amount sums activity recorded in the currently effective unit. History returns each entry's original applicable unit.
- Each non-null longest record exposes separate participation and perfect-streak provisional flags. Archived habits retain historical longest records without a live current streak.
- Dashboard summary values represent all active habits. Period and completion filters select the visible cards, and exceeded progress counts as completed.

See the [original decision register](0001-open-decisions.md) for deferred analytics limits and deployment performance checks.
