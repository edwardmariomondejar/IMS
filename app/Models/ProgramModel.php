<?php

namespace App\Models;

use CodeIgniter\Model;

class ProgramModel extends Model
{
    protected $table            = 'programs';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = false;
    protected $returnType       = 'array';
    protected $allowedFields    = [
        'id',
        'name',
        'acronym',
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
    ];

    protected $validationRules = [
        'name'            => 'required|min_length[3]|max_length[255]',
        'contactDivision' => 'required',
        'status'          => 'required|in_list[Active,Inactive]',
    ];

    /**
     * Search active programs based on query keyword
     */
    public function searchActivePrograms(string $query): array
    {
        $query = strtolower(trim($query));
        $programs = $this->where('status', 'Active')->findAll();
        
        if (empty($query)) {
            return $programs;
        }

        return array_values(array_filter($programs, function ($p) use ($query) {
            $haystack = strtolower($p['name'] . ' ' . ($p['acronym'] ?? '') . ' ' . ($p['description'] ?? '') . ' ' . ($p['targetBeneficiaries'] ?? ''));
            return str_contains($haystack, $query);
        }));
    }
}
