<?php

namespace App\Services;

use App\Models\ApprovedProgramModel;
use App\Models\UserModel;

/**
 * Ask MAYA Virtual Guide Service
 * Strictly grounded on Approved DMW Program Information.
 * Cannot invent requirements, benefits, eligibility, or make official decisions.
 */
class ChatbotService
{
    protected ApprovedProgramModel $programModel;
    protected UserModel $userModel;

    public function __construct()
    {
        $this->programModel = new ApprovedProgramModel();
        $this->userModel = new UserModel();
    }

    /**
     * Process query and generate answer strictly from approved DMW programs
     */
    public function answerQuery(string $query): array
    {
        $q = strtolower(trim($query));
        $activePrograms = $this->programModel->getActivePrograms();

        // 1. General Greetings
        if (in_array($q, ['hi', 'hello', 'kumusta', 'magandang araw', 'good day', 'good morning', 'good afternoon', 'hey'], true)) {
            return [
                'answer' => "Mabuhay! I am **MAYA**, your virtual guide for the Department of Migrant Workers (DMW) Region XII.\n\nI can assist you with official information regarding our approved programs, such as:\n• **SPIMS** (Sa ‘Pinas, Ikaw ang Ma’am at Sir)\n• **BPBH** (Balik Pinay, Balik Hanapbuhay)\n• **AKSYON** (Emergency crisis assistance & repatriation)\n• **LDAP** (Livelihood Development Assistance)\n\nHow can I help you or your OFW family today?",
                'matchedPrograms' => [],
                'suggestions' => [
                    'What livelihood programs are available?',
                    'Tell me about SPIMS for teachers',
                    'How do I track my existing referral?',
                    'Where can I find an OHDOS help desk?'
                ]
            ];
        }

        // 2. Track or Status inquiry
        if (strpos($q, 'track') !== false || strpos($q, 'status') !== false || strpos($q, 'check my referral') !== false) {
            return [
                'answer' => "To check the current status of your inquiry or referral, please click on the **Track My Concern** tab in the navigation menu.\n\nYou will need:\n1. Your **Reference Number** (e.g. `DMW12-2026-000001`)\n2. Your **Special Tracking Code** (provided during your desk consultation)\n\n*Note: If you have lost your code, please coordinate directly with your nearest LGU OHDOS desk officer.*",
                'matchedPrograms' => [],
                'suggestions' => ['Track my concern now', 'Where is my nearest OHDOS desk?', 'What is BPBH?']
            ];
        }

        // 3. OHDOS help desk inquiry
        if (strpos($q, 'ohdos') !== false || strpos($q, 'location') !== false || strpos($q, 'desk') !== false || strpos($q, 'office') !== false || strpos($q, 'where') !== false) {
            return [
                'answer' => "The **OFW Help Desk in One-Stop Shops (OHDOS)** are established in Provincial Capitols, City Halls, and Municipal Halls across Region XII (South Cotabato, Cotabato Province, Sultan Kudarat, Sarangani, and General Santos City).\n\nYou may visit the **Find OHDOS** directory on this portal to locate the official desk officer and address nearest to your residence.",
                'matchedPrograms' => [],
                'suggestions' => ['View OHDOS Directory', 'What programs are offered?', 'How to avail livelihood grant?']
            ];
        }

        // 4. Program search using single source of truth
        $matched = $this->programModel->searchApprovedPrograms($q);

        // Check if query is asking for all programs or overview
        if (strpos($q, 'program') !== false || strpos($q, 'service') !== false || strpos($q, 'available') !== false || strpos($q, 'offer') !== false || empty($matched)) {
            if (!empty($matched) && count($matched) <= 2) {
                // Focus on the specific matched program
                $prog = $matched[0];
                return $this->formatProgramDetails($prog);
            }

            // General list of active programs
            $lines = [];
            foreach ($activePrograms as $i => $prog) {
                $acronymText = (!empty($prog['acronym']) && $prog['acronym'] !== '—') ? " ({$prog['acronym']})" : '';
                $desc = $prog['shortDescription'] ?? $prog['description'] ?? '';
                $lines[] = ($i + 1) . ". **{$prog['name']}{$acronymText}**\n   {$desc}";
            }

            $answer = "Here are the approved DMW Region XII programs available for OFWs and their families:\n\n" . implode("\n\n", $lines) . 
                "\n\nYou may ask specific questions about any of these programs, such as:\n" .
                "• *\"What is Balik Pinay, Balik Hanapbuhay?\"*\n" .
                "• *\"Tell me about SPIMS for LET teachers\"*\n" .
                "• *\"How to apply for LDAP?\"*\n\n" .
                "*Official Notice: Ask MAYA provides informational guidance only based on approved DMW records. It cannot invent requirements or benefits, modify program information, create official referrals, or make approval decisions.*";

            return [
                'answer' => $answer,
                'matchedPrograms' => $activePrograms,
                'suggestions' => ['Tell me about SPIMS', 'What is BPBH?', 'Emergency AKSYON assistance', 'How to apply for LDAP?']
            ];
        }

        // Format specific matched program
        $primary = $matched[0];
        return $this->formatProgramDetails($primary, $matched);
    }

    /**
     * Build standard response adhering to DMW approved records
     */
    protected function formatProgramDetails(array $prog, array $allMatches = []): array
    {
        $acronymText = (!empty($prog['acronym']) && $prog['acronym'] !== '—') ? " ({$prog['acronym']})" : '';
        $desc = $prog['fullDescription'] ?? $prog['description'] ?? '';
        $target = $prog['targetBeneficiaries'] ?? $prog['eligibility'] ?? 'OFWs and qualified dependents in Region XII';
        $services = $prog['servicesProvided'] ?? (is_array($prog['benefits'] ?? null) ? implode("\n• ", $prog['benefits']) : ($prog['benefits'] ?? 'Assistance provided per DMW guidelines.'));
        if (is_array($services)) {
            $services = implode("\n• ", $services);
        }
        $reqs = $prog['basicRequirementsText'] ?? (is_array($prog['requirements'] ?? null) ? implode("\n• ", $prog['requirements']) : ($prog['requirements'] ?? 'Standard identification and OFW proof.'));
        if (is_array($reqs)) {
            $reqs = implode("\n• ", $reqs);
        }
        $apply = $prog['howToApply'] ?? 'Coordinate with your assigned OHDOS desk officer or DMW Regional Office XII.';
        $contact = $prog['contactInfo'] ?? 'DMW Regional Office XII Welfare and Reintegration Division.';

        // Program Focal Information (Section 7)
        $focalText = '';
        $focalId = $prog['program_focal_id'] ?? null;
        if ($focalId) {
            $focal = $this->userModel->find($focalId);
            if ($focal && ($focal['status'] ?? '') === 'Active') {
                $div = $focal['division'] ?? $prog['contactDivision'] ?? 'DMW Region XII';
                $email = $focal['email'] ?? $prog['contactInfo'] ?? 'dmw.r12@dmw.gov.ph';
                $focalText = "**Program Focal:** {$focal['fullName']} ({$div} Division)\n**Official Contact:** {$email}";
            } else {
                $focalText = "**Program Focal:** This program currently has no assigned focal. Please coordinate with the DMW office for assistance.";
            }
        } else {
            $focalText = "**Program Focal:** This program currently has no assigned focal. Please coordinate with the DMW office for assistance.";
        }

        $answer = "Based on approved DMW Region XII records:\n\n" .
            "**{$prog['name']}{$acronymText}**\n\n" .
            "{$desc}\n\n" .
            "**Who May Avail / Target Beneficiaries:**\n{$target}\n\n" .
            "**Services / Assistance Provided:**\n" . (strpos($services, '•') === 0 ? $services : "• {$services}") . "\n\n" .
            "**Basic Requirements:**\n" . (strpos($reqs, '•') === 0 ? $reqs : "• {$reqs}") . "\n\n" .
            "**How to Apply / Avail:**\n{$apply}\n\n" .
            "**Contact / Referral Information:**\n{$contact}\n\n" .
            "{$focalText}\n\n" .
            "*Official Notice: Ask MAYA provides informational guidance only based on approved DMW records. It cannot invent requirements or benefits, modify program information, create official referrals, or make approval decisions. In-person case inquiries and referrals must be handled by your assigned OHDOS.*";

        return [
            'answer' => $answer,
            'matchedPrograms' => $allMatches ?: [$prog],
            'suggestions' => [
                'Where is the OHDOS in my area?',
                'What other programs are available?',
                'How do I check my referral status?'
            ]
        ];
    }
}
