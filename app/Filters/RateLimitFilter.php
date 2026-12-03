<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class RateLimitFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $throttler = service('throttler');
        $ip = $request->getIPAddress();
        
        // 10 tracking requests per minute limit
        if ($throttler->check(md5($ip), 10, MINUTE) === false) {
            return service('response')
                ->setStatusCode(429)
                ->setJSON([
                    'found' => false,
                    'errorMessage' => 'Too many tracking attempts. Please wait 1 minute before trying again.'
                ]);
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
