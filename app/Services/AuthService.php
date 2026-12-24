<?php

namespace App\Services;

use App\DTOs\AccountProfile;
use App\Exceptions\ApiProblem;
use App\Models\User;
use App\Models\UserTimezoneHistory;
use Carbon\CarbonImmutable;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Contracts\Auth\Factory;
use Illuminate\Contracts\Session\Session;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use SensitiveParameter;

final class AuthService
{
    public function __construct(
        private Factory $auth,
        private TimezoneService $timezones,
        private AccountService $accounts,
    ) {}

    public function register(string $name, string $email, #[SensitiveParameter] string $password, string $timezone): AccountProfile
    {
        if (config('personal.enabled')) {
            throw new ApiProblem(403, 'FORBIDDEN', 'Public registration is disabled.');
        }

        $profile = $this->createAccount($name, $email, $password, $timezone);
        $this->auth->guard('web')->login($profile->user);

        return $profile;
    }

    public function createAccount(string $name, string $email, #[SensitiveParameter] string $password, string $timezone): AccountProfile
    {
        $at = CarbonImmutable::now('UTC');
        $release = $this->timezones->validateActiveRelease($timezone);

        try {
            $user = DB::transaction(function () use ($name, $email, $password, $timezone, $release, $at): User {
                $user = User::query()->create(['name' => $name, 'email' => $email, 'password' => $password])->refresh();
                $initialTimezone = new UserTimezoneHistory;
                $initialTimezone->timezone = $timezone;
                $initialTimezone->tzdb_release = $release;
                $initialTimezone->effective_from = $at;
                $user->timezoneHistory()->save($initialTimezone);

                return $user;
            });
        } catch (UniqueConstraintViolationException $exception) {
            if (! str_contains($exception->getMessage(), '"users_email_unique"')) {
                throw $exception;
            }

            throw ValidationException::withMessages(['email' => 'The email is already in use.']);
        }

        return new AccountProfile($user, $timezone);
    }

    public function login(string $email, #[SensitiveParameter] string $password): AccountProfile
    {
        $guard = $this->auth->guard('web');
        $profile = null;
        $authenticated = $guard->attemptWhen(
            ['email' => $email, 'password' => $password],
            function (User $user) use (&$profile): bool {
                $profile = $this->accounts->profile($user, CarbonImmutable::now('UTC'));

                return true;
            },
        );
        if (! $authenticated) {
            throw new AuthenticationException;
        }

        return $profile;
    }

    public function logout(Session $session): void
    {
        $this->auth->guard('web')->logout();
        $session->invalidate();
        $session->regenerateToken();
    }
}
