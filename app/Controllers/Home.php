<?php

namespace App\Controllers;

use App\Models\ApprovedProgramModel;
use App\Models\OhdosLocationModel;

class Home extends BaseController
{
    public function index(): string
    {
        $programModel = new ApprovedProgramModel();
        $ohdosModel = new OhdosLocationModel();

        $featuredPrograms = array_slice($programModel->getActivePrograms(), 0, 4);
        $ohdosLocations = array_slice($ohdosModel->getActiveLocations(), 0, 6);

        return $this->render('public/home', [
            'title'            => 'DMW Region XII - OFW Inquiry & Referral System',
            'featuredPrograms' => $featuredPrograms,
            'ohdosLocations'   => $ohdosLocations,
        ]);
    }
}
