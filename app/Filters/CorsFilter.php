<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class CorsFilter implements FilterInterface
{
    private function getAllowedOrigin(RequestInterface $request): ?string
    {
        $origin = trim($request->getHeaderLine('Origin'));
        if ($origin === '') {
            return null;
        }

        $allowed = ['https://ims.dole12.com', 'https://www.ims.dole12.com'];
        $base = rtrim((string) (env('app.baseURL') ?? ''), '/');
        if ($base !== '') {
            $parsed = parse_url($base);
            if (!empty($parsed['scheme']) && !empty($parsed['host'])) {
                $port = !empty($parsed['port']) ? ':' . $parsed['port'] : '';
                $allowed[] = $parsed['scheme'] . '://' . $parsed['host'] . $port;
            }
        }
        if (!defined('ENVIRONMENT') || ENVIRONMENT !== 'production') {
            $allowed[] = 'http://localhost:3000';
            $allowed[] = 'http://127.0.0.1:3000';
        }

        return in_array($origin, array_unique($allowed), true) ? $origin : null;
    }

    public function before(RequestInterface $request, $arguments = null)
    {
        // Handle preflight OPTIONS requests
        if ($request->getMethod() === 'options') {
            $response = service('response');
            $allowedOrigin = $this->getAllowedOrigin($request);
            if ($allowedOrigin !== null) {
                $response->setHeader('Access-Control-Allow-Origin', $allowedOrigin);
                $response->setHeader('Vary', 'Origin');
                $response->setHeader('Access-Control-Allow-Credentials', 'true');
            }
            $response->setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-CSRF-TOKEN');
            $response->setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
            return $response->setStatusCode(200);
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        $allowedOrigin = $this->getAllowedOrigin($request);
        if ($allowedOrigin !== null) {
            $response->setHeader('Access-Control-Allow-Origin', $allowedOrigin);
            $response->setHeader('Vary', 'Origin');
            $response->setHeader('Access-Control-Allow-Credentials', 'true');
        }
        $response->setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-CSRF-TOKEN');
        $response->setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
    }
}
