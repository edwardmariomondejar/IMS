<?php

namespace App\Controllers\Ohdos;

use App\Controllers\BaseController;
use App\Models\ReferralModel;
use App\Models\DivisionModel;
use App\Models\ApprovedProgramModel;
use App\Services\ReferralService;
use App\Services\DocumentUploadService;
use App\Services\NotificationService;

class ReferralController extends BaseController
{
    protected ReferralModel $referralModel;
    protected DivisionModel $divisionModel;
    protected ReferralService $referralService;
    protected DocumentUploadService $uploadService;
    protected NotificationService $notificationService;

    public function __construct()
    {
        $this->referralModel = new ReferralModel();
        $this->divisionModel = new DivisionModel();
        $this->referralService = new ReferralService();
        $this->uploadService = new DocumentUploadService();
        $this->notificationService = new NotificationService();
    }

    public function index(): string
    {
        $user = ims_current_user();
        $referrals = $this->referralModel->getByOhdosUser($user['id']);

        return $this->render('ohdos/my_referrals', [
            'title'     => 'My Endorsed Referrals - OHDOS',
            'referrals' => $referrals,
            'divisions' => $this->divisionModel->getActiveDivisions(),
        ], 'layouts/ohdos');
    }

    public function new(): string
    {
        $programModel = new ApprovedProgramModel();
        return $this->render('ohdos/new_referral', [
            'title'     => 'Create Official Referral - OHDOS Desk',
            'divisions' => $this->divisionModel->getActiveDivisions(),
            'programs'  => $programModel->getAllWithFocals(),
        ], 'layouts/ohdos');
    }

    public function create(): \CodeIgniter\HTTP\RedirectResponse
    {
        $rules = [
            'ofwName'             => 'required|min_length[3]',
            'ofwContact'          => 'required',
            'ofwMunicipalityCity' => 'required',
            'concernCategory'     => 'required',
            'concern'             => 'required|min_length[10]',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $user = ims_current_user();
        $documents = [];

        // Handle file uploads if attached
        if ($files = $this->request->getFiles()) {
            foreach ($files['documents'] ?? [] as $file) {
                if ($file->isValid() && !$file->hasMoved()) {
                    $error = $this->uploadService->validateFile($file);
                    if ($error) {
                        return redirect()->back()->withInput()->with('error', $error);
                    }
                    $documents[] = $this->uploadService->processUpload($file);
                }
            }
        }

        $data = $this->request->getPost();
        $data['documents'] = $documents;

        try {
            $newReferral = $this->referralService->createReferral($data, $user);
        } catch (\RuntimeException $e) {
            return redirect()->back()->withInput()->with('error', $e->getMessage());
        }

        // Dispatch notice
        $this->notificationService->sendReferralUpdateNotice($newReferral, 'NEW_REFERRAL');

        return redirect()->to(base_url('ohdos/referrals/' . $newReferral['id']))
                         ->with('success', "Referral successfully created! Reference No: {$newReferral['referenceNumber']} | Special Tracking Code: {$newReferral['specialTrackingCode']}");
    }

    public function show(string $id): string|\CodeIgniter\HTTP\RedirectResponse
    {
        $referral = $this->referralModel->find($id);
        if (!$referral) {
            return redirect()->to(base_url('ohdos/referrals'))->with('error', 'Referral not found.');
        }

        if (is_string($referral['documents'] ?? null)) {
            $referral['documents'] = json_decode($referral['documents'], true) ?? [];
        }

        return $this->render('ohdos/referral_detail', [
            'title'    => "Referral {$referral['referenceNumber']} - OHDOS",
            'referral' => $referral,
        ], 'layouts/ohdos');
    }

    /**
     * API Endpoints
     */
    public function apiList(): \CodeIgniter\HTTP\ResponseInterface
    {
        $user = ims_current_user();
        return $this->response->setJSON($this->referralModel->getByOhdosUser($user['id']));
    }

    public function apiCreate(): \CodeIgniter\HTTP\ResponseInterface
    {
        $user = ims_current_user();
        $json = $this->request->getJSON(true) ?? $this->request->getPost();

        if (empty($json['ofwName']) || empty($json['ofwContact']) || empty($json['concernCategory']) || empty($json['concern'])) {
            return $this->response->setJSON([
                'success' => false,
                'message' => 'Missing required referral fields (ofwName, ofwContact, concernCategory, concern).'
            ])->setStatusCode(400);
        }

        try {
            $referral = $this->referralService->createReferral($json, $user);
        } catch (\RuntimeException $e) {
            return $this->response->setJSON([
                'success' => false,
                'message' => $e->getMessage()
            ])->setStatusCode(400);
        }

        return $this->response->setJSON([
            'success'  => true,
            'referral' => $referral
        ]);
    }
}
