/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Mail, X, ExternalLink, Clock, ShieldCheck, Inbox } from 'lucide-react';
import { api } from '../../services/api';
import { EmailNotification } from '../../types';

interface EmailNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFeedbackLink: (referenceNumber: string, token?: string) => void;
}

export const EmailNotificationModal: React.FC<EmailNotificationModalProps> = ({
  isOpen,
  onClose,
  onSelectFeedbackLink
}) => {
  const [emails, setEmails] = useState<EmailNotification[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<EmailNotification | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadEmails();
    }
  }, [isOpen]);

  const loadEmails = async () => {
    setLoading(true);
    try {
      const data = await api.getSentEmails();
      setEmails(data);
      if (data.length > 0) {
        setSelectedEmail(data[data.length - 1]); // default to most recent
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full border border-slate-300 overflow-hidden my-8 flex flex-col h-[600px]">
        {/* Modal Header */}
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-base">Outbound Email Dispatch Simulator (Section 15)</h3>
              <p className="text-xs text-blue-200">
                Automatic feedback notifications dispatched to OFW email addresses upon case resolution
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white p-1 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content split */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Email list sidebar */}
          <div className="w-full md:w-1/3 border-r border-slate-200 overflow-y-auto bg-slate-50">
            <div className="p-3 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Inbox className="w-3.5 h-3.5 text-blue-700" />
              <span>Sent Outbox ({emails.length})</span>
            </div>
            {emails.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No outbound emails sent yet. Resolve a referral in DMW Personnel dashboard to trigger an email.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {emails.slice().reverse().map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedEmail(m)}
                    className={`w-full text-left p-3 text-xs transition-colors cursor-pointer ${
                      selectedEmail?.id === m.id
                        ? 'bg-blue-100/70 border-l-4 border-blue-800'
                        : 'hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-semibold text-slate-900 truncate">
                      To: {m.recipientEmail}
                    </div>
                    <div className="font-mono text-blue-800 text-[11px]">
                      {m.referenceNumber}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(m.dateSent).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Email view pane */}
          <div className="flex-1 p-6 overflow-y-auto bg-white flex flex-col justify-between">
            {selectedEmail ? (
              <div className="space-y-4">
                {/* Email Header Metadata */}
                <div className="border-b border-slate-200 pb-3 text-xs space-y-1">
                  <div><span className="text-slate-500">From:</span> <strong>DMW Region XII System &lt;no-reply@dmw.gov.ph&gt;</strong></div>
                  <div><span className="text-slate-500">To:</span> <strong>{selectedEmail.recipientEmail}</strong></div>
                  <div><span className="text-slate-500">Subject:</span> <strong className="text-slate-900">{selectedEmail.subject}</strong></div>
                  <div><span className="text-slate-500">Date:</span> <span className="text-slate-600">{new Date(selectedEmail.dateSent).toLocaleString()}</span></div>
                </div>

                {/* Email Body as modeled exactly in Section 15 */}
                <div className="bg-slate-50 p-5 rounded-lg border border-slate-200 text-slate-800 text-xs sm:text-sm space-y-3 font-sans">
                  <p>Dear <strong>{selectedEmail.recipientName}</strong>,</p>
                  <p>
                    Your concern with reference number <strong className="font-mono text-blue-900">{selectedEmail.referenceNumber}</strong> has been addressed.
                  </p>
                  <p>
                    We would appreciate your feedback regarding the assistance you received.
                  </p>

                  <div className="py-2">
                    <button
                      onClick={() => {
                        onClose();
                        onSelectFeedbackLink(selectedEmail.referenceNumber, selectedEmail.feedbackToken);
                      }}
                      className="bg-blue-800 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded shadow-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>Provide Feedback</span>
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-600">
                    Thank you for helping us improve our services.
                  </p>
                  <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
                    <strong>Department of Migrant Workers – Regional Office XII</strong><br />
                    Koronadal City, South Cotabato, Philippines
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Verified link target: Direct pre-authorized feedback form for {selectedEmail.referenceNumber}</span>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                Select an email from the sent outbox to inspect the message.
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button
                onClick={onClose}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
              >
                Close Outbox
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
