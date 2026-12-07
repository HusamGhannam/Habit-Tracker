# Testing strategy

Pest proposed and approved; Laravel feature tests; real PostgreSQL for integration and concurrency. Freeze evaluation instant with injected clock. Unit tests do not boot Laravel or DB. Use separate database connections/processes for races; not sequential mocks. Use test DB only, no production data. Test expected results independently of implementation.

| ID | Scenario | Expected |
|---|---|---|
| T01 | Daily target 10, entries 2+3+7 | 12, 120%, remaining 0, exceeded |
| T02 | Target 10, eligible finished amounts 10,5,15,0,8,2,10 | Participation 6/7; completion 3/7; normalized 4.5/7 (64.2857%) |
| T03 | Initial partial day/week/month meets target | Progress visible; excluded from rates/streaks |
| T04 | Exact boundary start | Eligible if active throughout |
| T05 | Daily→weekly on Tuesday boundary | New partial week excluded; old entries not counted twice; reset streak |
| T06 | Amount-only change | Previous targets preserved; streak continues |
| T07 | Archive mid-period, restore later | Interrupted/restore partial ineligible; current streak restarts; history retained |
| T08 | Archived habit edit/delete/log | 409; no writes |
| T09 | Backdate into archived interval or before start/future | 422 |
| T10 | Timezone shifts east/west, DST 23/25-hour days | No duplicate/gap instants; interrupted periods skipped; ordinary DST day eligible |
| T11 | Ongoing zero after success | Prior streak preserved, pending |
| T12 | Ongoing target met | Both streaks provisionally extend once |
| T13 | Delete middle successful period | Current/longest recomputed, no stale award |
| T14 | 0.1+0.2 versus 0.3 target | Exact achievement |
| T15 | Integer unit fractional amount, >3 digits, zero, negative, NaN | Rejected before persistence |
| T16 | First entry then delete all | Unit lock retained |
| T17 | Weekly periods overlap custom range but neither contained | Rates null; in-range entries included |
| T18 | Daily 90%, weekly 25%, weekly 50% | Overall equal-habit completion 55%, not pooled |
| T19 | No eligible periods | Null rates, not zero |
| T20 | Overachievement 200%, next period 0% | Normalized mean 50% |
| T21 | Same key concurrently | Single mutation, replay outcome |
| T22 | Same key different payload/path | 409; no mutation |
| T23 | Retry after hard deletion within retention | 410; not recreated |
| T24 | Distinct keys same amount/time | Both valid |
| T25 | Concurrent stale updates | One succeeds; stale conflict |
| T26 | Archive versus entry; unit change versus first entry | Serialized valid result |
| T27 | Target replacement/timezone update race | No overlaps, consistent schedule |
| T28 | Failure midway through create | No partial records or success key |
| T29 | Cross-owner IDs in any endpoint | 404; no data leak or writes |
| T30 | Missing/expired auth, CSRF, throttling | Standard failure response; no mutation |
| T31 | Cursor same performed time | Stable ID tie-breaker; no duplicate in unchanged data |
| T32 | Dashboard filtering | Summary unchanged, cards filtered |
| T33 | Historical behavior after timezone change | Original local weekday/hour assignment |
| T34 | Prior 80%, current 92% | +12 percentage points |
| T35 | Constraint direct inserts invalid amounts/overlap/orphans | PostgreSQL rejects |
| T36 | Response generation fails after commit | Key retry does not duplicate entry |
| T37 | User-order change while create/archive/restore | Stale ordering revision rejected |
| T38 | Pending target/timezone exact boundary and simultaneous changes | Deterministic timeline; no history rewrite |

T02 normalized sum = 1+.5+1+0+.8+.2+1 = 4.5. Test all 37 endpoint methods against OpenAPI, including error schema and authentication. Verify no N+1 across habits/periods. Define representative fixture (e.g. 10 habits/user, 3 entries/day, 1 and 5 years history, varying concurrent clients) and report p50/p95, query count, memory, hardware and dataset; initial targets in requirements. Test accessibility and PWA session/retry separately in Stage 11. Add test IDs for any accepted decision refinements.
