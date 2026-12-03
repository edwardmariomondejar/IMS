<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

/**
 * DMW Region XII IMS - Application Configuration
 */
class App extends BaseConfig
{
    /**
     * Base URL for the application (Production default: https://ims.dole12.com/)
     */
    public string $baseURL = 'https://ims.dole12.com/';

    /**
     * Allowed host names
     */
    public array $allowedHostnames = ['ims.dole12.com', 'www.ims.dole12.com'];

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
     * Force Global Secure Requests (HTTPS enforced in production)
     */
    public bool $forceGlobalSecureRequests = true;

    /**
     * Session Driver
     */
    public string $sessionDriver = 'CodeIgniter\Session\Handlers\FileHandler';
    public string $sessionCookieName = 'dmw_ims_session';
    public int $sessionExpiration = 7200;
    public string $sessionSavePath = WRITEPATH . 'session';
    public bool $sessionMatchIP = false;
    public int $sessionTimeToUpdate = 300;
    public bool $sessionRegenerateDestroy = true;

    /**
     * Cookie settings
     */
    public string $cookiePrefix = '';
    public string $cookieDomain = '';
    public string $cookiePath = '/';
    public bool $cookieSecure = true;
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

    public function __construct()
    {
        parent::__construct();

        $isProduction = (defined('ENVIRONMENT') && ENVIRONMENT === 'production');

        $envBaseUrl = env('app.baseURL');
        if (is_string($envBaseUrl) && trim($envBaseUrl) !== '') {
            $this->baseURL = rtrim(trim($envBaseUrl), '/') . '/';
        } elseif (!$isProduction) {
            $this->baseURL = 'http://localhost:3000/';
        }

        $envHosts = env('app.allowedHostnames');
        if (is_string($envHosts) && trim($envHosts) !== '') {
            $this->allowedHostnames = array_values(array_filter(array_map('trim', explode(',', $envHosts))));
        } elseif (!$isProduction) {
            $this->allowedHostnames = ['localhost', '127.0.0.1', 'ims.dole12.com'];
        }

        $envForceHttps = env('app.forceGlobalSecureRequests');
        $this->forceGlobalSecureRequests = $envForceHttps !== null
            ? filter_var($envForceHttps, FILTER_VALIDATE_BOOLEAN)
            : $isProduction;

        $envCookieSecure = env('app.cookieSecure');
        $this->cookieSecure = $envCookieSecure !== null
            ? filter_var($envCookieSecure, FILTER_VALIDATE_BOOLEAN)
            : $isProduction;

        $envSameSite = env('app.cookieSameSite');
        if (is_string($envSameSite) && trim($envSameSite) !== '') {
            $this->cookieSameSite = trim($envSameSite);
        }

        $envProxyIPs = env('app.proxyIPs');
        if (is_string($envProxyIPs) && trim($envProxyIPs) !== '') {
            foreach (explode(',', $envProxyIPs) as $pair) {
                $parts = array_map('trim', explode('=>', $pair));
                if (count($parts) === 2 && $parts[0] !== '' && $parts[1] !== '') {
                    $this->proxyIPs[$parts[0]] = $parts[1];
                }
            }
        }
    }
}
