<?php

namespace App\Controllers;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\CLIRequest;
use CodeIgniter\HTTP\IncomingRequest;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Psr\Log\LoggerInterface;
use App\Models\RegionalOfficeModel;

/**
 * BaseController provides a convenient place for loading components
 * and performing functions that are needed by all your controllers.
 */
abstract class BaseController extends Controller
{
    /**
     * Instance of the main Request object.
     *
     * @var CLIRequest|IncomingRequest
     */
    protected $request;

    /**
     * An array of helpers to be loaded automatically upon
     * class instantiation. These helpers will be available
     * to all other controllers that extend BaseController.
     *
     * @var list<string>
     */
    protected $helpers = ['url', 'form', 'html', 'ims'];

    /**
     * Regional office info (single source of truth for footers/layouts)
     */
    protected array $regionalOffice = [];

    /**
     * Be sure to declare properties for any property fetch you initialized.
     * The creation of dynamic property is deprecated in PHP 8.2.
     */
    protected $session;

    /**
     * @return void
     */
    public function initController(RequestInterface $request, ResponseInterface $response, LoggerInterface $logger)
    {
        // Do Not Edit This Line
        parent::initController($request, $response, $logger);

        // Preload session
        $this->session = \Config\Services::session();

        // Load regional office details
        $officeModel = new RegionalOfficeModel();
        $this->regionalOffice = $officeModel->getInfo();
    }

    /**
     * Helper to render full view with main layout
     */
    protected function render(string $view, array $data = [], string $layout = 'layouts/main'): string
    {
        $data['regionalOffice'] = $this->regionalOffice;
        $data['currentUser'] = ims_current_user();
        $data['title'] = $data['title'] ?? 'DMW Region XII - Inquiry Management System (IMS)';
        $data['content'] = view($view, $data);

        return view($layout, $data);
    }
}
