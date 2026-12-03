<?php

namespace App\Models;

use CodeIgniter\Model;

class ApprovedProgramModel extends Model
{
    protected $table = 'approved_programs';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'name',
        'acronym',
        'program_focal_id',
        'shortDescription',
        'fullDescription',
        'description',
        'targetBeneficiaries',
        'eligibility',
        'basicRequirementsText',
        'requirements',
        'servicesProvided',
        'benefits',
        'howToApply',
        'contactInfo',
        'contactDivision',
        'keywords',
        'status',
        'lastUpdated',
        'created_at',
        'updated_at',
    ];

    protected $validationRules = [
        'name'             => 'required|min_length[3]|max_length[150]',
        'shortDescription' => 'required',
        'fullDescription'  => 'required',
        'program_focal_id' => 'permit_empty',
        'status'           => 'permit_empty|in_list[Active,Inactive]',
    ];

    /**
     * Get active programs for public services & chatbot
     */
    public function getActivePrograms(): array
    {
        return $this->where('status !=', 'Inactive')
                    ->orderBy('name', 'ASC')
                    ->findAll();
    }

    /**
     * Get program by ID with its configured focals
     */
    public function getProgramWithFocals(string $id): ?array
    {
        $prog = $this->find($id);
        if (!$prog) return null;

        $focalModel = new ProgramFocalModel();
        $prog['focals'] = $focalModel->getFocalsByProgram($id);
        return $prog;
    }

    /**
     * Get all programs with their configured focals joined
     */
    public function getAllWithFocals(): array
    {
        $programs = $this->orderBy('name', 'ASC')->findAll();
        $focalModel = new ProgramFocalModel();
        foreach ($programs as &$p) {
            $p['focals'] = $focalModel->getFocalsByProgram($p['id']);
        }
        return $programs;
    }

    /**
     * Search programs by keyword or text query
     */
    public function searchApprovedPrograms(string $query): array
    {
        $term = trim(strtolower($query));
        if ($term === '') {
            return $this->getActivePrograms();
        }

        $all = $this->getActivePrograms();
        $results = [];

        foreach ($all as $prog) {
            $score = 0;
            $name = strtolower($prog['name'] ?? '');
            $acronym = strtolower($prog['acronym'] ?? '');
            $keywords = strtolower(is_array($prog['keywords'] ?? null) ? implode(' ', $prog['keywords']) : ($prog['keywords'] ?? ''));
            $desc = strtolower($prog['fullDescription'] ?? $prog['description'] ?? '');

            if (strpos($name, $term) !== false) $score += 50;
            if ($acronym !== '' && $acronym !== '—' && strpos($term, $acronym) !== false) $score += 60;
            if (strpos($keywords, $term) !== false) $score += 30;
            if (strpos($desc, $term) !== false) $score += 20;

            // Word token match
            $words = explode(' ', $term);
            foreach ($words as $w) {
                if (strlen($w) > 3) {
                    if (strpos($name, $w) !== false) $score += 15;
                    if (strpos($keywords, $w) !== false) $score += 10;
                    if (strpos($desc, $w) !== false) $score += 5;
                }
            }

            if ($score > 15) {
                $prog['_score'] = $score;
                $results[] = $prog;
            }
        }

        usort($results, fn($a, $b) => ($b['_score'] ?? 0) <=> ($a['_score'] ?? 0));
        return $results;
    }

    /**
     * Toggle status (Active / Inactive)
     */
    public function toggleStatus(string $id): bool
    {
        $program = $this->find($id);
        if (!$program) {
            return false;
        }

        $newStatus = ($program['status'] === 'Active') ? 'Inactive' : 'Active';
        return $this->update($id, [
            'status'      => $newStatus,
            'lastUpdated' => date('Y-m-d')
        ]);
    }
}
