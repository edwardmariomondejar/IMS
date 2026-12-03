<?php

namespace App\Controllers;

use App\Models\ProgramModel;
use CodeIgniter\HTTP\ResponseInterface;

class ProgramController extends BaseController
{
    protected ProgramModel $programModel;

    public function __construct()
    {
        $this->programModel = new ProgramModel();
    }

    /**
     * Web Public Programs View (GET /programs)
     */
    public function publicIndex(): string
    {
        $programs = $this->programModel->where('status', 'Active')->findAll();
        return view('public/programs', ['programs' => $programs]);
    }

    /**
     * API List Programs (GET /api/programs)
     */
    public function apiList(): ResponseInterface
    {
        $programs = $this->programModel->findAll();
        return $this->respondJson($programs);
    }

    /**
     * API Store Program (POST /api/programs - Admin only)
     */
    public function apiStore(): ResponseInterface
    {
        $data = $this->request->getJSON(true) ?? $this->request->getPost();
        $data['id'] = 'prog-' . bin2hex(random_bytes(4));
        $data['status'] = $data['status'] ?? 'Active';
        $data['lastUpdated'] = date('Y-m-d');

        if (empty($data['name'])) {
            return $this->respondJson(['error' => 'Program name is required'], 422);
        }

        $this->programModel->insert($data);
        return $this->respondJson($data, 201);
    }

    /**
     * API Update Program (PUT /api/programs/:id - Admin only)
     */
    public function apiUpdate(string $id): ResponseInterface
    {
        $prog = $this->programModel->find($id);
        if (! $prog) {
            return $this->respondJson(['error' => 'Program not found'], 404);
        }

        $payload = $this->request->getJSON(true) ?? [];
        $payload['lastUpdated'] = date('Y-m-d');
        
        $this->programModel->update($id, $payload);
        return $this->respondJson(array_merge($prog, $payload));
    }
}
