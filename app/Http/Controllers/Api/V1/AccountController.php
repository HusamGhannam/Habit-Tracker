<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Account\ChangePasswordRequest;
use App\Http\Requests\Account\ChangeTimezoneRequest;
use App\Http\Requests\Account\UpdateProfileRequest;
use App\Http\Resources\V1\TimezoneResource;
use App\Http\Resources\V1\UserResource;
use App\Services\AccountService;
use App\Services\TimezoneService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class AccountController
{
    public function __construct(private AccountService $accounts, private TimezoneService $timezones) {}

    public function show(Request $request): UserResource
    {
        return new UserResource($this->accounts->profile($request->user(), CarbonImmutable::now('UTC')));
    }

    public function update(UpdateProfileRequest $request): UserResource
    {
        return new UserResource($this->accounts->updateProfile(
            $request->user(),
            $request->validated('version'),
            $request->safe()->only(['name', 'email']),
            CarbonImmutable::now('UTC'),
        ));
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $this->accounts->changePassword(
            $request->user(),
            $request->validated('version'),
            $request->validated('current_password'),
            $request->validated('password'),
        );

        return response()->json(['data' => ['message' => 'Password changed.']]);
    }

    public function scheduleTimezone(ChangeTimezoneRequest $request): JsonResponse
    {
        $schedule = $this->accounts->changeTimezone(
            $request->user(),
            $request->validated('version'),
            $request->validated('timezone'),
        );

        return response()->json(['data' => [
            'current' => new TimezoneResource($schedule->current),
            'pending' => $schedule->pending === null ? null : new TimezoneResource($schedule->pending),
            'version' => $schedule->version,
        ]]);
    }

    public function timezoneHistory(Request $request): AnonymousResourceCollection
    {
        return TimezoneResource::collection($this->timezones->history($request->user()));
    }
}
