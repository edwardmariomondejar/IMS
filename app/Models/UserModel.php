<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table = 'users';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'fullName',
        'username',
        'email',
        'password',
        'role',
        'division',
        'status',
        'dateCreated',
        'created_at',
        'updated_at',
    ];

    protected $validationRules = [
        'fullName' => 'required|min_length[3]|max_length[100]',
        'username' => 'required|min_length[3]|max_length[50]',
        'email'    => 'required|valid_email',
        'role'     => 'required|in_list[OHDOS,DMW Personnel,Administrator]',
        'status'   => 'permit_empty|in_list[Active,Inactive]',
    ];

    /**
     * Authenticate a user by username and password
     */
    public function authenticate(string $username, string $password): ?array
    {
        $user = $this->where('username', $username)->first();
        if (!$user) {
            return null;
        }

        if ($user['status'] === 'Inactive') {
            return null;
        }

        // Check password (supports both password_hash and legacy demo plain text match)
        $passwordMatches = false;
        if (password_verify($password, $user['password'])) {
            $passwordMatches = true;
        } elseif ($user['password'] === $password) {
            $passwordMatches = true;
        }

        if ($passwordMatches) {
            // Strip password before returning
            unset($user['password']);
            return $user;
        }

        return null;
    }

    /**
     * Get active personnel in a specific division
     */
    public function getPersonnelByDivision(string $division): array
    {
        return $this->where('role', 'DMW Personnel')
                    ->where('division', $division)
                    ->where('status', 'Active')
                    ->findAll();
    }
}
