<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class ProgramSeeder extends Seeder
{
    public function run()
    {
        $programs = [
            [
                'id'                  => 'prog-001',
                'name'                => 'Sa ‘Pinas, Ikaw ang Ma’am at Sir',
                'acronym'             => 'SPIMS',
                'shortDescription'    => 'An employment reintegration program providing licensed OFW teachers with permanent public school teaching items in DepEd.',
                'fullDescription'     => 'An employment reintegration program aimed at reversing the brain drain by providing licensed OFW teachers who passed the Licensure Examination for Teachers (LET) with permanent public school teaching items in the Department of Education (DepEd).',
                'description'         => 'An employment reintegration program aimed at reversing the brain drain by providing licensed OFW teachers who passed the Licensure Examination for Teachers (LET) with permanent public school teaching items in the Department of Education (DepEd).',
                'targetBeneficiaries' => 'Filipino domestic workers or other OFWs who are certified passers of the Licensure Examination for Teachers (LET) with accumulated teaching experience or refresher requirements.',
                'eligibility'         => 'Filipino domestic workers or other OFWs who are certified passers of the Licensure Examination for Teachers (LET) with accumulated teaching experience or refresher requirements.',
                'basicRequirementsText' => "• Valid Professional Regulation Commission (PRC) Teacher License ID\n• Proof of overseas employment (Passport with working visa / Contract)\n• Certificate of Eligibility / Board Rating from PRC\n• Updated Personal Data Sheet (PDS)",
                'requirements'        => json_encode(["Valid Professional Regulation Commission (PRC) Teacher License ID", "Proof of overseas employment (Passport with working visa / Contract)", "Certificate of Eligibility / Board Rating from PRC", "Updated Personal Data Sheet (PDS)"]),
                'servicesProvided'    => "• Permanent Teacher I position in nearest DepEd public school division\n• Php 20,000 instructional and IT materials starter kit\n• Free specialized online teaching pedagogical refresher course",
                'benefits'            => json_encode(["Permanent Teacher I position in nearest DepEd public school division", "Php 20,000 instructional and IT materials starter kit", "Free specialized online teaching pedagogical refresher course"]),
                'howToApply'          => 'Submit an application through the DMW/DepEd SPIMS portal or coordinate directly with your nearest OHDOS desk or DMW Region XII Welfare and Reintegration Division.',
                'contactInfo'         => 'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
                'contactDivision'     => 'Welfare and Reintegration',
                'keywords'            => json_encode(["teacher", "teachers", "let", "spims", "deped", "education", "school", "prc", "pedagogy", "reintegration"]),
                'status'              => 'Active',
                'lastUpdated'         => '2026-03-25',
            ],
            [
                'id'                  => 'prog-002',
                'name'                => 'Balik Pinay, Balik Hanapbuhay',
                'acronym'             => 'BPBH',
                'shortDescription'    => 'A livelihood assistance package for distressed or displaced female OFWs to establish self-employment ventures.',
                'fullDescription'     => 'A training and livelihood assistance package designed to provide immediate relief and long-term economic independence to returning distressed or displaced female OFWs through entrepreneurship starter kits.',
                'description'         => 'A training and livelihood assistance package designed to provide immediate relief and long-term economic independence to returning distressed or displaced female OFWs through entrepreneurship starter kits.',
                'targetBeneficiaries' => 'Returning distressed or displaced female overseas Filipino workers who were sheltered in Migrant Workers Resource Centers (MWRC) or affected by contract violations.',
                'eligibility'         => 'Returning distressed or displaced female overseas Filipino workers who were sheltered in Migrant Workers Resource Centers (MWRC) or affected by contract violations.',
                'basicRequirementsText' => "• Valid Government-issued identification\n• Passport showing travel return stamp\n• Proof of distressed OFW status (MWO Case report, Affidavit of Undertaking)\n• Certificate of completion of Entrepreneurship Development Training",
                'requirements'        => json_encode(["Valid Government-issued identification", "Passport showing travel return stamp", "Proof of distressed OFW status (MWO Case report, Affidavit of Undertaking)", "Certificate of completion of Entrepreneurship Development Training"]),
                'servicesProvided'    => "• Non-refundable livelihood starter kit package worth up to Php 20,000\n• Free skills and basic bookkeeping training in partnership with TESDA\n• Business mentoring and market linkage facilitation",
                'benefits'            => json_encode(["Non-refundable livelihood starter kit package worth up to Php 20,000", "Free skills and basic bookkeeping training in partnership with TESDA", "Business mentoring and market linkage facilitation"]),
                'howToApply'          => 'Visit the nearest provincial or municipal OHDOS desk to complete the livelihood intake assessment, or apply at the DMW Region XII Welfare Division office in Koronadal City.',
                'contactInfo'         => 'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
                'contactDivision'     => 'Welfare and Reintegration',
                'keywords'            => json_encode(["bpbh", "pinay", "hanapbuhay", "women", "livelihood", "distressed", "starter kit", "microenterprise", "reintegration"]),
                'status'              => 'Active',
                'lastUpdated'         => '2026-03-25',
            ]
        ];

        $this->db->table('programs')->insertBatch($programs);
    }
}
