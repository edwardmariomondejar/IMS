<?php

namespace App\Services;

use Config\Services;

class NotificationService
{
    /**
     * Dispatch notification email when a referral is logged or updated.
     * Uses configured SMTP settings only when both recipient email and mail sender are present.
     */
    public function sendReferralUpdateNotice(array $referral, string $event = 'STATUS_UPDATE'): array
    {
        $refNo = (string) ($referral['referenceNumber'] ?? '');
        $recipient = trim((string) ($referral['ofwEmail'] ?? ''));
        $trackingCode = (string) ($referral['specialTrackingCode'] ?? '');
        $status = (string) ($referral['status'] ?? '');
        $token = trim((string) ($referral['feedbackToken'] ?? ''));

        $trackUrl = base_url('track');
        $feedbackQuery = 'ref=' . rawurlencode($refNo) . ($token !== '' ? '&token=' . rawurlencode($token) : '');
        $feedbackUrl = base_url('feedback?' . $feedbackQuery);

        $subject = "DMW Region XII - Update on Referral {$refNo} [{$status}]";
        $body = "Dear {$referral['ofwName']},\n\n" .
                "Your inquiry/referral with Reference No. {$refNo} has been updated to: {$status}.\n\n" .
                "Assigned Division: {$referral['assignedDivision']}\n" .
                "Remarks/Action: " . ($referral['response'] ?: 'Under active review.') . "\n\n" .
                "You can view complete progress at {$trackUrl} using your Tracking Code: {$trackingCode}\n" .
                "Feedback Link: {$feedbackUrl}\n\n" .
                "Warm regards,\nDMW Regional Office XII";

        $deliveryStatus = 'Skipped';
        if ($recipient !== '' && filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            $emailConfig = config('Email');
            if (!empty($emailConfig->fromEmail) && !empty($emailConfig->SMTPHost)) {
                try {
                    $email = Services::email();
                    $email->setFrom($emailConfig->fromEmail, $emailConfig->fromName ?: 'DMW Region XII IMS');
                    $email->setTo($recipient);
                    $email->setSubject($subject);
                    $email->setMessage($body);
                    $deliveryStatus = $email->send() ? 'Delivered' : 'Failed';
                } catch (\Throwable $e) {
                    log_message('error', 'Referral notification email dispatch failed: {message}', ['message' => $e->getMessage()]);
                    $deliveryStatus = 'Failed';
                }
            } else {
                $deliveryStatus = 'Pending Mail Config';
            }
        }

        return [
            'id'              => 'notif-' . uniqid(),
            'event'           => $event,
            'recipientEmail'  => $recipient,
            'recipientName'   => $referral['ofwName'] ?? '',
            'referenceNumber' => $refNo,
            'subject'         => $subject,
            'body'            => $body,
            'dateSent'        => date('Y-m-d H:i:s'),
            'status'          => $deliveryStatus,
            'trackUrl'        => $trackUrl,
            'feedbackUrl'     => $feedbackUrl,
            'feedbackToken'   => $token !== '' ? $token : null,
        ];
    }
}
