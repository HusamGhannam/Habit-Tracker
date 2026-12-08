# Frontend Full Plan
## Habit Tracker & Personal Growth — Frontend V1.0

**Status:** Proposed implementation baseline for owner approval | **Date:** 2026-12-08  
**Scope:** Complete frontend planning, design and engineering; existing Laravel backend remains authoritative.  
**Audience:** Product owner, UI/UX designer, frontend engineer, AI coding agents and reviewers.

## 0. Authority and implementation gates

This plan reconciles the supplied backend documentation ZIP (`habit-tracker-technical-documentation-v1.zip`), especially product vision, functional requirements, 25 use cases, business rules CORE and BR-21–29, 37-operation API registry, OpenAPI 3.1, architecture and open decision register. The owner reports the backend is finished; this plan does not independently verify its code, deployed responses, tests or closure of decision-register items. Before integration, inspect the actual repository, routes, OpenAPI and test evidence. Do not silently change backend behavior to match this plan. Where wire contracts differ, document evidence and obtain a decision. UI and library choices below are proposed, not previously approved requirements. No code, assets or live integration are delivered by this document.

Priority: approved business rules > verified approved API contract > this proposed frontend specification > prototype aesthetics. Where the first two disagree, stop affected work and escalate. Keep unaffected work moving. No new backend, database, Firebase, Supabase, Gemini runtime, fake authentication or production mock API.

## 1. Product strategy

### 1.1 Vision and success

Build a calm, motivating personal growth companion inspired by Atomic Habits: small measurable actions compound. The main experience is logging and seeing progress, not managing settings. Reward showing up separately from achieving a target. Avoid shame, competitive leaderboards and aggressive gamification. Make the installed iPhone experience feel like a native app while remaining responsive on desktop.

Primary jobs: (1) see what needs attention now, (2) log effort in seconds, (3) correct past records safely, (4) understand consistency and achievement, (5) adapt targets without losing history. Success: common quick-log journey from dashboard in at most two taps after selecting a preset; custom amount entry in a short sheet; accessible keyboard/touch controls; no duplicate writes; historical metrics match backend; dashboard usable around two seconds on representative normal connectivity (measure, not promise).

### 1.2 Personas and context

Primary: individual self-improvement user logging reading, study, exercise and other measurable habits on iPhone, often one-handed and in short sessions. Secondary: same user reviewing longer historical trends on desktop. No admin, coach, team or social roles. English first; externalized strings and layout ready for future translation/RTL, no translated release required. Internet required in V1.

### 1.3 Scope boundaries

In: registration/login/logout/recovery, profile/password/timezone, create/edit/archive/restore/reorder, targets daily/weekly/monthly, entry create/backdate/edit/hard-delete, dashboard, habit detail, both streaks, history, analytics, responsive/installable PWA. Out: fixed weekday schedules, pause state, permanent habit/account deletion UI, reminders, offline writes/sync, native apps, AI coaching, social, health integrations, habit stacking, identity goals and gamification. No new endpoints merely to support visual polish. Do not expose email verification or pending-change cancellation unless contract supports and owner approves.

## 2. Information architecture and navigation

Four primary destinations: Habits, History, Analytics, Settings. Mobile bottom bar with icon + text, active indicator, safe-area inset, 56–64px content height; desktop sidebar (240px) and content header. Hide shell on auth pages. Detail screens preserve active section and provide explicit back navigation; browser back works. Modals/sheets should be dismissible by Escape/back where safe, restore focus, warn on unsaved input. No hidden essential actions behind swipe-only gestures.

| Route (proposed client URL) | Screen | Access |
|---|---|---|
| `/` | Redirect after session resolution | public |
| `/login` | Sign in | guest |
| `/register` | Account creation | guest |
| `/forgot-password` | Recovery request | guest |
| `/reset-password` | Token-based reset | guest |
| `/habits` | Dashboard | signed in |
| `/habits/new` | Create habit | signed in |
| `/habits/archived` | Archived habits | signed in |
| `/habits/reorder` | Reorder active habits | signed in |
| `/habits/:habitId` | Habit details | signed in |
| `/habits/:habitId/edit` | Edit habit definition | signed in |
| `/habits/:habitId/target` | Schedule target change | signed in |
| `/habits/:habitId/history` | Periods, entries, targets and lifecycle | signed in |
| `/history` | All activity | signed in |
| `/history/:entryId` | Entry details/edit | signed in |
| `/analytics` | Overview, trends, comparisons, heatmaps, behavior | signed in |
| `/analytics/habits/:habitId` | Individual analytics | signed in |
| `/settings` | Settings hub | signed in |
| `/settings/profile` | Profile | signed in |
| `/settings/password` | Change password | signed in |
| `/settings/timezone` | Tracking timezone and history | signed in |
| `*` | Not found, safe return link | both |

Quick entry, archive/restore confirmation and deletion can be sheets/dialogs rather than routes; deep-linkable entry details remain available. Reset token/email query values handled only in recovery route; avoid leaking them to logs, referrers or analytics. Route guards resolve session before showing private content; safe same-origin return path only, prevent open redirects. Auth pages redirect authenticated users where appropriate. 404 for missing/not-owned resource, no ownership disclosure.

## 3. Visual identity — proposed design system

### 3.1 Art direction

Working name **Small Steps** (placeholder, not final brand). Tagline: “Small actions. Lasting change.” Design: editorial clarity, soft neutrals, restrained color, rounded cards, generous whitespace, understated transitions. Habit colors are functional, not decorative gradients. No oversized hero wasting mobile space, neon gradients, glassmorphism, gratuitous shadows, stock photography or emoji as sole icons. Create original simple mark: three ascending rounded steps or small concentric progress arcs, readable at 24px; no copyrighted book cover or Apple logo. Icons: Lucide outline, 20–24px, 1.75–2px stroke, allowlisted names. App icon assets produced at implementation (not supplied here).

### 3.2 Design tokens

Use CSS custom properties with semantic names, mapped to Tailwind utilities; never scatter raw hex throughout feature components. Values are proposed and must pass contrast tests.

| Token | Light | Dark | Purpose |
|---|---|---|---|
| `--background` | #F6F7F9 | #101218 | app canvas |
| `--surface` | #FFFFFF | #191D26 | cards |
| `--surface-muted` | #EEF1F5 | #242A35 | secondary areas |
| `--foreground` | #172033 | #F1F4F9 | primary text |
| `--muted-foreground` | #526176 | #AAB5C5 | secondary text |
| `--border` | #D9E0E8 | #394252 | boundaries |
| `--primary` | #2455A6 | #A8C7FF | main action |
| `--primary-foreground` | #FFFFFF | #13223A | action label |
| `--focus` | #2455A6 | #A8C7FF | focus outline |
| `--success` | #176344 | #81D9AD | confirmed |
| `--warning` | #855000 | #F5C47C | pending/caution |
| `--danger` | #B42335 | #FF9AA5 | destructive/errors |

Habit base palette (chosen by user, not semantic success/failure): ocean #2455A6, forest #176344, plum #7044A0, terracotta #A34437, teal #087879, indigo #4145A4, slate #53647C, amber #956000. Custom HEX supported if backend accepts; contrast adaptation required for arbitrary bright/dark colors. Theme: system default, explicit light/dark override stored locally (non-sensitive preference). No new profile API for theme.

Typography: system stack `-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`; no remote font fetch (avoids prior font-host issue). Sizes 12 caption (secondary only), 14 supporting, 16 input/body (avoid iOS zoom), 18 section, 22 card heading, 28 screen title, 36–40 KPI; line heights 1.25 headings, 1.5 body; tabular numerals for quantities. Weight 400/500/600/700. Respect text resizing. Spacing scale 4,8,12,16,20,24,32,40,48,64px. Radius 8 controls, 12 panels, 16 cards, 24 sheets. Borders 1px; restrained elevation for overlays only. Focus ring 2px + offset. Minimum target 44×44 CSS px (prefer 48). Motion 120ms feedback, 180–220ms transitions, reduced-motion alternative; no animation required to interpret progress.

### 3.3 Signature habit card progress

The API supplies raw percentage, amount, target, status and streaks. Let `p=clamp(percentage/100,0,1)` **for paint only**. Light mode: interpolate between a faint tinted surface at 0 and a darker, saturated shade of the selected color at 100; dark mode: interpolate from dark tinted surface to a stronger tinted surface, preserving the intended increasing visual intensity. Use perceptual color interpolation (e.g. OKLCH with gamut mapping or tested sRGB fallback), and adjust the color endpoint if necessary to meet contrast. Example reference mix: neutral surface with base color weight 0.08 + 0.92*p; choose accessible text color per actual composited background, and darken endpoint if bright custom colors fail. In dark mode use tested dark-tint endpoints; do not blindly invert. Monotonic intensity and readable text tested across 0,25,50,75,100,150%. Progress bar fills to 100%; label remains raw, e.g. 150%, “15 / 10 pages”, “Exceeded”. Status uses text/icon as well as color. No frontend amount/target arithmetic for determining status; backend supplies exact state. Display percentage rounding must never make 99.999% look achieved without textual in-progress cue. Null is not zero. Card order is server order. Contrast min 4.5:1 normal text, 3:1 large text and relevant controls/graphics; select black/white or adjust surface/foreground as necessary. Do not use blanket threshold like white text at 70%.

### 3.4 Responsive layout

| Width | Layout |
|---|---|
| 320–639 | Single column, 16px gutters, bottom navigation, bottom sheets |
| 640–767 | Wider single column or two cards if content fits, 20px gutters |
| 768–1023 | Two columns dashboard, tablet navigation, 24px gutters |
| 1024+ | Sidebar, max content 1200px, 2–3 columns; analytics grid |

Use fluid layout, not device detection. Test 320, 375, 390, 430, 768, 1024, 1440 widths; landscape and 200% zoom. `env(safe-area-inset-*)`, dynamic viewport height with fallback; keyboard must not cover sheet inputs or sticky buttons. No horizontal scroll except explicitly navigable chart/table container. Desktop forms max ~560px and details ~800px. Charts responsive with minimum height and text alternative.

### 3.5 Component inventory

Primitives: Button (primary/secondary/ghost/destructive/loading), IconButton, Input, DecimalInput, Textarea, Select/Combobox, Checkbox, RadioGroup, Switch, Tabs, Badge, Tooltip, Dialog/Sheet, Alert, Toast, Skeleton, EmptyState, ErrorState, Pagination/LoadMore, DateInput, DateTimeInput, Avatar/initials. Composition: AppShell, BottomNav, Sidebar, PageHeader, FilterBar, HabitCard, ProgressRing, ProgressBar, StreakIndicator, QuickLogSheet, TargetForm, HabitForm, ColorPicker, IconPicker, EntryRow, HistoryGroup, PeriodRow, PendingChangeNotice, MetricCard, TrendChart, Heatmap, ComparisonTable, BehaviorChart, OfflineBanner, InstallHelp. Use accessible primitives (shadcn/ui/Radix selectively), native elements when adequate. No duplicate button systems. Charts get keyboard-accessible data table or equivalent text; hover is supplemental. Icons with text or accessible names. Toasts for noncritical confirmation; persistent inline messages for errors and uncertainty.

## 4. Screen-by-screen UX requirements

For each screen implement ready/loading/empty/error states as appropriate; all mutation screens include pending, confirmed, validation failure, conflict and uncertain outcome. Preserve form inputs on recoverable errors. No fake production data. Mock fixtures for design/dev only.

### 4.1 Authentication

**FE-A01 Login (UC-02):** clean centered form, email/password, show/hide password, forgot link, create account link. Native autocomplete email/current-password. On submit ensure CSRF cookie then login; resolve `/me` before showing app. Generic invalid credentials, throttle message, no existence disclosure. No token stored in browser. Pending button disabled. Session expired route back after safe login; never replay a mutation automatically under different user.

**FE-A02 Register (UC-01):** name, email, password/confirmation, tracking timezone suggested from device IANA zone with searchable override. Explain tracking timezone stays fixed during travel. Password requirements from actual backend. Success session behavior verified, then dashboard empty onboarding. No forced tutorial; one CTA “Create your first habit”.

**FE-A03 Recover/reset (UC-04):** generic success “If an account exists, we’ll send instructions.” Reset route receives token/email from backend-generated link, new password/confirmation, invalid/expired link state with request-new link. Strip sensitive parameters when feasible without losing needed in-memory data. No third-party analytics/scripts.

**FE-A04 Logout (UC-03):** explicit settings action; warn if unsaved/uncertain operations. Await backend confirmation, clear private query/mutation state on confirmed logout; network failure must not claim server session ended. Hide private data if session unverified; offer retry. Broadcast confirmed logout to other tabs, clear data on account switch.

### 4.2 Dashboard (FE-D01/02/03, UC-16/17)

Layout: compact greeting/date (tracking timezone), overall progress ring and completed/active count, filters All/Daily/Weekly/Monthly and All/Completed/Incomplete, active habit cards in server order, primary “New habit” action, archive/reorder access in header/menu. Overall summary always all active habits even if card filter active. Completed includes exceeded. Zero active => no overall percentage, onboarding; filter no matches => clear filters, not onboarding. Partial periods show “Partial period · not counted in streaks” as server eligibility permits. Each card displays icon/name, target frequency, actual amount/target/unit, raw percentage, progress bar, two separately labelled current streaks with correct units, quick log plus, tap card opens details. Do not imply pending perfect streak is broken. Pending target pill where contract supplies; otherwise show in detail, no per-card N+1 fetch. Dashboard GET single consolidated endpoint. On successful mutation use response summary when compatible then invalidate/refetch dashboard summary; avoid recomputing aggregate locally. On app focus/reconnect, relevant period end, timezone change, refresh; do not reset local counters. Show stale status if network fails, never present old data as current.

Wireframe (mobile, text schematic):

```
  Good morning                    [Settings/avatar]
  Monday, 7 December · tracking time
  [ Overall progress ring   2 of 5 targets achieved ]
  [ All | Daily | Weekly | Monthly ]   [Filter]
  Your habits                           [+ New]
  ┌──────────────────────────────────────────┐
  │ Book  Reading                    DAILY  │
  │ 7 / 10 pages       70%             [+]  │
  │ ━━━━━━━━━━━━━━━──────                   │
  │ Streak 8 days     Perfect 3 days        │
  └──────────────────────────────────────────┘
  [ Exercise card · weekly ]
  [ Study card · monthly ]
  Habits       History      Analytics    Settings
```

### 4.3 Create and edit habit (FE-H01/02, UC-06/07)

Create route form with name, optional description/motivation, icon, base color with preview, predefined/custom unit and fractional allowance, positive target amount and daily/weekly/monthly frequency. Defaults proposed: frequency daily, icon circle/check, ocean color; no fabricated amount/unit, user explicitly selects. Predefined whole units times/sessions/pages/books/repetitions/steps/words; decimal minutes/hours/meters/km/mL/liters/grams/kg. Custom unit name and decimals choice. Exact input strings; reject negative/zero, >3 fractional places, fractional whole-unit values, max per backend (baseline 999999999.999). Clarify first partial period logs count as effort but not streak/consistency. No start-date control: backend sets start. One creation UUID per intent. Submit, navigate to detail/dashboard after confirmation; focus first invalid field. Live visual card preview may use mock progress explicitly labelled preview.

Edit form uses latest version; only editable metadata, unit/precision if server permits before first entry. Locked fields disabled with explanation even if all entries deleted. Target modification separate route. Do not submit protected attributes. Historical unit-before-first-entry semantics must follow resolved backend decision D02; no silent conversion. If conflict, refresh and allow comparison/merge by user, not auto overwrite.

### 4.4 Target changes (FE-T01/02, UC-08)

Display current target, existing pending target and history, form amount/frequency. Explain activation after current tracking period, not immediate; replacement of pending change; frequency change restarts current streaks, amount change preserves them. Backend computes exact effective date; avoid presenting client estimate as fact. Confirmation/result shows server effective date and partial period indication. No direct editing/deleting historical targets. No cancel control unless API approved. Same target no-op per server. Timezone transition may adjust pending date; refresh related views.

### 4.5 Habit details and history (FE-HI01, UC-18/19/20)

Header name/icon/color, current progress and period boundaries when active, quick log, current/pending target, lifetime effort with unit, both current streaks and historical longest broken down by days/weeks/months (never compare lengths across frequencies), motivation/description, edit/archive/restore actions, link to individual analytics. History tabs: Activities (cursor), Periods (date range), Targets (effective intervals), Lifecycle (status events). Archived banner, no live target progress or entry mutation; history readable. Current streak applicability follows server null/state, not fabricated zero. Period row date interval, target, recorded amount, raw percent, status/eligibility and reason. Distinguish “Not counted”, “Ongoing”, “Missed” and completed; show partial segments without double counting. If historical timezone or unit not returned, do not mislabel data: use explicit timestamp/UTC or “historical unit unavailable”, escalate contract gap. Fetch sections lazily, not redundant calls if detail already returns summaries.

### 4.6 Archive, restore, reorder (FE-H03/04, UC-09/10/11/12)

Archive confirmation: history retained, activity changes locked, current sequence ends, no deletion. Restore confirmation: current streaks restart, longest historical records retained; partial restored period excluded when appropriate. Use latest habit version; update dashboard and history/analytics caches after success. Archived list searchable/filterable only by supported parameters; restore action and detail link. Reorder screen lists all active IDs; drag handles optional, keyboard/touch accessible Move up/down mandatory. Save complete active list with authoritative user revision; conflict reload list and let user reapply. Cancel discards local order. Do not reorder filtered subset or archived records.

### 4.7 Quick activity registration (FE-E01/02, UC-13)

Tap plus opens mobile bottom sheet/desktop dialog with habit name, unit, current target, amount input, optional quick presets (e.g. 1/3/5 pages, 1 session; presets derived from unit only for convenience, editable), “Now” default, optional explicit performed date/time, note. For one-tap preset save only if user explicitly chooses labelled “Log 1 session” etc.; otherwise preset fills field and save confirms. Always permit arbitrary valid amount. Decimal keyboard `inputmode=decimal` or numeric for integer, text input retains exact string; support localized decimal separator via explicit normalization, never parse scientific notation. Omit performed_at for now so backend sets it once; for backdate transmit explicit ISO timestamp with offset. Show tracking timezone and device timezone if different. For DST ambiguous local times require offset choice; nonexistent times reject. Historical target/lifecycle validation server-authoritative; no arbitrary historical date limit. No future, before habit start or archive timestamps; UI hints when known. Warn and require confirmation when single amount >5× applicable historical target; do not block valid amount. If exact applicable target unavailable for backdate, fetch target history and match explicit validity interval (presentation-only), or show generic large-entry check and resolve missing contract before claiming BR-26.18 complete. Do not use current target for backdated warning. Create key once after confirmed intent; retain exact payload and key across retry. Disable submit during pending. Never add progress/streak optimistically. Confirmed result updates habit summary and refreshes relevant queries; show success announcement. On timeout say “We couldn’t confirm whether this was saved. Retry safely or check history.” Keep draft/key; never issue a fresh key for same uncertain intent.

### 4.8 Activity history and corrections (FE-HI02/E03, UC-14/15/19)

All history page: date range, habit selector, include archived, newest/oldest, cursor load-more; display performed date/time, habit name, amount/unit, note preview; group by day only if historical local date can be accurately established. Explicit UTC fallback with label until contract exposes zone or verified timezone history mapping. Entry detail includes performed and registered timestamps, note, version internally; edit amount/date/note, no habit transfer. Archived entries read-only; explain restore first. Hard-delete confirmation identifies habit/amount/date and irreversible deletion; retrieve entry ETag and send verbatim If-Match, no invented tag. Use server response summary and invalidate affected histories, all analytics, dashboard; if date changes both ranges affected. Stale edit/delete => refresh and re-confirm. Do not pretend deletion succeeded after network ambiguity; reconcile GET entry (404 can mean absent/no access; verify identity/session and history). Cursor is opaque; reset on filter changes and after historical corrections; dedupe by ID only for display, not mutation semantics. Accessible Load more; no mandatory infinite scroll.

### 4.9 Analytics (FE-AN01–05, UC-21–25)

Default range last 30 days; selectors last 7/30/90 days, this month/year, all time, custom inclusive dates, habit (all or one), include archived default true. Apply custom date pair atomically, no network on every keystroke. Filters shared via URL (non-sensitive IDs/ranges only); independent sections load progressively and cancel superseded reads. Show actual resolved range from meta and explanatory subtitle “Consistency measures eligible finished periods; activity counts include entries in selected range.”

Overview: KPI cards Participation, Completion, Average normalized progress, Total entries, Targets achieved, habits analyzed/with data. Tooltips explain denominators, null “Not enough data”, equal weight per habit, overachievement capped for normalized only. No adding incompatible units. Comparison: current vs preceding equivalent range, percentage-point deltas labelled pp; counts absolute change. Missing previous => dash, not +0. Cross-habit comparison table/bars with name from authorized habit lookup and rates/sample size; selectable individual detail. Trends: bucket day/week/month, lines for three rates, entries bar, individual total amount with unit; no interpolation across nulls, no fake daily goal for weekly/monthly, no summing quantities across units. Backend buckets periods once by ending calendar day and raw entries by performed date. Charts show axes, range, units, exact accessible data.

Heatmaps: overall activity daily entry count bins 0,1–2,3–4,5–6,7+ with fixed legend; zero observed distinct from missing data. Individual performance uses actual daily/weekly/monthly segments, capped intensity, uncapped tooltip; weekly/monthly use labelled period cells, not 7/30 fake daily targets. Ineligible hatch/neutral border, ongoing dashed indicator, missed zero explicit; accessible cell labels, table/list alternative. Repeated local dates must follow backend identity (do not collapse distinct performance segments). Behavior: weekday and time-of-day counts using historical local timestamp grouping provided by server; optional amount only single compatible unit, no psychological inference from sparse data. Explain “Logging frequency, not effort” for count-based charts. Individual analytics route shows lifetime via all_time, eligible/participated/completed counts, unit-specific trends and heatmap, no fabricated metrics. For huge ranges respect actual limits, offer narrower range; never silently truncate data.

### 4.10 Settings (FE-A05, UC-05)

Profile name/email edit versioned; password change current/new/confirmation, session behavior per backend. Timezone page current IANA zone, pending change with server effective time, history; searchable timezone list, device suggestion optional not automatic; explain starts after current tracking day and history preserved. Versioned PUT, refresh target schedules/dashboard when change activates. Appearance system/light/dark local only; installation instructions for iPhone (Safari Share > Add to Home Screen where available, verify device behavior), app information and logout. No unsupported deletion/privacy export action in V1. Clearly indicate user tracking zone rather than device zone for calendar display.

## 5. Frontend architecture

### 5.1 Stack and rationale (proposed, versions locked after compatibility check)

| Concern | Choice |
|---|---|
| Runtime/UI | React + TypeScript strict, Vite SPA; no extra backend/SSR |
| Routing | React Router |
| Styling | Tailwind CSS + semantic CSS tokens; selective shadcn/ui/Radix primitives |
| Server state | TanStack Query |
| HTTP | Axios, same-origin base, Sanctum credentials/CSRF |
| Contracts | openapi-typescript generated types; typed endpoint wrappers; optional runtime schema checks at critical boundaries |
| Forms | React Hook Form + Zod for UX validation, server authoritative |
| Date/time | Intl for formatting; audited timezone-aware library (e.g. Temporal polyfill) for explicit offset conversion only |
| Charts | Recharts; custom accessible heatmap |
| Icons | Lucide React |
| PWA | Vite PWA plugin/Workbox, static shell only |
| Tests | Vitest + Testing Library + MSW for mocks; Playwright real API E2E; axe accessibility checks |
| Quality | ESLint, Prettier, TypeScript, npm lockfile, pinned Node via .nvmrc/engines |

Use maintained compatible versions, verify official docs at implementation. Do not guess latest versions or add libraries without need. No Redux by default; server state belongs to Query, local forms to form state, URL for filters. No external fonts, paid SDK, AI runtime or third-party analytics. Free/open-source dependencies subject to license review.

### 5.2 Layered feature architecture

```mermaid
flowchart TD
  UI[Pages and feature components] --> APP[Feature hooks and use-case orchestration]
  APP --> API[Typed API adapters and query cache]
  APP --> VM[Pure presentation models and helpers]
  API --> HTTP[Shared HTTP client and generated contracts]
  HTTP --> L[Laravel REST API and Sanctum]
  UI --> DS[Shared design system]
  APP --> S[Session and operation coordination]
```

Dependency rules: app composition can import features; feature pages/components use their feature hooks; hooks use feature API, shared auth/query facilities and pure helpers; feature API uses shared transport/contracts only; shared modules never import features; no cross-feature deep imports (use explicit public exports or app coordinator). No Axios in UI components, no API requests in chart rendering, no domain algorithms in adapters. Pure view-model mappers transform display values and never calculate business truth. No circular imports. Separate transport DTOs from UI models only when shape genuinely differs; avoid generic repositories/services duplicating HTTP wrappers. Lazy-load analytics and secondary routes. Keep components small by responsibility, not arbitrary line count. Use error boundaries for route and chart failures.

### 5.3 Directory layout

Proposed `frontend/` sibling of Laravel app directories in existing repository; verify actual structure first; no reinitialization of backend. If repo already has frontend, adapt in place. Backend docs stay authoritative.

```text
frontend/
  package.json
  package-lock.json
  .nvmrc
  .env.example
  vite.config.ts
  tsconfig.json
  eslint.config.js
  index.html
  public/
    icons/                    # original 192/512/maskable/apple-touch icons
  src/
    main.tsx
    app/
      App.tsx
      router.tsx
      providers.tsx
      layouts/AppShell.tsx
      layouts/AuthShell.tsx
      errors/RouteErrorBoundary.tsx
    features/
      auth/                   # pages, api, hooks, schemas, components
      account/
      habits/
      targets/
      entries/
      dashboard/
      analytics/
      pwa/
    shared/
      api/
        client.ts
        errors.ts
        csrf.ts
        generated/schema.ts
        queryClient.ts
        queryKeys.ts
      session/                # provider, scope and cross-tab coordination
      operations/             # creation intent/retry state machine
      ui/                     # primitives and common UI states
      lib/                    # formatting, color, date input, accessibility
      config/                 # validated public environment settings
      styles/tokens.css
      styles/globals.css
      types/                  # genuinely shared UI types only
      i18n/en.ts
    test/
      setup.ts
      fixtures/
      mocks/handlers.ts
  e2e/
  scripts/                    # contract generation/verification
  README.md
```

Within each feature use `api.ts`, `queries.ts`, `mutations.ts`, `schemas.ts`, `types.ts`, `pages/`, `components/`, `index.ts` as needed, not empty scaffolding. Generated contract from approved `docs/openapi.yaml` or reconciled canonical source. Never hand-edit generated files. Commit generation command, schema version/hash and drift check. Backend docs/AGENTS remain intact; optional frontend-specific AGENTS scoped to frontend.

### 5.4 Responsibilities and state

| State | Owner | Persistence |
|---|---|---|
| Authenticated user/session | `/me` + session provider | memory, cookie handled by browser |
| Dashboard, habit, entries, analytics | TanStack Query | memory only, scoped to session/user |
| Date/period filters and tabs | URL/search params | URL, no notes/secrets |
| Form values/draft | React Hook Form/component | memory; protect unsaved navigation |
| Pending creation UUID/payload | operation coordinator | memory by default; see uncertainty policy |
| Theme/installation tip dismissal | local preference | localStorage non-sensitive only |
| Dialog state, chart focus | component | memory |

No localStorage tokens, passwords, private API cache, raw entries, notes or recovery tokens. Do not persist Query cache. Disable devtools in production. On identity change cancel in-flight reads, clear cache and mutation state, increment session generation; late responses ignored. Cross-tab BroadcastChannel or non-sensitive storage event for logout/invalidation; never broadcast private content. No automatic timezone sync. Only UI appearance may be optimistic; no optimistic business metrics or destructive operations.

## 6. API integration specification

### 6.1 Transport and authentication

Prefer one production origin, e.g. `https://app.example.com` serving static SPA and forwarding `/api/v1/*`, `/sanctum/*` and actual Laravel auth routes to the existing backend. No Next.js server. Development: Vite proxy to Laravel for those paths, browser sees same origin. Verify forwarded host, origin, cookies and trusted proxies; use backend-approved configuration rather than disabling CSRF. Do not proxy arbitrary URLs. If separate subdomains are required, configure Sanctum stateful domains (including dev ports), exact credentialed CORS origins, session domain/security and HTTPS; expose ETag to JS when cross-origin. Do not use wildcard credentialed CORS. Confirm actual `/sanctum/csrf-cookie` and stateful middleware setup before integrating.

Shared HTTP client: relative `/api/v1` base; `Accept: application/json`, JSON content type for bodies, credentials included, timeout (initially 15s for standard endpoints, 30s for analytics, tune with evidence). Read XSRF cookie using supported Axios behavior, URL-decode where required; `X-XSRF-TOKEN` header for stateful writes. Session cookie HttpOnly, secure in production. CSRF initialization uses same origin root `/sanctum/csrf-cookie`, outside API version prefix, before login/register and when missing/expired. Share a single in-flight initialization promise. Handle 419 with at most one refresh, only retry a write when server contract guarantees rejection before mutation or with same creation key; otherwise reconcile uncertainty. Do not add a blanket retry interceptor for mutations. On session expiry (401), clear/hide private data, redirect to login; avoid global redirect loops on login errors or bootstrap. 403 show permission error, 404 generic unavailable. `/me` establishes authenticated identity; no client user_id as authorization input. Browser cannot access session secret; no bearer token storage. Use `AbortSignal` for queries; aborting a mutation does not prove rollback.

### 6.2 Full endpoint-to-feature registry

All paths relative to `/api/v1` except the CSRF route. Source: backend documentation 06 and OpenAPI. The following registry covers all 37 operations, not just primary screens.

| # | Method/path | Frontend consumer / behavior |
|---:|---|---|
| 1 | POST `/auth/register` | Registration form, CSRF, establish session per verified contract |
| 2 | POST `/auth/login` | Login form, then resolve `/me` |
| 3 | POST `/auth/logout` | Settings, confirmed logout and clear caches |
| 4 | POST `/auth/forgot-password` | Generic recovery acknowledgment |
| 5 | POST `/auth/reset-password` | Recovery token route |
| 6 | GET `/me` | Session bootstrap, profile, user version |
| 7 | PATCH `/me` | Profile edit, body version |
| 8 | PUT `/me/password` | Password form, verify version/session requirements |
| 9 | PUT `/me/timezone` | Schedule/replace change, body version |
| 10 | GET `/me/timezone-history` | Current/pending/history and historical date display as needed |
| 11 | GET `/habits` | Archive/list/search, selectors, ordering, analytics names |
| 12 | POST `/habits` | Create form, UUID idempotency |
| 13 | GET `/habits/{habit}` | Details (habit, summary, streaks, lifetime amount per contract) |
| 14 | PATCH `/habits/{habit}` | Metadata edit, version |
| 15 | POST `/habits/{habit}/archive` | Confirm archive, version |
| 16 | POST `/habits/{habit}/restore` | Confirm restore, version |
| 17 | PUT `/habits/order` | Complete active ordering, user version |
| 18 | GET `/habits/{habit}/status-history` | Lifecycle tab |
| 19 | GET `/habits/{habit}/targets` | Target tab, historical target warning lookup |
| 20 | PUT `/habits/{habit}/pending-target` | Schedule/replace target, version |
| 21 | POST `/habits/{habit}/entries` | Quick log/backdate, UUID idempotency |
| 22 | GET `/habits/{habit}/entries` | Habit-specific history |
| 23 | GET `/entries` | Global history and filters |
| 24 | GET `/entries/{entry}` | Entry detail, fresh version and ETag |
| 25 | PATCH `/entries/{entry}` | Edit entry, version |
| 26 | DELETE `/entries/{entry}` | Confirm permanent deletion, If-Match |
| 27 | GET `/dashboard` | Single consolidated main view |
| 28 | GET `/habits/{habit}/progress` | Refresh progress where needed; null if no live period |
| 29 | GET `/habits/{habit}/streaks` | Detailed current and longest streaks, avoid redundant reads |
| 30 | GET `/habits/{habit}/periods` | Historical period tab |
| 31 | GET `/analytics/overview` | KPI cards |
| 32 | GET `/analytics/habits` | Cross-habit comparison |
| 33 | GET `/analytics/habits/{habit}` | Individual statistics/lifetime |
| 34 | GET `/analytics/trends` | Time series/buckets |
| 35 | GET `/analytics/heatmap` | Activity/performance modes |
| 36 | GET `/analytics/behavior` | Weekday/time-of-day distribution |
| 37 | GET `/analytics/comparison` | Previous equivalent range |

Do not call every available endpoint on every screen. If details already contains current summary and streak records, use those; dedicated endpoints serve targeted refreshes where useful. For all-history only `habit_id` filter; use cursor/limit/from/to/include_archived/sort as contract allows. Analytics filter `range`, `from`, `to`, `include_archived`, optional `habit_id`; `bucket` for trends, `mode` for heatmap; individual habit route already identifies habit. Custom dates inclusive local, backend resolves historical UTC segments. Default limit 20 max 100 proposed; verify actual server limit. Backend-supplied next_cursor opaque.

### 6.3 Wire model and typed contract

Generate types using the actual OpenAPI schema after reconciliation. Treat `data`, `meta`, `error` envelopes as distinct; 204 has no body. Keep snake_case at transport boundary; optional view-model camelCase mapping if meaningful. Examples from supplied OpenAPI: `HabitDetails` has `habit`, `summary`, `streaks`, `lifetime_amount`; `HabitSummary` contains `target`, `period`, `progress`, `streaks`, version and color; `Streaks` contains `current` and `longest`; `EntryMutation` contains `entry` and `habit_summary`; `Dashboard` contains `summary` and `habits`. Validate actual nesting/nullability, do not mix earlier chat examples with schema. `Meta` includes optional calculated_at/timezone/idempotency_replayed/cursor/range. Read headers for ETag and Retry-After. Treat missing required properties as contract defect with safe fallback, not zero/default fabrication. IDs documented as positive integers; verify JS safe-integer bounds for BIGINT, escalate if server returns unsafe IDs; do not silently coerce to number. Decimal quantities remain strings; use exact scaled integer/BigInt or verified decimal helper for UI validation and >5× warning only; format with trailing zeros trimmed as appropriate without changing value. Percentages numeric for visualization, not business status. UTC instants explicit offset; never serialize a local datetime without disambiguating zone. Date-only filters remain strings (`YYYY-MM-DD`).

Example entry interaction (illustrative, verify actual contract):

```http
POST /api/v1/habits/12/entries
Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
Content-Type: application/json
X-XSRF-TOKEN: [browser-provided CSRF token]

{"amount":"3","note":"Chapter two"}
```

201 first creation, 200 replay with meta flag, 409 different payload, 410 deleted prior resource. The omitted performed_at remains omitted on retry; never generate a new timestamp for the same intent. Response drives the UI. No optimistic arithmetic.

### 6.4 Query key design, cache and invalidation

Use normalized deterministic key factory, prefix private keys with session/user identity: `['private', userId, 'dashboard', filters]`, `... 'habits', filters`, `... 'habit', id, 'details'|'targets'|'periods'|'status'|'entries'`, `... 'entries', filters`, `... 'entry', id`, `... 'analytics', endpoint, filters`, `... 'account', 'timezone-history'`. Session bootstrap key separate, clear on auth change. Do not use secrets in keys. Proposed stale times: dashboard 15–30s, habit details 30s, history 30s, analytics 60s; never rely solely on stale time for boundary behavior. Private cache memory gc ~5min, disable persistence. Reads retry at most once or twice for transient network/5xx with backoff; none for auth/validation/not-found/rate-limit unless user explicitly retries after delay. TanStack mutations retry false by default; coordinator decides safe retry. Stable filter keys, cancel superseded reads; when switching filters, indicate loading rather than showing old range as new. Infinite history page state tied to exact filter.

| Mutation | Invalidate/refetch (all matching filter variants unless clearly unaffected) |
|---|---|
| Register/login/logout/account switch | Clear previous identity caches; bootstrap identity and dashboard |
| Profile/password | `/me`, session as backend dictates |
| Timezone | `/me`, timezone history, dashboard, habit details/targets/periods/streaks, all history/analytics |
| Habit create/edit | habit list, dashboard, details, `/me` if revision changes; analytics names/affected metrics |
| Archive/restore | list, dashboard, details, lifecycle, entries, targets/periods/streaks, analytics, `/me` revision |
| Reorder | list/dashboard/detail versions, `/me` revision |
| Target change | target history/detail, dashboard, periods/streaks, analytics as affected |
| Entry create/edit/delete | entry/detail, habit entries and global history, dashboard, habit progress/streaks/periods/detail, analytics, habit version when lock changes |

Use returned summary only as immediate patch to compatible cached habit data; invalidate authoritative aggregate/dashboard. Do not overwrite newer data with a late mutation response; scope by session and prefer refetch. Post-commit read failure: confirm mutation if response proves success and show “Saved; refreshing progress”; avoid retrying creation with new key. Use a single earliest server `ends_at` refresh timer (plus pending transition times when known), capped/rescheduled on focus and visibility changes; no local reset and no assuming fixed 24h days. Refresh on reconnect and visible tab return. Compare server calculated_at with displayed freshness, not device clock as authoritative period engine.

### 6.5 Mutation reliability and conflict state machine

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Pending: validated explicit intent
  Pending --> Confirmed: server success / replay
  Pending --> Rejected: definitive error before mutation
  Pending --> Uncertain: timeout / disconnect / ambiguous server error
  Uncertain --> Pending: same UUID + exact same payload within retention
  Uncertain --> Reconciled: verify resource/history and outcome
  Rejected --> Draft: correct input / refresh version
  Confirmed --> [*]
  Reconciled --> [*]
```

Protected create operations: create UUID with `crypto.randomUUID()` under secure context; bind user, method/path, canonical exact submitted payload and first attempt time. Retain same key for retries within seven-day server retention; never reuse for independent intentions, even identical quantities/timestamps. Use conservative expiry based on first attempt and clock uncertainty; do not auto-retry after expiry. Double-click suppressed with synchronous in-flight guard, not only delayed React state. On 409 idempotency mismatch stop and investigate; 410 show original operation processed but resource deleted, no recreate. Use explicit retry action, not repeated automatic writes. In-memory coordinator survives route changes within session; do not persist private payloads without approval. Reload/crash may lose pending intent: clearly explain this limitation, offer history reconciliation before new submission. Warn before reload/navigation away from uncertain operation where platform allows. Optional future minimal durable operation metadata requires privacy/security approval; no offline write queue in V1.

Version-protected mutations: fetch latest editable entity and capture version on opening form; never replace draft version silently on background refresh. On stale 409/412 present latest vs draft and reload/reapply; 428 fetch required precondition. DELETE exact server ETag; if absent block deletion and report contract issue. PUT/POST action uncertainty: reconcile current/pending target, status or order; do not blindly retry based on HTTP method. For entry edits, confirm latest version and value before new attempt; no automatic overwrite. User may choose deliberate new action after reconciliation. Conflict and network messages accessible; keep draft unless user discards.

### 6.6 Error handling and UI contract

| HTTP / application code | Frontend response |
|---|---|
| 400 malformed/key required | form/client integration error; no generic retry |
| 401 | session expired or invalid credentials per endpoint; clear private session appropriately |
| 403 | permission denied, no private detail |
| 404 `RESOURCE_NOT_FOUND` | generic unavailable screen |
| 409 `HABIT_ARCHIVED` | read-only banner, offer restore route |
| 409 `UNIT_LOCKED` | refresh habit and disable locked fields |
| 409 `VERSION_CONFLICT` | conflict dialog/reload |
| 409 `IDEMPOTENCY_KEY_CONFLICT` | stop retry, reconcile intent |
| 410 `PROCESSED_RESOURCE_DELETED` | show prior success/deletion, no recreation |
| 412/428 | precondition failed/missing; fetch latest before explicit resubmission |
| 419 (verify backend) | CSRF/session recovery, bounded retry policy |
| 422 `VALIDATION_FAILED`, invalid precision, future/pre-start/archival date, invalid range | inline field messages + accessible summary |
| 429 | show retry time if supplied; no tight polling |
| 500/503 or transport timeout | generic service issue; writes uncertain unless definite rejection |

Normalize errors to typed UI error model; use machine-readable code and fields, never parse English messages for business decisions. Do not display raw exception stack, SQL, tokens or HTML. Preserve safe request ID for support if provided; no payload logging. Null metric is successful insufficient data, not an error.

## 7. PWA, security and deployment architecture

### 7.1 Installability and offline behavior

Manifest: proposed name Small Steps, short_name Steps, start_url `/habits` (guard redirects guests), scope `/`, display standalone, theme/background matching approved identity, icons 192/512 PNG and maskable variants, Apple touch icon 180, mobile viewport `viewport-fit=cover`. Use original assets and test actual OS. HTTPS production; localhost development. Service worker precaches hashed public static assets and non-private SPA shell only. Navigation fallback shell must exclude `/api/`, `/sanctum/`, backend auth/reset paths and non-app resources; do not intercept API writes or private requests, no background sync. API/auth endpoints network-only and backend Cache-Control private/no-store where appropriate; no caching personalized HTML or API data in Cache Storage/IndexedDB. If offline, show dedicated offline banner/page, no writes, no queued actions; already-visible in-memory data clearly marked stale, private data hidden when identity uncertain. Login and recovery require network. Never claim install availability or offline functionality without device tests. iOS add-to-home-screen instructions contextual, not intrusive; desktop install prompt only when platform supports. No push permissions in V1.

Update lifecycle: notify “Update available” when new worker waiting; defer reload while form dirty or mutation pending/uncertain; activate on explicit safe refresh. Old static cache cleanup by version, no private cache. Test first install, refresh on deep links, old/new bundle compatibility, online/offline transitions, logout while app installed, standalone safe-area and keyboard. Do not register dev SW by default. CSP and SPA routing must accommodate service worker safely. Provide a recovery path if corrupted cache (reload/update, not clear all user data silently).

### 7.2 Security and privacy

Frontend is not authorization authority; backend must enforce access. No secrets in `VITE_*` (all exposed at build). Use environment validation for public API origin only, reject unexpected schemes/origins. Render habit names, notes, descriptions as text; no unsafe HTML. Prevent XSS, dependency supply-chain issues and open redirects. Avoid third-party scripts/fonts/CDNs; CSP default-src self with explicitly justified directives; prefer no unsafe-inline/eval for scripts, test styles and charts. Security headers at host: HTTPS/HSTS as deployment permits, frame-ancestors none, nosniff, strict referrer policy (no-referrer for recovery), permissions policy minimal. Do not weaken CSRF or CORS to make local tests pass. No credentials in screenshots, fixtures, Git or browser logs. Use secure cookies per verified backend; XSRF cookie accessible only as required. Clear cache and pending operations on identity change, no cross-user queries, private route guard, back/forward cache revalidation on pageshow. No analytics tracking SDK, no PII telemetry; optional error reporting requires explicit privacy approval and redaction. Avoid storing notes/entries in persistent browser state. npm audit findings reviewed, no automatic breaking upgrades; dependency licenses recorded. Accessibility and privacy are release gates.

### 7.3 Deployment

Preferred: static Vite build at same origin as Laravel, reverse proxy or web server sends SPA assets and fallback only for client routes; `/api/v1`, `/sanctum`, Laravel health/auth/recovery routes preserve backend routing. Verify root path ownership and backend welcome route; don't override backend routes blindly. Alternative: same-site subdomain static host with correct cookies/CORS and ETag exposure. External preview tools use mock data, never production credentials or real personal entries. Dev proxy uses explicitly configured backend URL; production base relative. Build `npm ci`, lint, typecheck, unit tests, `npm run build`, E2E staging; validate Node version lock and package lock. CI fails on contract drift. Deploy staging first with isolated test account/database. Smoke auth, csrf, quick log, dashboard, logout, PWA install, deep links, mobile. Version static assets content hashed; HTML/service-worker short/no-cache for updates, immutable assets long cache, API no-store. Preserve prior frontend bundle and config for rollback; ensure API backward compatibility. No production deploy without owner approval. Do not put backend secrets in frontend CI. Verify actual hosting (Laravel Cloud previously proposed, not confirmed), SPA rewrite behavior, certificate and domain. Document deployment runbook and rollback steps.

## 8. Accessibility and non-functional requirements

Target WCAG 2.2 AA as design goal; verify with automated and manual tests, not claim certification. Keyboard focus order, skip link, semantic headings/landmarks, visible focus, labels and descriptions, aria-live for mutation feedback, focus trap in dialogs and restore on close, Escape where safe. No color-only cues. Screen reader names for progress bars/rings (raw >100 in label, capped aria value), streak types/units, chart cells; use HTML table alternatives. Reduced motion, 200% zoom, text reflow at 320px, accessible touch targets, orientation flexibility, no pointer-only drag. Error summary links to fields, password managers supported, paste allowed. Test VoiceOver on iPhone, keyboard desktop and at least one desktop screen reader. Contrast tested for every theme/custom color. Do not use placeholder as sole label.

Performance targets (proposed budgets, verify representative device/network): dashboard perceived ready ~2s as backend requirement; p75 LCP <=2.5s, INP <=200ms, CLS <=0.1 where measured; initial app JS <=200 KiB gzip excluding lazy analytics as initial budget, review if exceeded; avoid remote fonts/images; reserve skeleton dimensions; route-level code splitting and defer charts; batch dashboard one request; no N+1 per card; cancel old analytics; bound list renders and paginate; virtualization only measured need; avoid excessive polling, memoize color computations only where useful. Benchmark cold/warm dashboard with 0,10,50,100 habits and history with realistic multi-year records on mobile emulation and actual iPhone; measure backend and frontend latency separately. Do not claim SLA without measured results. Error states maintain navigation and retry. Support current iOS Safari standalone and Safari browser, Chrome/Edge/Firefox desktop; verify exact minimum versions during implementation, no untested promises.

## 9. Testing strategy and acceptance cases

Use isolated Laravel test environment with verified DB identity, no production data/mutations. MSW fixtures mirror actual OpenAPI and are strictly test/prototype only; integration tests against real backend required. Tests written alongside feature; test fixtures for null/empty, malformed contract, overachievement, partial periods, DST, archived, stale versions and uncertain writes. Prefer independent assertions over snapshots alone. Unit pure format/color/date/intent helpers; component tests forms/accessible interactions; integration typed transport/CSRF/cache; E2E full real API workflow. Browser WebKit emulation not substitute for actual iPhone. Use axe and manual contrast/focus/VoiceOver. Do not weaken tests to pass.

| ID | Scenario | Expected |
|---|---|---|
| T01 | Guest opens deep private link | Session resolved; login, safe return only |
| T02 | Register with suggested zone | Backend session/account verified; empty dashboard |
| T03 | Invalid login, recovery, rate limit | Generic safe message, correct field states |
| T04 | CSRF absent/expired | Bounded initialization/recovery; no duplicate mutation |
| T05 | Logout/account switch while read in flight | Private cache cleared; late response ignored |
| T06 | Two tabs, logout in one | Other tab hides private data/revalidates |
| T07 | Create habit valid/invalid decimals | Exact string, rejects invalid; one UUID per intent |
| T08 | Double click create/log | One request/intent, one resource |
| T09 | Timeout after committed creation | Same key/payload replay, one resource |
| T10 | Key conflict, deleted resource, expired window | Stop, reconcile; no new automatic create |
| T11 | Two deliberate identical activities | Separate UUIDs; both saved |
| T12 | Zero/partial/exact/exceeded progress | Server status; raw >100, paint capped |
| T13 | Color custom white/black/bright, dark/light | Contrast and monotonic intensity verified |
| T14 | Dashboard filters | Summary unchanged, correct no-match vs empty |
| T15 | Boundary crosses midnight/DST/weekly/monthly | Refetch authoritative period; no client reset |
| T16 | Initial partial and restoration partial | Visible progress, not counted in streaks/consistency |
| T17 | Both streaks pending vs secured/broken | Correct labels/units and null states |
| T18 | Target amount change vs frequency | Server schedule; explanatory reset behavior |
| T19 | Replace pending target | One pending, old history retained |
| T20 | Unit lock after first entry then delete all | Fields remain locked |
| T21 | Backdate before/after target transition | Explicit offset, historical warning uses proper target |
| T22 | Future/pre-start/archive date | Server validation displayed, draft retained |
| T23 | DST repeated/nonexistent wall time | Explicit offset choice / reject nonexistent |
| T24 | Amount >5× applicable target | Confirm warning; no invalid block |
| T25 | Archive while entry dialog open | Conflict/read-only, refresh, no fake success |
| T26 | Restore archived habit | Current sequences reset, longest retained |
| T27 | Reorder complete active list with keyboard | Atomic order; stale version conflict handled |
| T28 | Entry edit moves date | Both histories/metrics refresh; backend recalculates |
| T29 | Stale entry edit/delete | 409/412; no overwrite; latest ETag required |
| T30 | Hard delete confirmation and response | Entry removed, summary refreshed |
| T31 | Cursor filters change or history correction | Cursor reset, no duplicate visual rows |
| T32 | Archived history | Readable, mutation unavailable |
| T33 | Null analytics vs true zero | Distinct labels and chart gaps |
| T34 | Prior range unavailable | No fabricated delta; percentage points correct |
| T35 | Weekly/monthly performance heatmap | Period cells, no fake daily achievement |
| T36 | Activity heatmap bins 0/1/2/3/4/5/6/7+ | Correct fixed legend, no missing=zero |
| T37 | Mixed units and historical timezones | No mixed raw totals, no client regrouping |
| T38 | Rapid analytics filter changes | Cancel stale reads, correct range and result |
| T39 | User changes timezone during travel | No auto-switch, pending date/history from API |
| T40 | Offline / reconnect during mutation | Uncertain state, no queued offline writes |
| T41 | PWA installation/deep link/update | Standalone, safe update, correct auth guard |
| T42 | Cache inspection after private use/logout | No persisted private API response or token |
| T43 | Cross-user URL/entry/habit request | Backend denies; no leaked UI data |
| T44 | XSS payload in name/note | Rendered as text; no execution |
| T45 | 320px width, zoom, landscape, safe area | No clipping/hidden controls |
| T46 | Keyboard/VoiceOver and dialogs/charts | Accessible navigation, status and alternative |
| T47 | Contract response mismatch | Safe error/report, no fabricated data |
| T48 | Cold/warm dashboard realistic load | One dashboard request, measured budgets |
| T49 | Frontend build from clean checkout | Pinned Node, npm ci, tests/build reproducible |
| T50 | Production-like SPA routing | API/CSRF routes unaffected, deep links work |
| T51 | Uncertain update/delete after network loss | Explicit reconciliation, no blind replay |
| T52 | Session changes during pending creation | Never replay as different account |
| T53 | Post-commit summary retrieval fails | Saved/refresh state when success confirmed; no duplicate |
| T54 | Password change/reset session semantics | Follow actual backend, no stale private UI |

Traceability: FE-A01–05 cover FR-A1–3/UC01–05; FE-H01–04 + T01–02 cover FR-H1–4/FR-T1–2/UC06–12; FE-E01–03 cover FR-E1–3/UC13–15; FE-D01–03 and HI01–02 cover FR-P1–2, FR-D1–3, FR-HI1–2/UC16–20; FE-AN01–05 cover FR-AN1–5/UC21–25. T07–11/T20–24/T28–30/T51–53 protect BR25/26/29; T15–19/T26/T39 protect BR21–24/27; T33–38 protect BR28. Backend unit/integration correctness must be verified separately; frontend tests cannot establish backend concurrency guarantees.

## 10. Implementation roadmap and quality gates

| Phase | Deliverable | Gate |
|---|---|---|
| 11.1 | Confirm UX, tokens, navigation, all screen states and owner approval | Annotated mobile/desktop prototype; no real backend data |
| 11.2 | Contract audit + frontend foundation | Actual routes/schemas/decisions verified; pinned toolchain; clean build, lint/typecheck/test |
| 11.3 | Design system + app shell | Responsive nav, theme, accessible primitives, card contrast |
| 11.4 | Transport + auth + settings | Real Sanctum flow, CSRF, private cache isolation, profile/password/timezone |
| 11.5 | Dashboard + habit management | All filters, create/edit/archive/restore/reorder, pending targets, correct card visuals |
| 11.6 | Entry operations + history | Quick log, exact values, backdate, edit/delete, idempotency/conflict tests |
| 11.7 | Habit detail + performance history | Current/longest, targets/lifecycle/periods, archived/read-only, historical accuracy |
| 11.8 | Analytics | All seven endpoints, filters, charts, heatmap/behavior, null/units accessibility |
| 11.9 | PWA + responsive hardening | Install/update/offline policy, iPhone test, no private cache |
| 11.10 | Integration, security, accessibility, performance | All applicable tests, real API smoke, no critical/high findings |
| 12 | Staging and deployment | Owner-approved release, smoke and rollback plan |

Sequence may combine related screen work, but gates not skipped. Each phase: read relevant specs, establish acceptance tests, implement narrow diff, run checks, independent review, update status, logical Git commit. Preserve existing backend work; no unrelated refactoring. Add `docs/FRONTEND_STATUS.md` tracking route/endpoints, tests, blockers, decisions, screenshots of mock data only. Ordinary UI implementation choices allowed within approved plan; product/API/business changes require owner. No destructive DB commands or production deploy. If blocked by contract, document and continue independent work.

### 10.1 Hybrid AI workflow

Google AI Studio: mock-only screen prototype, visual exploration; no AI features, backend or secrets. Export components as reference, not blindly merge generated project. OpenCode economical coding model: implement tokens, reusable components, routes/forms, typed adapters, routine tests; keep scope to one phase. Codex advanced: verify actual API, auth/CSRF, time handling, idempotency, privacy/cache, test adequacy, accessibility/performance and deployment. Use Git diffs for review; do not allow two agents to edit same files simultaneously. Generated mocks never production fallback. Advanced model for complex recovery, date ambiguity and security; routine component implementation cheap. No exact model/version or free quota assumed.

### 10.2 Prompt for visual design agent

> Create a mobile-first React UI prototype for Small Steps, a personal habit tracker. Read this plan's sections 2–4 and design tokens. Design login, registration, dashboard, create/edit habit, target-change sheet, quick log, habit details/history, archive/reorder, analytics and settings. Produce responsive light/dark layouts and states (loading, empty, error, partial, overdue/pending, exceeded, archived, insufficient data). Use clearly labelled fictional fixtures only. Focus on the signature habit-card color intensity capped at 100%, raw achievement and dual streak labels; include accessible contrast, bottom navigation and iPhone safe areas. Use system fonts, original icons/branding, no remote assets. Do not generate any backend, database, authentication service, AI runtime or actual API calls. Do not implement business algorithms. Output reusable components and design rationale; retain this plan's routes and semantics. Treat example mock values as visual illustration only.

### 10.3 Prompt for repository coding agent

> Read AGENTS.md, README.md, docs/openapi.yaml, all approved backend specifications, the actual implemented Laravel routes/tests and frontend full plan.md. The backend is reported complete; verify contract compatibility without modifying it. Implement only the next unverified frontend phase, starting with 11.2 after visual approval. Preserve existing repository work. Use React/TypeScript/Vite, feature-layered architecture and pinned compatible dependencies. No duplicate backend, database, third-party auth, client business calculations, private persistent cache or offline writes. Build typed API adapters, use server responses as truth, and respect Sanctum CSRF, idempotency and version/ETag rules. Write meaningful tests, run lint/typecheck/tests/build, record actual results in docs/FRONTEND_STATUS.md. If a contract discrepancy or open business decision blocks work, document the evidence and request approval; do not invent fields or endpoints. Continue safe independent work. Report changed files, tests, blockers, architectural decisions and next step. Do not deploy or push without authorization.

### 10.4 Prompt for independent reviewer

> Inspect the actual Git diff and frontend plan plus approved backend contracts. Review without modifying code. Prioritize correctness of cookie/CSRF/session handling, cross-account cache isolation, exact amounts, ambiguous timezone input, idempotency and uncertain writes, stale version/ETag conflicts, historical eligibility/streak/analytics semantics, responsive accessibility, PWA private data policy, dependency and build reproducibility. Verify real test evidence and missing edge cases. Report severity, file/line, violated requirement, concrete fix and verdict. Reject fake data, unverified claims, duplicated business logic and unsafe retries. No approval solely because tests pass.

## 11. Decisions and unresolved integration checks

The owner approved backend behavior, not these frontend proposals. Approve visual identity, stack, deployment topology and UX defaults before implementation. This plan is detailed enough for mock design while affected integration waits for evidence.

| ID | Decision / check | Recommendation / gate |
|---|---|---|
| F01 | Name, palette, typography, theme | Small Steps placeholder, system fonts, semantic tokens; owner visual approval |
| F02 | React vs Vue, libraries | React/Vite/TS proposed; verify compatible versions and existing repo |
| F03 | Same-origin vs same-site subdomain | Same origin preferred; verify actual hosting/session config |
| F04 | Actual backend completion and contract | Inspect routes, OpenAPI, response fixtures/test evidence, resolve drift |
| F05 | Backend D02–D05 historical units/timezones | Verify implementation and exact wire metadata; no misleading historical display |
| F06 | D06 versions/order revision, D07 idempotency, D08 archived streaks | Verify real fields, replay and ETag headers; block unsafe writes until resolved |
| F07 | D11 API limits/null/analytics schemas, D13 authentication | Verify register/login/session/reset route, 419 handling, password requirements, rate limits and max dates |
| F08 | Historical date warning/display | Target history interval lookup for warning; if historical unit/timezone unavailable, explicit fallback and contract decision |
| F09 | Reload recovery for uncertain intent | In-memory only V1; after reload reconcile history; optional persistence requires privacy approval |
| F10 | PWA install and browser support | Actual iPhone/desktop testing, no offline private data, no background sync |
| F11 | Exact UI defaults | Daily default, preset amounts, default analytics 30 days, filters; owner review |
| F12 | Accessibility and performance budgets | Measure and adjust only with evidence; no unsupported compliance claim |
| F13 | BIGINT JS precision and ETag cross-origin | Verify safe IDs and headers; formal contract change if needed |
| F14 | Security headers and release | Verify actual infrastructure, staging and rollback, owner deployment approval |

Do not assume the backend's historical decision register is still open or resolved; it predates the reported implementation. Reconcile against current ADRs and tests. The supplied OpenAPI is a planning artifact, not proof of live behavior. No web/library version audit or actual build/test has been performed for this plan; versions and PWA browser details must be verified before installation. Visual identity is a specification, not final rendered design or logo asset.

## 12. Definition of done

- All 25 approved use cases reachable through usable screens and all 37 API operations accounted for (no forced redundant calls).
- Approved visual identity, original icons, light/dark, responsive iPhone/desktop, color intensity with verified contrast and raw overachievement.
- Clean feature-layered architecture, typed verified contracts, no duplicated backend logic, no unauthorized backend changes.
- Correct auth/session/CSRF, privacy/cache, ownership behavior, exact measurement, timezone, idempotency and stale mutation handling.
- All dashboard, habit, target, activity, history, streak and analytics experiences correct including empty/null/partial/archive states.
- Installable online-first PWA verified on iPhone; no private persistent cache, offline writes or silent sync.
- Reproducible build, dependency lock, meaningful tests passing, real integration and independent review, no unresolved critical/high defects; limitations explicitly reported.
- Measured performance and accessibility verification, staging smoke, documented deployment/rollback, owner approval before production.

**Core engineering rule:** Laravel decides what happened and what it means. The frontend makes that truth clear, beautiful, accessible and easy to act on.
