<?php

namespace App\Services;

use App\Exceptions\ApiProblem;
use App\Models\IdempotencyKey;
use App\Models\User;
use Carbon\CarbonImmutable;

final class IdempotencyService
{
    public function fingerprint(string $operation, array $input): string
    {
        return hash('sha256', json_encode([$operation, $this->canonical($input)], JSON_THROW_ON_ERROR));
    }

    /** The caller holds the user's row lock and owns the transaction. */
    public function replay(User $user, string $key, string $hash, CarbonImmutable $at): ?IdempotencyKey
    {
        $record = $user->idempotencyKeys()->where('key', $key)->lockForUpdate()->first();
        if ($record === null) {
            return null;
        }
        if ($record->expires_at->lessThanOrEqualTo($at)) {
            $record->delete();

            return null;
        }
        if (! hash_equals($record->request_hash, $hash)) {
            throw new ApiProblem(409, 'IDEMPOTENCY_KEY_CONFLICT', 'This key was already used for a different request.');
        }

        return $record;
    }

    public function record(
        User $user, string $key, string $hash, string $operation, string $resource, int $resourceId, CarbonImmutable $at,
    ): void {
        $record = new IdempotencyKey;
        $record->forceFill([
            'key' => $key,
            'operation' => $operation,
            'request_hash' => $hash,
            'resource_type' => $resource,
            'resource_id' => $resourceId,
            'result_status' => 201,
            'created_at' => $at,
            'expires_at' => $at->addDays(7),
        ]);
        $user->idempotencyKeys()->save($record);
    }

    private function canonical(array $values): array
    {
        if (! array_is_list($values)) {
            ksort($values, SORT_STRING);
        }

        return array_map(fn ($value) => is_array($value) ? $this->canonical($value) : $value, $values);
    }
}
