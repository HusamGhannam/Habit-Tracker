import {
    AlertTriangle,
    Bell,
    CheckCircle2,
    Flame,
    Info,
    MoreHorizontal,
    Plus,
    SlidersHorizontal,
    Sparkles,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { DisabledState } from '@/components/feedback/DisabledState';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { CircularProgress } from '@/components/habits/CircularProgress';
import { HabitColorPicker } from '@/components/habits/HabitColorPicker';
import { HabitIconPicker } from '@/components/habits/HabitIconPicker';
import { PerfectStreakIndicator } from '@/components/habits/PerfectStreakIndicator';
import { PeriodBadge } from '@/components/habits/PeriodBadge';
import { ProgressBar } from '@/components/habits/ProgressBar';
import { StatCard } from '@/components/habits/StatCard';
import { StreakIndicator } from '@/components/habits/StreakIndicator';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { Dialog } from '@/components/ui/Dialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Popover } from '@/components/ui/Popover';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Separator } from '@/components/ui/Separator';
import { Skeleton, SkeletonCard, SkeletonText } from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { Tabs } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { Tooltip } from '@/components/ui/Tooltip';
import { useTheme, type ThemePreference } from '@/hooks/useTheme';
import { getHabitCardTheme, HABIT_PALETTE } from '@/lib/color/habit-color';
import { formatPercentage } from '@/lib/format/numbers';
import { BrandMark, getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';

const PERCENTAGE_PRESETS = [0, 25, 50, 75, 100, 135, 150] as const;

const CORE_SWATCHES = [
    {
        name: 'Background',
        cssVar: '--background',
        light: '#F7F8FA',
        dark: '#0F1117',
    },
    { name: 'Surface', cssVar: '--surface', light: '#FFFFFF', dark: '#191D27' },
    {
        name: 'Surface Muted',
        cssVar: '--surface-muted',
        light: '#EEF2F6',
        dark: '#222836',
    },
    {
        name: 'Primary Text',
        cssVar: '--foreground',
        light: '#172033',
        dark: '#F1F5F9',
    },
    {
        name: 'Secondary Text',
        cssVar: '--muted-foreground',
        light: '#64748B',
        dark: '#94A3B8',
    },
    {
        name: 'Primary Action',
        cssVar: '--primary',
        light: '#2563EB',
        dark: '#60A5FA',
    },
    { name: 'Border', cssVar: '--border', light: '#E2E8F0', dark: '#2B3240' },
] as const;

const SPACING_TOKENS = [
    { label: '4px', varName: '--space-1', px: 4 },
    { label: '8px', varName: '--space-2', px: 8 },
    { label: '12px', varName: '--space-3', px: 12 },
    { label: '16px', varName: '--space-4', px: 16 },
    { label: '20px', varName: '--space-5', px: 20 },
    { label: '24px', varName: '--space-6', px: 24 },
    { label: '32px', varName: '--space-8', px: 32 },
    { label: '48px', varName: '--space-12', px: 48 },
] as const;

export default function DesignSystemPreviewPage() {
    const { preference, isDark, setPreference } = useTheme();
    const { notify } = useToast();

    const [selectedColor, setSelectedColor] = useState<string>(
        HABIT_PALETTE[0]!.hex,
    );
    const [selectedIcon, setSelectedIcon] = useState<string>('book-open');
    const [percentage, setPercentage] = useState<number>(65);

    const [loadingDemo, setLoadingDemo] = useState(false);
    const [checkedA, setCheckedA] = useState(true);
    const [checkedB, setCheckedB] = useState(false);
    const [remindersEnabled, setRemindersEnabled] = useState(true);
    const [selectedFrequency, setSelectedFrequency] = useState('daily');
    const [tabValue, setTabValue] = useState<'overview' | 'tokens' | 'states'>(
        'overview',
    );

    const [dialogOpen, setDialogOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);

    const dynamicTheme = getHabitCardTheme(selectedColor, percentage, isDark);
    const SelectedIconComponent = getHabitIcon(selectedIcon);
    const selectedColorLabel =
        HABIT_PALETTE.find(
            (item) => item.hex.toUpperCase() === selectedColor.toUpperCase(),
        )?.label ?? 'Custom';

    return (
        <div className="space-y-10 pb-16">
            <header className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-[var(--shadow-sm)]">
                        <BrandMark className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                                Small Steps Design System
                            </h1>
                            <Badge variant="info">Phase 01 · Dev Preview</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Visual identity, semantic tokens, WCAG-verified
                            habit color progression, and reusable UI primitives.
                        </p>
                    </div>
                </div>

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
            </header>

            {/* 1. Interactive Progress-Color Intensity Utility */}
            <section
                aria-labelledby="section-color-intensity"
                className="space-y-4"
            >
                <div className="space-y-1">
                    <h2
                        id="section-color-intensity"
                        className="text-xl font-semibold tracking-tight text-foreground"
                    >
                        Habit Progress Color Utility
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Visual intensity scales monotonically from 0% to 100%,
                        caps surface paint at 100%, and picks ink colors via
                        WCAG contrast ratios.
                    </p>
                </div>

                <Card>
                    <CardContent className="grid gap-6 pt-6 lg:grid-cols-2">
                        <div className="space-y-5">
                            <div className="space-y-2">
                                <Label>
                                    Habit Color ({selectedColorLabel})
                                </Label>
                                <HabitColorPicker
                                    value={selectedColor}
                                    onChange={setSelectedColor}
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <Label htmlFor="progress-slider">
                                        Completion Percentage
                                    </Label>
                                    <span className="text-sm font-semibold tabular-nums text-foreground">
                                        {formatPercentage(percentage)}
                                    </span>
                                </div>
                                <input
                                    id="progress-slider"
                                    type="range"
                                    min={0}
                                    max={150}
                                    step={1}
                                    value={percentage}
                                    onChange={(e) =>
                                        setPercentage(Number(e.target.value))
                                    }
                                    className="h-11 w-full cursor-pointer accent-primary"
                                />
                                <div className="flex flex-wrap gap-2">
                                    {PERCENTAGE_PRESETS.map((preset) => (
                                        <Button
                                            key={preset}
                                            size="sm"
                                            variant={
                                                percentage === preset
                                                    ? 'primary'
                                                    : 'outline'
                                            }
                                            onClick={() =>
                                                setPercentage(preset)
                                            }
                                        >
                                            {preset}%
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div
                                className="rounded-2xl border p-5 transition-colors duration-150"
                                style={{
                                    backgroundColor: dynamicTheme.surfaceBg,
                                    borderColor: dynamicTheme.borderColor,
                                    color: dynamicTheme.foreground,
                                }}
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <span
                                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                                            style={{
                                                backgroundColor:
                                                    dynamicTheme.iconBg,
                                                color: dynamicTheme.iconColor,
                                            }}
                                        >
                                            <SelectedIconComponent
                                                className="h-5 w-5"
                                                strokeWidth={ICON_STROKE}
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <div>
                                            <p className="text-base font-semibold leading-snug">
                                                Surface Intensity Preview
                                            </p>
                                            <p
                                                className="text-xs"
                                                style={{
                                                    color: dynamicTheme.mutedForeground,
                                                }}
                                            >
                                                Paint ratio{' '}
                                                <span className="tabular-nums font-medium">
                                                    {Math.round(
                                                        dynamicTheme.paintRatio *
                                                            100,
                                                    )}
                                                    %
                                                </span>{' '}
                                                · Contrast{' '}
                                                <span className="tabular-nums font-medium">
                                                    {dynamicTheme.contrast}:1
                                                </span>
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-lg font-semibold tabular-nums">
                                        {formatPercentage(percentage)}
                                    </span>
                                </div>

                                <div className="mt-4">
                                    <ProgressBar
                                        percentage={percentage}
                                        label="Surface progress sample"
                                        trackColor={dynamicTheme.trackBg}
                                        fillColor={dynamicTheme.trackFill}
                                    />
                                </div>

                                <div
                                    className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs"
                                    style={{
                                        color: dynamicTheme.mutedForeground,
                                    }}
                                >
                                    <span>
                                        Surface {dynamicTheme.surfaceBg} · Ink{' '}
                                        {dynamicTheme.foreground}
                                    </span>
                                    {percentage > 100 ? (
                                        <span>
                                            Paint capped at 100% · value shows{' '}
                                            {formatPercentage(percentage)}
                                        </span>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </section>

            {/* 2. Color Palette & Semantic Tokens */}
            <section aria-labelledby="section-palette" className="space-y-4">
                <div className="space-y-1">
                    <h2
                        id="section-palette"
                        className="text-xl font-semibold tracking-tight text-foreground"
                    >
                        Core & Semantic Palette
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Centralized light and dark surfaces, semantic state
                        tokens, and the 8 initial habit colors.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {CORE_SWATCHES.map((swatch) => (
                        <Card key={swatch.cssVar} className="p-4">
                            <div className="flex items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="h-10 w-10 shrink-0 rounded-xl border border-border"
                                    style={{
                                        backgroundColor: `var(${swatch.cssVar})`,
                                    }}
                                />
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground">
                                        {swatch.name}
                                    </p>
                                    <p className="truncate text-xs tabular-nums text-muted-foreground">
                                        {isDark ? swatch.dark : swatch.light}
                                    </p>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Semantic State Badges</CardTitle>
                        <CardDescription>
                            Status pairs accessible colors with explicit icons
                            and text labels.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2.5">
                        <Badge variant="neutral">Neutral</Badge>
                        <Badge
                            variant="primary"
                            icon={<Sparkles className="h-3.5 w-3.5" />}
                        >
                            Selected
                        </Badge>
                        <Badge
                            variant="success"
                            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        >
                            Success
                        </Badge>
                        <Badge
                            variant="warning"
                            icon={<AlertTriangle className="h-3.5 w-3.5" />}
                        >
                            Warning
                        </Badge>
                        <Badge
                            variant="error"
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                        >
                            Error
                        </Badge>
                        <Badge
                            variant="info"
                            icon={<Info className="h-3.5 w-3.5" />}
                        >
                            Information
                        </Badge>
                    </CardContent>
                </Card>
            </section>

            {/* 3. Typography & Layout Tokens */}
            <section aria-labelledby="section-typography" className="space-y-4">
                <h2
                    id="section-typography"
                    className="text-xl font-semibold tracking-tight text-foreground"
                >
                    Typography, Spacing & Elevation
                </h2>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Type Hierarchy</CardTitle>
                            <CardDescription>
                                Native system font stack with tabular figures
                                for counters and percentages.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    Display · 32px / Semibold
                                </p>
                                <p className="text-[2rem] font-semibold leading-tight tracking-tight">
                                    Build quiet consistency
                                </p>
                            </div>
                            <Separator />
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    Title · 24px / Semibold
                                </p>
                                <p className="text-2xl font-semibold leading-snug tracking-tight">
                                    Daily reading & reflection
                                </p>
                            </div>
                            <Separator />
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    Body · 16px / Regular
                                </p>
                                <p className="text-base leading-relaxed text-foreground">
                                    Small daily repetitions compound over weeks
                                    without visual clutter or noise.
                                </p>
                            </div>
                            <Separator />
                            <div className="flex items-baseline justify-between">
                                <span className="text-xs text-muted-foreground">
                                    Tabular Numerals · 18px / Semibold
                                </span>
                                <span className="text-lg font-semibold tabular-nums text-foreground">
                                    1,250 / 2,000 ml · 62.5%
                                </span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>4px Spacing & Radii</CardTitle>
                            <CardDescription>
                                Predictable spacing rhythm, subtle hairline
                                borders, and restrained shadows.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="space-y-2">
                                {SPACING_TOKENS.map((token) => (
                                    <div
                                        key={token.varName}
                                        className="flex items-center gap-3"
                                    >
                                        <span className="w-12 text-xs tabular-nums text-muted-foreground">
                                            {token.label}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="h-2.5 rounded-full bg-primary"
                                            style={{
                                                width: `${token.px * 3}px`,
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>

                            <Separator />

                            <div className="grid grid-cols-3 gap-3 text-center text-xs text-muted-foreground">
                                <div className="rounded-[var(--radius-sm)] border border-border bg-surface p-3 shadow-[var(--shadow-sm)]">
                                    sm · 8px
                                </div>
                                <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3 shadow-[var(--shadow-md)]">
                                    md · 12px
                                </div>
                                <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-3 shadow-[var(--shadow-overlay)]">
                                    lg · 16px
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* 4. Buttons & Interactive Controls */}
            <section aria-labelledby="section-buttons" className="space-y-4">
                <h2
                    id="section-buttons"
                    className="text-xl font-semibold tracking-tight text-foreground"
                >
                    Buttons & Actions
                </h2>

                <Card>
                    <CardContent className="space-y-5 pt-6">
                        <div className="flex flex-wrap items-center gap-3">
                            <Button variant="primary" loading={loadingDemo}>
                                Primary
                            </Button>
                            <Button variant="secondary" loading={loadingDemo}>
                                Secondary
                            </Button>
                            <Button variant="outline" loading={loadingDemo}>
                                Outline
                            </Button>
                            <Button variant="ghost" loading={loadingDemo}>
                                Ghost
                            </Button>
                            <Button variant="destructive" loading={loadingDemo}>
                                Destructive
                            </Button>
                            <Button variant="primary" disabled>
                                Disabled
                            </Button>
                        </div>

                        <Separator />

                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <Button size="sm" variant="outline">
                                    Small (44px)
                                </Button>
                                <Button size="md" variant="outline">
                                    Medium (44px)
                                </Button>
                                <Button size="lg" variant="outline">
                                    Large (48px)
                                </Button>
                                <IconButton
                                    aria-label="Add activity"
                                    variant="primary"
                                >
                                    <Plus className="h-5 w-5" />
                                </IconButton>
                                <IconButton
                                    aria-label="Filter options"
                                    variant="outline"
                                >
                                    <SlidersHorizontal className="h-5 w-5" />
                                </IconButton>
                            </div>

                            <Switch
                                label="Simulate loading state"
                                checked={loadingDemo}
                                onCheckedChange={setLoadingDemo}
                            />
                        </div>
                    </CardContent>
                </Card>
            </section>

            {/* 5. Form Inputs & Pickers */}
            <section aria-labelledby="section-forms" className="space-y-4">
                <h2
                    id="section-forms"
                    className="text-xl font-semibold tracking-tight text-foreground"
                >
                    Form Controls & Habit Pickers
                </h2>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Inputs & Selection Controls</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="demo-habit-name" required>
                                    Habit name
                                </Label>
                                <Input
                                    id="demo-habit-name"
                                    defaultValue="Morning Reading"
                                    placeholder="e.g. Hydration"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="demo-target-error">
                                    Invalid input example
                                </Label>
                                <Input
                                    id="demo-target-error"
                                    invalid
                                    defaultValue="-10"
                                />
                                <FormFieldError message="Target value must be greater than zero." />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="demo-frequency">
                                    Tracking frequency
                                </Label>
                                <Select
                                    id="demo-frequency"
                                    value={selectedFrequency}
                                    onChange={(e) =>
                                        setSelectedFrequency(e.target.value)
                                    }
                                >
                                    <option value="daily">Daily</option>
                                    <option value="weekly">Weekly</option>
                                    <option value="monthly">Monthly</option>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="demo-notes">Notes</Label>
                                <Textarea
                                    id="demo-notes"
                                    placeholder="Optional reminder cue or context..."
                                />
                            </div>

                            <div className="space-y-1 pt-1">
                                <Checkbox
                                    label="Include partial periods in summary"
                                    description="Checked state using 44px touch target."
                                    checked={checkedA}
                                    onChange={(e) =>
                                        setCheckedA(e.target.checked)
                                    }
                                />
                                <Checkbox
                                    label="Indeterminate batch selection"
                                    indeterminate
                                    checked={checkedB}
                                    onChange={(e) =>
                                        setCheckedB(e.target.checked)
                                    }
                                />
                                <Switch
                                    label="Gentle reminder cues"
                                    description="Optional local notification timing."
                                    checked={remindersEnabled}
                                    onCheckedChange={setRemindersEnabled}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Icon Picker & Locked State</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="space-y-2">
                                <Label>Habit Icon ({selectedIcon})</Label>
                                <HabitIconPicker
                                    value={selectedIcon}
                                    onChange={setSelectedIcon}
                                />
                            </div>

                            <DisabledState
                                title="Measurement unit locked"
                                description="Once activity entries exist for a habit, its unit remains fixed to preserve historical accuracy."
                            />
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* 6. Overlays, Navigation & Feedback */}
            <section aria-labelledby="section-overlays" className="space-y-4">
                <h2
                    id="section-overlays"
                    className="text-xl font-semibold tracking-tight text-foreground"
                >
                    Overlays, Menus, Tabs & Notifications
                </h2>

                <Card>
                    <CardContent className="space-y-6 pt-6">
                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                variant="outline"
                                onClick={() => setDialogOpen(true)}
                            >
                                Open Dialog
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => setConfirmOpen(true)}
                            >
                                Open Confirmation
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => setSheetOpen(true)}
                            >
                                Open Bottom Sheet
                            </Button>
                            <DropdownMenu
                                triggerLabel="Actions Menu"
                                triggerIcon={
                                    <MoreHorizontal className="h-4 w-4" />
                                }
                                items={[
                                    {
                                        id: 'edit',
                                        label: 'Edit details',
                                        onSelect: () =>
                                            notify(
                                                'Selected Edit details',
                                                'info',
                                            ),
                                    },
                                    {
                                        id: 'archive',
                                        label: 'Archive habit',
                                        onSelect: () =>
                                            notify('Habit archived', 'warning'),
                                    },
                                    {
                                        id: 'delete',
                                        label: 'Remove entry',
                                        destructive: true,
                                        onSelect: () =>
                                            notify('Entry removed', 'error'),
                                    },
                                ]}
                            />
                            <Popover
                                triggerLabel="Info Popover"
                                triggerIcon={<Bell className="h-4 w-4" />}
                            >
                                <p className="font-semibold text-foreground">
                                    Period Boundaries
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    Progress is computed on your historical IANA
                                    timezone boundaries.
                                </p>
                            </Popover>
                            <Tooltip content="Keyboard accessible tooltip">
                                <Button variant="ghost">
                                    Hover or Focus Me
                                </Button>
                            </Tooltip>
                        </div>

                        <Separator />

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                    notify(
                                        'Activity logged successfully',
                                        'success',
                                    )
                                }
                            >
                                Success Toast
                            </Button>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                    notify(
                                        'Partial period in progress',
                                        'warning',
                                    )
                                }
                            >
                                Warning Toast
                            </Button>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                    notify('Unable to reach server', 'error')
                                }
                            >
                                Error Toast
                            </Button>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                    notify('Timezone rule updated', 'info')
                                }
                            >
                                Info Toast
                            </Button>
                        </div>

                        <Separator />

                        <Tabs
                            ariaLabel="Preview sections"
                            value={tabValue}
                            onValueChange={setTabValue}
                            items={[
                                {
                                    value: 'overview',
                                    label: 'Inline Alerts',
                                    content: (
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <InlineAlert
                                                tone="info"
                                                title="Informational banner"
                                                description="Calm contextual guidance without interrupting flow."
                                            />
                                            <InlineAlert
                                                tone="success"
                                                title="Target completed"
                                                description="Current period goal has been achieved."
                                            />
                                            <InlineAlert
                                                tone="warning"
                                                title="Partial period"
                                                description="Scheduled target started mid-period."
                                            />
                                            <InlineAlert
                                                tone="error"
                                                title="Action failed"
                                                description="Check your connection and retry."
                                            />
                                        </div>
                                    ),
                                },
                                {
                                    value: 'tokens',
                                    label: 'Loading & Skeletons',
                                    content: (
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <Card className="p-5">
                                                <div className="flex items-center gap-4">
                                                    <LoadingSpinner size="sm" />
                                                    <LoadingSpinner size="md" />
                                                    <LoadingSpinner size="lg" />
                                                    <span className="text-sm text-muted-foreground">
                                                        Accessible spinner sizes
                                                    </span>
                                                </div>
                                                <SkeletonText
                                                    lines={3}
                                                    className="mt-5"
                                                />
                                            </Card>
                                            <SkeletonCard />
                                        </div>
                                    ),
                                },
                                {
                                    value: 'states',
                                    label: 'Empty & Error States',
                                    content: (
                                        <div className="space-y-4">
                                            <EmptyState
                                                icon={
                                                    <Sparkles className="h-5 w-5" />
                                                }
                                                title="No habits scheduled yet"
                                                description="Start with one small, repeatable habit you can complete in under two minutes."
                                                action={
                                                    <Button variant="primary">
                                                        Create first habit
                                                    </Button>
                                                }
                                            />
                                            <ErrorState
                                                description="We could not refresh your activity summary right now."
                                                onRetry={() =>
                                                    notify(
                                                        'Retrying request',
                                                        'info',
                                                    )
                                                }
                                            />
                                        </div>
                                    ),
                                },
                            ]}
                        />
                    </CardContent>
                </Card>
            </section>

            {/* 7. Habit Presentation Primitives */}
            <section aria-labelledby="section-primitives" className="space-y-4">
                <h2
                    id="section-primitives"
                    className="text-xl font-semibold tracking-tight text-foreground"
                >
                    Habit Presentation Primitives
                </h2>

                <div className="grid gap-4 md:grid-cols-3">
                    <StatCard
                        title="Targets Achieved"
                        value="4 / 6"
                        caption="Current evaluation period"
                        icon={<CheckCircle2 className="h-4 w-4" />}
                    />
                    <StatCard
                        title="Completion Rate"
                        value="92.5%"
                        caption="Rolling 30-day average"
                        icon={<Flame className="h-4 w-4" />}
                    />
                    <Card className="flex items-center justify-between p-5">
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">
                                Overall Progress
                            </p>
                            <p className="text-sm font-medium text-foreground">
                                Over-target label check
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <CircularProgress
                                percentage={percentage}
                                size={76}
                                label="Demo circular progress"
                            />
                            <CircularProgress
                                percentage={null}
                                size={76}
                                label="Empty circular progress"
                            />
                        </div>
                    </Card>
                </div>

                <Card>
                    <CardContent className="space-y-4 pt-6">
                        <div className="flex flex-wrap items-center gap-3">
                            <StreakIndicator
                                count={14}
                                unit="day"
                                state="secured"
                            />
                            <StreakIndicator
                                count={3}
                                unit="week"
                                state="pending"
                            />
                            <StreakIndicator
                                count={0}
                                unit="day"
                                state="broken"
                            />
                            <StreakIndicator
                                count={null}
                                unit="day"
                                state={null}
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <PerfectStreakIndicator
                                count={7}
                                unit="day"
                                state="secured"
                            />
                            <PerfectStreakIndicator
                                count={2}
                                unit="month"
                                state="pending"
                            />
                            <PerfectStreakIndicator
                                count={null}
                                unit="day"
                                state={null}
                            />
                        </div>

                        <Separator />

                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-4">
                                <PeriodBadge
                                    frequency="daily"
                                    qualifier="ongoing"
                                />
                                <PeriodBadge
                                    frequency="weekly"
                                    qualifier="partial"
                                />
                                <PeriodBadge
                                    frequency="monthly"
                                    qualifier="finished"
                                />
                            </div>
                            <div className="flex items-center gap-2.5">
                                <Avatar name="Husam Ghannam" size="sm" />
                                <Avatar name="Small Steps" size="md" />
                                <Avatar name="Alex Morgan" size="lg" />
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="justify-between text-xs text-muted-foreground">
                        <span>
                            Design System Preview is excluded from production
                            bundles.
                        </span>
                        <span className="tabular-nums">
                            WCAG AA Contrast &ge; 4.5:1
                        </span>
                    </CardFooter>
                </Card>
            </section>

            <Dialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                title="Target Schedule Rules"
                description="Changes apply forward so historical evaluations remain accurate."
                footer={
                    <Button onClick={() => setDialogOpen(false)}>Got it</Button>
                }
            >
                <p className="text-sm leading-relaxed text-muted-foreground">
                    When you adjust a target mid-week, prior completed days keep
                    their original target threshold.
                </p>
            </Dialog>

            <ConfirmationDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={() => {
                    setConfirmOpen(false);
                    notify('Archive action confirmed', 'info');
                }}
                title="Archive this habit?"
                description="Archived habits stay out of your daily view while keeping full activity history."
                confirmLabel="Archive habit"
                tone="destructive"
            />

            <BottomSheet
                open={sheetOpen}
                onClose={() => setSheetOpen(false)}
                title="Quick Log Preview"
                description="Mobile-first bottom drawer with safe-area padding."
                footer={
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setSheetOpen(false)}
                        >
                            Close
                        </Button>
                        <Button
                            onClick={() => {
                                setSheetOpen(false);
                                notify('Sample entry saved', 'success');
                            }}
                        >
                            Save sample
                        </Button>
                    </div>
                }
            >
                <div className="space-y-3">
                    <Skeleton className="h-11 w-full" />
                    <p className="text-xs text-muted-foreground">
                        Swipe-friendly presentation with keyboard Escape support
                        and focus restoration.
                    </p>
                </div>
            </BottomSheet>
        </div>
    );
}
