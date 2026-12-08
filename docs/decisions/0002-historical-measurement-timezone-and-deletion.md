# Historical measurement, timezone rules and parent deletion

Status — Accepted on December 8, 2026 for D02, D03 and D12.

## Measurement changes before the first entry

A unit or precision change takes effect at the next tracking-period boundary. Target versions carry the unit and whether that unit allows decimals. Historical target versions retain their original definitions. A unit change restarts streaks at its effective boundary. A successful first entry permanently locks the unit and precision.

## Historical timezone rules

Each timezone history interval records the IANA timezone and the tzdb release used to resolve it. Historical calculations must have access to that release. A release must remain retrievable for as long as it is referenced. A release label alone does not provide reproduction. The interval writer and historical calculation engine must resolve the referenced rules when those features are implemented.

## Permanent parent deletion

PostgreSQL restricts parent deletion while ownership-dependent rows exist. Any permanent purge requires a reviewed maintenance operation. No new V1 endpoint is introduced. Deleting an activity entry leaves its independent idempotency record available until the key expires.

See the [original decision register](0001-open-decisions.md) for the other open decisions.
