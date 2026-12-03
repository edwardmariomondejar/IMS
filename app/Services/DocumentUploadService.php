<?php

namespace App\Services;

class DocumentUploadService
{
    /**
     * Allowed MIME types for supporting documents
     */
    protected array $allowedMimes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    /**
     * Allowed file extensions
     */
    protected array $allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx'];

    /**
     * Maximum file size in bytes (10MB)
     */
    protected int $maxSizeBytes = 10485760;

    /**
     * Validate an uploaded file for security compliance
     */
    public function validateFile(\CodeIgniter\HTTP\Files\UploadedFile $file): ?string
    {
        if (!$file->isValid()) {
            return $file->getErrorString();
        }

        if ($file->getSize() > $this->maxSizeBytes) {
            return 'File size exceeds maximum allowed limit of 10MB.';
        }

        $ext = strtolower($file->getExtension());
        if (!in_array($ext, $this->allowedExtensions, true)) {
            return 'File type not permitted. Only PDF, JPEG, PNG, and DOC/DOCX files are accepted.';
        }

        $mime = $file->getMimeType();
        if (!in_array($mime, $this->allowedMimes, true)) {
            return 'Invalid file format detected.';
        }

        return null;
    }

    /**
     * Process and store file
     */
    public function processUpload(\CodeIgniter\HTTP\Files\UploadedFile $file, string $referralId = ''): array
    {
        $newName = $file->getRandomName();
        $targetDir = WRITEPATH . 'uploads' . DIRECTORY_SEPARATOR . 'documents';
        
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $htaccessPath = $targetDir . DIRECTORY_SEPARATOR . '.htaccess';
        if (!is_file($htaccessPath)) {
            @file_put_contents($htaccessPath, "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n</IfModule>\n");
        }

        $file->move($targetDir, $newName);

        return [
            'id'         => 'doc-' . uniqid(),
            'referralId' => $referralId,
            'fileName'   => $file->getClientName(),
            'storedName' => $newName,
            'fileType'   => $file->getClientMimeType(),
            'fileSize'   => round($file->getSize() / 1024, 1) . ' KB',
            'uploadDate' => date('Y-m-d H:i:s'),
            'fileUrl'    => base_url('documents/download/' . $newName),
        ];
    }
}
