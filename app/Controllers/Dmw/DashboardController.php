<?php

namespace App\Controllers\Dmw;

use App\Controllers\BaseController;
use App\Models\ReferralModel;

class DashboardController extends BaseController
{
    protected ReferralModel $referralModel;

    public function __construct()
    {
        $this->referralModel = new ReferralModel();
    }

    public function index(): string
    {
        $user = ims_current_user();
        $division = $user['division'] ?? 'Protection';
        $referrals = $this->referralModel->getForPersonnel($division, $user['id']);

        $total = count($referrals);
        $pending = count(array_filter($referrals, fn($r) => in_array($r['status'], ['Submitted', 'Assigned'], true)));
        $underReview = count(array_filter($referrals, fn($r) => in_array($r['status'], ['Under Review', 'Action Taken', 'For Additional Information'], true)));
        $resolved = count(array_filter($referrals, fn($r) => $r['status'] === 'Resolved'));

        return $this->render('dmw/dashboard', [
            'title'       => "DMW Personnel Dashboard - {$division} Division",
            'division'    => $division,
            'referrals'   => array_slice($referrals, 0, 10),
            'stats'       => [
                'total'       => $total,
                'pending'     => $pending,
                'underReview' => $underReview,
                'resolved'    => $resolved,
            ],
        ], 'layouts/dmw');
    }
}
