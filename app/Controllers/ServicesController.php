<?php

namespace App\Controllers;

use App\Models\ApprovedProgramModel;
use App\Models\DivisionModel;

class ServicesController extends BaseController
{
    protected ApprovedProgramModel $programModel;
    protected DivisionModel $divisionModel;

    public function __construct()
    {
        $this->programModel = new ApprovedProgramModel();
        $this->divisionModel = new DivisionModel();
    }

    /**
     * Public DMW Programs & Services Catalog
     */
    public function index(): string
    {
        $selectedDivision = $this->request->getGet('division') ?? 'All';
        $search = $this->request->getGet('search') ?? '';

        $allPrograms = $this->programModel->getActivePrograms();
        $divisions = $this->divisionModel->getActiveDivisions();

        $filtered = array_filter($allPrograms, function ($prog) use ($selectedDivision, $search) {
            $matchDivision = ($selectedDivision === 'All') || 
                             (($prog['contactDivision'] ?? '') === $selectedDivision);

            $matchSearch = true;
            if ($search !== '') {
                $term = strtolower($search);
                $name = strtolower($prog['name'] ?? '');
                $acronym = strtolower($prog['acronym'] ?? '');
                $desc = strtolower($prog['shortDescription'] ?? $prog['description'] ?? '');
                $matchSearch = (strpos($name, $term) !== false) || 
                               (strpos($acronym, $term) !== false) || 
                               (strpos($desc, $term) !== false);
            }

            return $matchDivision && $matchSearch;
        });

        return $this->render('public/services', [
            'title'            => 'Approved Programs & Services - DMW Region XII',
            'programs'         => array_values($filtered),
            'divisions'        => $divisions,
            'selectedDivision' => $selectedDivision,
            'search'           => $search,
        ]);
    }

    /**
     * Single Program Detail view
     */
    public function view(string $id): string|\CodeIgniter\HTTP\RedirectResponse
    {
        $program = $this->programModel->find($id);
        if (!$program || ($program['status'] ?? '') === 'Inactive') {
            return redirect()->to(base_url('services'))->with('error', 'Program record not found or no longer active.');
        }

        return $this->render('public/program_detail', [
            'title'   => "{$program['name']} - DMW Region XII",
            'program' => $program,
        ]);
    }

    /**
     * JSON API Endpoint
     */
    public function apiIndex(): \CodeIgniter\HTTP\ResponseInterface
    {
        $programs = $this->programModel->getActivePrograms();
        return $this->response->setJSON($programs);
    }
}
