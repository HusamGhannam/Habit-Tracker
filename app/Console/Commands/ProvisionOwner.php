<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\AuthService;
use Illuminate\Console\Command;
use Illuminate\Support\Env;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

final class ProvisionOwner extends Command
{
    protected $signature = 'habits:provision-owner';

    protected $description = 'Create the initial owner of a personal installation';

    public function handle(AuthService $auth): int
    {
        if (! config('personal.enabled')) {
            return self::SUCCESS;
        }

        return DB::transaction(function () use ($auth): int {
            DB::statement('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');

            $email = Str::lower(trim((string) config('personal.owner_email')));
            $users = User::query()->limit(2)->get(['email']);

            if ($users->isNotEmpty()) {
                if ($users->count() !== 1 || $users->first()->email !== $email) {
                    $this->error('Personal mode requires one account matching HABIT_OWNER_EMAIL.');

                    return self::FAILURE;
                }

                return self::SUCCESS;
            }

            $hash = (string) Env::get('HABIT_OWNER_PASSWORD_HASH');
            if (Validator::make(['email' => $email], ['email' => 'required|email:rfc|max:255'])->fails()
                || ! preg_match('/\A\$2y\$12\$[.\/A-Za-z0-9]{53}\z/', $hash)) {
                $this->error('Set HABIT_OWNER_EMAIL and a cost-12 bcrypt HABIT_OWNER_PASSWORD_HASH to provision the owner.');

                return self::FAILURE;
            }

            $auth->createAccount('Owner', $email, $hash, (string) config('personal.owner_timezone'));
            $this->info('Personal account created.');

            return self::SUCCESS;
        });
    }
}
