<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateImsTables extends Migration
{
    public function up()
    {
        // 1. Users
        $this->forge->addField([
            'id'          => ['type' => 'VARCHAR', 'constraint' => 50],
            'fullName'    => ['type' => 'VARCHAR', 'constraint' => 150],
            'username'    => ['type' => 'VARCHAR', 'constraint' => 50, 'unique' => true],
            'email'       => ['type' => 'VARCHAR', 'constraint' => 150],
            'password'    => ['type' => 'VARCHAR', 'constraint' => 255],
            'role'        => ['type' => 'ENUM', 'constraint' => ['OHDOS', 'DMW Personnel', 'Administrator']],
            'division'    => ['type' => 'VARCHAR', 'constraint' => 100, 'null' => true],
            'status'      => ['type' => 'ENUM', 'constraint' => ['Active', 'Inactive'], 'default' => 'Active'],
            'dateCreated' => ['type' => 'DATE', 'null' => true],
            'created_at'  => ['type' => 'DATETIME', 'null' => true],
            'updated_at'  => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('users', true);

        // 2. Divisions
        $this->forge->addField([
            'id'          => ['type' => 'VARCHAR', 'constraint' => 50],
            'name'        => ['type' => 'VARCHAR', 'constraint' => 100],
            'code'        => ['type' => 'VARCHAR', 'constraint' => 20, 'null' => true],
            'description' => ['type' => 'TEXT'],
            'focalPerson' => ['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'email'       => ['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'status'      => ['type' => 'ENUM', 'constraint' => ['Active', 'Inactive'], 'default' => 'Active'],
            'created_at'  => ['type' => 'DATETIME', 'null' => true],
            'updated_at'  => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('divisions', true);

        // 3. Approved DMW Programs
        $this->forge->addField([
            'id'                    => ['type' => 'VARCHAR', 'constraint' => 50],
            'name'                  => ['type' => 'VARCHAR', 'constraint' => 200],
            'acronym'               => ['type' => 'VARCHAR', 'constraint' => 50, 'default' => '—'],
            'program_focal_id'      => ['type' => 'VARCHAR', 'constraint' => 50, 'null' => true],
            'shortDescription'      => ['type' => 'TEXT', 'null' => true],
            'fullDescription'       => ['type' => 'LONGTEXT', 'null' => true],
            'description'           => ['type' => 'LONGTEXT', 'null' => true],
            'targetBeneficiaries'   => ['type' => 'TEXT', 'null' => true],
            'eligibility'           => ['type' => 'TEXT', 'null' => true],
            'basicRequirementsText' => ['type' => 'LONGTEXT', 'null' => true],
            'requirements'          => ['type' => 'JSON', 'null' => true],
            'servicesProvided'      => ['type' => 'LONGTEXT', 'null' => true],
            'benefits'              => ['type' => 'JSON', 'null' => true],
            'howToApply'            => ['type' => 'TEXT', 'null' => true],
            'contactInfo'           => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
            'contactDivision'       => ['type' => 'VARCHAR', 'constraint' => 100, 'null' => true],
            'keywords'              => ['type' => 'JSON', 'null' => true],
            'status'                => ['type' => 'ENUM', 'constraint' => ['Active', 'Inactive'], 'default' => 'Active'],
            'lastUpdated'           => ['type' => 'DATE', 'null' => true],
            'created_at'            => ['type' => 'DATETIME', 'null' => true],
            'updated_at'            => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('approved_programs', true);

        // 4. OFWs
        $this->forge->addField([
            'id'                  => ['type' => 'VARCHAR', 'constraint' => 50],
            'ofwId'               => ['type' => 'VARCHAR', 'constraint' => 50, 'unique' => true],
            'name'                => ['type' => 'VARCHAR', 'constraint' => 150],
            'contactNumber'       => ['type' => 'VARCHAR', 'constraint' => 50],
            'email'               => ['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'municipalityCity'    => ['type' => 'VARCHAR', 'constraint' => 100],
            'passportNumber'      => ['type' => 'VARCHAR', 'constraint' => 50, 'null' => true],
            'countryOfEmployment' => ['type' => 'VARCHAR', 'constraint' => 100, 'null' => true],
            'dateRegistered'      => ['type' => 'DATE', 'null' => true],
            'created_at'          => ['type' => 'DATETIME', 'null' => true],
            'updated_at'          => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('ofws', true);

        // 5. Referrals
        $this->forge->addField([
            'id'                     => ['type' => 'VARCHAR', 'constraint' => 50],
            'referenceNumber'        => ['type' => 'VARCHAR', 'constraint' => 50, 'unique' => true],
            'ofwId'                  => ['type' => 'VARCHAR', 'constraint' => 50],
            'ofwName'                => ['type' => 'VARCHAR', 'constraint' => 150],
            'ofwContact'             => ['type' => 'VARCHAR', 'constraint' => 50],
            'ofwEmail'               => ['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'ofwMunicipalityCity'    => ['type' => 'VARCHAR', 'constraint' => 100],
            'concernCategory'        => ['type' => 'VARCHAR', 'constraint' => 100],
            'concern'                => ['type' => 'TEXT'],
            'dateSubmitted'          => ['type' => 'DATETIME'],
            'ohdosUserId'            => ['type' => 'VARCHAR', 'constraint' => 50],
            'ohdosName'              => ['type' => 'VARCHAR', 'constraint' => 150],
            'assignedDivision'       => ['type' => 'VARCHAR', 'constraint' => 100],
            'assignedDmwPersonnelId' => ['type' => 'VARCHAR', 'constraint' => 50, 'null' => true],
            'assignedDmwPersonnelName'=>['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'status'                 => ['type' => 'VARCHAR', 'constraint' => 50, 'default' => 'Submitted'],
            'actionTaken'            => ['type' => 'TEXT', 'null' => true],
            'response'               => ['type' => 'TEXT', 'null' => true],
            'remarks'                => ['type' => 'TEXT', 'null' => true],
            'dateUpdated'            => ['type' => 'DATETIME'],
            'dateResolved'           => ['type' => 'DATETIME', 'null' => true],
            'documents'              => ['type' => 'JSON', 'null' => true],
            'specialTrackingCode'    => ['type' => 'VARCHAR', 'constraint' => 20],
            'isFeedbackEligible'     => ['type' => 'BOOLEAN', 'default' => false],
            'feedbackToken'          => ['type' => 'VARCHAR', 'constraint' => 64, 'null' => true],
            'created_at'             => ['type' => 'DATETIME', 'null' => true],
            'updated_at'             => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey('referenceNumber');
        $this->forge->addKey('specialTrackingCode');
        $this->forge->createTable('referrals', true);

        // 6. Feedbacks
        $this->forge->addField([
            'id'                  => ['type' => 'VARCHAR', 'constraint' => 50],
            'referralId'          => ['type' => 'VARCHAR', 'constraint' => 50, 'null' => true],
            'referenceNumber'     => ['type' => 'VARCHAR', 'constraint' => 50],
            'ofwName'             => ['type' => 'VARCHAR', 'constraint' => 150],
            'satisfactionRating'  => ['type' => 'INT', 'constraint' => 2],
            'overallRating'       => ['type' => 'VARCHAR', 'constraint' => 50],
            'whatTheyAppreciated' => ['type' => 'TEXT', 'null' => true],
            'whatCanBeImproved'   => ['type' => 'TEXT', 'null' => true],
            'comments'            => ['type' => 'TEXT', 'null' => true],
            'suggestions'         => ['type' => 'TEXT', 'null' => true],
            'dateSubmitted'       => ['type' => 'DATETIME'],
            'created_at'          => ['type' => 'DATETIME', 'null' => true],
            'updated_at'          => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('feedbacks', true);

        // 7. OHDOS Locations
        $this->forge->addField([
            'id'               => ['type' => 'VARCHAR', 'constraint' => 50],
            'province'         => ['type' => 'VARCHAR', 'constraint' => 100],
            'municipalityCity' => ['type' => 'VARCHAR', 'constraint' => 100],
            'locationName'     => ['type' => 'VARCHAR', 'constraint' => 150],
            'officeHall'       => ['type' => 'VARCHAR', 'constraint' => 50],
            'deskOfficer'      => ['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'operatingHours'   => ['type' => 'VARCHAR', 'constraint' => 100, 'null' => true],
            'address'          => ['type' => 'TEXT', 'null' => true],
            'contactNumber'    => ['type' => 'VARCHAR', 'constraint' => 50, 'null' => true],
            'officialEmail'    => ['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'notes'            => ['type' => 'TEXT', 'null' => true],
            'status'           => ['type' => 'ENUM', 'constraint' => ['Active', 'Inactive'], 'default' => 'Active'],
            'created_at'       => ['type' => 'DATETIME', 'null' => true],
            'updated_at'       => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('ohdos_locations', true);

        // 8. Regional Office Info
        $this->forge->addField([
            'id'                 => ['type' => 'VARCHAR', 'constraint' => 50],
            'officeName'         => ['type' => 'VARCHAR', 'constraint' => 200],
            'address'            => ['type' => 'TEXT'],
            'contactNumber'      => ['type' => 'VARCHAR', 'constraint' => 100],
            'emailAddress'       => ['type' => 'VARCHAR', 'constraint' => 150],
            'googleMapsUrl'      => ['type' => 'TEXT', 'null' => true],
            'googleMapsEmbedUrl' => ['type' => 'TEXT', 'null' => true],
            'created_at'         => ['type' => 'DATETIME', 'null' => true],
            'updated_at'         => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('regional_office_info', true);
    }

    public function down()
    {
        $this->forge->dropTable('regional_office_info', true);
        $this->forge->dropTable('ohdos_locations', true);
        $this->forge->dropTable('feedbacks', true);
        $this->forge->dropTable('referrals', true);
        $this->forge->dropTable('ofws', true);
        $this->forge->dropTable('approved_programs', true);
        $this->forge->dropTable('divisions', true);
        $this->forge->dropTable('users', true);
    }
}
