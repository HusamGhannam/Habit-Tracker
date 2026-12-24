# Personal deployment on Render and Neon

Create a Neon project and select PostgreSQL 17. Copy its direct connection string for the database owner. Keep its `sslmode=require` setting. The app runs migrations on startup and needs permission to install `btree_gist`. Use a fresh database for the first deployment.

In Render, create a Blueprint from this repository. The Blueprint selects a free Docker web service and uses the Render HTTPS hostname for Laravel and Sanctum. Use the same hostname on your iPhone. Render and Neon plan availability, usage limits and sleep behavior depend on your accounts and the current plans.

## Values to enter in Render

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon direct connection string. |
| `APP_KEY` | Generate once with `printf 'base64:'; openssl rand -base64 32`. Save it in your password manager and keep it across deploys. |
| `HABIT_OWNER_EMAIL` | Your personal sign-in email. |
| `HABIT_OWNER_PASSWORD_HASH` | Cost-12 bcrypt hash of a new password. See below. Remove this variable after the account has been created and verified. |
| `HABIT_OWNER_TIMEZONE` | IANA timezone for the initial account. The default is UTC. |
| `HABIT_RECOVERY_DIGESTS` | Comma-separated SHA-256 digests of the recovery codes. See below. |

On a trusted machine with PHP 8.4 and Bash, run this to generate the initial hash. Use a password manager to create and save a password of at least 12 characters and at most 72 bytes. The prompt hides the password.

```bash
read -rsp 'Initial password: ' initial_password
printf '\n'
printf '%s' "$initial_password" | php -r '$password = stream_get_contents(STDIN); if (mb_strlen($password) < 12 || strlen($password) > 72) { fwrite(STDERR, "Use at least 12 characters and at most 72 bytes.\n"); exit(1); } echo password_hash($password, PASSWORD_BCRYPT, ["cost" => 12]), PHP_EOL;'
unset initial_password
```

Generate five codes locally with Python 3. Save the **codes** in your password manager and paste only the **digest line** into Render. Generate a new set and replace the digest line to revoke unused codes.

```python
import hashlib
import secrets

codes = [secrets.token_hex(32) for _ in range(5)]
print("Save these recovery codes privately")
print(*codes, sep="\n")
print("Copy this digest line into HABIT_RECOVERY_DIGESTS")
print(",".join(hashlib.sha256(code.encode()).hexdigest() for code in codes))
```

## After deployment

1. Check that the Render URL serves `/up` and that the deployment log reports successful migrations and owner provisioning.
2. Sign in with your email and initial password. Public registration is disabled in personal mode. The account email is fixed in this mode. Startup preserves the existing password and habits on redeploy.
3. Create and log a habit, sign out, then sign back in to verify persistence.
4. For recovery, open **Forgot password? → Use a recovery code**. Enter the owner email, an unused code and a new password. A successful reset consumes the code and invalidates stored sessions.
5. On the iPhone, open the live HTTPS URL in Safari. Use **Share → Add to Home Screen**, then enable **Open as Web App** if offered. Launch from the home screen and verify sign-in and activity logging.

Neon stores all application data, including consumed recovery codes. The web service recompiles the pinned public-domain IANA timezone source at startup, so Render needs no disk. Keep the same release for this installation. Before switching releases or importing data from Railway, arrange for every timezone release referenced by that database to be available. Existing Railway installs continue using their mounted archives.

The scheduler runs while the web service is awake. Take periodic PostgreSQL exports with `pg_dump` on a trusted machine and test restoring them into a separate database. A free-tier restore window can change with the provider plan.
