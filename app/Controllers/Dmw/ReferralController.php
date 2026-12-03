<?php

namespace App\Controllers\Dmw;

use App\Controllers\BaseController;
use App\Models\ReferralModel;
use App\Services\ReferralService;
use App\Services\NotificationService;

class ReferralController extends BaseController
{
    protected ReferralModel $referralModel;
    protected ReferralService $referralService;
    protected NotificationService $notificationService;

    public function __construct()
    {
        $this->referralModel = new ReferralModel();
        $this->referralService = new ReferralService();
        $this->notificationService = new NotificationService();
    }

    public function index(): string
    {
        $user = ims_current_user();
        $division = $user['division'] ?? 'Protection';
        $referrals = $this->referralModel->getForPersonnel($division, $user['id']);

        return $this->render('dmw/referral_list', [
            'title'     => "Assigned Referrals - {$division} Division",
            'division'  => $division,
            'referrals' => $referrals,
        ], 'layouts/dmw');
    }

    public function show(string $id): string|\CodeIgniter\HTTP\RedirectResponse
    {
        $referral = $this->referralModel->find($id);
        if (!$referral) {
            return redirect()->to(base_url('dmw/referrals'))->with('error', 'Referral not found.');
        }

        if (is_string($referral['documents'] ?? null)) {
            $referral['documents'] = json_decode($referral['documents'], true) ?? [];
        }

        return $this->render('dmw/referral_detail', [
            'title'    => "Manage Referral {$referral['referenceNumber']}",
            'referral' => $referral,
        ], 'layouts/dmw');
    }

    public function update(string $id): \CodeIgniter\HTTP\RedirectResponse
    {
        $user = ims_current_user();
        $data = $this->request->getPost();

        try {
            $updated = $this->referralService->updateReferralStatus($id, $data, $user);
            $this->notificationService->sendReferralUpdateNotice($updated, 'STATUS_UPDATE');

            return redirect()->to(base_url('dmw/referrals/' . $id))
                             ->with('success', 'Referral status and operational remarks updated successfully.');
        } catch (\Throwable $e) {
            return redirect()->back()->withInput()->with('error', $e->getMessage());
        }
    }

    public function apiUpdate(string $id): \CodeIgniter\HTTP\ResponseInterface
    {
        $user = ims_current_user();
        $json = $this->request->getJSON(true) ?? $this->request->getPost();

        try {
            $updated = $this->referralService->updateReferralStatus($id, $json, $user);
            return $this->response->setJSON([
                'success'  => true,
                'referral' => $updated
            ]);
        } catch (\Throwable $e) {
            return $this->response->setJSON([
                'success' => false,
                'message' => $e->getMessage()
            ])->setStatusCode(400);
        }
    }
}
