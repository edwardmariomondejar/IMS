<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddProgramFocalToApprovedPrograms extends Migration
{
    public function up()
    {
        $fields = [
            'program_focal_id' => [
                'type'       => 'VARCHAR',
                'constraint' => 50,
                'null'       => true,
                'after'      => 'acronym',
            ],
        ];

        // Add column if not already present
        if (!$this->db->fieldExists('program_focal_id', 'approved_programs')) {
            $this->forge->addColumn('approved_programs', $fields);
        }
    }

    public function down()
    {
        if ($this->db->fieldExists('program_focal_id', 'approved_programs')) {
            $this->forge->dropColumn('approved_programs', 'program_focal_id');
        }
    }
}
