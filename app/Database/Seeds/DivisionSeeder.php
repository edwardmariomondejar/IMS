<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class DivisionSeeder extends Seeder
{
    public function run()
    {
        $divisions = [
            [
                'id'          => 'div-001',
                'name'        => 'Protection Division',
                'code'        => 'PROT',
                'description' => 'Handles legal assistance, conciliation, mediation, grievance settlement, repatriation cases, and protection of OFWs.',
                'focalPerson' => 'Atty. Mark Villafuerte',
                'email'       => 'protection.r12@dmw.gov.ph',
                'status'      => 'Active',
            ],
            [
                'id'          => 'div-002',
                'name'        => 'Processing Division',
                'code'        => 'PROC',
                'description' => 'Oversees direct-hire processing, OEC / OFW pass verification, agency accreditation, and travel facilitation.',
                'focalPerson' => 'Engr. Sarah Alcantara',
                'email'       => 'processing.r12@dmw.gov.ph',
                'status'      => 'Active',
            ],
            [
                'id'          => 'div-003',
                'name'        => 'Welfare and Reintegration Services Division',
                'code'        => 'WRS',
                'description' => 'Administers reintegration loans, SPIMS, BPBH, livelihood kits, psycho-social counselling, and distress relief.',
                'focalPerson' => 'Lourdes Mendoza, RSW',
                'email'       => 'welfare.r12@dmw.gov.ph',
                'status'      => 'Active',
            ],
        ];

        $this->db->table('divisions')->insertBatch($divisions);
    }
}
