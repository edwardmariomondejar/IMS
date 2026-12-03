<?php

namespace Config;

use CodeIgniter\Database\Config;

/**
 * Database Configuration
 */
class Database extends Config
{
    /**
     * The directory that holds the Migrations
     * and Seeds directories.
     */
    public string $filesPath = APPPATH . 'Database' . DIRECTORY_SEPARATOR;

    /**
     * Lets you choose which connection group to
     * use if no other is specified.
     */
    public string $defaultGroup = 'default';

    /**
     * The default database connection.
     */
    public array $default = [
        'DSN'      => '',
        'hostname' => 'https://ims.dmw12.com',
        'username' => 'ims_db_user',
        'password' => 'ims_db_password',
        'database' => 'ims_db',
        'DBDriver' => 'MySQLi',
        'DBPrefix' => '',
        'pConnect' => false,
        'DBDebug'  => false,
        'charset'  => 'utf8mb4',
        'DBCollat' => 'utf8mb4_unicode_ci',
        'swapPre'  => '',
        'encrypt'  => false,
        'compress' => false,
        'strictOn' => false,
        'failover' => [],
        'port'     => 3306,
    ];

    /**
     * Test connection group
     */
    public array $tests = [
        'DSN'         => '',
        'hostname'    => '127.0.0.1',
        'username'    => '',
        'password'    => '',
        'database'    => ':memory:',
        'DBDriver'    => 'SQLite3',
        'DBPrefix'    => 'db_',
        'pConnect'    => false,
        'DBDebug'     => true,
        'charset'     => 'utf8',
        'DBCollat'    => '',
        'swapPre'     => '',
        'encrypt'     => false,
        'compress'    => false,
        'strictOn'    => false,
        'failover'    => [],
        'port'        => 3306,
        'foreignKeys' => true,
        'busyTimeout' => 1000,
    ];

    public function __construct()
    {
        parent::__construct();

        $isProduction = (defined('ENVIRONMENT') && ENVIRONMENT === 'production');

        $this->default['hostname'] = (string) (env('database.default.hostname') ?? ($isProduction ? '' : 'localhost'));
        $this->default['username'] = (string) (env('database.default.username') ?? ($isProduction ? '' : 'root'));
        $this->default['password'] = (string) (env('database.default.password') ?? '');
        $this->default['database'] = (string) (env('database.default.database') ?? ($isProduction ? '' : 'ims_db'));
        $this->default['DBDriver'] = (string) (env('database.default.DBDriver') ?? 'MySQLi');
        $this->default['port']     = (int) (env('database.default.port') ?? 3306);

        $envDebug = env('database.default.DBDebug');
        $this->default['DBDebug'] = $envDebug !== null
            ? filter_var($envDebug, FILTER_VALIDATE_BOOLEAN)
            : !$isProduction;

        $envEncrypt = env('database.default.encrypt');
        if ($envEncrypt !== null) {
            $this->default['encrypt'] = filter_var($envEncrypt, FILTER_VALIDATE_BOOLEAN);
        }

        // Ensure that we always set the database group to 'tests' if
        // we are currently running an automated test suite.
        if (ENVIRONMENT === 'testing') {
            $this->defaultGroup = 'tests';
        }
    }
}
