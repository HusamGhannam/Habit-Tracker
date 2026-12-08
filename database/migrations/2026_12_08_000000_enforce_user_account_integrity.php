<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('LOCK TABLE users IN ACCESS EXCLUSIVE MODE');

        if (DB::table('users')->whereNull('created_at')->orWhereNull('updated_at')->exists()) {
            throw new RuntimeException('An existing user is missing account timestamps. Restore the original values before migrating.');
        }

        // The scaffold stored UTC clock times in timestamp columns without an offset.
        DB::statement(<<<'SQL'
            ALTER TABLE users
                ALTER COLUMN created_at TYPE timestamptz USING created_at AT TIME ZONE 'UTC',
                ALTER COLUMN updated_at TYPE timestamptz USING updated_at AT TIME ZONE 'UTC',
                ALTER COLUMN email_verified_at TYPE timestamptz USING email_verified_at AT TIME ZONE 'UTC',
                ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP,
                ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP,
                ALTER COLUMN created_at SET NOT NULL,
                ALTER COLUMN updated_at SET NOT NULL,
                ADD CONSTRAINT users_email_normalized CHECK (
                    email = lower(btrim(email, E' \t\n\r\f\013'))
                )
            SQL);
    }

    public function down(): void
    {
        DB::statement('LOCK TABLE users IN ACCESS EXCLUSIVE MODE');

        if (DB::table('users')->whereRaw(<<<'SQL'
            created_at <> date_trunc('second', created_at)
            OR updated_at <> date_trunc('second', updated_at)
            OR email_verified_at <> date_trunc('second', email_verified_at)
            SQL)->exists()) {
            throw new RuntimeException('The legacy timestamp type cannot preserve an account timestamp with subsecond precision.');
        }

        DB::statement(<<<'SQL'
            ALTER TABLE users
                DROP CONSTRAINT users_email_normalized,
                ALTER COLUMN created_at DROP DEFAULT,
                ALTER COLUMN updated_at DROP DEFAULT,
                ALTER COLUMN created_at DROP NOT NULL,
                ALTER COLUMN updated_at DROP NOT NULL,
                ALTER COLUMN created_at TYPE timestamp(0) USING created_at AT TIME ZONE 'UTC',
                ALTER COLUMN updated_at TYPE timestamp(0) USING updated_at AT TIME ZONE 'UTC',
                ALTER COLUMN email_verified_at TYPE timestamp(0) USING email_verified_at AT TIME ZONE 'UTC'
            SQL);
    }
};
