<?php

namespace App\Controllers;

use App\Models\FeedbackModel;
use App\Models\ReferralModel;

class FeedbackController extends BaseController
{
    protected FeedbackModel $feedbackModel;
    protected ReferralModel $referralModel;

    public function __construct()
    {
        $this->feedbackModel = new FeedbackModel();
        $this->referralModel = new ReferralModel();
    }

    /**
     * Show feedback form
     */
    public function index(): string
    {
        $ref = $this->request->getGet('ref') ?? '';
        return $this->render('public/feedback', [
            'title'     => 'Client Feedback Form - DMW Region XII',
            'refNumber' => $ref,
        ]);
    }

    /**
     * Handle form submission
     */
    public function submit(): \CodeIgniter\HTTP\RedirectResponse
    {
        $rules = [
            'referenceNumber'    => 'required',
            'satisfactionRating' => 'required|numeric|greater_than_equal_to[1]|less_than_equal_to[5]',
            'comments'           => 'permit_empty|max_length[1000]',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $refNumber = trim((string) $this->request->getPost('referenceNumber'));
        $referral = $this->referralModel->where('referenceNumber', $refNumber)->first();

        $rating = (int) $this->request->getPost('satisfactionRating');
        $overallRating = FeedbackModel::ratingToText($rating);

        $feedbackData = [
            'id'                  => 'fb-' . uniqid(),
            'referralId'          => $referral['id'] ?? '',
            'referenceNumber'     => $refNumber,
            'ofwName'             => $referral['ofwName'] ?? ($this->request->getPost('ofwName') ?: 'Anonymous Client'),
            'satisfactionRating'  => $rating,
            'overallRating'       => $overallRating,
            'whatTheyAppreciated' => $this->request->getPost('whatTheyAppreciated') ?? '',
            'whatCanBeImproved'   => $this->request->getPost('whatCanBeImproved') ?? '',
            'comments'            => $this->request->getPost('comments') ?? '',
            'suggestions'         => $this->request->getPost('suggestions') ?? '',
            'dateSubmitted'       => date('Y-m-d H:i:s'),
        ];

        $this->feedbackModel->insert($feedbackData);

        return redirect()->to(base_url('feedback?ref=' . urlencode($refNumber)))
                         ->with('success', 'Daghang salamat! Your feedback has been recorded and submitted to DMW Region XII.');
    }

    /**
     * REST API Endpoint (/api/feedback)
     */
    public function apiSubmit(): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? [];
        $refNumber = trim($json['referenceNumber'] ?? $this->request->getPost('referenceNumber') ?? '');
        $rating = (int) ($json['satisfactionRating'] ?? $this->request->getPost('satisfactionRating') ?? 5);

        if ($refNumber === '') {
            return $this->response->setJSON([
                'success' => false,
                'message' => 'Reference number is required.'
            ])->setStatusCode(400);
        }

        $referral = $this->referralModel->where('referenceNumber', $refNumber)->first();

        $feedbackData = [
            'id'                  => 'fb-' . uniqid(),
            'referralId'          => $referral['id'] ?? '',
            'referenceNumber'     => $refNumber,
            'ofwName'             => $referral['ofwName'] ?? ($json['ofwName'] ?? 'Anonymous Client'),
            'satisfactionRating'  => $rating,
            'overallRating'       => FeedbackModel::ratingToText($rating),
            'whatTheyAppreciated' => $json['whatTheyAppreciated'] ?? '',
            'whatCanBeImproved'   => $json['whatCanBeImproved'] ?? '',
            'comments'            => $json['comments'] ?? '',
            'suggestions'         => $json['suggestions'] ?? '',
            'dateSubmitted'       => date('Y-m-d H:i:s'),
        ];

        $this->feedbackModel->insert($feedbackData);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Feedback submitted successfully.'
        ]);
    }
}
