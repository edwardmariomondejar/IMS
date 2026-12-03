<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\RegionalOfficeModel;

class SettingsController extends BaseController
{
    protected RegionalOfficeModel $officeModel;

    public function __construct()
    {
        $this->officeModel = new RegionalOfficeModel();
    }

    public function index(): \CodeIgniter\HTTP\RedirectResponse
    {
        // By default redirect to the first settings section (Divisions)
        return redirect()->to(base_url('admin/settings/divisions'));
    }

    public function updateOffice(): \CodeIgniter\HTTP\RedirectResponse
    {
        $data = [
            'officeName'         => trim((string)$this->request->getPost('officeName')),
            'address'            => trim((string)$this->request->getPost('address')),
            'contactNumber'      => trim((string)$this->request->getPost('contactNumber')),
            'emailAddress'       => trim((string)$this->request->getPost('emailAddress')),
            'googleMapsUrl'      => trim((string)$this->request->getPost('googleMapsUrl')),
            'googleMapsEmbedUrl' => trim((string)$this->request->getPost('googleMapsEmbedUrl')),
        ];

        $current = $this->officeModel->first();
        if ($current) {
            $this->officeModel->update($current['id'], $data);
        } else {
            $data['id'] = 'office-12';
            $this->officeModel->insert($data);
        }

        return redirect()->back()->with('success', 'Regional Office Information updated successfully.');
    }

    public function apiUpdateOffice(): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? $this->request->getPost();
        $current = $this->officeModel->first();
        if ($current) {
            $this->officeModel->update($current['id'], $json);
        } else {
            $json['id'] = 'office-12';
            $this->officeModel->insert($json);
        }
        return $this->response->setJSON(['success' => true, 'regionalOffice' => $this->officeModel->getInfo()]);
    }
}
