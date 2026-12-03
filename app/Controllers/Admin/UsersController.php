<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\UserModel;
use App\Models\DivisionModel;

class UsersController extends BaseController
{
    protected UserModel $userModel;
    protected DivisionModel $divisionModel;

    public function __construct()
    {
        $this->userModel = new UserModel();
        $this->divisionModel = new DivisionModel();
    }

    public function index(): string
    {
        $users = $this->userModel->orderBy('fullName', 'ASC')->findAll();
        $divisions = $this->divisionModel->getActiveDivisions();

        return $this->render('admin/users/index', [
            'title'     => 'User Accounts & Roles - Admin',
            'users'     => $users,
            'divisions' => $divisions,
        ], 'layouts/admin');
    }

    public function create(): \CodeIgniter\HTTP\RedirectResponse
    {
        $rules = [
            'fullName' => 'required|min_length[3]|max_length[100]',
            'username' => 'required|min_length[3]|is_unique[users.username]',
            'email'    => 'required|valid_email',
            'password' => 'required|min_length[4]',
            'role'     => 'required|in_list[OHDOS,DMW Personnel,Administrator]',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $id = 'usr-' . uniqid();
        $rawPassword = (string)$this->request->getPost('password');

        $this->userModel->insert([
            'id'          => $id,
            'fullName'    => trim((string)$this->request->getPost('fullName')),
            'username'    => trim((string)$this->request->getPost('username')),
            'email'       => trim((string)$this->request->getPost('email')),
            'password'    => password_hash($rawPassword, PASSWORD_DEFAULT),
            'role'        => $this->request->getPost('role'),
            'division'    => $this->request->getPost('division') ?: null,
            'status'      => 'Active',
            'dateCreated' => date('Y-m-d'),
        ]);

        return redirect()->to(base_url('admin/users'))->with('success', 'User account created successfully.');
    }

    public function update(string $id): \CodeIgniter\HTTP\RedirectResponse
    {
        $user = $this->userModel->find($id);
        if (!$user) {
            return redirect()->to(base_url('admin/users'))->with('error', 'User not found.');
        }

        $rules = [
            'fullName' => 'required|min_length[3]|max_length[100]',
            'email'    => 'required|valid_email',
            'role'     => 'required|in_list[OHDOS,DMW Personnel,Administrator]',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $updates = [
            'fullName' => trim((string)$this->request->getPost('fullName')),
            'email'    => trim((string)$this->request->getPost('email')),
            'role'     => $this->request->getPost('role'),
            'division' => $this->request->getPost('division') ?: null,
        ];

        $newPassword = $this->request->getPost('password');
        if (!empty($newPassword)) {
            $updates['password'] = password_hash($newPassword, PASSWORD_DEFAULT);
        }

        $this->userModel->update($id, $updates);

        return redirect()->to(base_url('admin/users'))->with('success', 'User information updated successfully.');
    }

    public function toggleStatus(string $id): \CodeIgniter\HTTP\RedirectResponse
    {
        $user = $this->userModel->find($id);
        if (!$user) {
            return redirect()->to(base_url('admin/users'))->with('error', 'User not found.');
        }

        $newStatus = ($user['status'] === 'Active') ? 'Inactive' : 'Active';
        $this->userModel->update($id, ['status' => $newStatus]);

        return redirect()->to(base_url('admin/users'))->with('success', "User status toggled to {$newStatus}.");
    }

    public function apiList(): \CodeIgniter\HTTP\ResponseInterface
    {
        $users = $this->userModel->findAll();
        // Remove password hashes
        foreach ($users as &$u) {
            unset($u['password']);
        }
        return $this->response->setJSON($users);
    }
}
