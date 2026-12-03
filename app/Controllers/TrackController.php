<?php

namespace App\Controllers;

use App\Models\ReferralModel;

class TrackController extends BaseController
{
    protected ReferralModel $referralModel;

    public function __construct()
    {
        $this->referralModel = new ReferralModel();
    }

    /**
     * Show tracking page
     */
    public function index(): string
    {
        $refNumber = $this->request->getGet('ref') ?? '';
        return $this->render('public/track', [
            'title'     => 'Track My Concern - DMW Region XII',
            'refNumber' => $refNumber,
            'result'    => null,
        ]);
    }

    /**
     * Process tracking query
     */
    public function query(): string
    {
        $refNumber = trim((string) $this->request->getPost('referenceNumber'));
        $trackingCode = trim((string) $this->request->getPost('specialTrackingCode'));

        if ($refNumber === '' || $trackingCode === '') {
            return $this->render('public/track', [
                'title'     => 'Track My Concern - DMW Region XII',
                'refNumber' => $refNumber,
                'result'    => null,
                'error'     => 'Both Reference Number and Special Tracking Code are strictly required.'
            ]);
        }

        $referral = $this->referralModel->findByTracking($refNumber, $trackingCode);

        return $this->render('public/track', [
            'title'        => 'Track My Concern - DMW Region XII',
            'refNumber'    => $refNumber,
            'trackingCode' => $trackingCode,
            'result'       => $referral,
            'error'        => $referral ? null : 'No record found matching the specified Reference Number and Special Tracking Code.'
        ]);
    }

    /**
     * API Endpoint (/api/track)
     */
    public function apiQuery(): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? [];
        $refNumber = trim($json['referenceNumber'] ?? $this->request->getPost('referenceNumber') ?? '');
        $trackingCode = trim($json['specialTrackingCode'] ?? $this->request->getPost('specialTrackingCode') ?? '');

        if ($refNumber === '' || $trackingCode === '') {
            return $this->response->setJSON([
                'success' => false,
                'message' => 'Both Reference Number and Special Tracking Code are required.'
            ])->setStatusCode(400);
        }

        $referral = $this->referralModel->findByTracking($refNumber, $trackingCode);
        if (!$referral) {
            return $this->response->setJSON([
                'success' => false,
                'message' => 'No referral found matching those tracking credentials.'
            ])->setStatusCode(404);
        }

        // Return sanitized public tracking response
        return $this->response->setJSON([
            'success' => true,
            'referral' => [
                'referenceNumber'     => $referral['referenceNumber'],
                'ofwName'             => $referral['ofwName'],
                'concernCategory'     => $referral['concernCategory'],
                'concern'             => $referral['concern'],
                'status'              => $referral['status'],
                'response'            => $referral['response'],
                'dateSubmitted'       => $referral['dateSubmitted'],
                'dateUpdated'         => $referral['dateUpdated'],
                'assignedDivision'    => $referral['assignedDivision'],
                'isFeedbackEligible'  => !empty($referral['isFeedbackEligible']),
                'feedbackToken'       => $referral['feedbackToken'] ?? null,
            ]
        ]);
    }
}
