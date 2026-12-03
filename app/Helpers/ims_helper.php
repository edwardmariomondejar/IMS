<?php

/**
 * DMW Region XII IMS Helper Functions
 * Standardized Tailwind CSS helpers and utilities
 */

if (!function_exists('ims_status_badge')) {
    /**
     * Return Tailwind CSS badge HTML for referral/record status
     */
    function ims_status_badge(string $status): string
    {
        $status = trim($status);
        $classes = match ($status) {
            'Submitted' => 'bg-amber-50 text-amber-800 border-amber-200',
            'Assigned' => 'bg-blue-50 text-blue-800 border-blue-200',
            'Under Review' => 'bg-indigo-50 text-indigo-800 border-indigo-200',
            'Action Taken' => 'bg-teal-50 text-teal-800 border-teal-200',
            'For Additional Information' => 'bg-purple-50 text-purple-800 border-purple-200',
            'Resolved', 'Active' => 'bg-emerald-50 text-emerald-800 border-emerald-200',
            'Inactive' => 'bg-slate-100 text-slate-700 border-slate-300',
            default => 'bg-slate-100 text-slate-800 border-slate-200',
        };

        return '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ' . $classes . '">' . esc($status) . '</span>';
    }
}

if (!function_exists('ims_format_date')) {
    function ims_format_date(?string $dateStr, string $format = 'M d, Y h:i A'): string
    {
        if (!$dateStr) {
            return '—';
        }
        $time = strtotime($dateStr);
        return $time ? date($format, $time) : esc($dateStr);
    }
}

if (!function_exists('ims_current_user')) {
    function ims_current_user(): ?array
    {
        $session = session();
        if (!$session->get('isLoggedIn')) {
            return null;
        }
        return [
            'id'       => $session->get('userId'),
            'username' => $session->get('username'),
            'fullName' => $session->get('fullName'),
            'email'    => $session->get('email'),
            'role'     => $session->get('role'),
            'division' => $session->get('division'),
        ];
    }
}

if (!function_exists('ims_has_role')) {
    function ims_has_role(string ...$roles): bool
    {
        $user = ims_current_user();
        if (!$user) {
            return false;
        }
        return in_array($user['role'], $roles, true);
    }
}
