<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class ImsSeeder extends Seeder
{
    public function run()
    {
        // 1. Operating Divisions
        $divisions = [
            [
                'id'          => 'div-001',
                'name'        => 'Protection',
                'code'        => 'PROT',
                'description' => 'Handles legal assistance, labor contract disputes, employer grievances, repatriation of distressed workers, and anti-illegal recruitment.',
                'focalPerson' => 'Maria Santos',
                'email'       => 'protection.r12@dmw.gov.ph',
                'status'      => 'Active',
            ],
            [
                'id'          => 'div-002',
                'name'        => 'Processing',
                'code'        => 'PROC',
                'description' => 'Responsible for OFW document verification, employment contracts endorsement, Overseas Employment Certificate (OEC) advisories, and agency licensing monitoring.',
                'focalPerson' => 'Roberto Gomez',
                'email'       => 'processing.r12@dmw.gov.ph',
                'status'      => 'Active',
            ],
            [
                'id'          => 'div-003',
                'name'        => 'Welfare and Reintegration',
                'code'        => 'WRS',
                'description' => 'Manages social welfare services, psycho-social counseling, livelihood starter packages, SPIMS teacher program, and family assistance.',
                'focalPerson' => 'Elena Tan',
                'email'       => 'welfare.r12@dmw.gov.ph',
                'status'      => 'Active',
            ],
        ];

        foreach ($divisions as $div) {
            $this->db->table('divisions')->ignore(true)->insert($div);
        }

        // 2. Approved DMW Programs
        $programs = [
            [
                'id'                    => 'prog-001',
                'name'                  => 'Sa ‘Pinas, Ikaw ang Ma’am at Sir',
                'acronym'               => 'SPIMS',
                'program_focal_id'      => 'usr-003',
                'shortDescription'      => 'An employment reintegration program providing licensed OFW teachers with permanent public school teaching items in DepEd.',
                'fullDescription'       => 'An employment reintegration program aimed at reversing the brain drain by providing licensed OFW teachers who passed the Licensure Examination for Teachers (LET) with permanent public school teaching items in the Department of Education (DepEd).',
                'description'           => 'An employment reintegration program aimed at reversing the brain drain by providing licensed OFW teachers who passed the Licensure Examination for Teachers (LET) with permanent public school teaching items in the Department of Education (DepEd).',
                'targetBeneficiaries'   => 'Filipino domestic workers or other OFWs who are certified passers of the Licensure Examination for Teachers (LET) with accumulated teaching experience or refresher requirements.',
                'eligibility'           => 'Filipino domestic workers or other OFWs who are certified passers of the Licensure Examination for Teachers (LET) with accumulated teaching experience or refresher requirements.',
                'basicRequirementsText' => "• Valid Professional Regulation Commission (PRC) Teacher License ID\n• Proof of overseas employment (Passport with working visa / Contract)\n• Certificate of Eligibility / Board Rating from PRC\n• Updated Personal Data Sheet (PDS)",
                'requirements'          => json_encode([
                    'Valid Professional Regulation Commission (PRC) Teacher License ID',
                    'Proof of overseas employment (Passport with working visa / Contract)',
                    'Certificate of Eligibility / Board Rating from PRC',
                    'Updated Personal Data Sheet (PDS)'
                ]),
                'servicesProvided'      => "• Permanent Teacher I position in nearest DepEd public school division\n• Php 20,000 instructional and IT materials starter kit\n• Free specialized online teaching pedagogical refresher course",
                'benefits'              => json_encode([
                    'Permanent Teacher I position in nearest DepEd public school division',
                    'Php 20,000 instructional and IT materials starter kit',
                    'Free specialized online teaching pedagogical refresher course'
                ]),
                'howToApply'            => 'Submit an application through the DMW/DepEd SPIMS portal or coordinate directly with your nearest OHDOS desk or DMW Region XII Welfare and Reintegration Division.',
                'contactInfo'           => 'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
                'contactDivision'       => 'Welfare and Reintegration',
                'keywords'              => json_encode(['teacher', 'spims', 'deped', 'let', 'prc', 'licensure', 'pedagogy', 'reintegration']),
                'status'                => 'Active',
                'lastUpdated'           => '2026-03-25',
            ],
            [
                'id'                    => 'prog-002',
                'name'                  => 'Balik Pinay, Balik Hanapbuhay',
                'acronym'               => 'BPBH',
                'program_focal_id'      => 'usr-003',
                'shortDescription'      => 'A livelihood intervention package tailored specifically for returning female OFWs, helping them establish sustainable home-based businesses.',
                'fullDescription'       => 'A livelihood intervention package tailored specifically for returning female OFWs, particularly domestic workers, who were displaced, distressed, or opted for voluntary return, helping them establish sustainable home-based businesses in Region XII.',
                'description'           => 'A livelihood intervention package tailored specifically for returning female OFWs, particularly domestic workers, who were displaced, distressed, or opted for voluntary return, helping them establish sustainable home-based businesses in Region XII.',
                'targetBeneficiaries'   => 'Returning women OFWs displaced or distressed from foreign employment who wish to establish local livelihood activities in Region XII.',
                'eligibility'           => 'Returning women OFWs displaced or distressed from foreign employment who wish to establish local livelihood activities in Region XII.',
                'basicRequirementsText' => "• DMW / OWWA OFW membership verification / record\n• Barangay Certificate of Indigency or proof of return/displacement\n• Valid government-issued identification card\n• Approved Simple Business Plan (form provided by DMW)",
                'requirements'          => json_encode([
                    'DMW / OWWA OFW membership verification / record',
                    'Barangay Certificate of Indigency or proof of return/displacement',
                    'Valid government-issued identification card',
                    'Approved Simple Business Plan (form provided by DMW)'
                ]),
                'servicesProvided'      => "• Livelihood assistance grant / starter business kit worth up to Php 20,000\n• Hands-on entrepreneurship and financial literacy training via TESDA/DTI\n• Mentorship and market linkage with local trade fairs",
                'benefits'              => json_encode([
                    'Livelihood assistance grant / starter business kit worth up to Php 20,000',
                    'Hands-on entrepreneurship and financial literacy training via TESDA/DTI',
                    'Mentorship and market linkage with local trade fairs'
                ]),
                'howToApply'            => 'Visit your local OHDOS desk or DMW Regional Office XII Welfare and Reintegration Division to complete the Simple Business Plan form and verify your OFW record.',
                'contactInfo'           => 'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
                'contactDivision'       => 'Welfare and Reintegration',
                'keywords'              => json_encode(['livelihood', 'woman', 'women', 'pinay', 'balik pinay', 'bpbh', 'starter kit', 'business', 'domestic worker', 'household']),
                'status'                => 'Active',
                'lastUpdated'           => '2026-03-25',
            ],
            [
                'id'                    => 'prog-003',
                'name'                  => 'AKSYON',
                'acronym'               => '—',
                'program_focal_id'      => 'usr-002',
                'shortDescription'      => 'The frontline 24/7 comprehensive emergency crisis assistance fund providing repatriation, medical transport, relief, and legal rescue.',
                'fullDescription'       => 'The frontline 24/7 comprehensive emergency crisis assistance fund and quick-response program of the DMW, providing emergency repatriation, medical transport, humanitarian relief, and legal rescue to distressed overseas Filipinos.',
                'description'           => 'The frontline 24/7 comprehensive emergency crisis assistance fund and quick-response program of the DMW, providing emergency repatriation, medical transport, humanitarian relief, and legal rescue to distressed overseas Filipinos.',
                'targetBeneficiaries'   => 'Active or inactive OFWs facing acute distress, human rights abuse, war/conflict displacement, severe medical conditions, or illegal recruitment abroad.',
                'eligibility'           => 'Active or inactive OFWs facing acute distress, human rights abuse, war/conflict displacement, severe medical conditions, or illegal recruitment abroad.',
                'basicRequirementsText' => "• OFW Passport or travel document details (or nearest relative report)\n• Incident summary or distress notification from OFW/relative\n• Proof of relationship (if filed by immediate family member in Region XII)",
                'requirements'          => json_encode([
                    'OFW Passport or travel document details (or nearest relative report)',
                    'Incident summary or distress notification from OFW/relative',
                    'Proof of relationship (if filed by immediate family member in Region XII)'
                ]),
                'servicesProvided'      => "• Emergency airfare repatriation and airport assistance in the Philippines\n• Immediate humanitarian and medical financial relief\n• Legal representation and interpreter services at destination country\n• Temporary emergency shelter and subsistence allowance",
                'benefits'              => json_encode([
                    'Emergency airfare repatriation and airport assistance in the Philippines',
                    'Immediate humanitarian and medical financial relief',
                    'Legal representation and interpreter services at destination country',
                    'Temporary emergency shelter and subsistence allowance'
                ]),
                'howToApply'            => 'Report immediately via the 24/7 DMW hotline 1348, your assigned local OHDOS desk, or contact the DMW Region XII Protection Division directly.',
                'contactInfo'           => 'Protection Division (protection.r12@dmw.gov.ph | Hotline: 1348)',
                'contactDivision'       => 'Protection',
                'keywords'              => json_encode(['emergency', 'aksyon', 'repatriation', 'distressed', 'medical', 'rescue', 'abuse', 'trafficking', 'lawyer', 'crisis', 'urgent']),
                'status'                => 'Active',
                'lastUpdated'           => '2026-03-25',
            ],
            [
                'id'                    => 'prog-004',
                'name'                  => 'Livelihood Development Assistance Program',
                'acronym'               => 'LDAP',
                'program_focal_id'      => 'usr-003',
                'shortDescription'      => 'A financial grant and capability-building initiative providing livelihood assistance to returning undocumented or distressed OFWs.',
                'fullDescription'       => 'A financial grant and capability-building initiative providing livelihood assistance to returning undocumented or distressed OFWs who are ineligible for regular OWWA loan windows.',
                'description'           => 'A financial grant and capability-building initiative providing livelihood assistance to returning undocumented or distressed OFWs who are ineligible for regular OWWA loan windows.',
                'targetBeneficiaries'   => 'Undocumented or irregular returning OFWs from Region XII who arrived back in the country and seek capital assistance to rebuild livelihoods.',
                'eligibility'           => 'Undocumented or irregular returning OFWs from Region XII who arrived back in the country and seek capital assistance to rebuild livelihoods.',
                'basicRequirementsText' => "• Valid government ID with Region XII address\n• Copy of passport showing arrival stamp or travel document\n• Certificate of Attendance in Enterprise Development Training",
                'requirements'          => json_encode([
                    'Valid government ID with Region XII address',
                    'Copy of passport showing arrival stamp or travel document',
                    'Certificate of Attendance in Enterprise Development Training'
                ]),
                'servicesProvided'      => "• Financial grant of up to Php 10,000 for enterprise capital\n• Basic enterprise development training\n• Referral to DOLE/DTI livelihood programs",
                'benefits'              => json_encode([
                    'Financial grant of up to Php 10,000 for enterprise capital',
                    'Basic enterprise development training',
                    'Referral to DOLE/DTI livelihood programs'
                ]),
                'howToApply'            => 'Apply in person at your nearest OHDOS desk or the DMW Region XII Welfare and Reintegration Division with proof of return and valid identification.',
                'contactInfo'           => 'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
                'contactDivision'       => 'Welfare and Reintegration',
                'keywords'              => json_encode(['ldap', 'livelihood', 'undocumented', 'grant', 'financial assistance', 'capital', 'small business', 'enterprise']),
                'status'                => 'Active',
                'lastUpdated'           => '2026-03-25',
            ],
        ];

        foreach ($programs as $prog) {
            $this->db->table('approved_programs')->ignore(true)->insert($prog);
        }

        // 3. User Accounts
        $users = [
            [
                'id'          => 'usr-001',
                'fullName'    => 'Datu Ali Pendatun',
                'username'    => 'admin',
                'email'       => 'admin@dmw.gov.ph',
                'password'    => password_hash('admin123', PASSWORD_DEFAULT),
                'role'        => 'Administrator',
                'division'    => null,
                'status'      => 'Active',
                'dateCreated' => '2026-01-10',
            ],
            [
                'id'          => 'usr-002',
                'fullName'    => 'Maria Santos',
                'username'    => 'protection_officer',
                'email'       => 'maria.santos@dmw.gov.ph',
                'password'    => password_hash('dmw123', PASSWORD_DEFAULT),
                'role'        => 'DMW Personnel',
                'division'    => 'Protection',
                'status'      => 'Active',
                'dateCreated' => '2026-01-12',
            ],
            [
                'id'          => 'usr-003',
                'fullName'    => 'Elena Tan',
                'username'    => 'welfare_officer',
                'email'       => 'elena.tan@dmw.gov.ph',
                'password'    => password_hash('dmw123', PASSWORD_DEFAULT),
                'role'        => 'DMW Personnel',
                'division'    => 'Welfare and Reintegration',
                'status'      => 'Active',
                'dateCreated' => '2026-01-15',
            ],
            [
                'id'          => 'usr-004',
                'fullName'    => 'Roberto Gomez',
                'username'    => 'processing_officer',
                'email'       => 'roberto.gomez@dmw.gov.ph',
                'password'    => password_hash('dmw123', PASSWORD_DEFAULT),
                'role'        => 'DMW Personnel',
                'division'    => 'Processing',
                'status'      => 'Active',
                'dateCreated' => '2026-01-15',
            ],
            [
                'id'          => 'usr-005',
                'fullName'    => 'Grace Morales (Koronadal OHDOS)',
                'username'    => 'ohdos_koronadal',
                'email'       => 'ohdos.koronadal@southcotabato.gov.ph',
                'password'    => password_hash('ohdos123', PASSWORD_DEFAULT),
                'role'        => 'OHDOS',
                'division'    => null,
                'status'      => 'Active',
                'dateCreated' => '2026-02-01',
            ],
        ];

        foreach ($users as $user) {
            $this->db->table('users')->ignore(true)->insert($user);
        }

        // 4. Regional Office Info
        $office = [
            'id'                 => 'office-12',
            'officeName'         => 'Department of Migrant Workers - Regional Office XII',
            'address'            => 'DMW Building, General Santos City, South Cotabato, Philippines',
            'contactNumber'      => '(083) 552-8246 / 0917-123-4567',
            'emailAddress'       => 'region12@dmw.gov.ph',
            'googleMapsUrl'      => 'https://maps.google.com/?q=DMW+Region+XII+General+Santos+City',
            'googleMapsEmbedUrl' => '',
        ];
        $this->db->table('regional_office_info')->ignore(true)->insert($office);
    }
}
