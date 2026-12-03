<?php

namespace App\Models;

use CodeIgniter\Model;

class OhdosLocationModel extends Model
{
    protected $table = 'ohdos_locations';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'province',
        'municipalityCity',
        'locationName',
        'officeHall',
        'deskOfficer',
        'operatingHours',
        'address',
        'contactNumber',
        'officialEmail',
        'notes',
        'status',
        'created_at',
        'updated_at',
    ];

    public function getActiveLocations(): array
    {
        return $this->where('status !=', 'Inactive')
                    ->orderBy('province', 'ASC')
                    ->orderBy('municipalityCity', 'ASC')
                    ->findAll();
    }
}
