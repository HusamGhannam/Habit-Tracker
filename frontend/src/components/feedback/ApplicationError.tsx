import { Button } from '@/components/ui/Button';

export function ApplicationError() {
    return (
        <section role="alert" className="mx-auto grid max-w-lg gap-4 p-6">
            <h1 className="text-2xl font-semibold">This page couldn’t load</h1>
            <Button
                className="justify-self-start"
                onClick={() => window.location.reload()}
            >
                Reload page
            </Button>
        </section>
    );
}
