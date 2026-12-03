<?php

namespace App\Services;

class TrackingService
{
    /**
     * Generate cryptographically secure Special Tracking Code: MAYA-XXXX-XXXX
     * Excludes ambiguous characters (0, 1, I, O)
     */
    public function generateTrackingCode(): string
    {
        $charset = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
        $pick = function (int $len) use ($charset) {
            $res = '';
            $bytes = random_bytes($len);
            for ($i = 0; $i < $len; $i++) {
                $res .= $charset[ord($bytes[$i]) % strlen($charset)];
            }
            return $res;
        };

        return sprintf('MAYA-%s-%s', $pick(4), $pick(4));
    }

    /**
     * Validate tracking format
     */
    public function isValidFormat(string $input): bool
    {
        $clean = strtoupper(trim($input));
        // Matches reference number e.g. DMW12-2026-000001 or tracking code MAYA-XXXX-XXXX
        if (preg_match('/^DMW12-\d{4}-\d{6}$/i', $clean)) return true;
        if (preg_match('/^MAYA-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/i', $clean)) return true;
        return false;
    }
}
