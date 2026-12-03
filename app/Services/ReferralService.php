<?php

namespace App\Services;

use App\Models\ReferralModel;
use App\Models\OFWModel;
use App\Models\DivisionModel;
use App\Models\ApprovedProgramModel;
use App\Models\UserModel;

class ReferralService
{
    protected ReferralModel $referralModel;
    protected OFWModel $ofwModel;
    protected DivisionModel $divisionModel;
    protected ApprovedProgramModel $programModel;
    protected UserModel $userModel;

    public function __construct()
    {
        $this->referralModel = new ReferralModel();
        $this->ofwModel = new OFWModel();
        $this->divisionModel = new DivisionModel();
        $this->programModel = new ApprovedProgramModel();
        $this->userModel = new UserModel();
    }

    /**
     * Create an official referral initiated by an OHDOS Desk Officer
     */
    public function createReferral(array $input, array $currentUser): array
    {
        // 1. Ensure or register OFW record
        $ofw = $this->ofwModel->findOrCreateByNameAndContact([
            'name'                => $input['ofwName'],
            'contactNumber'       => $input['ofwContact'],
            'email'               => $input['ofwEmail'] ?? '',
            'municipalityCity'    => $input['ofwMunicipalityCity'] ?? '',
            'passportNumber'      => $input['passportNumber'] ?? '',
            'countryOfEmployment' => $input['countryOfEmployment'] ?? '',
        ]);

        // 2. Identify associated Approved Program & Focal based on Concern Category
        $programs = $this->programModel->getActivePrograms();
        $categoryMap = [
            'repatriation assistance'             => ['prog-005', 'prog-003'],
            'repatriation & medical distress'     => ['prog-005', 'prog-003'],
            'livelihood & reintegration assistance' => ['prog-004', 'prog-002', 'prog-001'],
            'livelihood & reintegration'          => ['prog-004', 'prog-002', 'prog-001'],
            'reintegration programs'              => ['prog-004', 'prog-002', 'prog-001'],
            'welfare / reintegration'             => ['prog-004', 'prog-002', 'prog-001'],
            'contract violation & unpaid wages'   => ['prog-008'],
            'labor dispute & employer breach'     => ['prog-008'],
            'physical/mental distress & welfare'  => ['prog-006'],
            'social welfare & family counseling'  => ['prog-006'],
            'illegal recruitment & legal assistance' => ['prog-007'],
            'illegal recruitment & legal aid'     => ['prog-007'],
            'document verification & oec advisory'=> ['prog-010', 'prog-011', 'prog-009'],
            'contract verification & oec'         => ['prog-010', 'prog-011', 'prog-009'],
        ];

        $focalModel = new \App\Models\ProgramFocalModel();
        $isOhdos = (($currentUser['role'] ?? '') === 'OHDOS');

        $matchedProgram = null;
        $candidatePrograms = [];

        if (!empty($input['programId'])) {
            $foundProg = $this->programModel->find($input['programId']);
            if ($foundProg && ($foundProg['status'] ?? 'Active') !== 'Inactive') {
                $candidatePrograms[] = $foundProg;
            }
        } elseif (!empty($input['concernCategory'])) {
            $normCat = strtolower(trim((string) $input['concernCategory']));
            foreach ($programs as $prog) {
                $pName = strtolower(trim($prog['name'] ?? ''));
                $pAcronym = strtolower(trim($prog['acronym'] ?? ''));
                $combined = ($pAcronym && $pAcronym !== '—') ? "{$pName} ({$pAcronym})" : $pName;
                if (strtolower($prog['id']) === $normCat || $pName === $normCat || ($pAcronym && $pAcronym !== '—' && $pAcronym === $normCat) || $combined === $normCat) {
                    $candidatePrograms[] = $prog;
                    break;
                }
            }
            if (empty($candidatePrograms) && isset($categoryMap[$normCat])) {
                foreach ($categoryMap[$normCat] as $pid) {
                    foreach ($programs as $prog) {
                        if ($prog['id'] === $pid) {
                            $candidatePrograms[] = $prog;
                            break;
                        }
                    }
                }
            }
            if (empty($candidatePrograms)) {
                foreach ($programs as $prog) {
                    $pName = strtolower($prog['name'] ?? '');
                    if ($pName !== '' && (strpos($normCat, $pName) !== false || strpos($pName, $normCat) !== false)) {
                        $candidatePrograms[] = $prog;
                    }
                }
            }
        }

        $activeFocals = [];
        foreach ($candidatePrograms as $cand) {
            $focals = $focalModel->getFocalsByProgram($cand['id']);
            if (!empty($focals)) {
                $matchedProgram = $cand;
                $activeFocals = $focals;
                break;
            }
        }
        if (!$matchedProgram && !empty($candidatePrograms)) {
            $matchedProgram = $candidatePrograms[0];
        }

        if ($isOhdos) {
            if (!$matchedProgram || empty($activeFocals)) {
                $catLabel = $input['concernCategory'] ?? 'Selected Category';
                throw new \RuntimeException("No Program Focal is configured for the selected Concern Category (\"{$catLabel}\"). Please coordinate with the Administrator to assign an active Program Focal before submitting this referral.");
            }
            $bestFocal = $activeFocals[0];
            $assignedPersonnelId = $bestFocal['user_id'];
            $assignedPersonnelName = $bestFocal['fullName'];
            $assignedDivision = $matchedProgram['contactDivision'] ?? $bestFocal['division'] ?? 'Protection';
        } else {
            $assignedDivision = $input['assignedDivision'] ?? ($matchedProgram['contactDivision'] ?? 'Protection');
            $assignedPersonnelId = $input['assignedDmwPersonnelId'] ?? null;
            $assignedPersonnelName = $input['assignedDmwPersonnelName'] ?? null;

            if ($matchedProgram && empty($assignedPersonnelId)) {
                if (!empty($activeFocals)) {
                    $bestFocal = $activeFocals[0];
                    $assignedPersonnelId = $bestFocal['user_id'];
                    $assignedPersonnelName = $bestFocal['fullName'];
                } elseif (!empty($matchedProgram['program_focal_id'])) {
                    $focalUser = $this->userModel->find($matchedProgram['program_focal_id']);
                    if ($focalUser && ($focalUser['status'] ?? '') === 'Active') {
                        $assignedPersonnelId = $focalUser['id'];
                        $assignedPersonnelName = $focalUser['fullName'];
                    }
                }
            }

            if ($assignedPersonnelId && empty($assignedPersonnelName)) {
                $person = $this->userModel->find($assignedPersonnelId);
                if ($person) {
                    $assignedPersonnelName = $person['fullName'];
                }
            }
        }

        $referenceNumber = $this->referralModel->generateReferenceNumber();
        $trackingCode = $this->referralModel->generateSpecialTrackingCode();
        $referralId = 'ref-' . uniqid();
        $today = date('Y-m-d H:i:s');

        $record = [
            'id'                     => $referralId,
            'referenceNumber'        => $referenceNumber,
            'programId'              => $matchedProgram['id'] ?? null,
            'ofwId'                  => $ofw['ofwId'],
            'ofwName'                => $input['ofwName'],
            'ofwContact'             => $input['ofwContact'],
            'ofwEmail'               => $input['ofwEmail'] ?? '',
            'ofwMunicipalityCity'    => $input['ofwMunicipalityCity'],
            'concernCategory'        => $input['concernCategory'],
            'concern'                => $input['concern'],
            'dateSubmitted'          => $today,
            'ohdosUserId'            => $currentUser['id'],
            'ohdosName'              => $currentUser['fullName'],
            'assignedDivision'       => $assignedDivision,
            'assignedDmwPersonnelId' => $assignedPersonnelId,
            'assignedDmwPersonnelName' => $assignedPersonnelName,
            'status'                 => 'Submitted',
            'actionTaken'            => '',
            'response'               => 'Referral officially endorsed by OHDOS. Pending initial review by DMW Region XII ' . $assignedDivision . ' division.',
            'remarks'                => 'Endorsed via OHDOS portal by ' . $currentUser['fullName'],
            'dateUpdated'            => $today,
            'dateResolved'           => null,
            'documents'              => json_encode($input['documents'] ?? []),
            'specialTrackingCode'    => $trackingCode,
            'isFeedbackEligible'     => false,
            'feedbackToken'          => null,
        ];

        $this->referralModel->insert($record);
        $record['documents'] = $input['documents'] ?? [];

        return $record;
    }

    /**
     * DMW Personnel updates referral action taken, response, status
     */
    public function updateReferralStatus(string $id, array $data, array $currentUser): array
    {
        $existing = $this->referralModel->find($id);
        if (!$existing) {
            throw new \RuntimeException("Referral not found: {$id}");
        }

        $now = date('Y-m-d H:i:s');
        $updates = [
            'dateUpdated' => $now,
        ];

        if (!empty($data['status'])) {
            $updates['status'] = $data['status'];
            if ($data['status'] === 'Resolved' && empty($existing['dateResolved'])) {
                $updates['dateResolved'] = $now;
                $updates['isFeedbackEligible'] = true;
                $updates['feedbackToken'] = bin2hex(random_bytes(16));
            }
        }

        if (isset($data['actionTaken'])) {
            $updates['actionTaken'] = $data['actionTaken'];
        }
        if (isset($data['response'])) {
            $updates['response'] = $data['response'];
        }
        if (isset($data['remarks'])) {
            $updates['remarks'] = $data['remarks'];
        }
        if (isset($data['assignedDmwPersonnelId'])) {
            $updates['assignedDmwPersonnelId'] = $data['assignedDmwPersonnelId'];
            $updates['assignedDmwPersonnelName'] = $data['assignedDmwPersonnelName'] ?? null;
        }

        $this->referralModel->update($id, $updates);

        return array_merge($existing, $updates);
    }
}
