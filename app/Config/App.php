<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

/**
 * DMW Region XII IMS - Application Configuration
 */
class App extends BaseConfig
{
    /**
     * Base URL for the application
     */
    public string $baseURL = 'http://localhost:3000/';

    /**
     * Allowed host names
     */
    public array $allowedHostnames = ['localhost', '127.0.0.1'];

    /**
     * Index file (clean URLs without index.php)
     */
    public string $indexPage = '';

    /**
     * URI Protocol
     */
    public string $uriProtocol = 'REQUEST_URI';

    /**
     * Default Locale
     */
    public string $defaultLocale = 'en';

    /**
     * Negotiate Locale
     */
    public bool $negotiateLocale = false;

    /**
     * Supported Locales
     */
    public array $supportedLocales = ['en'];

    /**
     * Application Timezone
     */
    public string $appTimezone = 'Asia/Manila';

    /**
     * Character Set
     */
    public string $charset = 'UTF-8';

    /**
     * Force Global Secure Requests
     */
    public bool $forceGlobalSecureRequests = false;

    /**
     * Session Driver
     */
    public string $sessionDriver = 'CodeIgniter\Session\Handlers\FileHandler';
    public string $sessionCookieName = 'dmw_ims_session';
    public int $sessionExpiration = 7200;
    public string $sessionSavePath = WRITEPATH . 'session';
    public bool $sessionMatchIP = false;
    public int $sessionTimeToUpdate = 300;
    public bool $sessionRegenerateDestroy = false;

    /**
     * Cookie settings
     */
    public string $cookiePrefix = '';
    public string $cookieDomain = '';
    public string $cookiePath = '/';
    public bool $cookieSecure = false;
    public bool $cookieHTTPOnly = true;
    public ?string $cookieSameSite = 'Lax';

    /**
     * Proxy IPs
     */
    public array $proxyIPs = [];

    /**
     * CSRF Protection
     */
    public bool $CSRFProtection = true;
}
