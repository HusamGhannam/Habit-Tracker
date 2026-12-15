import {
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Info,
    X,
} from 'lucide-react';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type PropsWithChildren,
} from 'react';
import { cn } from '@/lib/utils/cn';

export type ToastTone = 'success' | 'warning' | 'error' | 'info';

interface ToastItem {
    id: string;
    message: string;
    tone: ToastTone;
}

interface ToastContextValue {
    notify: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<
    ToastTone,
    { border: string; iconClass: string; Icon: typeof Info }
> = {
    success: {
        border: 'border-success-border',
        iconClass: 'text-success',
        Icon: CheckCircle2,
    },
    warning: {
        border: 'border-warning-border',
        iconClass: 'text-warning',
        Icon: AlertTriangle,
    },
    error: {
        border: 'border-destructive-border',
        iconClass: 'text-destructive',
        Icon: AlertCircle,
    },
    info: {
        border: 'border-info-border',
        iconClass: 'text-info',
        Icon: Info,
    },
};

export function ToastProvider({ children }: PropsWithChildren) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

    useEffect(() => {
        const timers = timersRef.current;
        return () => {
            for (const timer of timers) {
                clearTimeout(timer);
            }
            timers.clear();
        };
    }, []);

    const dismiss = useCallback((id: string) => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const notify = useCallback(
        (message: string, tone: ToastTone = 'success') => {
            const id = crypto.randomUUID();
            setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
            const timer = setTimeout(() => {
                timersRef.current.delete(timer);
                dismiss(id);
            }, 4000);
            timersRef.current.add(timer);
        },
        [dismiss],
    );

    const value = useMemo(() => ({ notify }), [notify]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                aria-live="polite"
                aria-atomic="true"
                className="pointer-events-none fixed right-4 bottom-6 left-4 z-50 flex flex-col items-center gap-2 lg:right-6 lg:left-auto lg:items-end"
            >
                {toasts.map((toast) => {
                    const { border, iconClass, Icon } = toneStyles[toast.tone];
                    return (
                        <div
                            key={toast.id}
                            role={toast.tone === 'error' ? 'alert' : 'status'}
                            className={cn(
                                'pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border bg-surface px-4 py-3 text-sm font-medium text-foreground shadow-[var(--shadow-md)]',
                                border,
                            )}
                        >
                            <Icon
                                className={cn('h-4 w-4 shrink-0', iconClass)}
                                aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1">
                                {toast.message}
                            </span>
                            <button
                                type="button"
                                onClick={() => dismiss(toast.id)}
                                aria-label="Dismiss notification"
                                className="-mr-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        return {
            notify: () => {},
        };
    }
    return ctx;
}
