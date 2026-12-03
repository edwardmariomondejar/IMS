<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;
use CodeIgniter\Validation\StrictRules\CreditCardRules;
use CodeIgniter\Validation\StrictRules\FileRules;
use CodeIgniter\Validation\StrictRules\FormatRules;
use CodeIgniter\Validation\StrictRules\Rules;

class Validation extends BaseConfig
{
    /**
     * Stores the classes that contain the
     * rules that are available.
     */
    public array $ruleSets = [
        Rules::class,
        FormatRules::class,
        FileRules::class,
        CreditCardRules::class,
    ];

    /**
     * Specifies the views that are used to display the
     * errors.
     */
    public array $templates = [
        'list'   => 'CodeIgniter\Validation\Views\list',
        'single' => 'CodeIgniter\Validation\Views\single',
    ];

    // --------------------------------------------------------------------
    // Rules
    // --------------------------------------------------------------------
    
    /**
     * User Login Validation Rules
     */
    public array $login = [
        'username' => [
            'rules'  => 'required|min_length[3]|max_length[50]',
            'errors' => [
                'required' => 'Username is required.',
            ]
        ],
        'password' => [
            'rules'  => 'required|min_length[4]',
            'errors' => [
                'required' => 'Password is required.',
            ]
        ]
    ];

    /**
     * Referral Creation Rules (OHDOS Desk)
     */
    public array $referral = [
        'ofwName' => [
            'rules'  => 'required|min_length[3]|max_length[150]',
            'errors' => ['required' => 'OFW Full Name is required.']
        ],
        'ofwContact' => [
            'rules'  => 'required|min_length[7]|max_length[20]',
            'errors' => ['required' => 'Valid contact number is required.']
        ],
        'ofwEmail' => [
            'rules'  => 'permit_empty|valid_email',
            'errors' => ['valid_email' => 'Please provide a valid email address.']
        ],
        'ofwMunicipalityCity' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Please select the municipality or city in Region XII.']
        ],
        'concernCategory' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Please select a concern category.']
        ],
        'concern' => [
            'rules'  => 'required|min_length[10]',
            'errors' => ['required' => 'Detailed description of the concern is required.']
        ]
    ];

    /**
     * Division Validation Rules
     */
    public array $division = [
        'name' => [
            'rules'  => 'required|min_length[2]|max_length[100]',
            'errors' => ['required' => 'Division name is required.']
        ],
        'code' => [
            'rules'  => 'permit_empty|alpha_numeric_space|max_length[20]',
        ],
        'description' => [
            'rules'  => 'required|min_length[5]',
            'errors' => ['required' => 'Division functional description is required.']
        ]
    ];

    /**
     * Approved DMW Program Validation Rules
     */
    public array $approvedProgram = [
        'name' => [
            'rules'  => 'required|min_length[3]|max_length[150]',
            'errors' => ['required' => 'Program name is required.']
        ],
        'shortDescription' => [
            'rules'  => 'required|min_length[10]|max_length[255]',
            'errors' => ['required' => 'Short summary description is required.']
        ],
        'fullDescription' => [
            'rules'  => 'required|min_length[20]',
            'errors' => ['required' => 'Full program description is required.']
        ],
        'targetBeneficiaries' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Target beneficiaries / Who may avail is required.']
        ],
        'basicRequirementsText' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Basic requirements are required.']
        ],
        'servicesProvided' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Services / Assistance provided is required.']
        ],
        'howToApply' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Application steps / How to apply is required.']
        ],
        'contactInfo' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Contact / referral information is required.']
        ]
    ];

    /**
     * Feedback Validation Rules
     */
    public array $feedback = [
        'referenceNumber' => [
            'rules'  => 'required',
            'errors' => ['required' => 'Valid Reference Number is required.']
        ],
        'satisfactionRating' => [
            'rules'  => 'required|greater_than_equal_to[1]|less_than_equal_to[5]',
            'errors' => ['required' => 'Please provide a rating between 1 and 5.']
        ]
    ];
}
