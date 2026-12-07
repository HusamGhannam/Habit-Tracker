# Habit Tracker — Engineering baseline V1.0

Approved design, 7 December 2026. Documentation only: no application code, migrations or tests have been executed. Eight planning stages approved; implementation, verification, PWA and deployment remain.

## Start here
| Document | Purpose |
|---|---|
| [01 Product vision](docs/01-product-vision.md) | Scope and domain model |
| [02 Requirements](docs/02-functional-requirements.md) | Functional and non-functional requirements V1.1 |
| [03 Use cases](docs/03-use-cases.md) | 25 workflows |
| [04 Business rules](docs/04-business-rules.md) | Domain invariants and edge cases |
| [05 Database](docs/05-database-design.md) | Seven-table PostgreSQL schema |
| [06 API](docs/06-api-specification.md) | HTTP conventions and endpoint registry |
| [OpenAPI](docs/openapi.yaml) | Machine-readable 37-operation contract |
| [07 Architecture](docs/07-architecture.md) | Laravel layers and dependencies |
| [08 Implementation](docs/08-implementation-plan.md) | Incremental milestones |
| [09 Testing](docs/09-testing-strategy.md) | Acceptance and verification |
| [Decision register](docs/decisions/0001-open-decisions.md) | Unresolved details and proposed resolutions |
| [AGENTS.md](AGENTS.md) | Mandatory coding-agent instructions |

## Development
Target Laravel 13, PHP runtime compatible with selected release, PostgreSQL, Composer, Git, Pest, Sanctum first-party cookie sessions. Verify runtime/package/cloud compatibility before installation. Frontend framework not yet selected. Laravel Cloud proposed, not provisioned.

Copy this documentation into the future repository, retaining relative paths. Initialize the application only after checking toolchain compatibility. Configure `.env` from `.env.example` with local PostgreSQL and mail settings; never commit secrets. Once scaffolded, use `composer install`, `php artisan key:generate`, `php artisan migrate` (development database only), and `php artisan test`. These are intended commands, not commands executed by this package.

## Authority
Approved product and business semantics take precedence over illustrative examples. API and database specifications must agree. New engineering defaults are labeled in the decision register; do not silently treat unresolved items as approved. No fabricated original rule IDs: the initial BR-01–20 wording was not recoverable in full; their known semantics are consolidated under local CORE identifiers. BR-21–29 numbering is retained. The API schema is a design baseline, not a verified server contract.
