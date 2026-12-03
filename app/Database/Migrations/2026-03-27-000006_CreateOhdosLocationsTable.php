<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateOhdosLocationsTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'province' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'municipalityCity' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'locationName' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
            ],
            'officeHall' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'deskOfficer' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
            ],
            'operatingHours' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
                'null'       => true,
            ],
            'address' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'contactNumber' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
                'null'       => true,
            ],
            'officialEmail' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
            ],
            'notes' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'status' => [
                'type'       => 'ENUM',
                'constraint' => ['Active', 'Inactive'],
                'default'    => 'Active',
            ],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('ohdos_locations', true);
    }

    public function down()
    {
        $this->forge->dropTable('ohdos_locations', true);
    }
}
