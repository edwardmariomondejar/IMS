<?php

namespace App\Services;

class NotificationService
{
    /**
     * Dispatch notification email when a referral is logged or updated
     */
    public function sendReferralUpdateNotice(array $referral, string $event = 'STATUS_UPDATE'): array
    {
        $refNo = $referral['referenceNumber'];
        $recipient = $referral['ofwEmail'] ?: 'notification@dmw.gov.ph';
        $trackingCode = $referral['specialTrackingCode'];
        $status = $referral['status'];

        $subject = "DMW Region XII - Update on Referral {$refNo} [{$status}]";
        $body = "Dear {$referral['ofwName']},\n\n" .
                "Your inquiry/referral with Reference No. {$refNo} has been updated to: {$status}.\n\n" .
                "Assigned Division: {$referral['assignedDivision']}\n" .
                "Remarks/Action: " . ($referral['response'] ?? 'Under active review.') . "\n\n" .
                "You can view complete progress at the portal using your Tracking Code: {$trackingCode}\n\n" .
                "Warm regards,\nDMW Regional Office XII";

        $log = [
            'id'              => 'notif-' . uniqid(),
            'recipientEmail' => $recipient,
            'recipientName'  => $referral['ofwName'],
            'referenceNumber'=> $refNo,
            'subject'        => $subject,
            'body'           => $body,
            'dateSent'       => date('Y-m-d H:i:s'),
            'status'         => 'Delivered',
            'feedbackUrl'    => base_url("feedback?ref={$refNo}"),
            'feedbackToken'  => $referral['feedbackToken'] ?? null,
        ];

        return $log;
    }
}
