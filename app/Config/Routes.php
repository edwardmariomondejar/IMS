<?php

namespace Config;

// Create a new instance of our RouteCollection class.
$routes = Services::routes();

/*
 * --------------------------------------------------------------------
 * Router Setup
 * --------------------------------------------------------------------
 */
$routes->setDefaultNamespace('App\Controllers');
$routes->setDefaultController('Home');
$routes->setDefaultMethod('index');
$routes->setTranslateURIDashes(false);
$routes->set404Override();
$routes->setAutoRoute(false);

/*
 * --------------------------------------------------------------------
 * Public Routes (OFW / Public Users - No Login Required)
 * --------------------------------------------------------------------
 */
$routes->get('/', 'Home::index');
$routes->get('services', 'ServicesController::index');
$routes->get('services/(:segment)', 'ServicesController::view/$1');
$routes->get('track', 'TrackController::index');
$routes->post('track', 'TrackController::query');
$routes->get('feedback', 'FeedbackController::index');
$routes->post('feedback', 'FeedbackController::submit');
$routes->get('ohdos-directory', 'OhdosLocationsController::index');
$routes->get('faqs', 'FaqController::index');
$routes->get('calendar-activities', 'ActivityController::index');
$routes->get('chatbot', 'ChatbotController::index');
$routes->post('chatbot/ask', 'ChatbotController::ask');

/*
 * --------------------------------------------------------------------
 * Authentication Routes
 * --------------------------------------------------------------------
 */
$routes->get('login', 'AuthController::login');
$routes->post('login', 'AuthController::attemptLogin');
$routes->match(['get', 'post'], 'logout', 'AuthController::logout');
$routes->get('documents/download/(:segment)', 'DocumentController::download/$1', ['filter' => 'auth']);

/*
 * --------------------------------------------------------------------
 * OHDOS Help Desk Officer Routes (Role: OHDOS)
 * --------------------------------------------------------------------
 */
$routes->group('ohdos', ['filter' => 'role:OHDOS'], static function ($routes) {
    $routes->get('/', 'Ohdos\DashboardController::index');
    $routes->get('dashboard', 'Ohdos\DashboardController::index');
    $routes->get('registered-ofws', 'OfwController::index');
    $routes->get('ofw-assistance', 'OfwAssistanceController::index');
    $routes->post('ofw-assistance', 'OfwAssistanceController::create');
    $routes->get('referrals', 'Ohdos\ReferralController::index');
    $routes->get('referrals/new', 'Ohdos\ReferralController::new');
    $routes->post('referrals/create', 'Ohdos\ReferralController::create');
    $routes->get('referrals/(:segment)', 'Ohdos\ReferralController::show/$1');
    $routes->get('endorsements', 'EndorsementController::index');
    $routes->post('endorsements/create', 'EndorsementController::create');
    $routes->get('reports', 'ReportController::index');
    $routes->get('profile', 'Ohdos\ProfileController::index');
    $routes->post('profile/update', 'Ohdos\ProfileController::update');
});

/*
 * --------------------------------------------------------------------
 * DMW Regional Personnel Routes (Role: DMW Personnel)
 * --------------------------------------------------------------------
 */
$routes->group('dmw', ['filter' => 'role:DMW Personnel'], static function ($routes) {
    $routes->get('/', 'Dmw\DashboardController::index');
    $routes->get('dashboard', 'Dmw\DashboardController::index');
    $routes->get('registered-ofws', 'OfwController::index');
    $routes->get('referrals', 'Dmw\ReferralController::index');
    $routes->get('referrals/(:segment)', 'Dmw\ReferralController::show/$1');
    $routes->post('referrals/(:segment)/update', 'Dmw\ReferralController::update/$1');
    $routes->get('endorsements', 'EndorsementController::index');
    $routes->get('pending-clients', 'ProgramPendingController::index');
});

/*
 * --------------------------------------------------------------------
 * PACD Routes (Role: PACD)
 * --------------------------------------------------------------------
 */
$routes->group('pacd', ['filter' => 'role:PACD'], static function ($routes) {
    $routes->get('/', 'Pacd\DashboardController::index');
    $routes->get('dashboard', 'Pacd\DashboardController::index');
    $routes->post('walk-ins', 'Pacd\WalkInController::create');
});

/*
 * --------------------------------------------------------------------
 * Administrator Routes (Role: Administrator)
 * --------------------------------------------------------------------
 */
$routes->group('admin', ['filter' => 'role:Administrator'], static function ($routes) {
    $routes->get('/', 'Admin\DashboardController::index');
    $routes->get('dashboard', 'Admin\DashboardController::index');
    
    // User Management
    $routes->get('users', 'Admin\UsersController::index');
    $routes->post('users', 'Admin\UsersController::create');
    $routes->post('users/(:segment)/update', 'Admin\UsersController::update/$1');
    $routes->post('users/(:segment)/toggle', 'Admin\UsersController::toggleStatus/$1');
    
    // Admin Settings (Divisions, Programs, Agencies, Signatories, Locations, FAQs)
    $routes->get('settings', 'Admin\SettingsController::index');
    $routes->post('settings/office', 'Admin\SettingsController::updateOffice');
    
    // Admin Settings -> Divisions
    $routes->get('settings/divisions', 'Admin\DivisionsController::index');
    $routes->post('settings/divisions', 'Admin\DivisionsController::create');
    $routes->post('settings/divisions/(:segment)/update', 'Admin\DivisionsController::update/$1');
    $routes->post('settings/divisions/(:segment)/toggle', 'Admin\DivisionsController::toggleStatus/$1');

    // Admin Settings -> Approved DMW Program Information
    $routes->get('settings/programs', 'Admin\ProgramsController::index');
    $routes->post('settings/programs', 'Admin\ProgramsController::create');
    $routes->post('settings/programs/(:segment)/update', 'Admin\ProgramsController::update/$1');
    $routes->post('settings/programs/(:segment)/toggle', 'Admin\ProgramsController::toggleStatus/$1');

    // Admin Settings -> Agencies
    $routes->get('settings/agencies', 'Admin\AgenciesController::index');
    $routes->post('settings/agencies', 'Admin\AgenciesController::create');
    $routes->post('settings/agencies/(:segment)/update', 'Admin\AgenciesController::update/$1');

    // Admin Settings -> Signatories
    $routes->get('settings/signatories', 'Admin\SignatoriesController::index');
    $routes->post('settings/signatories', 'Admin\SignatoriesController::create');
    $routes->post('settings/signatories/(:segment)/update', 'Admin\SignatoriesController::update/$1');

    // Admin Settings -> FAQs
    $routes->get('settings/faqs', 'Admin\FaqController::index');
    $routes->post('settings/faqs', 'Admin\FaqController::create');
    $routes->post('settings/faqs/(:segment)/update', 'Admin\FaqController::update/$1');

    // Audit & Activity Logs
    $routes->get('audit', 'Admin\AuditController::index');
});

/*
 * --------------------------------------------------------------------
 * API Routes (AJAX / REST integration)
 * --------------------------------------------------------------------
 */
$routes->group('api', static function ($routes) {
    // Public endpoints
    $routes->post('chat', 'ChatbotController::apiAsk');
    $routes->get('programs', 'ServicesController::apiIndex');
    $routes->get('divisions', 'Admin\DivisionsController::apiIndex');
    $routes->post('track', 'TrackController::apiQuery');
    $routes->post('feedback', 'FeedbackController::apiSubmit');
    $routes->get('ohdos-locations', 'OhdosLocationsController::apiIndex');
    $routes->get('faqs', 'FaqController::apiIndex');
    $routes->get('faq-categories', 'FaqController::apiCategories');
    $routes->get('activities/public', 'ActivityController::apiPublic');
    $routes->get('regional-office', 'Admin\SettingsController::apiGetOffice');

    // Protected OHDOS / DMW / Admin API endpoints
    $routes->group('referrals', ['filter' => 'auth'], static function ($routes) {
        $routes->get('/', 'Ohdos\ReferralController::apiList');
        $routes->post('/', 'Ohdos\ReferralController::apiCreate');
        $routes->get('(:segment)', 'Ohdos\ReferralController::apiShow/$1');
        $routes->put('(:segment)', 'Dmw\ReferralController::apiUpdate/$1');
    });

    $routes->group('endorsements', ['filter' => 'auth'], static function ($routes) {
        $routes->get('/', 'EndorsementController::apiList');
        $routes->post('/', 'EndorsementController::apiCreate');
        $routes->get('(:segment)', 'EndorsementController::apiShow/$1');
        $routes->put('(:segment)', 'EndorsementController::apiUpdate/$1');
    });

    $routes->group('ofw-assistance', ['filter' => 'auth'], static function ($routes) {
        $routes->get('/', 'OfwAssistanceController::apiList');
        $routes->post('/', 'OfwAssistanceController::apiCreate');
        $routes->get('(:segment)', 'OfwAssistanceController::apiShow/$1');
    });

    $routes->group('admin', ['filter' => 'role:Administrator'], static function ($routes) {
        $routes->get('users', 'Admin\UsersController::apiList');
        $routes->post('users', 'Admin\UsersController::apiCreate');
        $routes->put('users/(:segment)', 'Admin\UsersController::apiUpdate/$1');
        $routes->post('divisions', 'Admin\DivisionsController::apiCreate');
        $routes->put('divisions/(:segment)', 'Admin\DivisionsController::apiUpdate/$1');
        $routes->post('programs', 'Admin\ProgramsController::apiCreate');
        $routes->put('programs/(:segment)', 'Admin\ProgramsController::apiUpdate/$1');
        $routes->post('settings', 'Admin\SettingsController::apiUpdateOffice');
        $routes->post('faqs', 'Admin\FaqController::apiCreate');
        $routes->put('faqs/(:segment)', 'Admin\FaqController::apiUpdate/$1');
        $routes->delete('faqs/(:segment)', 'Admin\FaqController::apiDelete/$1');
    });
});
