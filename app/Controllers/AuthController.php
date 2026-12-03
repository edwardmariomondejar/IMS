<?php

namespace App\Controllers;

use App\Models\UserModel;

class AuthController extends BaseController
{
    protected UserModel $userModel;

    public function __construct()
    {
        $this->userModel = new UserModel();
    }

    /**
     * Show login form
     */
    public function login(): string|\CodeIgniter\HTTP\RedirectResponse
    {
        if ($this->session->get('isLoggedIn')) {
            $role = $this->session->get('role');
            return match ($role) {
                'OHDOS' => redirect()->to(base_url('ohdos/dashboard')),
                'DMW Personnel' => redirect()->to(base_url('dmw/dashboard')),
                'Administrator' => redirect()->to(base_url('admin/dashboard')),
                default => redirect()->to(base_url('/')),
            };
        }

        return $this->render('auth/login', [
            'title' => 'Portal Login - DMW Region XII IMS'
        ]);
    }

    /**
     * Handle login authentication
     */
    public function attemptLogin(): \CodeIgniter\HTTP\RedirectResponse
    {
        $rules = [
            'username' => 'required',
            'password' => 'required',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $username = trim($this->request->getPost('username'));
        $password = $this->request->getPost('password');

        $user = $this->userModel->authenticate($username, $password);
        if (!$user) {
            return redirect()->back()->withInput()->with('error', 'Invalid username or password credentials.');
        }

        if ($user['status'] === 'Inactive') {
            return redirect()->back()->withInput()->with('error', 'Account is deactivated. Please contact the DMW Administrator.');
        }

        // Regenerate session ID upon authentication to prevent session fixation
        $this->session->regenerate(true);

        // Set session data
        $this->session->set([
            'isLoggedIn' => true,
            'userId'     => $user['id'],
            'username'   => $user['username'],
            'fullName'   => $user['fullName'],
            'email'      => $user['email'],
            'role'       => $user['role'],
            'division'   => $user['division'] ?? null,
        ]);

        return match ($user['role']) {
            'OHDOS' => redirect()->to(base_url('ohdos/dashboard'))->with('success', "Welcome back, {$user['fullName']}!"),
            'DMW Personnel' => redirect()->to(base_url('dmw/dashboard'))->with('success', "Welcome back, {$user['fullName']}!"),
            'Administrator' => redirect()->to(base_url('admin/dashboard'))->with('success', "Welcome back Administrator, {$user['fullName']}!"),
            default => redirect()->to(base_url('/')),
        };
    }

    /**
     * User logout
     */
    public function logout(): \CodeIgniter\HTTP\RedirectResponse
    {
        $this->session->destroy();
        return redirect()->to(base_url('login'))->with('success', 'You have been safely signed out.');
    }
}
