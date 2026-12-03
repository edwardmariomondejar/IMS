<?php

namespace App\Models;

use CodeIgniter\Model;

class OFWModel extends Model
{
    protected $table = 'ofws';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'ofwId',
        'name',
        'contactNumber',
        'email',
        'municipalityCity',
        'passportNumber',
        'countryOfEmployment',
        'dateRegistered',
        'created_at',
        'updated_at',
    ];

    public function findOrCreateByNameAndContact(array $data): array
    {
        $existing = $this->where('name', $data['name'])
                         ->where('contactNumber', $data['contactNumber'])
                         ->first();

        if ($existing) {
            return $existing;
        }

        $id = 'ofw-' . uniqid();
        $ofwId = 'OFW-12-' . date('Y') . '-' . str_pad((string) mt_rand(1, 9999), 4, '0', STR_PAD_LEFT);
        
        $record = [
            'id'                  => $id,
            'ofwId'               => $ofwId,
            'name'                => $data['name'],
            'contactNumber'       => $data['contactNumber'],
            'email'               => $data['email'] ?? '',
            'municipalityCity'    => $data['municipalityCity'] ?? '',
            'passportNumber'      => $data['passportNumber'] ?? '',
            'countryOfEmployment' => $data['countryOfEmployment'] ?? '',
            'dateRegistered'      => date('Y-m-d'),
        ];

        $this->insert($record);
        return $record;
    }
}
