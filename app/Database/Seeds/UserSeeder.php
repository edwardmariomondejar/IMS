<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run()
    {
        $users = [
            [
                'id'          => 'usr-001',
                'fullName'    => 'Juan Dela Cruz',
                'username'    => 'ohdos01',
                'email'       => 'ohdos01@dmw.gov.ph',
                'password'    => 'OHDOS123',
                'role'        => 'OHDOS',
                'status'      => 'Active',
                'dateCreated' => '2026-01-15 08:00:00',
            ],
            [
                'id'          => 'usr-002',
                'fullName'    => 'Maria Santos',
                'username'    => 'dmw_prot01',
                'email'       => 'maria.santos@dmw.gov.ph',
                'password'    => 'DMW123',
                'role'        => 'DMW Personnel',
                'division'    => 'Protection',
                'status'      => 'Active',
                'dateCreated' => '2026-01-10 09:30:00',
            ],
            [
                'id'          => 'usr-003',
                'fullName'    => 'Director Roberto Ramos',
                'username'    => 'admin01',
                'email'       => 'admin@dmw.gov.ph',
                'password'    => 'ADMIN123',
                'role'        => 'Administrator',
                'status'      => 'Active',
                'dateCreated' => '2026-01-01 08:00:00',
            ],
        ];

        $this->db->table('users')->insertBatch($users);
    }
}
