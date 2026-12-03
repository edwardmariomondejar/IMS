<?php

namespace App\Controllers;

use App\Models\OhdosLocationModel;
use CodeIgniter\HTTP\ResponseInterface;

class OhdosLocationController extends BaseController
{
    protected OhdosLocationModel $locationModel;

    public function __construct()
    {
        $this->locationModel = new OhdosLocationModel();
    }

    public function publicView(): string
    {
        return view('public/ohdos_locations', ['locations' => $this->locationModel->findAll()]);
    }

    public function apiList(): ResponseInterface
    {
        return $this->respondJson($this->locationModel->findAll());
    }

    public function apiStore(): ResponseInterface
    {
        $data = $this->request->getJSON(true) ?? $this->request->getPost();
        $data['id'] = 'ohdos-' . bin2hex(random_bytes(4));
        $data['status'] = $data['status'] ?? 'Active';

        $this->locationModel->insert($data);
        return $this->respondJson($data, 201);
    }

    public function apiUpdate(string $id): ResponseInterface
    {
        $loc = $this->locationModel->find($id);
        if (! $loc) {
            return $this->respondJson(['error' => 'Location not found'], 404);
        }

        $payload = $this->request->getJSON(true) ?? [];
        $this->locationModel->update($id, $payload);
        return $this->respondJson(array_merge($loc, $payload));
    }

    public function apiDelete(string $id): ResponseInterface
    {
        $this->locationModel->delete($id);
        return $this->respondJson(['success' => true]);
    }
}
