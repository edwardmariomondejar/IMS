<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\ReferralModel;
use App\Models\UserModel;
use App\Models\DivisionModel;
use App\Models\ApprovedProgramModel;

class DashboardController extends BaseController
{
    public function index(): string
    {
        $referralModel = new ReferralModel();
        $userModel = new UserModel();
        $divisionModel = new DivisionModel();
        $programModel = new ApprovedProgramModel();

        $referrals = $referralModel->findAll();
        $users = $userModel->findAll();
        $divisions = $divisionModel->findAll();
        $programs = $programModel->findAll();

        $totalReferrals = count($referrals);
        $resolvedCount = count(array_filter($referrals, fn($r) => $r['status'] === 'Resolved'));
        $resolutionRate = $totalReferrals > 0 ? round(($resolvedCount / $totalReferrals) * 100, 1) : 0;

        return $this->render('admin/dashboard', [
            'title' => 'System Administration Dashboard - DMW Region XII',
            'stats' => [
                'totalReferrals' => $totalReferrals,
                'resolvedCount'  => $resolvedCount,
                'resolutionRate' => $resolutionRate,
                'totalUsers'     => count($users),
                'totalDivisions' => count($divisions),
                'totalPrograms'  => count($programs),
            ],
            'recentReferrals' => array_slice(array_reverse($referrals), 0, 8),
        ], 'layouts/admin');
    }
}
