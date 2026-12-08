import { Component, type PropsWithChildren } from 'react';
import { ApplicationError } from '@/components/feedback/ApplicationError';

export class ErrorBoundary extends Component<
    PropsWithChildren,
    { failed: boolean }
> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        return this.state.failed ? <ApplicationError /> : this.props.children;
    }
}
