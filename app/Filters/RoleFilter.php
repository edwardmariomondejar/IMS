<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Enforces role-based authorization for protected sections
 */
class RoleFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $session = session();
        
        if (!$session->get('isLoggedIn')) {
            if ($request->isAJAX() || strpos($request->getHeaderLine('Accept'), 'application/json') !== false) {
                return service('response')->setJSON([
                    'success' => false,
                    'message' => 'Unauthorized: Please log in.'
                ])->setStatusCode(401);
            }
            return redirect()->to(base_url('login'))->with('error', 'Please log in to continue.');
        }

        $userRole = $session->get('role');
        $allowedRoles = (array) $arguments;

        // If specific roles required and user does not match
        if (!empty($allowedRoles) && !in_array($userRole, $allowedRoles, true)) {
            if ($request->isAJAX() || strpos($request->getHeaderLine('Accept'), 'application/json') !== false) {
                return service('response')->setJSON([
                    'success' => false,
                    'message' => 'Forbidden: You do not have permission to perform this action.'
                ])->setStatusCode(403);
            }

            return redirect()->to(base_url('/'))->with('error', 'Access denied. You do not have permission to view that module.');
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // Do nothing
    }
}
