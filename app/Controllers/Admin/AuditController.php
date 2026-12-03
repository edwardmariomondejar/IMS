<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\ReferralModel;
use App\Models\FeedbackModel;

class AuditController extends BaseController
{
    public function index(): string
    {
        $referralModel = new ReferralModel();
        $feedbackModel = new FeedbackModel();

        $referrals = $referralModel->orderBy('dateUpdated', 'DESC')->findAll();
        $feedbacks = $feedbackModel->orderBy('dateSubmitted', 'DESC')->findAll();

        return $this->render('admin/audit', [
            'title'     => 'System Audit & Operational Trail - Admin',
            'referrals' => $referrals,
            'feedbacks' => $feedbacks,
        ], 'layouts/admin');
    }
}
