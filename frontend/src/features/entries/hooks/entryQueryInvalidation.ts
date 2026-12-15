import type { QueryClient } from '@tanstack/react-query';

export async function invalidateAndRefreshAfterEntryMutation(
    queryClient: QueryClient,
    habitId: number,
    entryId: number,
    options?: { deleted?: boolean },
): Promise<boolean> {
    if (options?.deleted) {
        queryClient.removeQueries({
            queryKey: ['private', 'current', 'entry', entryId],
        });
        queryClient.removeQueries({
            queryKey: ['dev-preview', 'entry', entryId],
        });
    }

    try {
        await Promise.all([
            queryClient.refetchQueries(
                {
                    queryKey: ['private', 'current', 'dashboard'],
                    type: 'active',
                },
                { throwOnError: true },
            ),
            queryClient.refetchQueries(
                {
                    queryKey: ['dev-preview', 'dashboard'],
                    type: 'active',
                },
                { throwOnError: true },
            ),
            queryClient.refetchQueries(
                {
                    queryKey: ['private', 'current', 'entries'],
                    type: 'active',
                },
                { throwOnError: true },
            ),
            queryClient.refetchQueries(
                {
                    queryKey: ['dev-preview', 'entries'],
                    type: 'active',
                },
                { throwOnError: true },
            ),
            queryClient.refetchQueries(
                {
                    queryKey: ['private', 'current', 'habit', habitId],
                    type: 'active',
                },
                { throwOnError: true },
            ),
            queryClient.refetchQueries(
                {
                    queryKey: ['dev-preview', 'habit', habitId],
                    type: 'active',
                },
                { throwOnError: true },
            ),
        ]);

        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: ['private', 'current', 'habits'],
            }),
            queryClient.invalidateQueries({
                queryKey: ['dev-preview', 'habits'],
            }),
            queryClient.invalidateQueries({
                queryKey: ['private', 'current', 'habit', habitId],
            }),
            queryClient.invalidateQueries({
                queryKey: ['dev-preview', 'habit', habitId],
            }),
            queryClient.invalidateQueries({
                queryKey: ['private', 'current', 'entries'],
            }),
            queryClient.invalidateQueries({
                queryKey: ['dev-preview', 'entries'],
            }),
            ...(options?.deleted
                ? []
                : [
                      queryClient.invalidateQueries({
                          queryKey: ['private', 'current', 'entry', entryId],
                      }),
                      queryClient.invalidateQueries({
                          queryKey: ['dev-preview', 'entry', entryId],
                      }),
                  ]),
            queryClient.invalidateQueries({
                queryKey: ['private', 'current', 'analytics'],
            }),
            queryClient.invalidateQueries({
                queryKey: ['dev-preview', 'analytics'],
            }),
        ]);

        return true;
    } catch {
        return false;
    }
}
