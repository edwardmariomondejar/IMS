<?php

namespace App\Controllers;

use App\Models\ReferralModel;
use App\Models\FeedbackModel;
use CodeIgniter\HTTP\ResponseInterface;

class ReportController extends BaseController
{
    protected ReferralModel $referralModel;
    protected FeedbackModel $feedbackModel;

    public function __construct()
    {
        $this->referralModel = new ReferralModel();
        $this->feedbackModel = new FeedbackModel();
    }

    public function apiSummary(): ResponseInterface
    {
        $referrals = $this->referralModel->findAll();
        $feedback  = $this->feedbackModel->findAll();

        $total = count($referrals);
        $resolved = count(array_filter($referrals, fn($r) => $r['status'] === 'Resolved'));
        $underReview = count(array_filter($referrals, fn($r) => in_array($r['status'], ['Under Review', 'Action Taken', 'Assigned'])));
        $pending = count(array_filter($referrals, fn($r) => $r['status'] === 'Submitted'));

        $avgRating = 0;
        if (! empty($feedback)) {
            $sum = array_sum(array_column($feedback, 'satisfactionRating'));
            $avgRating = round($sum / count($feedback), 2);
        }

        return $this->respondJson([
            'totalReferrals'     => $total,
            'resolved'           => $resolved,
            'underReview'        => $underReview,
            'pending'            => $pending,
            'averageRating'      => $avgRating,
            'totalFeedbackCount' => count($feedback),
        ]);
    }
}
