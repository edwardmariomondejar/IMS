<?php

namespace App\Controllers;

use App\Services\ChatbotService;

class ChatbotController extends BaseController
{
    protected ChatbotService $chatbotService;

    public function __construct()
    {
        $this->chatbotService = new ChatbotService();
    }

    /**
     * Ask MAYA Public Interface
     */
    public function index(): string
    {
        return $this->render('public/chatbot', [
            'title' => 'Ask MAYA - DMW Region XII Virtual Assistant'
        ]);
    }

    /**
     * Form submit or POST action
     */
    public function ask(): \CodeIgniter\HTTP\ResponseInterface
    {
        $query = $this->request->getPost('query') ?? '';
        $result = $this->chatbotService->answerQuery((string) $query);

        return $this->response->setJSON($result);
    }

    /**
     * API JSON Endpoint (/api/chat)
     */
    public function apiAsk(): \CodeIgniter\HTTP\ResponseInterface
    {
        $json = $this->request->getJSON(true) ?? [];
        $query = $json['query'] ?? $this->request->getPost('query') ?? '';

        if (trim($query) === '') {
            return $this->response->setJSON([
                'answer' => 'Please enter a question or topic about DMW programs.',
                'matchedPrograms' => [],
                'suggestions' => ['What livelihood programs are available?', 'Tell me about SPIMS']
            ]);
        }

        $result = $this->chatbotService->answerQuery($query);
        return $this->response->setJSON($result);
    }
}
