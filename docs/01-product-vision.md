# Product vision and domain model

## Vision
A personal growth web application inspired by Atomic Habits: build consistency through small measurable actions, make progress visible, and discover behavioral patterns. Reward participation separately from perfection. Mobile-first, attractive on iPhone, installable PWA. Color intensity increases with progress and saturates at 100%; raw overachievement remains visible.

## Scope
One account owns many habits. Users create measurable daily, weekly or monthly targets; log multiple activities, edit or hard-delete entries, archive/restore habits, inspect history and analytics. Navigation: Habits, History, Analytics, Settings. Weekly tracking begins Monday; no fixed weekday scheduling. Internet required in V1.

Out of scope: offline synchronization, native apps, social features, gamification, reminders, AI coaching, health integrations, identity-based habits, stacking, minimum goals, fixed weekdays, administrator dashboard and permanent habit deletion UI.

## Domain model
User owns Habit, UserTimezoneHistory and IdempotencyKey. Habit owns HabitTarget, HabitEntry and HabitStatusHistory. Targets and timezone definitions are temporal versions; lifecycle is event history. Entries are authoritative effort. IdempotencyKey is technical, not a business concept. Periods, progress, streaks and analytics are derived, not independent stored counters. See database document for cardinalities.

## Technology and success
Laravel REST API + PostgreSQL; modular monolith, domain-centered layered architecture, same-site Sanctum sessions; responsive React or Vue PWA (selection deferred); Git/GitHub; Laravel Cloud proposed. Success means correct historical calculations, quick logging, meaningful analytics, usable accessible mobile interface and recoverable secure operation. No unsupported performance guarantees.
