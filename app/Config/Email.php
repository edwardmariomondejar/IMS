<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

class Email extends BaseConfig
{
    public string $fromEmail = '';
    public string $fromName = 'DMW Region XII Inquiry Management System';
    public string $recipients = '';

    public string $userAgent = 'DMW-Region12-IMS';
    public string $protocol = 'smtp';
    public string $mailPath = '/usr/sbin/sendmail';

    public string $SMTPHost = '';
    public string $SMTPUser = '';
    public string $SMTPPass = '';
    public int $SMTPPort = 587;
    public int $SMTPTimeout = 10;
    public bool $SMTPKeepAlive = false;
    public string $SMTPCrypto = 'tls';

    public bool $wordWrap = true;
    public int $wrapChars = 76;
    public string $mailType = 'text';
    public string $charset = 'UTF-8';
    public bool $validate = true;
    public int $priority = 3;
    public string $CRLF = "\r\n";
    public string $newline = "\r\n";
    public bool $BCCBatchMode = false;
    public int $BCCBatchSize = 200;
    public bool $DSN = false;

    public function __construct()
    {
        parent::__construct();

        $this->fromEmail = (string) (env('email.fromEmail') ?? '');
        $fromName = env('email.fromName');
        if (is_string($fromName) && trim($fromName) !== '') {
            $this->fromName = trim($fromName);
        }

        $protocol = env('email.protocol');
        if (is_string($protocol) && trim($protocol) !== '') {
            $this->protocol = trim($protocol);
        }

        $this->SMTPHost = (string) (env('email.SMTPHost') ?? '');
        $this->SMTPUser = (string) (env('email.SMTPUser') ?? '');
        $this->SMTPPass = (string) (env('email.SMTPPass') ?? '');

        $port = env('email.SMTPPort');
        if ($port !== null && $port !== '') {
            $this->SMTPPort = (int) $port;
        }

        $crypto = env('email.SMTPCrypto');
        if (is_string($crypto) && trim($crypto) !== '') {
            $this->SMTPCrypto = trim($crypto);
        }
    }
}
