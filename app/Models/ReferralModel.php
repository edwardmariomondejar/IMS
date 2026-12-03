<?php

namespace App\Models;

use CodeIgniter\Model;

class ReferralModel extends Model
{
    protected $table = 'referrals';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'referenceNumber',
        'programId',
        'ofwId',
        'ofwName',
        'ofwContact',
        'ofwEmail',
        'ofwMunicipalityCity',
        'concernCategory',
        'concern',
        'dateSubmitted',
        'ohdosUserId',
        'ohdosName',
        'assignedDivision',
        'assignedDmwPersonnelId',
        'assignedDmwPersonnelName',
        'status',
        'actionTaken',
        'response',
        'remarks',
        'dateUpdated',
        'dateResolved',
        'documents',
        'specialTrackingCode',
        'isFeedbackEligible',
        'feedbackToken',
        'created_at',
        'updated_at',
    ];

    protected $validationRules = [
        'referenceNumber'     => 'required',
        'ofwName'             => 'required',
        'ofwContact'          => 'required',
        'concern'             => 'required',
        'assignedDivision'    => 'required',
        'specialTrackingCode' => 'required',
    ];

    /**
     * Find referral by Public Tracking credentials
     */
    public function findByTracking(string $referenceNumber, string $specialTrackingCode): ?array
    {
        $ref = $this->where('referenceNumber', trim($referenceNumber))
                    ->where('specialTrackingCode', trim($specialTrackingCode))
                    ->first();

        if ($ref) {
            // Unserialize/decode documents if JSON
            if (is_string($ref['documents'] ?? null)) {
                $ref['documents'] = json_decode($ref['documents'], true) ?? [];
            }
        }

        return $ref;
    }

    /**
     * Find referrals for an OHDOS Desk Officer
     */
    public function getByOhdosUser(string $ohdosUserId): array
    {
        $items = $this->where('ohdosUserId', $ohdosUserId)
                      ->orderBy('dateSubmitted', 'DESC')
                      ->findAll();

        foreach ($items as &$item) {
            if (is_string($item['documents'] ?? null)) {
                $item['documents'] = json_decode($item['documents'], true) ?? [];
            }
        }
        return $items;
    }

    /**
     * Find referrals assigned to a DMW division or specific personnel
     */
    public function getForPersonnel(string $division, ?string $personnelId = null): array
    {
        $query = $this->where('assignedDivision', $division);
        if ($personnelId) {
            $query = $query->groupStart()
                           ->where('assignedDmwPersonnelId', $personnelId)
                           ->orWhere('assignedDmwPersonnelId', null)
                           ->orWhere('assignedDmwPersonnelId', '')
                           ->groupEnd();
        }
        
        $items = $query->orderBy('dateSubmitted', 'DESC')->findAll();
        foreach ($items as &$item) {
            if (is_string($item['documents'] ?? null)) {
                $item['documents'] = json_decode($item['documents'], true) ?? [];
            }
        }
        return $items;
    }

    /**
     * Generate unique reference number in format DMW12-YYYY-XXXXXX
     */
    public function generateReferenceNumber(): string
    {
        $year = date('Y');
        $random = str_pad((string) mt_rand(1, 999999), 6, '0', STR_PAD_LEFT);
        return "DMW12-{$year}-{$random}";
    }

    /**
     * Generate 6-digit alphanumeric special tracking code
     */
    public function generateSpecialTrackingCode(): string
    {
        return strtoupper(substr(str_shuffle('23456789ABCDEFGHJKLMNPQRSTUVWXYZ'), 0, 6));
    }
}
