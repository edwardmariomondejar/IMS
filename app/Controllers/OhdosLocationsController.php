<?php

namespace App\Controllers;

use App\Models\OhdosLocationModel;

class OhdosLocationsController extends BaseController
{
    protected OhdosLocationModel $locationModel;

    public function __construct()
    {
        $this->locationModel = new OhdosLocationModel();
    }

    public function index(): string
    {
        $province = $this->request->getGet('province') ?? 'All';
        $locations = $this->locationModel->getActiveLocations();

        if ($province !== 'All') {
            $locations = array_filter($locations, fn($loc) => ($loc['province'] ?? '') === $province);
        }

        return $this->render('public/find_ohdos', [
            'title'            => 'Find Nearest OHDOS Help Desk - DMW Region XII',
            'locations'        => array_values($locations),
            'selectedProvince' => $province,
        ]);
    }

    public function apiIndex(): \CodeIgniter\HTTP\ResponseInterface
    {
        return $this->response->setJSON($this->locationModel->getActiveLocations());
    }
}
