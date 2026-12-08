<?php

namespace App\Services;

use App\Exceptions\ApiProblem;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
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
        if (config('mail.mailers.'.config('mail.default').'.transport') === 'log') {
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

    public function reset(#[SensitiveParameter] array $credentials): void
    {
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
}
