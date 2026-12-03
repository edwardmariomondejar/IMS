<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class PersonnelFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $session = session();
        $role = $session->get('role') ?? $request->getHeaderLine('X-User-Role');

        if ($role !== 'DMW Personnel' && $role !== 'Administrator') {
            if ($request->isAJAX() || str_starts_with($request->getPath(), 'api/')) {
                return service('response')
                    ->setStatusCode(403)
                    ->setJSON(['status' => 403, 'error' => 'Forbidden', 'message' => 'DMW Personnel access required']);
            }
            return redirect()->to(site_url('home'))->with('error', 'Access restricted to DMW regional personnel.');
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
