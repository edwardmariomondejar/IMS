/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, FileText, CheckCircle2, Clock, Building, UserCheck, Upload, MessageSquare, KeyRound, Copy, ShieldCheck, Share2, Building2, Eye, Plus } from 'lucide-react';
import { Referral, User, AgencyEndorsement } from '../../types';
import { api } from '../../services/api';
import { AgencyEndorsementModal } from '../common/AgencyEndorsementModal';
import { AgencyEndorsementDetailModal } from '../common/AgencyEndorsementDetailModal';

interface ReferralDetailModalProps {
  referral: Referral | null;
  currentUser: User | null;
  onClose: () => void;
  onUpdated: (updatedRef: Referral) => void;
}

export const ReferralDetailModal: React.FC<ReferralDetailModalProps> = ({
  referral,
  currentUser,
  onClose,
  onUpdated
}) => {
  if (!referral) return null;

  const [additionalRemarks, setAdditionalRemarks] = useState('');
  const [newDocName, setNewDocName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Agency Endorsement integration
  const [linkedEndorsements, setLinkedEndorsements] = useState<AgencyEndorsement[]>([]);
  const [showEndorseModal, setShowEndorseModal] = useState(false);
  const [selectedEndorsementDetail, setSelectedEndorsementDetail] = useState<AgencyEndorsement | null>(null);

  useEffect(() => {
    if (referral) {
      loadLinkedEndorsements();
    }
  }, [referral]);

  const loadLinkedEndorsements = async () => {
    try {
      const data = await api.getEndorsements({
        parentRecordId: referral.id
      });
      // Also match by parent reference number
      const matched = data.filter(
        (e) => e.parentRecordId === referral.id || e.parentReferenceNumber === referral.referenceNumber
      );
      setLinkedEndorsements(matched);
    } catch (err) {
      console.warn('Could not load linked endorsements:', err);
    }
  };

  const isOhdos = currentUser?.role === 'OHDOS';
  const isForAdditionalInfo = referral.status === 'For Additional Information';
  const canEndorse = currentUser && ['OHDOS', 'DMW Personnel', 'Administrator', 'PACD'].includes(currentUser.role);

  const handleSendAdditionalInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!additionalRemarks.trim() && !newDocName.trim()) return;

    setSubmitting(true);
    try {
      // Append info to remarks
      const updatedRemarks = referral.remarks
        ? `${referral.remarks}\n[OHDOS Update - ${new Date().toLocaleDateString()}]: ${additionalRemarks.trim()}`
        : `[OHDOS Update - ${new Date().toLocaleDateString()}]: ${additionalRemarks.trim()}`;

      // Transition back to 'Under Review'
      const res = await api.updateReferralAction(referral.id, {
        status: 'Under Review',
        remarks: updatedRemarks,
        response: `OHDOS has supplied additional information/documents. Case is back under review by the ${referral.assignedDivision} Division.`
      });

      setSuccessMsg('Additional information sent to DMW focal personnel. Status updated to Under Review.');
      onUpdated(res.referral);
    } catch (err: any) {
      alert(err.message || 'Failed to submit additional information');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full border border-slate-300 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-blue-300 font-mono">REFERRAL RECORD DETAILS</div>
            <h3 className="font-bold text-lg font-mono">{referral.referenceNumber}</h3>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-white p-1 rounded cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs sm:text-sm">
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Status badge and meta with Endorse Action */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded border border-slate-200">
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-xs text-slate-500 font-medium mr-1">Status:</span>
              <span className="px-2.5 py-1 text-xs font-bold rounded bg-blue-100 text-blue-900 border border-blue-200">
                {referral.status}
              </span>
              {referral.source === 'PACD' && (
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-100 text-teal-900 border border-teal-300">
                  PACD Walk-In
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {canEndorse && (
                <button
                  type="button"
                  onClick={() => setShowEndorseModal(true)}
                  className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3 py-1.5 rounded flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Endorse to Agency</span>
                </button>
              )}
              <span className="text-xs text-slate-500">
                Submitted: {new Date(referral.dateSubmitted).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Special Tracking Code Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                Special Tracking Code (OFW Credential)
              </div>
              <div className="text-lg font-mono font-bold text-emerald-950 mt-0.5 tracking-wider">
                {referral.specialTrackingCode || 'MAYA-XXXX-XXXX'}
              </div>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Provide this code along with Reference No. <strong>{referral.referenceNumber}</strong> to the OFW for online tracking.
              </p>
            </div>
            {referral.specialTrackingCode && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(referral.specialTrackingCode || '');
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="text-xs bg-white hover:bg-emerald-100 text-emerald-800 font-semibold px-3 py-1.5 rounded border border-emerald-300 cursor-pointer flex items-center gap-1 shadow-2xs"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedCode ? 'Copied Code!' : 'Copy Code'}
              </button>
            )}
          </div>

          {/* OFW Information */}
          <div className="border border-slate-200 rounded p-3.5 bg-white space-y-2">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-1">
              OFW Profile
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><span className="text-slate-500">Name:</span> <strong className="text-slate-800">{referral.ofwName}</strong></div>
              <div><span className="text-slate-500">Contact:</span> <strong className="text-slate-800">{referral.ofwContact}</strong></div>
              <div><span className="text-slate-500">Email:</span> <strong className="text-slate-800">{referral.ofwEmail}</strong></div>
              <div><span className="text-slate-500">Municipality/City:</span> <strong className="text-slate-800">{referral.ofwMunicipalityCity}</strong></div>
            </div>
          </div>

          {/* Concern */}
          <div className="border border-slate-200 rounded p-3.5 bg-white space-y-1.5">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Concern Category: <span className="text-blue-900 font-semibold">{referral.concernCategory}</span>
            </div>
            <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-100 leading-relaxed">
              {referral.concern}
            </p>
          </div>

          {/* Assignment & Action Taken */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-200 rounded p-3 bg-slate-50/50">
              <div className="text-slate-500 font-semibold mb-0.5">Assigned Division</div>
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-blue-700" />
                {referral.assignedDivision} Division
              </div>
            </div>
            <div className="border border-slate-200 rounded p-3 bg-slate-50/50">
              <div className="text-slate-500 font-semibold mb-0.5">Assigned Focal Officer</div>
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-700" />
                {referral.assignedDmwPersonnelName || 'Division Focal Pool'}
              </div>
            </div>
          </div>

          {/* Public response / latest update */}
          {referral.response && (
            <div className="bg-blue-50 border border-blue-200 rounded p-3 text-xs">
              <div className="font-bold text-blue-900 mb-1">Public Response / OFW Status Notice:</div>
              <p className="text-slate-800">{referral.response}</p>
            </div>
          )}

          {/* Qualification Assessment Result */}
          {referral.qualificationResult && (
            <div className={`p-3 rounded-lg border text-xs ${
              referral.qualificationResult === 'Not Qualified'
                ? 'bg-red-50 border-red-300 text-red-950'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}>
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Program Assessment: {referral.programAcronym || referral.programName || 'Approved DMW Program'}</span>
                </span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  referral.qualificationResult === 'Not Qualified'
                    ? 'bg-red-200 text-red-900'
                    : 'bg-emerald-200 text-emerald-900'
                }`}>
                  {referral.qualificationResult === 'Not Qualified' ? '✕ Not Qualified' : '✓ Qualified (For Call)'}
                </span>
              </div>
              {referral.qualificationReason && (
                <p className="mt-1 text-slate-700">
                  <strong>Reason: </strong> {referral.qualificationReason}
                </p>
              )}
              {referral.assessedByName && (
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Assessed by: {referral.assessedByName} {referral.qualificationDate ? `• ${new Date(referral.qualificationDate).toLocaleString()}` : ''}
                </p>
              )}
            </div>
          )}

          {/* Action Taken by DMW Personnel */}
          {referral.actionTaken && (
            <div className="bg-emerald-50 border border-emerald-200 rounded p-3 text-xs">
              <div className="font-bold text-emerald-900 mb-1">Action Taken:</div>
              <p className="text-slate-800 whitespace-pre-line">{referral.actionTaken}</p>
            </div>
          )}

          {/* Internal remarks */}
          {referral.remarks && (
            <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs">
              <div className="font-bold text-amber-900 mb-1">DMW Internal Remarks & Case Notes:</div>
              <p className="text-slate-800 whitespace-pre-line">{referral.remarks}</p>
            </div>
          )}

          {/* Supporting documents */}
          <div>
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Attached Supporting Documents:
            </div>
            {(!referral.documents || referral.documents.length === 0) ? (
              <div className="text-xs text-slate-500 italic p-2 bg-slate-50 rounded border border-slate-200">
                No supporting documents were attached at intake.
              </div>
            ) : (
              <div className="space-y-1.5">
                {referral.documents.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-700" />
                      <span className="font-mono font-medium text-slate-800">{doc.fileName}</span>
                      <span className="text-[10px] text-slate-400">({doc.fileSize})</span>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      Uploaded {new Date(doc.uploadDate).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 17 & Page 2: OHDOS responds to requests for additional information */}
          {isOhdos && isForAdditionalInfo && (
            <form onSubmit={handleSendAdditionalInfo} className="bg-amber-50/70 border border-amber-300 rounded-lg p-4 space-y-3">
              <div className="font-bold text-xs text-amber-950 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-amber-700" />
                DMW Personnel Requested Additional Information
              </div>
              <p className="text-xs text-amber-900">
                Provide supplemental details or documents obtained from the OFW to resume case evaluation.
              </p>
              <textarea
                required
                rows={2}
                value={additionalRemarks}
                onChange={(e) => setAdditionalRemarks(e.target.value)}
                placeholder="Enter additional findings, OFW responses, or contract amendments..."
                className="w-full border border-amber-300 bg-white rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="Supplemental document name (e.g. proof_of_remittance.pdf)"
                  className="flex-1 border border-amber-300 bg-white rounded px-2.5 py-1 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-900 hover:bg-blue-800 disabled:bg-slate-400 text-white font-semibold text-xs px-4 py-2 rounded cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit to DMW Personnel'}
              </button>
            </form>
          )}

          {/* Agency Endorsements Section */}
          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <div className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-blue-900" />
                <span>Inter-Agency Endorsements ({linkedEndorsements.length})</span>
              </div>
              {canEndorse && (
                <button
                  type="button"
                  onClick={() => setShowEndorseModal(true)}
                  className="text-[11px] bg-blue-900 hover:bg-blue-800 text-white font-semibold px-2.5 py-1 rounded flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                >
                  <Plus className="w-3 h-3" />
                  <span>Endorse to Agency</span>
                </button>
              )}
            </div>

            {linkedEndorsements.length === 0 ? (
              <div className="p-3 bg-white border border-slate-200 rounded text-slate-500 text-center text-xs">
                No external agency endorsements recorded for this referral.
              </div>
            ) : (
              <div className="space-y-2">
                {linkedEndorsements.map((end) => (
                  <div key={end.id} className="p-3 bg-white border border-slate-200 rounded-lg space-y-2 shadow-2xs">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-900">{end.endorsementNumber}</span>
                        <span className="font-bold text-slate-900 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-blue-800" />
                          <span>{end.agencyName} ({end.agencyAcronym})</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          end.status === 'Completed' || end.status === 'Action Taken'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : end.status === 'Under Agency Processing' || end.status === 'Acknowledged'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {end.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedEndorsementDetail(end)}
                          className="text-[11px] font-semibold text-blue-900 hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> View / Update
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600">
                      <strong>Reason:</strong> {end.reasonForEndorsement}
                    </div>

                    {end.agencyResponse && (
                      <div className="text-[11px] text-emerald-900 bg-emerald-50 p-2 rounded border border-emerald-200">
                        <strong>Agency Action / Response:</strong> {end.agencyResponse}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Follow-up inquiries submitted by OFW / PACD */}
          {referral.followUps && referral.followUps.length > 0 && (
            <div className="border border-slate-200 rounded p-3.5 bg-slate-50 space-y-2 text-xs">
              <div className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-teal-700" />
                <span>Follow-Up Inquiries & Activity History ({referral.followUps.length})</span>
              </div>
              <div className="space-y-2">
                {referral.followUps.map(flw => (
                  <div key={flw.id} className="p-2.5 bg-white border border-slate-200 rounded text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-900">{flw.senderName} ({flw.senderRole})</span>
                      <span className="text-slate-400 font-mono">{new Date(flw.dateSubmitted).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-line">{flw.message}</p>
                    {flw.documents && flw.documents.length > 0 && (
                      <div className="text-[10px] text-teal-800">
                        Documents: {flw.documents.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Agency Endorsement Creation Modal */}
      {currentUser && (
        <AgencyEndorsementModal
          isOpen={showEndorseModal}
          onClose={() => setShowEndorseModal(false)}
          currentUser={currentUser}
          parentReferral={referral}
          onSuccess={(newEnd) => {
            loadLinkedEndorsements();
          }}
        />
      )}

      {/* Agency Endorsement Detail & Update Modal */}
      <AgencyEndorsementDetailModal
        endorsement={selectedEndorsementDetail}
        currentUser={currentUser}
        onClose={() => setSelectedEndorsementDetail(null)}
        onUpdated={(updated) => {
          setSelectedEndorsementDetail(updated);
          loadLinkedEndorsements();
        }}
      />
    </div>
  );
};
