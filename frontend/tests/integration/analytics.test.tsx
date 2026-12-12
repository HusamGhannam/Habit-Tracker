import {
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import { resetMockHabitsStore } from '@/mocks/habitsMock';

function renderRoute(path: string) {
    return render(
        <AppProviders>
            <RouterProvider
                router={createMemoryRouter(routes, { initialEntries: [path] })}
            />
        </AppProviders>,
    );
}

beforeEach(() => {
    resetMockHabitsStore();
    vi.restoreAllMocks();
});

describe('Phase 08 analytics workspace and habit analytics integration', () => {
    it('loads global /analytics with last_30_days KPIs, trends table, cross-habit comparison without cross-unit totals, heatmap, and behavior timing', async () => {
        renderRoute('/analytics');

        expect(
            await screen.findByRole('heading', { name: 'Your progress' }),
        ).toBeVisible();

        // KPI cards render with equal-weight finished period summary & resolved range
        expect(
            await screen.findByText(/Equal weight per habit\./i),
        ).toBeVisible();
        expect(screen.getByText('Participation rate')).toBeVisible();
        expect(screen.getByText('Completion rate')).toBeVisible();
        expect(screen.getByText('Average progress')).toBeVisible();
        expect(screen.getByText('Activity & targets')).toBeVisible();

        // Multi-habit behavior clearly states logging frequency, not summed units
        expect(
            await screen.findByText(/Logging frequency, not effort/i),
        ).toBeVisible();

        // Cross-habit comparison renders active & archived habits cleanly with separate units
        const table = await screen.findByRole('table');
        expect(await within(table).findByText('Read books')).toBeVisible();
        expect(await within(table).findByText(/Sunset walk/)).toBeVisible();
        // Multi-unit effort stays separated per habit (pages vs hours vs sessions)
        expect(
            within(table).getAllByText(/pages/i).length,
        ).toBeGreaterThanOrEqual(1);
        expect(
            within(table).getAllByText(/hours/i).length,
        ).toBeGreaterThanOrEqual(1);

        // Habit with 0 eligible periods renders explicit "Not enough data" rather than fake 0%
        expect(
            within(table).getAllByText('Not enough data').length,
        ).toBeGreaterThanOrEqual(1);

        // Toggle off Include archived habits -> Sunset walk leaves comparison table
        const archivedSwitch = screen.getByLabelText(/Include archived habits/);
        fireEvent.click(archivedSwitch);
        await waitFor(() => {
            expect(
                within(screen.getByRole('table')).queryByText(/Sunset walk/),
            ).not.toBeInTheDocument();
        });

        // Show accessible trends data table
        const showTableButtons = screen.getAllByRole('button', {
            name: 'Show data table',
        });
        fireEvent.click(showTableButtons[0]!);
        expect(
            await screen.findByRole('columnheader', { name: 'Bucket' }),
        ).toBeVisible();

        // Filter to Habit #1 (Morning reading) -> unlocks Performance heatmap mode & habit effort toggle
        fireEvent.change(screen.getByLabelText('Habit'), {
            target: { value: '1' },
        });

        expect(
            await screen.findByRole('link', {
                name: /^Full habit analytics$/i,
            }),
        ).toHaveAttribute('href', '/analytics/habits/1');

        const performanceModeBtn = await screen.findByRole('button', {
            name: 'Performance',
        });
        fireEvent.click(performanceModeBtn);

        expect(
            await screen.findByRole('heading', {
                name: 'Period performance heatmap',
            }),
        ).toBeVisible();
    }, 15_000);

    it('validates custom date ranges, handles empty/range-limit/error dev scenarios cleanly', async () => {
        renderRoute('/analytics');

        expect(
            await screen.findByRole('heading', { name: 'Your progress' }),
        ).toBeVisible();

        // Open custom range and submit inverted dates -> inline validation error without changing applied filters
        fireEvent.click(screen.getByRole('button', { name: 'Custom range' }));
        fireEvent.change(screen.getByLabelText('From'), {
            target: { value: '2026-12-09' },
        });
        fireEvent.change(screen.getByLabelText('To'), {
            target: { value: '2026-12-01' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Apply range' }));

        expect(
            await screen.findByText(
                'The end date must be on or after the start date.',
            ),
        ).toBeVisible();

        // Switch to 422 range limit scenario -> trends & heatmap show explicit recovery actions
        const devGroup = screen.getByRole('group', {
            name: 'Analytics preview scenario',
        });
        fireEvent.click(
            within(devGroup).getByRole('button', {
                name: 'Range limit (422)',
            }),
        );

        expect(
            await screen.findByText('Date range exceeds 366 chart buckets'),
        ).toBeVisible();
        expect(
            screen.getByText('Heatmap exceeds the 366-cell limit'),
        ).toBeVisible();

        // Switch to Empty scenario -> shows onboarding CTA without cluttered empty charts
        fireEvent.click(
            within(devGroup).getByRole('button', { name: 'Empty' }),
        );
        expect(
            await screen.findByRole('heading', {
                name: 'No analytics available yet',
            }),
        ).toBeVisible();
        expect(
            screen.getByRole('link', { name: /Create your first habit/i }),
        ).toHaveAttribute('href', '/habits/new');
        expect(
            screen.queryByRole('heading', { name: 'Trends over time' }),
        ).not.toBeInTheDocument();

        // Network error + retry recovers cleanly
        fireEvent.click(
            within(devGroup).getByRole('button', { name: 'Network error' }),
        );
        expect(
            await screen.findByText('Couldn’t load analytics overview'),
        ).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(
            await screen.findByRole('heading', { name: 'Trends over time' }),
        ).toBeVisible();
    });

    it('renders individual /analytics/habits/:habitId with all_time default, unit effort, period performance cells, and links back to habit & history', async () => {
        renderRoute('/analytics/habits/3');

        expect(
            await screen.findByRole('heading', { name: 'Study backend' }),
        ).toBeVisible();

        // Navigation shortcuts stay wired cleanly
        expect(
            screen.getByRole('link', { name: /Habit details/i }),
        ).toHaveAttribute('href', '/habits/3');
        expect(
            screen.getByRole('link', { name: /View history/i }),
        ).toHaveAttribute('href', '/history?habit_id=3');

        // Default range all_time displays "—" deltas instead of misleading +0
        expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(4);

        // Single-habit mode unlocks Effort (hours) in Trends & Amount (hours) in Behavior
        expect(
            await screen.findByRole('button', {
                name: /Effort \(hours\)/i,
            }),
        ).toBeVisible();
        expect(
            await screen.findByRole('button', { name: /Amount \(hours\)/i }),
        ).toBeVisible();

        // Period performance heatmap renders true weekly/daily period cells including ineligible & ongoing
        const perfList = await screen.findByRole('list', {
            name: 'Tracking period performance cells',
        });
        expect(within(perfList).getByText('Not counted')).toBeVisible();
        expect(within(perfList).getByText('Ongoing')).toBeVisible();
        expect(
            within(perfList).getAllByText('Achieved').length,
        ).toBeGreaterThanOrEqual(1);
    }, 15_000);

    it('renders archived habit analytics read-only and shows 404 empty state for unknown habit ID', async () => {
        const archivedView = renderRoute('/analytics/habits/8');

        expect(
            await screen.findByRole('heading', { name: 'Sunset walk' }),
        ).toBeVisible();
        expect(
            await screen.findByText('Viewing archived habit analytics'),
        ).toBeVisible();
        expect(
            screen.getByText(
                /Your all-time personal bests are preserved below/i,
            ),
        ).toBeVisible();

        archivedView.unmount();

        renderRoute('/analytics/habits/9999');
        expect(
            await screen.findByRole('heading', {
                name: 'Habit analytics not found',
            }),
        ).toBeVisible();
        const backLinks = screen.getAllByRole('link', {
            name: 'Back to analytics',
        });
        expect(backLinks.length).toBeGreaterThanOrEqual(1);
        expect(backLinks[0]).toHaveAttribute('href', '/analytics');
    });
});

describe('Phase 09 advanced analytics visualizations and behavioral insights', () => {
    it('supports all activity heatmap bins (>7 exact count inspection), month headers, drill-down links, tied behavioral peaks, and independent chart errors', async () => {
        renderRoute('/analytics');

        expect(
            await screen.findByRole('heading', { name: 'Your progress' }),
        ).toBeVisible();

        // Switch to Peak & ties scenario to verify 0..7+ bins, >7 cell inspection, and tied peaks
        const devGroup = screen.getByRole('group', {
            name: 'Analytics preview scenario',
        });
        fireEvent.click(
            within(devGroup).getByRole('button', { name: 'Peak & ties' }),
        );

        // Activity heatmap legend includes fixed bins and outside-range marker
        const activityLegend = await screen.findByRole('list', {
            name: 'Activity intensity legend',
        });
        expect(within(activityLegend).getByText('7+')).toBeVisible();
        expect(
            within(activityLegend.parentElement!).getByText('Outside range'),
        ).toBeVisible();

        // Month headers appear above the Monday-Sunday grid
        const heatmapRegion = screen.getByRole('region', {
            name: 'Daily activity heatmap grid',
        });
        expect(within(heatmapRegion).getByText('Nov')).toBeVisible();
        expect(within(heatmapRegion).getByText('Dec')).toBeVisible();

        // Clicking cells with 9 and 25 activities preserves exact counts ("9 activities performed", "25 activities performed") and builds /history drill-down
        const nineEntryCell = within(heatmapRegion).getByRole('button', {
            name: /9 activities performed/i,
        });
        fireEvent.click(nineEntryCell);

        expect(await screen.findByText('9 activities performed')).toBeVisible();
        expect(
            screen.getByText(/All habits \(including archived\)/i),
        ).toBeVisible();
        const viewActivitiesLink = screen.getByRole('link', {
            name: 'View activities',
        });
        expect(viewActivitiesLink).toHaveAttribute(
            'href',
            expect.stringMatching(
                /^\/history\?preset=custom&from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}$/,
            ),
        );

        const twentyFiveCell = within(heatmapRegion).getByRole('button', {
            name: /25 activities performed/i,
        });
        fireEvent.click(twentyFiveCell);
        expect(
            await screen.findByText('25 activities performed'),
        ).toBeVisible();

        // Factual behavior summary exposes tied weekday & tied hourly peaks
        expect(
            await screen.findByText(
                'Tied most active days: Monday, Wednesday (8 entries each)',
            ),
        ).toBeVisible();
        expect(
            screen.getByText(
                'Tied peak hours: 09:00–09:59, 20:00–20:59 (6 entries each)',
            ),
        ).toBeVisible();

        // Zero activity scenario renders full grid with zero counts rather than hiding calendar
        fireEvent.click(
            within(devGroup).getByRole('button', { name: 'Zero activity' }),
        );
        const zeroGrid = await screen.findByRole('grid', {
            name: 'Daily activity calendar',
        });
        expect(zeroGrid).toBeVisible();
        await waitFor(() => {
            expect(
                screen.getByText(/active days of \d+ observed/i),
            ).toHaveTextContent(/0 active days of \d+ observed/i);
        });

        // Missing days scenario marks omitted historical dates unavailable rather than fabricating zero
        fireEvent.click(
            within(devGroup).getByRole('button', { name: 'Missing days' }),
        );
        expect(await screen.findByText(/Partial coverage:/i)).toBeVisible();

        // Range filter switch updates heatmap cleanly without stale previous-range count
        fireEvent.click(screen.getByRole('button', { name: 'Last 7 days' }));
        expect(
            await screen.findByText(
                /Partial coverage: 5 of 7 historical days/i,
            ),
        ).toBeVisible();

        // Return to Default scenario for isolated error test below
        fireEvent.click(
            within(devGroup).getByRole('button', { name: 'Default' }),
        );
        expect(await screen.findByText(/activities recorded/i)).toBeVisible();

        // Isolated chart failure ("Trends error") leaves Heatmap & Behavior visible and recovers via Try again
        fireEvent.click(
            within(devGroup).getByRole('button', { name: 'Trends error' }),
        );
        expect(
            await screen.findByText('Couldn’t load trend series'),
        ).toBeVisible();
        expect(
            screen.getByRole('heading', { name: 'Activity heatmap' }),
        ).toBeVisible();
        expect(
            screen.getByRole('heading', { name: 'Behavioral patterns' }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(
            await screen.findByRole('list', {
                name: 'Performance trend legend',
            }),
        ).toBeVisible();
    }, 15_000);

    it('renders frequency-segmented performance heatmaps, uncapped overachievement enrichment, ineligibility reasons, trend metric isolation, and effort target timeline on /analytics/habits/:habitId', async () => {
        renderRoute('/analytics/habits/3');

        expect(
            await screen.findByRole('heading', { name: 'Study backend' }),
        ).toBeVisible();

        // Frequency segments separate historical daily & weekly tracking periods cleanly
        expect(await screen.findByText('Daily tracking periods')).toBeVisible();
        expect(screen.getByText('Weekly tracking periods')).toBeVisible();

        // Uncapped enrichment from periods API surfaces 112.5% -> 113% ("Exceeded") and 11.25/10 hours on finished weekly tile
        expect(await screen.findByText('113%')).toBeVisible();
        expect(screen.getByText('Exceeded')).toBeVisible();
        expect(screen.getByText('11.25/10 hours')).toBeVisible();

        // Clicking an ineligible cell reveals target_transition_partial explanation and period drill-down links
        const perfList = screen.getByRole('list', {
            name: 'Tracking period performance cells',
        });
        const ineligibleCell = within(perfList).getByRole('button', {
            name: /Not counted/i,
        });
        fireEvent.click(ineligibleCell);

        expect(
            await screen.findByText(/Excluded from consistency metrics:/i),
        ).toBeVisible();
        expect(
            screen.getByText(
                /target frequency change activated partway through this period/i,
            ),
        ).toBeVisible();
        expect(
            screen.getByRole('link', { name: 'Period history' }),
        ).toHaveAttribute(
            'href',
            expect.stringMatching(/^\/history\?view=periods&habit_id=3/),
        );

        // Trend metric selector isolates Completion; Effort view reveals historical target transitions
        const metricSelector = screen.getByRole('group', {
            name: 'Performance trend metric',
        });
        fireEvent.click(
            within(metricSelector).getByRole('button', { name: 'Completion' }),
        );
        const trendLegend = screen.getByRole('list', {
            name: 'Performance trend legend',
        });
        expect(within(trendLegend).getByText('Completion')).toBeVisible();
        expect(
            within(trendLegend).queryByText('Participation'),
        ).not.toBeInTheDocument();

        // Switch to Weekly bucket & Effort (hours) view -> displays historical target timeline
        fireEvent.click(screen.getByRole('button', { name: 'Weekly' }));
        fireEvent.click(
            screen.getByRole('button', { name: /Effort \(hours\)/i }),
        );

        const targetTimelineLabel = await screen.findByText('Target timeline:');
        expect(targetTimelineLabel).toBeVisible();
        const timelineContainer = targetTimelineLabel.parentElement!;
        expect(
            within(timelineContainer).getByText(/1\.5 hours/i),
        ).toBeVisible();
        expect(within(timelineContainer).getByText(/10 hours/i)).toBeVisible();
    }, 15_000);
});
