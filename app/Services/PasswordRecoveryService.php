<?php

namespace App\Services;

use App\Exceptions\ApiProblem;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\ConfigurationUrlParser;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use SensitiveParameter;
use Throwable;

final class PasswordRecoveryService
{
    public function sendLink(string $email): void
    {
        if (config('personal.enabled') || ! $this->canSendResetLink(config('mail.default'))) {
            throw new ApiProblem(503, 'SERVICE_UNAVAILABLE', 'Password recovery is temporarily unavailable.');
        }

        $notification = DB::transaction(function () use ($email): ?array {
            User::query()->where('email', $email)->lockForUpdate()->first();
            $notification = null;

            Password::sendResetLink(['email' => $email], function (User $user, #[SensitiveParameter] string $token) use (&$notification): void {
                $notification = [$user, $token];
            });

            return $notification;
        });

        if ($notification !== null) {
            [$user, $token] = $notification;

            try {
                $user->sendPasswordResetNotification($token);
            } catch (Throwable) {
                // Transport errors can include the message body and its token.
                report(new RuntimeException('Password recovery notification delivery failed.'));
            }
        }
    }

    /** @param list<string> $ancestors */
    private function canSendResetLink(string $name, array $ancestors = []): bool
    {
        $mailer = config('mail.mailers.'.$name);
        if (! is_array($mailer) || in_array($name, $ancestors, true)) {
            return false;
        }

        if (isset($mailer['url'])) {
            $mailer = (new ConfigurationUrlParser)->parseConfiguration($mailer);
            $mailer['transport'] = $mailer['driver'] ?? null;
        }

        $transport = Str::lower(Str::camel($mailer['transport'] ?? ''));
        if ($transport === '' || $transport === 'log') {
            return false;
        }
        if (! in_array($transport, ['failover', 'roundrobin'], true)) {
            return true;
        }

        $ancestors[] = $name;
        foreach ($mailer['mailers'] ?? [] as $child) {
            if (config('personal.enabled') || ! $this->canSendResetLink($child, $ancestors)) {
                return false;
            }
        }

        return ! empty($mailer['mailers']);
    }

    public function reset(#[SensitiveParameter] array $credentials): void
    {
        if (config('personal.enabled')) {
            $this->resetWithRecoveryCode($credentials);

            return;
        }

        [$result, $changedUser] = DB::transaction(function () use ($credentials): array {
            User::query()->where('email', $credentials['email'])->lockForUpdate()->first();
            $changedUser = null;

            $result = Password::reset($credentials, function (User $user, #[SensitiveParameter] string $password) use (&$changedUser): void {
                if (! Hash::check($password, $user->password)) {
                    $user->password = $password;
                    $user->setRememberToken(Str::random(60));
                    $user->version++;
                    $user->save();
                    $changedUser = $user;
                }
            });

            return [$result, $changedUser];
        });

        if ($result !== Password::PasswordReset) {
            throw ValidationException::withMessages(['token' => 'The recovery token is invalid or expired.']);
        }

        if ($changedUser !== null) {
            event(new PasswordReset($changedUser));
        }
    }

    private function resetWithRecoveryCode(#[SensitiveParameter] array $credentials): void
    {
        $digest = hash('sha256', $credentials['token']);
        $allowed = array_map('trim', explode(',', (string) config('personal.recovery_digests')));
        $email = Str::lower(trim((string) config('personal.owner_email')));
        $valid = false;

        foreach ($allowed as $candidate) {
            $valid = hash_equals($candidate, $digest) || $valid;
        }

        $user = DB::transaction(function () use ($valid, $email, $digest, $credentials): ?User {
            if (! $valid || $credentials['email'] !== $email) {
                return null;
            }

            $user = User::query()->where('email', $email)->lockForUpdate()->first();
            if ($user === null || DB::table('redeemed_recovery_codes')->where('digest', $digest)->exists()) {
                return null;
            }

            if (Hash::check($credentials['password'], $user->password)) {
                throw ValidationException::withMessages(['password' => 'Choose a different password.']);
            }

            $user->password = $credentials['password'];
            $user->setRememberToken(Str::random(60));
            $user->version++;
            $user->save();
            DB::table('redeemed_recovery_codes')->insert(['digest' => $digest]);
            Password::deleteToken($user);
            DB::table('sessions')->where('user_id', $user->id)->delete();

            return $user;
        });

        if ($user === null) {
            throw ValidationException::withMessages(['token' => 'The recovery code is invalid or has already been used.']);
        }

        event(new PasswordReset($user));
    }
}
