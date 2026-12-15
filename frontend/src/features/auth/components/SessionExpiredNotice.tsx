import { InlineAlert } from '@/components/feedback/InlineAlert';

export interface SessionExpiredNoticeProps {
    visible: boolean;
    message?: string | null;
}

export function SessionExpiredNotice({
    visible,
    message,
}: SessionExpiredNoticeProps) {
    if (!visible) {
        return null;
    }

    return (
        <InlineAlert
            tone="warning"
            title="Session expired"
            description={
                message ||
                'Your session has expired. Sign in again to continue.'
            }
        />
    );
}
