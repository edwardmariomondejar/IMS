<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;
use CodeIgniter\Log\Handlers\FileHandler;

class Logger extends BaseConfig
{
    /**
     * Error Logging Threshold
     *
     * 0 = Disables logging
     * 1 = Emergency Messages
     * 2 = Alert Messages
     * 3 = Critical Messages
     * 4 = Runtime Errors (Recommended for production)
     * 5 = Warnings
     * 6 = Notices
     * 7 = Info
     * 8 = Debug
     * 9 = All Messages
     *
     * @var int|list<int>
     */
    public $threshold = 4;

    public string $dateFormat = 'Y-m-d H:i:s';

    public array $handlers = [
        FileHandler::class => [
            'handles'         => [
                'critical',
                'alert',
                'emergency',
                'debug',
                'error',
                'info',
                'notice',
                'warning',
            ],
            'fileExtension'   => 'log',
            'filePermissions' => 0640,
            'path'            => WRITEPATH . 'logs' . DIRECTORY_SEPARATOR,
        ],
    ];

    public function __construct()
    {
        parent::__construct();

        if (defined('ENVIRONMENT') && ENVIRONMENT !== 'production') {
            $this->threshold = 9;
        }
    }
}
