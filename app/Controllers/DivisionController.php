<?php

namespace App\Controllers;

use App\Models\DivisionModel;
use CodeIgniter\HTTP\ResponseInterface;

class DivisionController extends BaseController
{
    protected DivisionModel $divisionModel;

    public function __construct()
    {
        $this->divisionModel = new DivisionModel();
    }

    /**
     * API List Divisions (GET /api/divisions)
     */
    public function apiList(): ResponseInterface
    {
        return $this->respondJson($this->divisionModel->findAll());
    }

    /**
     * API Store Division (POST /api/divisions)
     */
    public function apiStore(): ResponseInterface
    {
        $data = $this->request->getJSON(true) ?? $this->request->getPost();
        $data['id'] = 'div-' . bin2hex(random_bytes(4));
        $data['status'] = $data['status'] ?? 'Active';

        if (empty($data['name']) || empty($data['code'])) {
            return $this->respondJson(['error' => 'Division name and code are required'], 422);
        }

        $this->divisionModel->insert($data);
        return $this->respondJson($data, 201);
    }

    /**
     * API Update Division (PUT /api/divisions/:id)
     */
    public function apiUpdate(string $id): ResponseInterface
    {
        $div = $this->divisionModel->find($id);
        if (! $div) {
            return $this->respondJson(['error' => 'Division not found'], 404);
        }

        $payload = $this->request->getJSON(true) ?? [];
        $this->divisionModel->update($id, $payload);
        return $this->respondJson(array_merge($div, $payload));
    }
}
