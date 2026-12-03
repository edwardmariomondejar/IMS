<?php

namespace App\Controllers;

use App\Models\ReferralModel;
use CodeIgniter\HTTP\ResponseInterface;

class DocumentController extends BaseController
{
    /**
     * Serve uploaded referral supporting documents only to authorized portal users.
     */
    public function download(string $fileName): ResponseInterface
    {
        $user = ims_current_user();
        if (!$user) {
            return $this->response->setStatusCode(401)->setBody('Authentication required.');
        }

        $safeName = basename(trim($fileName));
        if ($safeName === '' || !preg_match('/^[A-Za-z0-9._-]+$/', $safeName)) {
            return $this->response->setStatusCode(400)->setBody('Invalid document identifier.');
        }

        $baseDir = realpath(WRITEPATH . 'uploads' . DIRECTORY_SEPARATOR . 'documents');
        if ($baseDir === false) {
            return $this->response->setStatusCode(404)->setBody('Document storage not initialized.');
        }

        $fullPath = realpath($baseDir . DIRECTORY_SEPARATOR . $safeName);
        if ($fullPath === false || !str_starts_with($fullPath, $baseDir . DIRECTORY_SEPARATOR) || !is_file($fullPath)) {
            return $this->response->setStatusCode(404)->setBody('Document not found.');
        }

        // Verify caller is authorized to view a referral that references this document
        if (!$this->isUserAuthorizedForDocument($user, $safeName)) {
            return $this->response->setStatusCode(403)->setBody('Access denied.');
        }

        $clientFileName = $this->resolveClientFileName($safeName) ?? $safeName;
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($fullPath) ?: 'application/octet-stream';

        $this->response
            ->setHeader('X-Content-Type-Options', 'nosniff')
            ->setHeader('Cache-Control', 'private, no-store, max-age=0');

        return $this->response->download($fullPath, null)->setFileName($clientFileName)->setContentType($mime);
    }

    private function isUserAuthorizedForDocument(array $user, string $storedName): bool
    {
        $role = (string) ($user['role'] ?? '');
        if ($role === 'Administrator' || $role === 'PACD') {
            return true;
        }

        $referralModel = new ReferralModel();
        $matches = $referralModel->like('documents', $storedName)->findAll();
        if (empty($matches)) {
            return false;
        }

        foreach ($matches as $referral) {
            if ($role === 'OHDOS' && ($referral['ohdosUserId'] ?? '') === ($user['id'] ?? '')) {
                return true;
            }
            if ($role === 'DMW Personnel') {
                $sameDivision = ($referral['assignedDivision'] ?? '') === ($user['division'] ?? '');
                $assignedToUser = ($referral['assignedDmwPersonnelId'] ?? '') === ($user['id'] ?? '');
                if ($sameDivision || $assignedToUser) {
                    return true;
                }
            }
        }

        return false;
    }

    private function resolveClientFileName(string $storedName): ?string
    {
        $referralModel = new ReferralModel();
        $matches = $referralModel->like('documents', $storedName)->findAll();
        foreach ($matches as $referral) {
            $docs = is_string($referral['documents'] ?? null)
                ? (json_decode($referral['documents'], true) ?? [])
                : ($referral['documents'] ?? []);
            foreach ($docs as $doc) {
                $docUrl = (string) ($doc['fileUrl'] ?? '');
                $docStored = (string) ($doc['storedName'] ?? basename($docUrl));
                if ($docStored === $storedName && !empty($doc['fileName'])) {
                    return basename((string) $doc['fileName']);
                }
            }
        }

        return null;
    }
}
