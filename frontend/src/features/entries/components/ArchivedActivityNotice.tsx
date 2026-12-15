import { Link } from 'react-router';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';

export interface ArchivedActivityNoticeProps {
    habitId?: number;
    className?: string;
}

export function ArchivedActivityNotice({
    habitId,
    className,
}: ArchivedActivityNoticeProps) {
    return (
        <InlineAlert
            tone="info"
            className={className}
            title="Archived habit activity is read-only"
            description="Entries belonging to an archived habit are preserved in history and statistics, but editing or deleting entries requires restoring the habit first."
            action={
                <div className="flex flex-wrap gap-2">
                    <Link
                        to="/habits/archived"
                        className={cn(
                            buttonVariants({ variant: 'outline', size: 'sm' }),
                            'no-underline',
                        )}
                    >
                        Archived habits
                    </Link>
                    {habitId ? (
                        <Link
                            to={`/habits/${habitId}`}
                            className={cn(
                                buttonVariants({
                                    variant: 'ghost',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            View habit
                        </Link>
                    ) : null}
                </div>
            }
        />
    );
}
