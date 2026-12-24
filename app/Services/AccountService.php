<?php

namespace App\Services;

use App\DTOs\AccountProfile;
use App\DTOs\TimezoneSchedule;
use App\Exceptions\ApiProblem;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Auth\Factory;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use SensitiveParameter;

final class AccountService
{
    public function __construct(private TimezoneService $timezones, private Factory $auth) {}

    public function profile(User $user, CarbonImmutable $at): AccountProfile
    {
        return new AccountProfile($user, $this->timezones->current($user, $at)->timezone);
    }

    public function updateProfile(User $actor, int $version, array $changes, CarbonImmutable $at): AccountProfile
    {
        try {
            return DB::transaction(function () use ($actor, $version, $changes, $at): AccountProfile {
                $user = User::query()->lockForUpdate()->findOrFail($actor->id);
                $this->requireVersion($user, $version);

                if (isset($changes['email']) && $changes['email'] !== $user->email) {
                    if (config('personal.enabled')) {
                        throw ValidationException::withMessages(['email' => 'The owner email is fixed in personal mode.']);
                    }
                    Password::broker()->deleteToken($user);
                    $user->email_verified_at = null;
                }
                $user->fill($changes);
                if ($user->isDirty()) {
                    $user->version++;
                    $user->save();
                }

                return $this->profile($user, $at);
            });
        } catch (UniqueConstraintViolationException $exception) {
            if (! str_contains($exception->getMessage(), '"users_email_unique"')) {
                throw $exception;
            }

            throw ValidationException::withMessages(['email' => 'The email is already in use.']);
        }
    }

    public function changePassword(
        User $actor,
        int $version,
        #[SensitiveParameter] string $currentPassword,
        #[SensitiveParameter] string $password,
    ): void {
        $updated = DB::transaction(function () use ($actor, $version, $currentPassword, $password): ?User {
            $user = User::query()->lockForUpdate()->findOrFail($actor->id);
            $this->requireVersion($user, $version);

            if (! Hash::check($currentPassword, $user->password)) {
                throw ValidationException::withMessages(['current_password' => 'The current password is incorrect.']);
            }

            if (Hash::check($password, $user->password)) {
                return null;
            }

            $user->password = $password;
            $user->setRememberToken(Str::random(60));
            $user->version++;
            $user->save();
            Password::broker()->deleteToken($user);

            return $user;
        });

        if ($updated !== null) {
            $this->auth->guard('web')->login($updated);
        }
    }

    public function changeTimezone(User $actor, int $version, string $timezone): TimezoneSchedule
    {
        return DB::transaction(function () use ($actor, $version, $timezone): TimezoneSchedule {
            $user = User::query()->lockForUpdate()->findOrFail($actor->id);
            $this->requireVersion($user, $version);

            return $this->timezones->schedule($user, $timezone, CarbonImmutable::now('UTC'));
        });
    }

    private function requireVersion(User $user, int $version): void
    {
        if ($user->version !== $version) {
            throw new ApiProblem(409, 'VERSION_CONFLICT', 'The account changed. Reload it and try again.');
        }
    }
}
