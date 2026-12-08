# Exact progress and provisional streak records

Status — Accepted on December 8, 2026 for D08 and D09.

- Progress uses Brick Math for exact decimal amounts and rational percentages. Participation depends on a positive amount. Target achievement compares the exact amount with the applicable target. Raw percentages may exceed 100. Normalized percentages are capped at 100. Any rounding belongs to presentation.
- An archived habit has no live current streak. Its confirmed longest records remain available by frequency. An eligible ongoing success can extend the live streak and can set a provisional longest if it exceeds the confirmed record. The result retains both lengths so the provisional record can be confirmed or recomputed later.
- The period engine supplies sequence reset markers for restoration, frequency transitions and unit changes. These reset markers apply before eligibility is checked. An amount-only or same-unit precision change preserves the sequence.
- This decision describes domain state. The API representation of provisional longest records will be addressed when the streak responses are implemented.

See the [original decision register](0001-open-decisions.md) for other open decisions.
