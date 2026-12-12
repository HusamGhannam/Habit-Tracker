import { Globe2, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSection } from '@/components/common/PageSection';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAccountProfile } from '@/features/account/hooks/useAccount';
import { PendingTimezoneCard } from '@/features/settings/components/PendingTimezoneCard';
import { TimezoneChangeDialog } from '@/features/settings/components/TimezoneChangeDialog';
import { TimezoneHistory } from '@/features/settings/components/TimezoneHistory';
import { TimezoneSelector } from '@/features/settings/components/TimezoneSelector';
import {
    useScheduleTimezone,
    useTimezoneHistory,
} from '@/features/settings/hooks/useTimezoneSettings';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import {
    formatCurrentLocalTimeInZone,
    formatTimezoneDisplayName,
    formatTimezoneOffsetLabel,
} from '@/lib/timezones/timezones';
import type { SettingsDevScenario } from '@/mocks/authMock';

const TIMEZONE_DEV_SCENARIOS: readonly {
    value: SettingsDevScenario;
    label: string;
}[] = [
    { value: 'no_pending', label: 'No pending change' },
    { value: 'with_pending', label: 'Pending scheduled' },
    { value: 'multi_history', label: 'Multi-interval history' },
    { value: 'version_conflict', label: 'Version conflict (409)' },
    { value: 'invalid_timezone', label: 'Invalid timezone (422)' },
    { value: 'network_error', label: 'Network error' },
] as const;

export function TimezoneSettingsPage() {
    const [devScenario, setDevScenario] =
        useState<SettingsDevScenario>('default');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [savedMessage, setSavedMessage] = useState<string | null>(null);

    const {
        profile,
        isLoading: profileLoading,
        isFetching: profileFetching,
        refetch: refetchProfile,
    } = useAccountProfile(devScenario);

    const {
        entries,
        referenceIso,
        activeEntry,
        pendingEntry,
        isLoading: historyLoading,
        isError: historyError,
        normalizedError: historyNormalizedError,
        refetch: refetchHistory,
    } = useTimezoneHistory(devScenario);

    const scheduleTimezone = useScheduleTimezone(devScenario);

    const currentTimezone = activeEntry?.timezone ?? profile?.timezone ?? 'UTC';
    const [selectedTimezone, setSelectedTimezone] = useState(currentTimezone);

    useEffect(() => {
        setSelectedTimezone(pendingEntry?.timezone ?? currentTimezone);
    }, [currentTimezone, pendingEntry?.timezone]);

    const activeOffset = formatTimezoneOffsetLabel(currentTimezone);
    const activeLocalTime = formatCurrentLocalTimeInZone(currentTimezone);

    const matchesCurrentOrPending =
        selectedTimezone === currentTimezone ||
        selectedTimezone === pendingEntry?.timezone;

    const handleReloadLatest = async () => {
        scheduleTimezone.reset();
        setSavedMessage(null);
        await Promise.all([refetchProfile(), refetchHistory()]);
    };

    const handleConfirmSchedule = async () => {
        if (!profile) return;
        setSavedMessage(null);
        try {
            const response = await scheduleTimezone.mutateAsync({
                timezone: selectedTimezone,
                version: profile.version,
            });
            setConfirmOpen(false);
            if (response.data.pending) {
                setSavedMessage(
                    `Scheduled change to ${response.data.pending.timezone} at your next day boundary.`,
                );
            } else {
                setSavedMessage('Timezone schedule confirmed.');
            }
        } catch {
            setConfirmOpen(false);
        }
    };

    const loadingInitial = (profileLoading || historyLoading) && !profile;

    return (
        <PageContainer size="narrow">
            <PageHeader
                title="Tracking timezone"
                subtitle="Day boundaries, weekly windows, and historical streaks always follow your recorded timezone schedule."
                backTo="/settings"
                backLabel="Settings"
            />

            <PageSection className="space-y-4">
                {loadingInitial ? (
                    <div className="space-y-3 rounded-2xl border border-border bg-surface p-6">
                        <Skeleton className="h-5 w-44" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                ) : (
                    <>
                        {savedMessage ? (
                            <InlineAlert
                                tone="success"
                                title="Timezone schedule updated"
                                description={savedMessage}
                            />
                        ) : null}

                        {scheduleTimezone.isVersionConflict ? (
                            <InlineAlert
                                tone="warning"
                                title="Account changed elsewhere"
                                description={
                                    scheduleTimezone.normalizedError?.message ??
                                    'Reload your latest account state before scheduling a timezone change.'
                                }
                                action={
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        loading={profileFetching}
                                        onClick={() =>
                                            void handleReloadLatest()
                                        }
                                    >
                                        <RefreshCw
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                        Reload latest
                                    </Button>
                                }
                            />
                        ) : scheduleTimezone.normalizedError ? (
                            <InlineAlert
                                tone="error"
                                title="Unable to schedule timezone"
                                description={
                                    scheduleTimezone.normalizedError.fields
                                        ?.timezone?.[0] ??
                                    scheduleTimezone.normalizedError.message
                                }
                            />
                        ) : null}

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Active tracking timezone
                                </CardTitle>
                                <CardDescription>
                                    Used for today’s habit targets and current
                                    streak evaluation.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-selected text-primary">
                                    <Globe2
                                        className="h-5 w-5"
                                        strokeWidth={ICON_STROKE}
                                        aria-hidden="true"
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-foreground">
                                        {formatTimezoneDisplayName(
                                            currentTimezone,
                                        )}
                                        {activeOffset
                                            ? ` (${activeOffset})`
                                            : ''}
                                    </p>
                                    {activeLocalTime ? (
                                        <p className="text-xs text-muted-foreground">
                                            Current local time:{' '}
                                            {activeLocalTime}
                                        </p>
                                    ) : null}
                                </div>
                            </CardContent>
                        </Card>

                        {pendingEntry ? (
                            <PendingTimezoneCard
                                currentTimezone={currentTimezone}
                                pending={pendingEntry}
                            />
                        ) : null}

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Schedule a timezone change
                                </CardTitle>
                                <CardDescription>
                                    New timezones activate after today’s local
                                    tracking day ends so completed and ongoing
                                    periods stay accurate.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <TimezoneSelector
                                    id="settings-timezone-select"
                                    label="Target timezone"
                                    description={
                                        matchesCurrentOrPending
                                            ? selectedTimezone ===
                                              pendingEntry?.timezone
                                                ? 'This timezone is already scheduled for your next day boundary.'
                                                : 'Choose a different timezone to schedule an upcoming transition.'
                                            : 'Selecting a new timezone opens a confirmation before scheduling.'
                                    }
                                    value={selectedTimezone}
                                    onChange={(tz) => {
                                        setSelectedTimezone(tz);
                                        scheduleTimezone.reset();
                                        setSavedMessage(null);
                                    }}
                                    showDeviceSuggestion
                                />

                                <div className="flex flex-wrap items-center justify-end gap-3">
                                    <Button
                                        type="button"
                                        disabled={
                                            !profile ||
                                            scheduleTimezone.isPending ||
                                            matchesCurrentOrPending
                                        }
                                        onClick={() => setConfirmOpen(true)}
                                    >
                                        Review timezone change
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {historyError ? (
                            <InlineAlert
                                tone="error"
                                title="Unable to load timezone history"
                                description={
                                    historyNormalizedError?.message ??
                                    'Try reloading your timezone schedule.'
                                }
                                action={
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => void refetchHistory()}
                                    >
                                        Retry
                                    </Button>
                                }
                            />
                        ) : (
                            <TimezoneHistory
                                entries={entries}
                                referenceIso={referenceIso}
                            />
                        )}
                    </>
                )}

                {import.meta.env.DEV ? (
                    <section
                        aria-label="Development timezone scenarios"
                        className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                    >
                        <p className="mb-2 font-medium text-foreground">
                            Dev timezone scenario
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {TIMEZONE_DEV_SCENARIOS.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => {
                                        setDevScenario(item.value);
                                        scheduleTimezone.reset();
                                        setSavedMessage(null);
                                    }}
                                    aria-pressed={devScenario === item.value}
                                    className={
                                        devScenario === item.value
                                            ? 'min-h-8 cursor-pointer rounded-md bg-primary px-2.5 py-1 font-medium text-primary-foreground'
                                            : 'min-h-8 cursor-pointer rounded-md border border-border bg-surface px-2.5 py-1 font-medium text-foreground hover:bg-surface-hover'
                                    }
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </section>
                ) : null}
            </PageSection>

            <TimezoneChangeDialog
                open={confirmOpen}
                onClose={() => {
                    if (!scheduleTimezone.isPending) setConfirmOpen(false);
                }}
                onConfirm={() => void handleConfirmSchedule()}
                currentTimezone={currentTimezone}
                nextTimezone={selectedTimezone}
                hasExistingPending={Boolean(pendingEntry)}
                pending={scheduleTimezone.isPending}
            />
        </PageContainer>
    );
}
