<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\ApprovedProgramModel;
use App\Models\ProgramFocalModel;
use App\Models\DivisionModel;
use App\Models\UserModel;

class ProgramsController extends BaseController
{
    protected ApprovedProgramModel $programModel;
    protected ProgramFocalModel $focalModel;
    protected DivisionModel $divisionModel;
    protected UserModel $userModel;

    public function __construct()
    {
        $this->programModel = new ApprovedProgramModel();
        $this->focalModel = new ProgramFocalModel();
        $this->divisionModel = new DivisionModel();
        $this->userModel = new UserModel();
    }

    public function index(): string
    {
        $programs = $this->programModel->getAllWithFocals();
        $divisions = $this->divisionModel->getActiveDivisions();
        $focalUsers = $this->userModel->where('status', 'Active')
                                      ->whereIn('role', ['DMW Personnel', 'Administrator'])
                                      ->orderBy('fullName', 'ASC')
                                      ->findAll();

        $focalUsersMap = [];
        foreach ($focalUsers as $u) {
            $focalUsersMap[$u['id']] = $u;
        }

        return $this->render('admin/settings/programs', [
            'title'          => 'Approved DMW Program Information - Admin Settings',
            'programs'       => $programs,
            'divisions'      => $divisions,
            'focalUsers'     => $focalUsers,
            'focalUsersMap'  => $focalUsersMap,
            'activeTab'      => 'programs',
        ], 'layouts/admin');
    }

    public function create(): \CodeIgniter\HTTP\RedirectResponse
    {
        $rules = [
            'name'                  => 'required|min_length[3]|max_length[150]',
            'shortDescription'      => 'required',
            'fullDescription'       => 'required',
            'targetBeneficiaries'   => 'required',
            'basicRequirementsText' => 'required',
            'servicesProvided'      => 'required',
            'howToApply'            => 'required',
            'contactInfo'           => 'required',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        // Validate multiple focal personnel IDs
        $postFocals = $this->request->getPost('program_focal_ids');
        $focalIds = [];
        if (is_array($postFocals)) {
            $focalIds = array_unique(array_filter(array_map('trim', $postFocals)));
        } else {
            $single = trim((string)$this->request->getPost('program_focal_id'));
            if ($single !== '') $focalIds = [$single];
        }

        foreach ($focalIds as $fid) {
            $focalUser = $this->userModel->find($fid);
            if (!$focalUser || ($focalUser['status'] ?? '') !== 'Active' || !in_array($focalUser['role'] ?? '', ['DMW Personnel', 'Administrator'])) {
                return redirect()->back()->withInput()->with('error', 'Selected Program Focal must be an active, authorized DMW personnel.');
            }
        }

        $id = 'prog-' . str_pad((string)(count($this->programModel->findAll()) + 1), 3, '0', STR_PAD_LEFT);
        
        $reqsArray = array_filter(array_map('trim', explode("\n", (string)$this->request->getPost('basicRequirementsText'))));
        $servicesArray = array_filter(array_map('trim', explode("\n", (string)$this->request->getPost('servicesProvided'))));

        $db = \Config\Database::connect();
        $db->transStart();

        $this->programModel->insert([
            'id'                    => $id,
            'name'                  => trim((string)$this->request->getPost('name')),
            'acronym'               => trim((string)$this->request->getPost('acronym')) ?: '—',
            'program_focal_id'      => $focalIds[0] ?? null,
            'shortDescription'      => trim((string)$this->request->getPost('shortDescription')),
            'fullDescription'       => trim((string)$this->request->getPost('fullDescription')),
            'description'           => trim((string)$this->request->getPost('fullDescription')),
            'targetBeneficiaries'   => trim((string)$this->request->getPost('targetBeneficiaries')),
            'eligibility'           => trim((string)$this->request->getPost('targetBeneficiaries')),
            'basicRequirementsText' => trim((string)$this->request->getPost('basicRequirementsText')),
            'requirements'          => json_encode(array_values($reqsArray)),
            'servicesProvided'      => trim((string)$this->request->getPost('servicesProvided')),
            'benefits'              => json_encode(array_values($servicesArray)),
            'howToApply'            => trim((string)$this->request->getPost('howToApply')),
            'contactInfo'           => trim((string)$this->request->getPost('contactInfo')),
            'contactDivision'       => trim((string)$this->request->getPost('contactDivision')) ?: 'Welfare and Reintegration',
            'keywords'              => json_encode([strtolower(trim((string)$this->request->getPost('name')))]),
            'status'                => 'Active',
            'lastUpdated'           => date('Y-m-d'),
        ]);

        $this->focalModel->syncProgramFocals($id, $focalIds);

        $db->transComplete();

        if ($db->transStatus() === false) {
            return redirect()->back()->withInput()->with('error', 'Failed to save program relationships.');
        }

        return redirect()->to(base_url('admin/settings/programs'))
                         ->with('success', 'Approved DMW Program successfully created.');
    }

    public function update(string $id): \CodeIgniter\HTTP\RedirectResponse
    {
        $program = $this->programModel->find($id);
        if (!$program) {
            return redirect()->to(base_url('admin/settings/programs'))->with('error', 'Program record not found.');
        }

        $rules = [
            'name'                  => 'required|min_length[3]|max_length[150]',
            'shortDescription'      => 'required',
            'fullDescription'       => 'required',
            'targetBeneficiaries'   => 'required',
            'basicRequirementsText' => 'required',
            'servicesProvided'      => 'required',
            'howToApply'            => 'required',
            'contactInfo'           => 'required',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        // Validate multiple focal personnel IDs
        $postFocals = $this->request->getPost('program_focal_ids');
        $focalIds = [];
        if (is_array($postFocals)) {
            $focalIds = array_unique(array_filter(array_map('trim', $postFocals)));
        } else {
            $single = trim((string)$this->request->getPost('program_focal_id'));
            if ($single !== '') $focalIds = [$single];
        }

        foreach ($focalIds as $fid) {
            $focalUser = $this->userModel->find($fid);
            if (!$focalUser || ($focalUser['status'] ?? '') !== 'Active' || !in_array($focalUser['role'] ?? '', ['DMW Personnel', 'Administrator'])) {
                return redirect()->back()->withInput()->with('error', 'Selected Program Focal must be an active, authorized DMW personnel.');
            }
        }

        $reqsArray = array_filter(array_map('trim', explode("\n", (string)$this->request->getPost('basicRequirementsText'))));
        $servicesArray = array_filter(array_map('trim', explode("\n", (string)$this->request->getPost('servicesProvided'))));

        $db = \Config\Database::connect();
        $db->transStart();

        $this->programModel->update($id, [
            'name'                  => trim((string)$this->request->getPost('name')),
            'acronym'               => trim((string)$this->request->getPost('acronym')) ?: '—',
            'program_focal_id'      => $focalIds[0] ?? null,
            'shortDescription'      => trim((string)$this->request->getPost('shortDescription')),
            'fullDescription'       => trim((string)$this->request->getPost('fullDescription')),
            'description'           => trim((string)$this->request->getPost('fullDescription')),
            'targetBeneficiaries'   => trim((string)$this->request->getPost('targetBeneficiaries')),
            'eligibility'           => trim((string)$this->request->getPost('targetBeneficiaries')),
            'basicRequirementsText' => trim((string)$this->request->getPost('basicRequirementsText')),
            'requirements'          => json_encode(array_values($reqsArray)),
            'servicesProvided'      => trim((string)$this->request->getPost('servicesProvided')),
            'benefits'              => json_encode(array_values($servicesArray)),
            'howToApply'            => trim((string)$this->request->getPost('howToApply')),
            'contactInfo'           => trim((string)$this->request->getPost('contactInfo')),
            'contactDivision'       => trim((string)$this->request->getPost('contactDivision')) ?: ($program['contactDivision'] ?? 'Welfare and Reintegration'),
            'lastUpdated'           => date('Y-m-d'),
        ]);

        $this->focalModel->syncProgramFocals($id, $focalIds);

        $db->transComplete();

        if ($db->transStatus() === false) {
            return redirect()->back()->withInput()->with('error', 'Failed to update program focal relationships.');
        }

        return redirect()->to(base_url('admin/settings/programs'))
                         ->with('success', 'Approved Program information updated successfully.');
    }

    public function toggleStatus(string $id): \CodeIgniter\HTTP\RedirectResponse
    {
        if ($this->programModel->toggleStatus($id)) {
            return redirect()->to(base_url('admin/settings/programs'))
                             ->with('success', 'Program status updated successfully.');
        }

        return redirect()->to(base_url('admin/settings/programs'))
                         ->with('error', 'Failed to toggle program status.');
    }

    /**
     * JSON API Endpoints
     */
    public function apiCreate(): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? $this->request->getPost();
        $id = 'prog-' . str_pad((string)(count($this->programModel->findAll()) + 1), 3, '0', STR_PAD_LEFT);

        $this->programModel->insert([
            'id'                    => $id,
            'name'                  => trim($json['name']),
            'acronym'               => trim($json['acronym'] ?? '') ?: '—',
            'shortDescription'      => trim($json['shortDescription'] ?? $json['description'] ?? ''),
            'fullDescription'       => trim($json['fullDescription'] ?? $json['description'] ?? ''),
            'description'           => trim($json['fullDescription'] ?? $json['description'] ?? ''),
            'targetBeneficiaries'   => trim($json['targetBeneficiaries'] ?? ''),
            'eligibility'           => trim($json['targetBeneficiaries'] ?? ''),
            'basicRequirementsText' => trim($json['basicRequirementsText'] ?? ''),
            'servicesProvided'      => trim($json['servicesProvided'] ?? ''),
            'howToApply'            => trim($json['howToApply'] ?? ''),
            'contactInfo'           => trim($json['contactInfo'] ?? ''),
            'contactDivision'       => trim($json['contactDivision'] ?? 'Welfare and Reintegration'),
            'status'                => 'Active',
            'lastUpdated'           => date('Y-m-d'),
        ]);

        return $this->response->setJSON(['success' => true, 'program' => $this->programModel->find($id)]);
    }

    public function apiUpdate(string $id): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? $this->request->getPost();
        $this->programModel->update($id, array_merge($json, ['lastUpdated' => date('Y-m-d')]));
        return $this->response->setJSON(['success' => true, 'program' => $this->programModel->find($id)]);
    }
}
