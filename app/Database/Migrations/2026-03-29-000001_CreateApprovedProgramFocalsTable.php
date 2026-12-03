<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateApprovedProgramFocalsTable extends Migration
{
    public function up()
    {
        if (!$this->db->tableExists('approved_program_focals')) {
            $this->forge->addField([
                'id' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 50,
                ],
                'program_id' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 50,
                ],
                'user_id' => [
                    'type'       => 'VARCHAR',
                    'constraint' => 50,
                ],
                'created_at' => [
                    'type' => 'DATETIME',
                    'null' => true,
                ],
                'updated_at' => [
                    'type' => 'DATETIME',
                    'null' => true,
                ],
            ]);

            $this->forge->addKey('id', true);
            $this->forge->addKey(['program_id', 'user_id']);
            $this->forge->addKey('program_id');
            $this->forge->addKey('user_id');
            $this->forge->createTable('approved_program_focals', true);
        }
    }

    public function down()
    {
        if ($this->db->tableExists('approved_program_focals')) {
            $this->forge->dropTable('approved_program_focals', true);
        }
    }
}
