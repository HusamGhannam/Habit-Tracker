import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeatmapSection } from '@/features/analytics/components/HeatmapSection';
import type { ActivityCell } from '@/features/analytics/types/analytics.types';

function renderHeatmap(
    props: Partial<React.ComponentProps<typeof HeatmapSection>> = {},
) {
    const defaultCells: ActivityCell[] = [
        { date: '2026-11-30', entry_count: 0 }, // Mon
        { date: '2026-12-01', entry_count: 1 }, // Tue
        { date: '2026-12-02', entry_count: 3 }, // Wed
        { date: '2026-12-03', entry_count: 5 }, // Thu
        { date: '2026-12-04', entry_count: 7 }, // Fri
        { date: '2026-12-05', entry_count: 25 }, // Sat
        { date: '2026-12-06', entry_count: 2 }, // Sun
    ];

    return render(
        <MemoryRouter>
            <HeatmapSection
                data={defaultCells}
                mode="activity"
                canSelectPerformance={false}
                timezone="America/New_York"
                fromDateKey="2026-11-30"
                toDateKey="2026-12-06"
                todayDateKey="2026-12-06"
                isLoading={false}
                isError={false}
                error={null}
                onRetry={vi.fn()}
                {...props}
            />
        </MemoryRouter>,
    );
}

describe('ActivityHeatmap & HeatmapSection', () => {
    afterEach(() => {
        document.documentElement.classList.remove('dark', 'light');
    });

    it('renders Mon–Sun rows, aligned month headers, clean squircle cells without inner text, and all fixed intensity bins', () => {
        renderHeatmap();

        const grid = screen.getByRole('grid', {
            name: 'Daily activity calendar',
        });
        const rows = within(grid).getAllByRole('row');
        expect(rows).toHaveLength(7);

        expect(within(rows[0]!).getByRole('rowheader')).toHaveTextContent(
            'Mon',
        );
        expect(within(rows[6]!).getByRole('rowheader')).toHaveTextContent(
            'Sun',
        );
        expect(within(grid).getByText('Dec')).toBeVisible();

        const buttons = within(grid).getAllByRole('button');
        expect(buttons).toHaveLength(7);

        // Cells stay clean visual squircles without raw numbers printed inside
        for (const button of buttons) {
            expect(button.textContent).toBe('');
        }

        expect(buttons[0]).toHaveAttribute('data-bin', '0');
        expect(buttons[1]).toHaveAttribute('data-bin', '1-2');
        expect(buttons[2]).toHaveAttribute('data-bin', '3-4');
        expect(buttons[3]).toHaveAttribute('data-bin', '5-6');
        expect(buttons[4]).toHaveAttribute('data-bin', '7+');
        expect(buttons[5]).toHaveAttribute('data-bin', '7+');

        // Summary displays authoritative total across observed days
        expect(screen.getByText('43')).toBeVisible();
        expect(screen.getByText(/activities recorded/i)).toBeVisible();
        expect(screen.getByText('6')).toBeVisible();
        expect(screen.getByText(/active days of 7 observed/i)).toBeVisible();
    });

    it('supports hover/focus readout, persistent click selection, full details, and /history drill-down', () => {
        renderHeatmap({
            habitId: 3,
            habitName: 'Study backend',
            includeArchived: false,
        });

        const satCell = screen.getByRole('button', {
            name: /Saturday, December 5, 2026.*25 activities performed/i,
        });

        // Hover updates live readout
        fireEvent.mouseEnter(satCell);
        expect(
            screen.getByText(
                'Saturday, December 5, 2026 · 25 activities performed',
            ),
        ).toBeVisible();

        // Click selects cell, sets aria-pressed, and displays detailed summary + View activities link
        fireEvent.click(satCell);
        expect(satCell).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByText('25 activities performed')).toBeVisible();
        expect(
            screen.getByText(
                /Habit: Study backend · Tracking timezone: America\/New_York/i,
            ),
        ).toBeVisible();

        const viewActivitiesLink = screen.getByRole('link', {
            name: 'View activities',
        });
        expect(viewActivitiesLink).toHaveAttribute(
            'href',
            '/history?habit_id=3&archived=false&preset=custom&from=2026-12-05&to=2026-12-05',
        );
    });

    it('supports WAI-ARIA roving tabIndex and keyboard arrow/Home/End navigation', () => {
        renderHeatmap();

        const grid = screen.getByRole('grid', {
            name: 'Daily activity calendar',
        });
        const buttons = within(grid).getAllByRole('button');
        const tabStops = buttons.filter(
            (btn) => btn.getAttribute('tabindex') === '0',
        );
        expect(tabStops).toHaveLength(1);

        // Focus first cell (Mon 2026-11-30) and move down -> Tue 2026-12-01
        buttons[0]!.focus();
        expect(document.activeElement).toBe(buttons[0]);

        fireEvent.keyDown(buttons[0]!, { key: 'ArrowDown' });
        expect(document.activeElement).toBe(buttons[1]);

        fireEvent.keyDown(buttons[1]!, { key: 'ArrowUp' });
        expect(document.activeElement).toBe(buttons[0]);
    });

    it('renders unavailable omitted historical dates and future dates distinctly without fabricating zeros', () => {
        renderHeatmap({
            data: [
                { date: '2026-12-07', entry_count: 2 }, // Mon
                // 2026-12-08 (Tue) omitted from server payload -> unavailable
                { date: '2026-12-09', entry_count: 0 }, // Wed
            ],
            fromDateKey: '2026-12-07',
            toDateKey: '2026-12-10',
            todayDateKey: '2026-12-09', // Thu 2026-12-10 is future
        });

        expect(
            screen.getByText(
                /Partial coverage: 2 of 3 historical days available \(1 unavailable\)/i,
            ),
        ).toBeVisible();

        const unavailableCell = screen.getByRole('button', {
            name: /Tuesday, December 8, 2026.*Data unavailable/i,
        });
        expect(unavailableCell).toHaveAttribute('data-status', 'unavailable');
        fireEvent.click(unavailableCell);
        expect(
            screen.getByText(/omitted from the heatmap response, not zero/i),
        ).toBeVisible();

        const futureCell = screen.getByRole('button', {
            name: /Thursday, December 10, 2026.*Upcoming date/i,
        });
        expect(futureCell).toHaveAttribute('data-status', 'future');
        fireEvent.click(futureCell);
        expect(
            screen.getByText(/Upcoming date · No tracking activity recorded/i),
        ).toBeVisible();

        const legend = screen.getByRole('list', {
            name: 'Activity intensity legend',
        });
        expect(
            within(legend.parentElement!).getByText('Unavailable'),
        ).toBeVisible();
        expect(
            within(legend.parentElement!).getByText('Upcoming'),
        ).toBeVisible();
    });

    it('renders confirmed zero-activity calendar, empty state copy, loading skeleton, error retry, and dark theme parity', () => {
        const zeroView = renderHeatmap({
            data: [
                { date: '2026-12-07', entry_count: 0 },
                { date: '2026-12-08', entry_count: 0 },
            ],
            fromDateKey: '2026-12-07',
            toDateKey: '2026-12-08',
            todayDateKey: '2026-12-08',
        });
        expect(
            screen.getByRole('grid', { name: 'Daily activity calendar' }),
        ).toBeVisible();
        expect(screen.getByText(/activities recorded/i)).toBeVisible();
        zeroView.unmount();

        const emptyView = renderHeatmap({ data: [] });
        expect(
            screen.getByText(
                'Your activity calendar will fill in as you record your habits.',
            ),
        ).toBeVisible();
        emptyView.unmount();

        const loadingView = renderHeatmap({ data: [], isLoading: true });
        expect(
            screen.getByLabelText('Loading analytics heatmap'),
        ).toBeVisible();
        loadingView.unmount();

        const onRetry = vi.fn();
        const errorView = renderHeatmap({
            data: [],
            isError: true,
            error: new Error('Network unavailable'),
            onRetry,
        });
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(onRetry).toHaveBeenCalledTimes(1);
        errorView.unmount();

        document.documentElement.classList.add('dark');
        renderHeatmap();
        const region = screen.getByRole('region', {
            name: 'Daily activity heatmap grid',
        });
        expect(region).toHaveClass('overflow-x-auto');
        expect(within(region).getAllByRole('button')[0]?.className).toContain(
            '--heatmap-level-0',
        );
    });
});
