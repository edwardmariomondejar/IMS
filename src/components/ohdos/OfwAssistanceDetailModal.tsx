/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  UserCheck,
  Building2,
  Layers,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Globe,
  Calendar,
  Clock,
  Printer,
  Copy,
  Check,
  Share2,
  ExternalLink,
  PenTool
} from 'lucide-react';
import { api } from '../../services/api';
import { OfwAssistanceRecord, Referral, AgencyEndorsement, User } from '../../types';

interface OfwAssistanceDetailModalProps {
  isOpen: boolean;
  assistanceId: string | null;
  onClose: () => void;
  currentUser: User;
  onOpenEndorsementLetter?: (endorsement: AgencyEndorsement) => void;
  onSelectReferralDetail?: (referral: Referral) => void;
}

export const OfwAssistanceDetailModal: React.FC<OfwAssistanceDetailModalProps> = ({
  isOpen,
  assistanceId,
  onClose,
  currentUser,
  onOpenEndorsementLetter,
  onSelectReferralDetail
}) => {
  const [assistance, setAssistance] = useState<OfwAssistanceRecord | null>(null);
  const [linkedReferral, setLinkedReferral] = useState<Referral | null>(null);
  const [linkedEndorsement, setLinkedEndorsement] = useState<AgencyEndorsement | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && assistanceId) {
      loadDetail();
    }
  }, [isOpen, assistanceId]);

  const loadDetail = async () => {
    if (!assistanceId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getOfwAssistanceById(assistanceId);
      setAssistance(res.assistance);
      setLinkedReferral(res.linkedReferral || null);
      setLinkedEndorsement(res.linkedEndorsement || null);
    } catch (err: any) {
      console.error('Failed to load assistance detail:', err);
      setErrorMsg(err.message || 'Failed to load assistance record.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopySummary = () => {
    if (!assistance) return;
    const lines = [
      `DMW REGION XII – OFW HELP DESK ASSISTANCE RECORD`,
      `Assistance Ref: ${assistance.referenceNumber}`,
      `Date/Time: ${new Date(assistance.dateTime).toLocaleString()}`,
      `OFW Name: ${assistance.ofwName} (${assistance.ofwId})`,
      `Contact: ${assistance.ofwContact}`,
      `Municipality/City: ${assistance.ofwMunicipalityCity || 'Region XII'}`,
      `OHDO Desk: ${assistance.ohdoName} • Desk Officer: ${assistance.deskOfficerName}`,
      `Category: ${assistance.concernCategory}`,
      `Concern: ${assistance.concern}`,
      `Assistance Provided: ${assistance.assistanceProvided}`,
      `Action Taken: ${assistance.actionType.replace(/_/g, ' ').toUpperCase()}`,
      `Status: ${assistance.status}`,
      ...(linkedReferral ? [`DMW Referral Ref: ${linkedReferral.referenceNumber}`, `Tracking Code: ${linkedReferral.specialTrackingCode}`] : []),
      ...(linkedEndorsement ? [`Agency Endorsement Ref: ${linkedEndorsement.endorsementNumber}`, `Agency: ${linkedEndorsement.agencyName}`] : [])
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 3000);
  };

  if (!isOpen || !assistanceId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl max-w-3xl w-full border border-slate-300 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-600 text-white rounded-md">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">OFW Assistance Record</h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-900 text-blue-100 border border-blue-700">
                  {assistance?.referenceNumber || assistanceId}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Official institutional assistance log recorded by {assistance?.ohdoName || currentUser.ohdoName || 'OHDOS'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {loading ? (
            <div className="py-16 text-center text-slate-500 italic">
              Loading assistance record details...
            </div>
          ) : errorMsg ? (
            <div className="p-4 bg-rose-50 border border-rose-300 rounded-lg text-rose-950 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div>
                <strong>Error:</strong>
                <p className="mt-0.5 text-rose-900">{errorMsg}</p>
              </div>
            </div>
          ) : assistance ? (
            <>
              {/* Status & Action Overview Banner */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 font-medium">Action Taken:</span>
                  <span className="font-bold text-xs px-2.5 py-1 rounded bg-blue-100 text-blue-900 border border-blue-200 uppercase tracking-wide">
                    {assistance.actionType === 'assisted_only' && 'Assisted Only'}
                    {assistance.actionType === 'dmw_referral' && 'DMW Program Referral'}
                    {assistance.actionType === 'agency_endorsement' && 'Agency Endorsement'}
                    {assistance.actionType === 'dmw_referral_and_agency_endorsement' && 'Referral + Endorsement'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-slate-500 font-medium">Record Status:</span>
                  <span className={`font-bold text-xs px-2.5 py-1 rounded border ${
                    assistance.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : 'bg-blue-100 text-blue-900 border-blue-300'
                  }`}>
                    {assistance.status}
                  </span>
                </div>
              </div>

              {/* 1. OFW Information */}
              <div className="border border-slate-200 rounded-lg p-4 space-y-2 bg-white">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 mb-2 font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                  <UserCheck className="w-3.5 h-3.5 text-blue-700" />
                  <span>OFW Beneficiary Information</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-500 text-[10.5px]">Full Name:</span>
                    <p className="font-bold text-slate-900 text-sm">{assistance.ofwName}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10.5px]">OFW ID:</span>
                    <p className="font-mono font-bold text-blue-900">{assistance.ofwId}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10.5px]">Contact Number:</span>
                    <p className="font-semibold text-slate-900">{assistance.ofwContact}</p>
                  </div>
                  {assistance.ofwEmail && (
                    <div>
                      <span className="text-slate-500 text-[10.5px]">Email Address:</span>
                      <p className="text-slate-800 truncate">{assistance.ofwEmail}</p>
                    </div>
                  )}
                  {assistance.ofwMunicipalityCity && (
                    <div>
                      <span className="text-slate-500 text-[10.5px]">Municipality / City:</span>
                      <p className="text-slate-800">{assistance.ofwMunicipalityCity}</p>
                    </div>
                  )}
                  {assistance.countryOfEmployment && (
                    <div>
                      <span className="text-slate-500 text-[10.5px]">Country of Employment:</span>
                      <p className="text-slate-800">{assistance.countryOfEmployment}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Interaction & Concern Details */}
              <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-blue-700" />
                  <span>Assistance Details & Desk Log</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 text-[10.5px]">Date & Time:</span>
                    <p className="font-semibold text-slate-900">
                      {new Date(assistance.dateTime).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500 text-[10.5px]">Help Desk & Desk Officer:</span>
                    <p className="font-semibold text-slate-900">
                      {assistance.ohdoName} • {assistance.deskOfficerName} ({assistance.deskOfficerPosition || 'Desk Officer'})
                    </p>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 text-[10.5px]">Concern Category:</span>
                  <p className="font-bold text-blue-950 text-xs mt-0.5">{assistance.concernCategory}</p>
                </div>

                <div>
                  <span className="text-slate-500 text-[10.5px]">OFW Concern / Request:</span>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-slate-900 text-xs leading-relaxed mt-1">
                    {assistance.concern}
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 text-[10.5px]">Assistance Provided at Desk:</span>
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-md text-slate-900 text-xs leading-relaxed mt-1 font-medium">
                    {assistance.assistanceProvided}
                  </div>
                </div>

                {assistance.remarks && (
                  <div>
                    <span className="text-slate-500 text-[10.5px]">Remarks / Notes:</span>
                    <p className="text-slate-700 italic mt-0.5">{assistance.remarks}</p>
                  </div>
                )}
              </div>

              {/* 3. Linked Resulting Actions (DMW Referral / Agency Endorsement) */}
              {(linkedReferral || linkedEndorsement) && (
                <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2 font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                    <Layers className="w-3.5 h-3.5 text-blue-700" />
                    <span>Linked Official Processing Records</span>
                  </div>

                  {/* Linked DMW Referral */}
                  {linkedReferral && (
                    <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-blue-900 text-white">
                            DMW Referral
                          </span>
                          <span className="font-mono font-bold text-slate-950">
                            {linkedReferral.referenceNumber}
                          </span>
                        </div>
                        <p className="text-slate-700 text-xs">
                          Program: <strong>{linkedReferral.programName || linkedReferral.programAcronym || 'Approved Program'}</strong> • Division: {linkedReferral.assignedDivision}
                        </p>
                        <p className="text-slate-500 text-[11px]">
                          Tracking Code: <span className="font-mono font-bold text-blue-950">{linkedReferral.specialTrackingCode}</span> • Status: <span className="font-bold text-blue-900">{linkedReferral.status}</span>
                        </p>
                      </div>

                      {onSelectReferralDetail && (
                        <button
                          onClick={() => {
                            onSelectReferralDetail(linkedReferral);
                            onClose();
                          }}
                          className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3 py-1.5 rounded transition-colors cursor-pointer inline-flex items-center gap-1 self-start sm:self-auto shrink-0 shadow-2xs"
                        >
                          <span>Open Referral</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Linked Agency Endorsement */}
                  {linkedEndorsement && (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-amber-600 text-slate-950">
                            Agency Endorsement
                          </span>
                          <span className="font-mono font-bold text-slate-950">
                            {linkedEndorsement.endorsementNumber}
                          </span>
                        </div>
                        <p className="text-slate-700 text-xs">
                          Agency: <strong>{linkedEndorsement.agencyName}</strong>
                        </p>
                        <p className="text-slate-500 text-[11px]">
                          Signatory: <strong>{linkedEndorsement.signatoryNameSnapshot || linkedEndorsement.signatoryName || 'Authorized Signatory'}</strong> ({linkedEndorsement.signatoryPositionSnapshot || linkedEndorsement.signatoryPosition || 'Desk Officer'})
                        </p>
                      </div>

                      {onOpenEndorsementLetter && (
                        <button
                          onClick={() => {
                            onOpenEndorsementLetter(linkedEndorsement);
                            onClose();
                          }}
                          className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 shadow-2xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Generate Letter</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            onClick={handleCopySummary}
            className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs px-3.5 py-2 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedRef ? 'Summary Copied' : 'Copy Summary'}</span>
          </button>

          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs px-5 py-2 rounded-md transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
