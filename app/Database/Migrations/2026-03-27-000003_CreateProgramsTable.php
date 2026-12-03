<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateProgramsTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'name' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
            ],
            'acronym' => [
                'type'       => 'VARCHAR',
                'constraint' => 50,
                'null'       => true,
            ],
            'shortDescription' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'fullDescription' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'description' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'targetBeneficiaries' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'eligibility' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'basicRequirementsText' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'requirements' => [
                'type' => 'JSON',
                'null' => true,
            ],
            'servicesProvided' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'benefits' => [
                'type' => 'JSON',
                'null' => true,
            ],
            'howToApply' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'contactInfo' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'contactDivision' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'keywords' => [
                'type' => 'JSON',
                'null' => true,
            ],
            'status' => [
                'type'       => 'ENUM',
                'constraint' => ['Active', 'Inactive'],
                'default'    => 'Active',
            ],
            'lastUpdated' => [
                'type' => 'DATE',
                'null' => true,
            ],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('programs', true);
    }

    public function down()
    {
        $this->forge->dropTable('programs', true);
    }
}
