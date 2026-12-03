<?php

namespace App\Models;

use CodeIgniter\Model;

class RegionalOfficeModel extends Model
{
    protected $table = 'regional_office_info';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'officeName',
        'address',
        'contactNumber',
        'emailAddress',
        'googleMapsUrl',
        'googleMapsEmbedUrl',
        'created_at',
        'updated_at',
    ];

    /**
     * Get the single regional office info record
     */
    public function getInfo(): array
    {
        $info = $this->first();
        if ($info) {
            return $info;
        }

        // Default single source of truth fallback
        return [
            'officeName'         => 'Department of Migrant Workers - Regional Office XII',
            'address'            => 'DMW Building, General Santos City, South Cotabato, Philippines',
            'contactNumber'      => '(083) 552-8246 / 0917-123-4567',
            'emailAddress'       => 'region12@dmw.gov.ph',
            'googleMapsUrl'      => 'https://maps.google.com/?q=DMW+Region+XII+General+Santos+City',
            'googleMapsEmbedUrl' => '',
        ];
    }
}
