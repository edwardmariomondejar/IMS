<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\DivisionModel;

class DivisionsController extends BaseController
{
    protected DivisionModel $divisionModel;

    public function __construct()
    {
        $this->divisionModel = new DivisionModel();
    }

    public function index(): string
    {
        $divisions = $this->divisionModel->orderBy('name', 'ASC')->findAll();

        return $this->render('admin/settings/divisions', [
            'title'     => 'Manage Divisions - Admin Settings',
            'divisions' => $divisions,
            'activeTab' => 'divisions',
        ], 'layouts/admin');
    }

    public function create(): \CodeIgniter\HTTP\RedirectResponse
    {
        $rules = [
            'name'        => 'required|min_length[2]|max_length[100]',
            'code'        => 'permit_empty|alpha_numeric_space|max_length[20]',
            'description' => 'required',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $id = 'div-' . strtolower(preg_replace('/[^a-zA-Z0-9]/', '', (string)$this->request->getPost('name')));
        if ($this->divisionModel->find($id)) {
            $id .= '-' . mt_rand(100, 999);
        }

        $this->divisionModel->insert([
            'id'          => $id,
            'name'        => trim((string)$this->request->getPost('name')),
            'code'        => strtoupper(trim((string)$this->request->getPost('code'))),
            'description' => trim((string)$this->request->getPost('description')),
            'focalPerson' => trim((string)$this->request->getPost('focalPerson')),
            'email'       => trim((string)$this->request->getPost('email')),
            'status'      => 'Active',
        ]);

        return redirect()->to(base_url('admin/settings/divisions'))
                         ->with('success', 'Operating division successfully added.');
    }

    public function update(string $id): \CodeIgniter\HTTP\RedirectResponse
    {
        $division = $this->divisionModel->find($id);
        if (!$division) {
            return redirect()->to(base_url('admin/settings/divisions'))->with('error', 'Division not found.');
        }

        $rules = [
            'name'        => 'required|min_length[2]|max_length[100]',
            'description' => 'required',
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $this->divisionModel->update($id, [
            'name'        => trim((string)$this->request->getPost('name')),
            'code'        => strtoupper(trim((string)$this->request->getPost('code'))),
            'description' => trim((string)$this->request->getPost('description')),
            'focalPerson' => trim((string)$this->request->getPost('focalPerson')),
            'email'       => trim((string)$this->request->getPost('email')),
        ]);

        return redirect()->to(base_url('admin/settings/divisions'))
                         ->with('success', 'Division information successfully updated.');
    }

    public function toggleStatus(string $id): \CodeIgniter\HTTP\RedirectResponse
    {
        if ($this->divisionModel->toggleStatus($id)) {
            return redirect()->to(base_url('admin/settings/divisions'))
                             ->with('success', 'Division status toggled successfully.');
        }

        return redirect()->to(base_url('admin/settings/divisions'))
                         ->with('error', 'Failed to toggle division status.');
    }

    /**
     * API endpoints
     */
    public function apiIndex(): \CodeIgniter\HTTP\ResponseInterface
    {
        return $this->response->setJSON($this->divisionModel->getActiveDivisions());
    }

    public function apiCreate(): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? $this->request->getPost();
        if (empty($json['name']) || empty($json['description'])) {
            return $this->response->setJSON(['success' => false, 'message' => 'Name and description required'])->setStatusCode(400);
        }

        $id = 'div-' . strtolower(preg_replace('/[^a-zA-Z0-9]/', '', (string)$json['name']));
        $this->divisionModel->insert([
            'id'          => $id,
            'name'        => trim($json['name']),
            'code'        => strtoupper(trim($json['code'] ?? '')),
            'description' => trim($json['description']),
            'focalPerson' => trim($json['focalPerson'] ?? ''),
            'email'       => trim($json['email'] ?? ''),
            'status'      => 'Active',
        ]);

        return $this->response->setJSON(['success' => true, 'division' => $this->divisionModel->find($id)]);
    }

    public function apiUpdate(string $id): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? $this->request->getPost();
        $this->divisionModel->update($id, [
            'name'        => trim($json['name'] ?? ''),
            'code'        => strtoupper(trim($json['code'] ?? '')),
            'description' => trim($json['description'] ?? ''),
            'focalPerson' => trim($json['focalPerson'] ?? ''),
            'email'       => trim($json['email'] ?? ''),
            'status'      => $json['status'] ?? 'Active',
        ]);

        return $this->response->setJSON(['success' => true, 'division' => $this->divisionModel->find($id)]);
    }
}
