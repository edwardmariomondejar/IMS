<?php

/**
 * One-Time Production Administrator Account Setup Script for DMW Region XII IMS
 *
 * Purpose:
 *   Generates a native PHP password_hash(..., PASSWORD_DEFAULT) compatible with
 *   App\Models\UserModel::authenticate() and updates the initial 'admin' account
 *   created by ims_db.sql with the authorized administrator email and password.
 *
 * Security Usage:
 *   Run strictly from the server CLI AFTER importing ims_db.sql and configuring .env:
 *     php scripts/setup_admin.php
 *   Delete or restrict permissions on this script immediately after initial setup.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Forbidden: Run this setup script exclusively from the server CLI.\n");
}

function loadEnvFile(string $envPath): array
{
    $vars = [];
    if (!is_file($envPath)) {
        return $vars;
    }
    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (!is_array($lines)) {
        return $vars;
    }
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $eqPos = strpos($trimmed, '=');
        if ($eqPos === false) {
            continue;
        }
        $key = trim(substr($trimmed, 0, $eqPos));
        $val = trim(substr($trimmed, $eqPos + 1));
        $val = trim($val, "\"'");
        $vars[$key] = $val;
    }
    return $vars;
}

function promptLine(string $label, bool $hidden = false): string
{
    fwrite(STDOUT, $label);
    if ($hidden && stripos(PHP_OS_FAMILY, 'Windows') === false && function_exists('shell_exec')) {
        system('stty -echo');
        $input = fgets(STDIN);
        system('stty echo');
        fwrite(STDOUT, PHP_EOL);
    } else {
        $input = fgets(STDIN);
    }
    return trim((string) $input);
}

$rootDir = dirname(__DIR__);
$env = loadEnvFile($rootDir . DIRECTORY_SEPARATOR . '.env');

$host = getenv('database.default.hostname') ?: ($env['database.default.hostname'] ?? 'localhost');
$port = getenv('database.default.port') ?: ($env['database.default.port'] ?? '3306');
$dbName = getenv('database.default.database') ?: ($env['database.default.database'] ?? 'ims_db');
$dbUser = getenv('database.default.username') ?: ($env['database.default.username'] ?? '');
$dbPass = getenv('database.default.password') ?: ($env['database.default.password'] ?? '');

if ($dbUser === '') {
    $dbUser = promptLine('MySQL Username: ');
}
if ($dbPass === '') {
    $dbPass = promptLine('MySQL Password (hidden): ', true);
}

$adminEmail = promptLine('Authorized Administrator Email (e.g. admin@ims.dole12.com): ');
if (!filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "Error: Invalid email address provided.\n");
    exit(1);
}

$password = promptLine('New Administrator Password (min 12 chars, mixed case + digits/symbols): ', true);
$confirm = promptLine('Confirm Administrator Password: ', true);

if ($password !== $confirm) {
    fwrite(STDERR, "Error: Passwords do not match.\n");
    exit(1);
}

if (strlen($password) < 12) {
    fwrite(STDERR, "Error: Administrator password must be at least 12 characters long.\n");
    exit(1);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
if ($hash === false || !password_verify($password, $hash)) {
    fwrite(STDERR, "Error: Failed to verify generated password hash.\n");
    exit(1);
}

try {
    $dsn = "mysql:host={$host};port={$port};dbname={$dbName};charset=utf8mb4";
    $pdo = new PDO($dsn, $dbUser, $dbPass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    $pdo->beginTransaction();

    $stmt = $pdo->prepare("SELECT id, username, role FROM users WHERE username = 'admin' LIMIT 1");
    $stmt->execute();
    $existing = $stmt->fetch();

    $now = date('Y-m-d H:i:s');
    $today = date('Y-m-d');

    if ($existing) {
        $upd = $pdo->prepare("
            UPDATE users
            SET fullName = 'IMS System Administrator',
                email = :email,
                password = :password,
                role = 'Administrator',
                roleId = 'role-admin',
                status = 'Active',
                updated_at = :updated_at
            WHERE id = :id
        ");
        $upd->execute([
            ':email' => $adminEmail,
            ':password' => $hash,
            ':updated_at' => $now,
            ':id' => $existing['id'],
        ]);
        $adminUserId = $existing['id'];
    } else {
        $adminUserId = 'usr-admin-001';
        $ins = $pdo->prepare("
            INSERT INTO users
                (id, fullName, username, email, password, role, roleId, position, positionId, status, dateCreated, created_at, updated_at)
            VALUES
                (:id, 'IMS System Administrator', 'admin', :email, :password, 'Administrator', 'role-admin', 'System Administrator', 'pos-001', 'Active', :dateCreated, :created_at, :updated_at)
        ");
        $ins->execute([
            ':id' => $adminUserId,
            ':email' => $adminEmail,
            ':password' => $hash,
            ':dateCreated' => $today,
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);
    }

    $roleAssign = $pdo->prepare("
        INSERT IGNORE INTO user_roles (id, userId, roleId, assignedByUserId, assignedAt)
        VALUES ('ur-admin-001', :userId, 'role-admin', NULL, :assignedAt)
    ");
    $roleAssign->execute([
        ':userId' => $adminUserId,
        ':assignedAt' => $now,
    ]);

    $pdo->commit();
    fwrite(STDOUT, "Success: Initial Administrator account ('admin') configured for {$adminEmail}.\n");
    fwrite(STDOUT, "Security reminder: Delete or restrict access to scripts/setup_admin.php after initial setup.\n");
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, "Database setup failed: " . $e->getMessage() . "\n");
    exit(1);
}
