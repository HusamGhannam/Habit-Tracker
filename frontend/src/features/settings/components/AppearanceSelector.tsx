import { Monitor, Moon, Sun } from 'lucide-react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useTheme, type ThemePreference } from '@/hooks/useTheme';

const APPEARANCE_DETAILS: Record<
    ThemePreference,
    { label: string; summary: string; icon: typeof Sun }
> = {
    system: {
        label: 'System',
        summary:
            'Automatically follows your operating system light or dark preference.',
        icon: Monitor,
    },
    light: {
        label: 'Light',
        summary: 'Calm crisp light paper surfaces with deep slate text.',
        icon: Sun,
    },
    dark: {
        label: 'Dark',
        summary: 'Low-glare dark charcoal surfaces tuned for evening focus.',
        icon: Moon,
    },
};

export function AppearanceSelector() {
    const { preference, isDark, setPreference } = useTheme();
    const resolvedTheme = isDark ? 'dark' : 'light';
    const activeDetail = APPEARANCE_DETAILS[preference];
    const ActiveIcon = activeDetail.icon;

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Theme preference</CardTitle>
                    <CardDescription>
                        Stored locally on this device only. Changes apply
                        immediately across every view.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <SegmentedControl<ThemePreference>
                        ariaLabel="Theme appearance"
                        value={preference}
                        onValueChange={setPreference}
                        options={[
                            { value: 'system', label: 'System' },
                            { value: 'light', label: 'Light' },
                            { value: 'dark', label: 'Dark' },
                        ]}
                    />

                    <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-muted/40 p-3.5 text-sm">
                        <ActiveIcon
                            className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary"
                            aria-hidden="true"
                        />
                        <div className="space-y-0.5">
                            <p className="font-medium text-foreground">
                                {activeDetail.label} mode
                                {preference === 'system'
                                    ? ` (currently ${resolvedTheme})`
                                    : ''}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {activeDetail.summary}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Surface preview</CardTitle>
                    <CardDescription>
                        Preview of active color tokens ({resolvedTheme} theme).
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <p className="text-sm font-semibold text-foreground">
                                    Evening reading
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    18 of 20 pages · 90%
                                </p>
                            </div>
                            <span className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                                Quick log
                            </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div className="h-full w-[90%] rounded-full bg-primary" />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
