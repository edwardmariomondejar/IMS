<?php

namespace App\Controllers;

use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class UserController extends BaseController
{
    protected UserModel $userModel;

    public function __construct()
    {
        $this->userModel = new UserModel();
    }

    public function apiList(): ResponseInterface
    {
        $users = $this->userModel->findAll();
        // Mask passwords
        foreach ($users as &$u) {
            unset($u['password']);
        }
        return $this->respondJson($users);
    }

    public function apiStore(): ResponseInterface
    {
        $data = $this->request->getJSON(true) ?? $this->request->getPost();
        $data['id'] = 'usr-' . bin2hex(random_bytes(4));
        $data['dateCreated'] = date('c');
        $data['status'] = $data['status'] ?? 'Active';

        if (empty($data['username']) || empty($data['role'])) {
            return $this->respondJson(['error' => 'Username and role are required'], 422);
        }

        $this->userModel->insert($data);
        unset($data['password']);
        return $this->respondJson($data, 201);
    }

    public function apiUpdate(string $id): ResponseInterface
    {
        $user = $this->userModel->find($id);
        if (! $user) {
            return $this->respondJson(['error' => 'User not found'], 404);
        }

        $payload = $this->request->getJSON(true) ?? [];
        if (empty($payload['password'])) {
            unset($payload['password']);
        }

        $this->userModel->update($id, $payload);
        $merged = array_merge($user, $payload);
        unset($merged['password']);
        return $this->respondJson($merged);
    }

    public function apiDelete(string $id): ResponseInterface
    {
        $this->userModel->delete($id);
        return $this->respondJson(['success' => true]);
    }
}
