import {
    Archive,
    BarChart3,
    MoreHorizontal,
    Pencil,
    RotateCcw,
    SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import {
    DropdownMenu,
    type DropdownMenuItem,
} from '@/components/ui/DropdownMenu';
import type { Habit } from '@/features/habits/types/habit.types';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitManagementMenuProps {
    habit: Habit;
    onChangeTarget: () => void;
    onArchiveRequest: () => void;
    onRestoreRequest: () => void;
}

export function HabitManagementMenu({
    habit,
    onChangeTarget,
    onArchiveRequest,
    onRestoreRequest,
}: HabitManagementMenuProps) {
    const navigate = useNavigate();
    const isArchived = habit.status === 'archived';

    const items: DropdownMenuItem[] = isArchived
        ? [
              {
                  id: 'restore',
                  label: 'Restore habit',
                  icon: (
                      <RotateCcw
                          className="h-4 w-4"
                          strokeWidth={ICON_STROKE}
                      />
                  ),
                  onSelect: onRestoreRequest,
              },
              {
                  id: 'analytics',
                  label: 'View analytics',
                  icon: (
                      <BarChart3
                          className="h-4 w-4"
                          strokeWidth={ICON_STROKE}
                      />
                  ),
                  onSelect: () => {
                      navigate(`/analytics/habits/${habit.id}`);
                  },
              },
              {
                  id: 'archived-list',
                  label: 'Archived habits',
                  icon: (
                      <Archive className="h-4 w-4" strokeWidth={ICON_STROKE} />
                  ),
                  onSelect: () => {
                      navigate('/habits/archived');
                  },
              },
          ]
        : [
              {
                  id: 'change-target',
                  label: 'Change target',
                  icon: (
                      <SlidersHorizontal
                          className="h-4 w-4"
                          strokeWidth={ICON_STROKE}
                      />
                  ),
                  onSelect: onChangeTarget,
              },
              {
                  id: 'edit',
                  label: 'Edit habit',
                  icon: (
                      <Pencil className="h-4 w-4" strokeWidth={ICON_STROKE} />
                  ),
                  onSelect: () => {
                      navigate(`/habits/${habit.id}/edit`);
                  },
              },
              {
                  id: 'analytics',
                  label: 'View analytics',
                  icon: (
                      <BarChart3
                          className="h-4 w-4"
                          strokeWidth={ICON_STROKE}
                      />
                  ),
                  onSelect: () => {
                      navigate(`/analytics/habits/${habit.id}`);
                  },
              },
              {
                  id: 'archived-list',
                  label: 'Archived habits',
                  icon: (
                      <Archive className="h-4 w-4" strokeWidth={ICON_STROKE} />
                  ),
                  onSelect: () => {
                      navigate('/habits/archived');
                  },
              },
              {
                  id: 'archive',
                  label: 'Archive habit',
                  icon: (
                      <Archive className="h-4 w-4" strokeWidth={ICON_STROKE} />
                  ),
                  destructive: true,
                  onSelect: onArchiveRequest,
              },
          ];

    return (
        <DropdownMenu
            triggerLabel="Manage"
            triggerIcon={
                <MoreHorizontal className="h-4 w-4" strokeWidth={ICON_STROKE} />
            }
            items={items}
            align="right"
        />
    );
}
