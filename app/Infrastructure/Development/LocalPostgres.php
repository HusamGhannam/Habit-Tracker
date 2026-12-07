<?php

namespace App\Infrastructure\Development;

use Illuminate\Database\Connection;
use RuntimeException;
use Throwable;

final class LocalPostgres
{
    public const DEVELOPMENT_DATABASE = 'habits_tracker';

    public const TEST_DATABASE = 'habits_tracker_test';

    public function verify(Connection $connection, string $database): void
    {
        $config = $connection->getConfig();
        $host = $config['host'] ?? null;
        $port = $config['port'] ?? null;
        $username = $config['username'] ?? null;

        if (
            ($config['driver'] ?? null) !== 'pgsql'
            || ($config['database'] ?? null) !== $database
            || ! is_string($host)
            || ! (in_array($host, ['127.0.0.1', '::1'], true) || preg_match('~\A/[a-zA-Z0-9_./-]+\z~', $host))
            || filter_var($port, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]]) === false
            || ! is_string($username)
            || $username === ''
            || array_intersect(['read', 'write', 'direct', 'connect_via_database', 'connect_via_port'], array_keys($config))
        ) {
            throw new RuntimeException('Expected an explicitly configured local PostgreSQL connection.');
        }

        try {
            $pdo = $connection->getPdo();
            $identity = $pdo->query('SELECT current_database() AS database, session_user AS username, inet_server_addr()::text AS address')
                ->fetch(\PDO::FETCH_ASSOC);
        } catch (Throwable) {
            throw new RuntimeException('Could not verify the local PostgreSQL connection.');
        }

        if (
            ! is_array($identity)
            || $identity['database'] !== $database
            || $identity['username'] !== $username
            || ! in_array($identity['address'], [null, '127.0.0.1/32', '::1/128', '127.0.0.1', '::1'], true)
        ) {
            throw new RuntimeException('The connected PostgreSQL database or role does not match the local configuration.');
        }
    }
}
