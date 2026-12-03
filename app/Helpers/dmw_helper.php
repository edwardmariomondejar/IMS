<?php

if (! function_exists('dmw_status_badge')) {
    /**
     * Render standardized Tailwind CSS status badge
     */
    function dmw_status_badge(string $status): string
    {
        $statusClean = trim($status);

        $styles = [
            'Draft'                       => 'bg-slate-100 text-slate-700 border-slate-200',
            'Submitted'                   => 'bg-blue-50 text-blue-700 border-blue-200',
            'Assigned'                    => 'bg-indigo-50 text-indigo-700 border-indigo-200',
            'Under Review'                => 'bg-amber-50 text-amber-700 border-amber-200',
            'Action Taken'                => 'bg-purple-50 text-purple-700 border-purple-200',
            'For Additional Information'  => 'bg-orange-50 text-orange-700 border-orange-200',
            'Resolved'                    => 'bg-emerald-50 text-emerald-700 border-emerald-200',
            'Approved'                    => 'bg-emerald-50 text-emerald-700 border-emerald-200',
            'Disapproved'                 => 'bg-rose-50 text-rose-700 border-rose-200',
            'Active'                      => 'bg-emerald-50 text-emerald-700 border-emerald-200',
            'Inactive'                    => 'bg-slate-100 text-slate-500 border-slate-200',
        ];

        $class = $styles[$statusClean] ?? 'bg-slate-100 text-slate-700 border-slate-200';

        return sprintf(
            '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border %s">%s</span>',
            esc($class),
            esc($statusClean)
        );
    }
}

if (! function_exists('dmw_format_tracking_code')) {
    /**
     * Format tracking code securely
     */
    function dmw_format_tracking_code(string $code): string
    {
        return strtoupper(trim($code));
    }
}
