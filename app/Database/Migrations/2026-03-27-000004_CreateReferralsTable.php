<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateReferralsTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'referenceNumber' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
                'unique'     => true,
            ],
            'ofwId' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'ofwName' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
            ],
            'ofwContact' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'ofwEmail' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
            ],
            'ofwMunicipalityCity' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
            ],
            'concernCategory' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
            ],
            'concern' => [
                'type' => 'TEXT',
            ],
            'dateSubmitted' => [
                'type' => 'DATETIME',
            ],
            'ohdosUserId' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'ohdosName' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
            ],
            'assignedDivision' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'assignedDmwPersonnelId' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
                'null'       => true,
            ],
            'assignedDmwPersonnelName' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
            ],
            'status' => [
                'type'       => 'VARCHAR',
                'constraint' => 50,
                'default'    => 'Submitted',
            ],
            'actionTaken' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'response' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'remarks' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'dateUpdated' => [
                'type' => 'DATETIME',
            ],
            'dateResolved' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'specialTrackingCode' => [
                'type'       => 'VARCHAR',
                'constraint' => 50,
            ],
            'isFeedbackEligible' => [
                'type'    => 'BOOLEAN',
                'default' => false,
            ],
            'feedbackToken' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
                'null'       => true,
            ],
            'documents' => [
                'type' => 'JSON',
                'null' => true,
            ],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey('specialTrackingCode');
        $this->forge->createTable('referrals', true);
    }

    public function down()
    {
        $this->forge->dropTable('referrals', true);
    }
}
