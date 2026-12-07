# Use cases — approved catalogue

Actor User means authenticated account owner; email service is secondary actor in recovery. No administrator. All private reads/mutations enforce ownership; cross-owner resources return 404.

## UC-01 — Register
**Actor:** Guest. **Precondition:** Valid name/email/password/timezone.

**Main flow:** Validate; create user and timezone atomically; establish session.

**Alternatives:** Duplicate email or invalid input rejected.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-02 — Login
**Actor:** Guest. **Precondition:** Credentials.

**Main flow:** Verify credentials; regenerate session; return profile.

**Alternatives:** Invalid credentials; throttled.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-03 — Logout
**Actor:** User. **Precondition:** Authenticated session.

**Main flow:** Invalidate session and regenerate CSRF token.

**Alternatives:** Unauthenticated request rejected.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-04 — Reset password
**Actor:** Guest. **Precondition:** Email then valid token/new password.

**Main flow:** Generic recovery acknowledgement; send email; validate token; reset password.

**Alternatives:** Invalid/expired token; throttle.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-05 — Account settings
**Actor:** User. **Precondition:** Authenticated.

**Main flow:** Read/update profile; change password; schedule timezone.

**Alternatives:** Stale version or invalid timezone.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-06 — Create habit
**Actor:** User. **Precondition:** Valid definition and key.

**Main flow:** Create habit, initial target/status and key atomically.

**Alternatives:** Invalid input or conflicting key.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-07 — Edit habit
**Actor:** User. **Precondition:** Owned habit and version.

**Main flow:** Update allowed attributes; protect measurement lock.

**Alternatives:** Stale version or locked unit.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-08 — Change target
**Actor:** User. **Precondition:** Owned habit and version.

**Main flow:** Resolve boundary; replace pending target; preserve history.

**Alternatives:** Invalid amount or stale version; same target no-op.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-09 — Archive habit
**Actor:** User. **Precondition:** Owned habit and version.

**Main flow:** Change status and append lifecycle event atomically.

**Alternatives:** Stale version; already archived no new event.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-10 — View archived habits
**Actor:** User. **Precondition:** Authenticated.

**Main flow:** List archived habits with history access.

**Alternatives:** Empty list.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-11 — Restore habit
**Actor:** User. **Precondition:** Owned archived habit and version.

**Main flow:** Append active event; reset current streak sequences.

**Alternatives:** Stale version; already active no new event.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-12 — Reorder habits
**Actor:** User. **Precondition:** Complete active list and user revision.

**Main flow:** Validate ownership and membership; replace order atomically.

**Alternatives:** Stale or incomplete list.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-13 — Register entry
**Actor:** User. **Precondition:** Owned active habit, amount, key.

**Main flow:** Replay check; validate date/status/unit; insert; lock unit; commit; summarize.

**Alternatives:** Invalid date, archival, duplicate key conflict.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-14 — Edit entry
**Actor:** User. **Precondition:** Owned entry, active habit, version.

**Main flow:** Validate destination date and amount; update; recalculate old/new periods.

**Alternatives:** Stale or invalid update.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-15 — Delete entry
**Actor:** User. **Precondition:** Owned entry, active habit, If-Match.

**Main flow:** Hard-delete; keep key record; recalculate.

**Alternatives:** Stale or archived; missing entry.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-16 — View dashboard
**Actor:** User. **Precondition:** Authenticated.

**Main flow:** Batch active habits; derive progress and both streaks; aggregate.

**Alternatives:** Empty dashboard.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-17 — Filter dashboard
**Actor:** User. **Precondition:** Valid filters.

**Main flow:** Filter cards; keep global summary stable.

**Alternatives:** Invalid filter.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-18 — Habit details
**Actor:** User. **Precondition:** Owned habit.

**Main flow:** Return definition, targets, performance and historical access.

**Alternatives:** Not found.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-19 — Activity history
**Actor:** User. **Precondition:** Valid filters/cursor.

**Main flow:** Retrieve chronological owned entries; include archived if selected.

**Alternatives:** Empty list or invalid cursor.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-20 — Historical periods
**Actor:** User. **Precondition:** Owned habit and range.

**Main flow:** Reconstruct periods including zero/ineligible; return status.

**Alternatives:** No applicable periods.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-21 — Analytics overview
**Actor:** User. **Precondition:** Range/filter.

**Main flow:** Aggregate eligible finished periods and raw entries separately.

**Alternatives:** Null rates when insufficient.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-22 — Individual analytics
**Actor:** User. **Precondition:** Owned habit/range.

**Main flow:** Compute quantities, rates and trends.

**Alternatives:** Null rates when insufficient.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-23 — Heatmap
**Actor:** User. **Precondition:** Range and mode.

**Main flow:** Count entries by historical day or evaluate individual periods.

**Alternatives:** Performance mode requires owned habit.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-24 — Performance comparison
**Actor:** User. **Precondition:** Range/filter.

**Main flow:** Compare habits and previous equivalent range.

**Alternatives:** No previous data => null delta.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.

## UC-25 — Behavioral patterns
**Actor:** User. **Precondition:** Range/filter.

**Main flow:** Group performed timestamps by historical local time and weekday.

**Alternatives:** No actions => empty/zero bins.

**Postcondition:** Successful response reflects committed mutation or consistent read; rejected mutations leave authoritative data unchanged.
