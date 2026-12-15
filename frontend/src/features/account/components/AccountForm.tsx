import type { FormEventHandler, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/Card';

export interface AccountFormProps {
    title: string;
    description: string;
    onSubmit: FormEventHandler<HTMLFormElement>;
    errorMessage?: string | null;
    successMessage?: string | null;
    isConflict?: boolean;
    onReloadLatest?: () => void;
    reloadingLatest?: boolean;
    children: ReactNode;
}

export function AccountForm({
    title,
    description,
    onSubmit,
    errorMessage,
    successMessage,
    isConflict = false,
    onReloadLatest,
    reloadingLatest = false,
    children,
}: AccountFormProps) {
    return (
        <Card>
            <CardHeader className="space-y-1.5">
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                {successMessage ? (
                    <InlineAlert
                        tone="success"
                        title="Saved"
                        description={successMessage}
                    />
                ) : null}

                {isConflict ? (
                    <InlineAlert
                        tone="warning"
                        title="Account changed elsewhere"
                        description={
                            errorMessage ??
                            'Your account details changed in another session. Reload the latest version before saving.'
                        }
                        action={
                            onReloadLatest ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    loading={reloadingLatest}
                                    onClick={onReloadLatest}
                                >
                                    <RefreshCw
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                    Reload latest
                                </Button>
                            ) : undefined
                        }
                    />
                ) : errorMessage ? (
                    <InlineAlert
                        tone="error"
                        title="Unable to save changes"
                        description={errorMessage}
                    />
                ) : null}

                <form noValidate onSubmit={onSubmit} className="space-y-4">
                    {children}
                </form>
            </CardContent>
        </Card>
    );
}
