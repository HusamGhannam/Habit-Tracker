import { Check, ChevronRight, Search } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Switch } from '@/components/ui/Switch';
import type { UnitSelectionMode } from '@/features/habits/schemas/habitForm.schema';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import {
    findPredefinedUnit,
    MAX_UNIT_LENGTH,
    MEASUREMENT_CATEGORIES,
    PREDEFINED_MEASUREMENT_UNITS,
} from '@/lib/measurement/units';
import { cn } from '@/lib/utils/cn';

export interface MeasurementUnitSelectorProps {
    unitMode: UnitSelectionMode;
    unit: string;
    allowsDecimal: boolean;
    onUnitModeChange: (mode: UnitSelectionMode) => void;
    onPredefinedSelect: (unitValue: string) => void;
    onCustomUnitChange: (unitName: string) => void;
    onAllowsDecimalChange: (allowsDecimal: boolean) => void;
    unitError?: string;
    allowsDecimalError?: string;
    disabled?: boolean;
}

export function MeasurementUnitSelector({
    unitMode,
    unit,
    allowsDecimal,
    onUnitModeChange,
    onPredefinedSelect,
    onCustomUnitChange,
    onAllowsDecimalChange,
    unitError,
    allowsDecimalError,
    disabled = false,
}: MeasurementUnitSelectorProps) {
    const selectId = useId();
    const customUnitId = useId();
    const unitErrorId = useId();
    const [sheetOpen, setSheetOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const selectedPredefined =
        unitMode === 'predefined' ? findPredefinedUnit(unit) : undefined;

    const filteredCategories = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return MEASUREMENT_CATEGORIES.map((category) => {
            const units = PREDEFINED_MEASUREMENT_UNITS.filter((item) => {
                if (item.category !== category.id) return false;
                if (!q) return true;
                return (
                    item.label.toLowerCase().includes(q) ||
                    item.value.toLowerCase().includes(q) ||
                    item.categoryLabel.toLowerCase().includes(q)
                );
            });
            return { ...category, units };
        }).filter((category) => category.units.length > 0);
    }, [searchQuery]);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                    htmlFor={
                        unitMode === 'predefined' ? selectId : customUnitId
                    }
                    required
                >
                    Measurement unit
                </Label>
                <SegmentedControl<UnitSelectionMode>
                    ariaLabel="Measurement unit type"
                    value={unitMode}
                    onValueChange={(nextMode) => {
                        if (disabled) return;
                        onUnitModeChange(nextMode);
                    }}
                    options={[
                        {
                            value: 'predefined',
                            label: 'Standard',
                            disabled,
                        },
                        {
                            value: 'custom',
                            label: 'Custom',
                            disabled,
                        },
                    ]}
                />
            </div>

            {unitMode === 'predefined' ? (
                <div className="space-y-2">
                    <div className="flex gap-2">
                        <select
                            id={selectId}
                            value={selectedPredefined?.value ?? ''}
                            disabled={disabled}
                            aria-required="true"
                            aria-invalid={Boolean(unitError) || undefined}
                            aria-describedby={
                                unitError ? unitErrorId : undefined
                            }
                            onChange={(event) => {
                                const nextValue = event.target.value;
                                if (nextValue === '__custom__') {
                                    onUnitModeChange('custom');
                                    return;
                                }
                                onPredefinedSelect(nextValue);
                            }}
                            className={cn(
                                'min-h-11 min-w-0 flex-1 rounded-lg border bg-surface px-3.5 py-2 text-base text-foreground transition-colors focus:outline-none disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled disabled:text-disabled-foreground',
                                unitError
                                    ? 'border-destructive focus:border-destructive'
                                    : 'border-border focus:border-primary',
                            )}
                        >
                            <option value="" disabled>
                                Choose a unit...
                            </option>
                            {MEASUREMENT_CATEGORIES.map((category) => (
                                <optgroup
                                    key={category.id}
                                    label={category.label}
                                >
                                    {PREDEFINED_MEASUREMENT_UNITS.filter(
                                        (item) => item.category === category.id,
                                    ).map((item) => (
                                        <option
                                            key={item.value}
                                            value={item.value}
                                        >
                                            {item.label} —{' '}
                                            {item.allowsDecimal
                                                ? 'decimal'
                                                : 'whole numbers'}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                            <option value="__custom__">Custom unit...</option>
                        </select>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={disabled}
                            onClick={() => {
                                setSearchQuery('');
                                setSheetOpen(true);
                            }}
                            aria-label="Browse all measurement units"
                        >
                            <span>Browse</span>
                            <ChevronRight
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        </Button>
                    </div>

                    {selectedPredefined ? (
                        <p className="text-xs text-muted-foreground">
                            {selectedPredefined.allowsDecimal
                                ? `${selectedPredefined.label} support up to 3 decimal places (e.g. ${selectedPredefined.exampleAmount}).`
                                : `${selectedPredefined.label} use whole numbers only (e.g. ${selectedPredefined.exampleAmount}).`}
                        </p>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            Pick a unit such as pages, sessions, minutes, or
                            choose Custom.
                        </p>
                    )}

                    <FormFieldError id={unitErrorId} message={unitError} />
                </div>
            ) : (
                <div className="space-y-3 rounded-xl border border-border bg-surface-muted/45 p-4">
                    <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                            <Label htmlFor={customUnitId} required>
                                Custom unit name
                            </Label>
                            <span
                                className="text-xs tabular-nums text-muted-foreground"
                                aria-hidden="true"
                            >
                                {unit.trim().length}/{MAX_UNIT_LENGTH}
                            </span>
                        </div>
                        <Input
                            id={customUnitId}
                            type="text"
                            maxLength={MAX_UNIT_LENGTH}
                            value={unit}
                            disabled={disabled}
                            invalid={Boolean(unitError)}
                            aria-required="true"
                            aria-describedby={
                                unitError ? unitErrorId : undefined
                            }
                            placeholder="e.g. chapters, flashcards, push-ups"
                            onChange={(event) =>
                                onCustomUnitChange(event.target.value)
                            }
                        />
                        <FormFieldError id={unitErrorId} message={unitError} />
                    </div>

                    <Switch
                        checked={allowsDecimal}
                        disabled={disabled}
                        onCheckedChange={onAllowsDecimalChange}
                        label="Allow decimal quantities"
                        description="Allow fractional quantities, such as 1.5 or 2.25 (up to 3 decimal places)."
                    />
                    <FormFieldError message={allowsDecimalError} />
                </div>
            )}

            <BottomSheet
                open={sheetOpen}
                onClose={() => setSheetOpen(false)}
                title="Choose measurement unit"
                description="Select a unit with matching whole-number or decimal precision."
            >
                <div className="space-y-4">
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            value={searchQuery}
                            onChange={(event) =>
                                setSearchQuery(event.target.value)
                            }
                            placeholder="Search units (pages, minutes, km...)"
                            aria-label="Search measurement units"
                            className="pl-10"
                        />
                    </div>

                    {filteredCategories.length === 0 ? (
                        <div className="space-y-3 py-4 text-center">
                            <p className="text-sm text-muted-foreground">
                                No standard unit matches &ldquo;{searchQuery}
                                &rdquo;.
                            </p>
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => {
                                    onUnitModeChange('custom');
                                    onCustomUnitChange(searchQuery.trim());
                                    setSheetOpen(false);
                                }}
                            >
                                Use &ldquo;{searchQuery.trim() || 'custom'}
                                &rdquo; as custom unit
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filteredCategories.map((category) => (
                                <div key={category.id} className="space-y-1.5">
                                    <h3 className="text-xs font-semibold text-muted-foreground">
                                        {category.label}
                                    </h3>
                                    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
                                        {category.units.map((item) => {
                                            const active =
                                                unitMode === 'predefined' &&
                                                unit.trim().toLowerCase() ===
                                                    item.value;
                                            return (
                                                <button
                                                    key={item.value}
                                                    type="button"
                                                    onClick={() => {
                                                        onUnitModeChange(
                                                            'predefined',
                                                        );
                                                        onPredefinedSelect(
                                                            item.value,
                                                        );
                                                        setSheetOpen(false);
                                                    }}
                                                    className={cn(
                                                        'flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-hover',
                                                        active && 'bg-selected',
                                                    )}
                                                >
                                                    <div className="min-w-0">
                                                        <span className="block text-sm font-medium text-foreground">
                                                            {item.label}
                                                        </span>
                                                        <span className="block text-xs text-muted-foreground">
                                                            {item.allowsDecimal
                                                                ? 'Decimals allowed'
                                                                : 'Whole numbers only'}
                                                        </span>
                                                    </div>
                                                    {active ? (
                                                        <Check
                                                            className="h-4 w-4 shrink-0 text-primary"
                                                            strokeWidth={2.5}
                                                            aria-hidden="true"
                                                        />
                                                    ) : null}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </BottomSheet>
        </div>
    );
}
