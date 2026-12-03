<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateFeedbackTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'referralId' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'referenceNumber' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
            ],
            'ofwName' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
            ],
            'satisfactionRating' => [
                'type'       => 'INT',
                'constraint' => 2,
            ],
            'overallRating' => [
                'type'       => 'VARCHAR',
                'constraint' => 50,
            ],
            'whatTheyAppreciated' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'whatCanBeImproved' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'comments' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'suggestions' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'dateSubmitted' => [
                'type' => 'DATETIME',
            ],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('feedback', true);
    }

    public function down()
    {
        $this->forge->dropTable('feedback', true);
    }
}
