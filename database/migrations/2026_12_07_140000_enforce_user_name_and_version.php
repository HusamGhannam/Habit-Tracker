<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Keep the validation and type change atomic, even if an existing installation has users.
        DB::statement('LOCK TABLE users IN ACCESS EXCLUSIVE MODE');

        if (DB::table('users')->whereRaw('char_length(name) > 100')->exists()) {
            throw new RuntimeException('An existing user name exceeds 100 characters. Resolve it before applying this migration.');
        }

        DB::statement(<<<'SQL'
            ALTER TABLE users
                ALTER COLUMN name TYPE varchar(100),
                ADD COLUMN version integer NOT NULL DEFAULT 1,
                ADD CONSTRAINT users_version_positive CHECK (version > 0)
            SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
            ALTER TABLE users
                DROP CONSTRAINT users_version_positive,
                DROP COLUMN version,
                ALTER COLUMN name TYPE varchar(255)
            SQL);
    }
};
