import {
    Clock,
    Download,
    KeyRound,
    LogOut,
    Palette,
    ShieldCheck,
    User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSection } from '@/components/common/PageSection';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProfileSummary } from '@/features/account/components/ProfileSummary';
import { useAccountProfile } from '@/features/account/hooks/useAccount';
import { useLogout } from '@/features/auth/hooks/useLogout';
import { SettingsGroup } from '@/features/settings/components/SettingsGroup';
import { SettingsRow } from '@/features/settings/components/SettingsRow';
import { useTimezoneHistory } from '@/features/settings/hooks/useTimezoneSettings';
import { useTheme } from '@/hooks/useTheme';
import { useAuthSession } from '@/lib/auth/session';
import { formatTimezoneDisplayName } from '@/lib/timezones/timezones';
import type { SettingsDevScenario } from '@/mocks/authMock';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const THEME_LABELS = {
    system: 'System',
    light: 'Light',
    dark: 'Dark',
} as const;

const HUB_DEV_SCENARIOS: readonly {
    value: SettingsDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Default' },
    { value: 'with_pending', label: 'Pending timezone' },
    { value: 'logout_network_error', label: 'Logout network error' },
    { value: 'session_expired', label: 'Session expired' },
] as const;

export function SettingsPage() {
    const { user: sessionUser } = useAuthSession();
    const { preference } = useTheme();
    const [devScenario, setDevScenario] =
        useState<SettingsDevScenario>('default');
    const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
    const [installGuideOpen, setInstallGuideOpen] = useState(false);
    const [deferredPrompt, setDeferredPrompt] =
        useState<BeforeInstallPromptEvent | null>(null);

    const { profile, isLoading: profileLoading } =
        useAccountProfile(devScenario);
    const { pendingEntry } = useTimezoneHistory(devScenario);
    const {
        logout,
        isPending: loggingOut,
        logoutError,
        reconcileMessage,
        verifySessionStatus,
        clearLocalViewOnly,
        resetError,
    } = useLogout({ devScenario });

    useEffect(() => {
        const handleBeforeInstallPrompt = (event: Event) => {
            event.preventDefault();
            setDeferredPrompt(event as BeforeInstallPromptEvent);
        };
        window.addEventListener(
            'beforeinstallprompt',
            handleBeforeInstallPrompt,
        );
        return () => {
            window.removeEventListener(
                'beforeinstallprompt',
                handleBeforeInstallPrompt,
            );
        };
    }, []);

    const activeUser = profile ?? sessionUser;
    const timezoneSummary = activeUser
        ? pendingEntry
            ? `${formatTimezoneDisplayName(activeUser.timezone)} · Pending change`
            : formatTimezoneDisplayName(activeUser.timezone)
        : undefined;

    const handleInstallClick = async () => {
        if (deferredPrompt) {
            await deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            setDeferredPrompt(null);
            return;
        }
        setInstallGuideOpen(true);
    };

    return (
        <PageContainer size="narrow">
            <PageHeader
                title="Settings"
                subtitle="Manage your profile, tracking timezone, and device appearance."
            />

            <PageSection>
                {activeUser ? (
                    <ProfileSummary
                        user={activeUser}
                        hasPendingTimezone={Boolean(pendingEntry)}
                    />
                ) : profileLoading ? (
                    <Card>
                        <CardContent className="flex items-center gap-4 p-5">
                            <Skeleton className="h-14 w-14 rounded-full" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-40" />
                                <Skeleton className="h-3 w-52" />
                            </div>
                        </CardContent>
                    </Card>
                ) : null}
            </PageSection>

            <PageSection className="space-y-6">
                <SettingsGroup title="Account">
                    <SettingsRow
                        icon={User}
                        title="Profile"
                        description="Name and account email"
                        valueText={activeUser?.name}
                        to="/settings/profile"
                    />
                    <SettingsRow
                        icon={KeyRound}
                        title="Password"
                        description="Update your account password"
                        to="/settings/password"
                    />
                </SettingsGroup>

                <SettingsGroup title="Preferences">
                    <SettingsRow
                        icon={Clock}
                        title="Tracking timezone"
                        description="Day boundaries and timezone history"
                        valueText={timezoneSummary}
                        to="/settings/timezone"
                    />
                    <SettingsRow
                        icon={Palette}
                        title="Appearance"
                        description="Saved on this device only"
                        valueText={THEME_LABELS[preference]}
                        to="/settings/appearance"
                    />
                </SettingsGroup>

                <SettingsGroup title="Application">
                    <SettingsRow
                        icon={Download}
                        title={
                            deferredPrompt
                                ? 'Install Small Steps'
                                : 'Home screen & offline behavior'
                        }
                        description="Online connection required for habit activity"
                        valueText={deferredPrompt ? 'Ready' : 'Guide'}
                        onClick={() => void handleInstallClick()}
                    />
                    <SettingsRow
                        icon={ShieldCheck}
                        title="Session security"
                        description="First-party cookie authentication; no private API caching"
                    />
                </SettingsGroup>

                <SettingsGroup title="Session">
                    <SettingsRow
                        icon={LogOut}
                        title="Sign out"
                        description="End your active session on this browser"
                        tone="danger"
                        disabled={loggingOut}
                        onClick={() => {
                            resetError();
                            setLogoutDialogOpen(true);
                        }}
                    />
                </SettingsGroup>

                {logoutError ? (
                    <InlineAlert
                        tone="warning"
                        title="Could not verify sign-out"
                        description={
                            reconcileMessage ??
                            logoutError.message ??
                            'A network or server error interrupted sign-out. Your server session may still be active.'
                        }
                        action={
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void verifySessionStatus()}
                                >
                                    Check session status
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => logout()}
                                    loading={loggingOut}
                                >
                                    Retry sign out
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={clearLocalViewOnly}
                                >
                                    Clear local view only
                                </Button>
                            </div>
                        }
                    />
                ) : null}
            </PageSection>

            {import.meta.env.DEV ? (
                <PageSection>
                    <section
                        aria-label="Development settings scenarios"
                        className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                    >
                        <p className="mb-2 font-medium text-foreground">
                            Dev settings scenario
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {HUB_DEV_SCENARIOS.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => {
                                        setDevScenario(item.value);
                                        resetError();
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
                </PageSection>
            ) : null}

            <Dialog
                open={logoutDialogOpen}
                onClose={() => {
                    if (!loggingOut) setLogoutDialogOpen(false);
                }}
                title="Sign out of Small Steps?"
                description="You will need to sign in again to view or record habits on this device."
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={loggingOut}
                            onClick={() => setLogoutDialogOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            loading={loggingOut}
                            onClick={() => {
                                setLogoutDialogOpen(false);
                                logout();
                            }}
                        >
                            Sign out
                        </Button>
                    </>
                }
            >
                <p className="text-sm text-muted-foreground">
                    Signing out ends your current browser session and clears
                    in-memory cached account and habit data.
                </p>
            </Dialog>

            <Dialog
                open={installGuideOpen}
                onClose={() => setInstallGuideOpen(false)}
                title="Add Small Steps to your Home Screen"
                description="Install instructions depend on your browser and device."
                footer={
                    <Button
                        type="button"
                        onClick={() => setInstallGuideOpen(false)}
                    >
                        Done
                    </Button>
                }
            >
                <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                        <strong className="text-foreground">
                            iPhone / iPad (Safari):
                        </strong>{' '}
                        Tap the Share button in Safari’s toolbar, then select{' '}
                        <em>Add to Home Screen</em>.
                    </p>
                    <p>
                        <strong className="text-foreground">
                            Desktop / Android Chrome:
                        </strong>{' '}
                        Use the browser install icon in the address bar or menu
                        when prompted.
                    </p>
                    <p className="rounded-xl border border-border bg-surface-muted/40 p-3 text-xs">
                        For data privacy and accurate tracking, habit data is
                        never persisted in offline browser caches and requires
                        an active connection.
                    </p>
                </div>
            </Dialog>
        </PageContainer>
    );
}
