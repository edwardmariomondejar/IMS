<?php

namespace App\Controllers;

use App\Models\ReferralModel;
use App\Services\ReferralService;
use App\Services\TrackingService;
use CodeIgniter\HTTP\ResponseInterface;

class ReferralController extends BaseController
{
    protected ReferralModel $referralModel;
    protected ReferralService $referralService;
    protected TrackingService $trackingService;

    public function __construct()
    {
        $this->referralModel   = new ReferralModel();
        $this->referralService = new ReferralService();
        $this->trackingService = new TrackingService();
    }

    /**
     * Web Tracking View (GET /track)
     */
    public function trackView(): string
    {
        return view('public/track');
    }

    /**
     * API Track Concern endpoint (POST /api/referrals/track)
     */
    public function apiTrack(): ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? $this->request->getPost();
        $input = trim($json['trackingQuery'] ?? $json['trackingCode'] ?? $json['referenceNumber'] ?? '');

        if (empty($input)) {
            return $this->respondJson([
                'found'        => false,
                'errorMessage' => 'Please enter a valid Reference Number or Special Tracking Code.'
            ], 400);
        }

        $referral = null;
        if (str_starts_with(strtoupper($input), 'MAYA-')) {
            $referral = $this->referralModel->findByTrackingCode(strtoupper($input));
        } else {
            $referral = $this->referralModel->findByReferenceNumber(strtoupper($input));
        }

        if (! $referral) {
            return $this->respondJson([
                'found'        => false,
                'errorMessage' => 'No record found matching the provided code. Please verify and try again.'
            ], 404);
        }

        // Return public redacted result (No sensitive PII disclosed)
        $result = [
            'found'               => true,
            'referenceNumber'     => $referral['referenceNumber'],
            'status'              => $referral['status'],
            'concernCategory'     => $referral['concernCategory'],
            'assignedDivision'    => $referral['assignedDivision'],
            'assignedPersonnel'   => $referral['assignedDmwPersonnelName'] ?? 'Assigned Division Action Officer',
            'dateUpdated'         => $referral['dateUpdated'],
            'response'            => $referral['response'] ?? null,
            'isResolved'          => ($referral['status'] === 'Resolved'),
            'eligibleForFeedback' => ! empty($referral['isFeedbackEligible']),
        ];

        return $this->respondJson($result);
    }

    /**
     * API List Referrals (GET /api/referrals)
     */
    public function apiList(): ResponseInterface
    {
        $user = session()->get('user') ?? $this->currentUser;
        if (! $user) {
            return $this->respondJson(['error' => 'Unauthorized'], 401);
        }

        $builder = $this->referralModel->builder();

        // OHDOS sees own referrals
        if ($user['role'] === 'OHDOS') {
            $builder->where('ohdosUserId', $user['id']);
        }
        // DMW Personnel sees own division referrals
        elseif ($user['role'] === 'DMW Personnel' && ! empty($user['division'])) {
            $builder->where('assignedDivision', $user['division']);
        }

        $referrals = $builder->orderBy('dateSubmitted', 'DESC')->get()->getResultArray();
        return $this->respondJson($referrals);
    }

    /**
     * API Store Referral (POST /api/referrals)
     */
    public function apiStore(): ResponseInterface
    {
        $user = session()->get('user') ?? $this->currentUser;
        if (! $user || ($user['role'] !== 'OHDOS' && $user['role'] !== 'Administrator')) {
            return $this->respondJson(['error' => 'Only OHDOS Desk Officers or Admins can submit referrals'], 403);
        }

        $data = $this->request->getJSON(true) ?? $this->request->getPost();
        
        if (empty($data['ofwName']) || empty($data['ofwContact']) || empty($data['concernCategory']) || empty($data['concern'])) {
            return $this->respondJson(['error' => 'Missing required fields'], 422);
        }

        try {
            $created = $this->referralService->createReferral($data, $user);
        } catch (\RuntimeException $e) {
            return $this->respondJson(['error' => $e->getMessage()], 400);
        }
        return $this->respondJson($created, 201);
    }

    /**
     * API Update Status / Record Action (PUT /api/referrals/:id/action)
     */
    public function apiAction(string $id): ResponseInterface
    {
        $user = session()->get('user') ?? $this->currentUser;
        if (! $user || ($user['role'] !== 'DMW Personnel' && $user['role'] !== 'Administrator')) {
            return $this->respondJson(['error' => 'Forbidden'], 403);
        }

        $payload = $this->request->getJSON(true) ?? [];
        $updated = $this->referralService->recordAction($id, $payload, $user);

        if (! $updated) {
            return $this->respondJson(['error' => 'Referral not found'], 404);
        }

        return $this->respondJson($updated);
    }
}
