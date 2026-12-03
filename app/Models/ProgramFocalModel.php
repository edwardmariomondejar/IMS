<?php

namespace App\Models;

use CodeIgniter\Model;

class ProgramFocalModel extends Model
{
    protected $table = 'approved_program_focals';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'program_id',
        'user_id',
        'created_at',
        'updated_at',
    ];

    /**
     * Get all active focal users assigned to a program
     */
    public function getFocalsByProgram(string $programId): array
    {
        return $this->db->table('approved_program_focals')
            ->select('approved_program_focals.*, users.fullName, users.email, users.division, users.role, users.status')
            ->join('users', 'users.id = approved_program_focals.user_id')
            ->where('approved_program_focals.program_id', $programId)
            ->where('users.status', 'Active')
            ->orderBy('users.fullName', 'ASC')
            ->get()
            ->getResultArray();
    }

    /**
     * Get all programs assigned to a particular focal personnel
     */
    public function getProgramsByFocal(string $userId): array
    {
        return $this->db->table('approved_program_focals')
            ->select('approved_program_focals.*, approved_programs.name, approved_programs.acronym, approved_programs.status')
            ->join('approved_programs', 'approved_programs.id = approved_program_focals.program_id')
            ->where('approved_program_focals.user_id', $userId)
            ->get()
            ->getResultArray();
    }

    /**
     * Sync focal relationships for a program inside a transaction
     */
    public function syncProgramFocals(string $programId, array $userIds): bool
    {
        $this->db->transStart();

        // Delete existing relationships for this program
        $this->where('program_id', $programId)->delete();

        // Insert unique authorized user IDs
        $uniqueUserIds = array_unique(array_filter(array_map('trim', $userIds)));
        $now = date('Y-m-d H:i:s');

        foreach ($uniqueUserIds as $userId) {
            $this->insert([
                'id'         => 'apf-' . uniqid(),
                'program_id' => $programId,
                'user_id'    => $userId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $this->db->transComplete();

        return $this->db->transStatus();
    }
}
