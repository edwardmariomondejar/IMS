<?php

namespace App\Models;

use CodeIgniter\Model;

class DivisionModel extends Model
{
    protected $table = 'divisions';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $useSoftDeletes = false;
    protected $allowedFields = [
        'id',
        'name',
        'code',
        'description',
        'focalPerson',
        'email',
        'status',
        'created_at',
        'updated_at',
    ];

    protected bool $allowEmptyInserts = false;
    protected bool $updateOnlyChanged = true;

    protected $validationRules = [
        'name'        => 'required|min_length[2]|max_length[100]',
        'description' => 'required',
        'status'      => 'permit_empty|in_list[Active,Inactive]',
    ];

    protected $validationMessages = [];
    protected $skipValidation = false;

    /**
     * Retrieve all active divisions for assignment & filtering
     */
    public function getActiveDivisions(): array
    {
        return $this->where('status', 'Active')->orderBy('name', 'ASC')->findAll();
    }

    /**
     * Find division by name or code
     */
    public function findByNameOrCode(string $term): ?array
    {
        return $this->groupStart()
                    ->where('name', $term)
                    ->orWhere('code', $term)
                    ->groupEnd()
                    ->first();
    }

    /**
     * Toggle division status (Active <-> Inactive)
     */
    public function toggleStatus(string $id): bool
    {
        $division = $this->find($id);
        if (!$division) {
            return false;
        }

        $newStatus = ($division['status'] === 'Active') ? 'Inactive' : 'Active';
        return $this->update($id, ['status' => $newStatus]);
    }
}
