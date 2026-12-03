<?php

namespace App\Controllers\Ohdos;

use App\Controllers\BaseController;
use App\Models\ReferralModel;
use App\Models\DivisionModel;

class DashboardController extends BaseController
{
    protected ReferralModel $referralModel;
    protected DivisionModel $divisionModel;

    public function __construct()
    {
        $this->referralModel = new ReferralModel();
        $this->divisionModel = new DivisionModel();
    }

    public function index(): string
    {
        $user = ims_current_user();
        $referrals = $this->referralModel->getByOhdosUser($user['id']);

        $total = count($referrals);
        $pending = count(array_filter($referrals, fn($r) => in_array($r['status'], ['Submitted', 'Assigned'], true)));
        $underReview = count(array_filter($referrals, fn($r) => in_array($r['status'], ['Under Review', 'Action Taken', 'For Additional Information'], true)));
        $resolved = count(array_filter($referrals, fn($r) => $r['status'] === 'Resolved'));

        return $this->render('ohdos/dashboard', [
            'title'       => 'OHDOS Help Desk Officer Dashboard',
            'referrals'   => array_slice($referrals, 0, 10),
            'stats'       => [
                'total'       => $total,
                'pending'     => $pending,
                'underReview' => $underReview,
                'resolved'    => $resolved,
            ],
            'divisions'   => $this->divisionModel->getActiveDivisions(),
        ], 'layouts/ohdos');
    }
}
