/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  Share2,
  CheckCircle2,
  Clock,
  UserCheck,
  MapPin,
  Phone,
  Mail,
  FileText,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Calendar,
  Save,
  Plus,
  Activity,
  User as UserIcon,
  Printer,
  Download,
  PenTool,
  Eye,
  History
} from 'lucide-react';
import { api } from '../../services/api';
import { AgencyEndorsement, EndorsementStatus, User, EndorsementLetterDocument } from '../../types';
import { EndorsementLetterModal } from './EndorsementLetterModal';

interface AgencyEndorsementDetailModalProps {
  endorsement: AgencyEndorsement | null;
  currentUser: User | null;
  initialTab?: 'details' | 'update' | 'history' | 'letters';
  onClose: () => void;
  onUpdated?: (updated: AgencyEndorsement) => void;
}

const STATUS_LIST: EndorsementStatus[] = [
  'Endorsed',
  'Acknowledged',
  'Under Agency Processing',
  'Action Taken',
  'Completed',
  'Declined',
  'Withdrawn',
  'Closed'
];

export const AgencyEndorsementDetailModal: React.FC<AgencyEndorsementDetailModalProps> = ({
  endorsement: propEndorsement,
  currentUser,
  initialTab = 'details',
  onClose,
  onUpdated
}) => {
  if (!propEndorsement) return null;

  const [currentEndorsement, setCurrentEndorsement] = useState<AgencyEndorsement>(propEndorsement);
  const [activeTab, setActiveTab] = useState<'details' | 'update' | 'history' | 'letters'>(initialTab);
  const [showLetterModal, setShowLetterModal] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<EndorsementStatus>(propEndorsement.status);
  const [agencyResponse, setAgencyResponse] = useState(propEndorsement.agencyResponse || '');
  const [agencyResponseDate, setAgencyResponseDate] = useState(
    propEndorsement.agencyResponseDate
      ? propEndorsement.agencyResponseDate.split('T')[0]
      : new Date().toISOString().split('T')[0]
  );
  const [agencyActionTaken, setAgencyActionTaken] = useState(propEndorsement.agencyActionTaken || '');
  const [agencyHandledBy, setAgencyHandledBy] = useState(propEndorsement.agencyHandledBy || '');
  const [finalOutcome, setFinalOutcome] = useState(propEndorsement.finalOutcome || '');
  const [endorsementRemarks, setEndorsementRemarks] = useState(propEndorsement.endorsementRemarks || '');

  // Quick follow-up note
  const [newFollowUpNote, setNewFollowUpNote] = useState('');
  const [followUpStatus, setFollowUpStatus] = useState<EndorsementStatus>(propEndorsement.status);
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false);
  const [isSavingChanges, setIsSavingChanges] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (propEndorsement) {
      setCurrentEndorsement(propEndorsement);
      setCurrentStatus(propEndorsement.status);
      setAgencyResponse(propEndorsement.agencyResponse || '');
      setAgencyResponseDate(
        propEndorsement.agencyResponseDate
          ? propEndorsement.agencyResponseDate.split('T')[0]
          : new Date().toISOString().split('T')[0]
      );
      setAgencyActionTaken(propEndorsement.agencyActionTaken || '');
      setAgencyHandledBy(propEndorsement.agencyHandledBy || '');
      setFinalOutcome(propEndorsement.finalOutcome || '');
      setEndorsementRemarks(propEndorsement.endorsementRemarks || '');
      setFollowUpStatus(propEndorsement.status);
    }
  }, [propEndorsement]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const endorsement = currentEndorsement;
  const isAuthorizedToUpdate = !!currentUser;

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingChanges(true);
    try {
      const res = await api.updateEndorsement(endorsement.id, {
        status: currentStatus,
        agencyResponse: agencyResponse.trim() || undefined,
        agencyResponseDate: agencyResponse ? new Date(agencyResponseDate).toISOString() : undefined,
        agencyActionTaken: agencyActionTaken.trim() || undefined,
        agencyHandledBy: agencyHandledBy.trim() || undefined,
        finalOutcome: finalOutcome.trim() || undefined,
        endorsementRemarks: endorsementRemarks.trim() || undefined
      });

      setSaveSuccessMsg('Endorsement record and agency status successfully updated.');
      onUpdated?.(res);
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update agency endorsement');
    } finally {
      setIsSavingChanges(false);
    }
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFollowUpNote.trim()) return;

    setIsSubmittingFollowUp(true);
    try {
      const res = await api.addEndorsementFollowUp(endorsement.id, {
        note: newFollowUpNote.trim(),
        status: followUpStatus
      });

      setNewFollowUpNote('');
      setCurrentStatus(res.endorsement.status);
      setSaveSuccessMsg('Follow-up interaction successfully logged in endorsement history.');
      onUpdated?.(res.endorsement);
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to record follow-up note');
    } finally {
      setIsSubmittingFollowUp(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Completed':
      case 'Action Taken':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'Under Agency Processing':
      case 'Acknowledged':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'Declined':
      case 'Withdrawn':
        return 'bg-red-100 text-red-900 border-red-300';
      case 'Closed':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      case 'Endorsed':
      default:
        return 'bg-amber-100 text-amber-900 border-amber-300';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full border border-slate-300 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-blue-300 font-mono">OFW AGENCY ENDORSEMENT TRACKING</div>
            <h3 className="font-bold text-lg font-mono flex items-center gap-2">
              <span>{endorsement.endorsementNumber}</span>
              <span className={`text-xs px-2.5 py-0.5 rounded font-sans font-bold border ${getStatusBadge(endorsement.status)}`}>
                {endorsement.status}
              </span>
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLetterModal(true)}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Generate printable official DMW Region XII endorsement letter"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Generate Endorsement Letter</span>
            </button>
            <button onClick={onClose} className="text-slate-300 hover:text-white p-1 rounded cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="bg-slate-100 border-b border-slate-200 px-6 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('details')}
            className={`py-2.5 px-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              activeTab === 'details'
                ? 'border-blue-900 text-blue-900 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Endorsement Overview
          </button>
          <button
            onClick={() => setActiveTab('letters')}
            className={`py-2.5 px-3 text-xs font-bold border-b-2 cursor-pointer transition-colors flex items-center gap-1 ${
              activeTab === 'letters'
                ? 'border-blue-900 text-blue-900 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-800" />
            <span>Endorsement Letters ({endorsement.generatedLetters?.length || 0})</span>
          </button>
          {isAuthorizedToUpdate && (
            <button
              onClick={() => setActiveTab('update')}
              className={`py-2.5 px-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                activeTab === 'update'
                  ? 'border-blue-900 text-blue-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Update Agency Response & Status
            </button>
          )}
          <button
            onClick={() => setActiveTab('history')}
            className={`py-2.5 px-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              activeTab === 'history'
                ? 'border-blue-900 text-blue-900 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Activity & Follow-Up History ({endorsement.followUpHistory?.length || 0})
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs">
          {saveSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}

          {/* TAB 1: OVERVIEW & DETAILS */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              {/* Requirement 1 & 2: OFFICIAL ENDORSEMENT LETTER ACTION PANEL */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 pb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-blue-950 text-xs">Official DMW Region XII Endorsement Letter</h4>
                      <p className="text-[11px] text-slate-600">
                        Formal government letter addressed to {endorsement.agencyName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {endorsement.currentLetterNumber ? (
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-blue-900 text-white shadow-2xs">
                        Letter No: {endorsement.currentLetterNumber}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        Letter Not Yet Generated
                      </span>
                    )}
                    {endorsement.generatedLetters && endorsement.generatedLetters.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                        Version {endorsement.generatedLetters.length}
                      </span>
                    )}
                  </div>
                </div>

                {/* Requirement 1 Actions: [ Generate Endorsement Letter ], [ Preview Letter ], [ Print ], [ Download PDF ], [ Update Status ] */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowLetterModal(true)}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3.5 py-2 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{endorsement.generatedLetters?.length ? 'Generate New Version' : 'Generate Endorsement Letter'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLetterModal(true)}
                    className="bg-white hover:bg-slate-50 text-blue-900 border border-slate-300 font-semibold text-xs px-3 py-2 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-700" />
                    <span>Preview Letter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLetterModal(true)}
                    className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs px-3 py-2 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 text-blue-700" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLetterModal(true)}
                    className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs px-3 py-2 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-700" />
                    <span>Download PDF</span>
                  </button>

                  {isAuthorizedToUpdate && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('update')}
                      className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3.5 py-2 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors ml-auto"
                    >
                      <span>Update Status</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Originating IMS Record and Target Agency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* OFW Profile & Parent Record */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                  <div className="font-bold text-slate-800 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1 flex items-center justify-between">
                    <span>OFW & Parent Request</span>
                    <span className="text-blue-900 font-mono font-bold">
                      {endorsement.parentReferenceNumber}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-700">
                    <div>Name: <strong className="text-slate-900">{endorsement.ofwName}</strong></div>
                    <div>Contact: <strong className="text-slate-900">{endorsement.ofwContact}</strong></div>
                    {endorsement.ofwEmail && <div>Email: <strong className="text-slate-900">{endorsement.ofwEmail}</strong></div>}
                    <div>Municipality / City: <strong className="text-slate-900">{endorsement.ofwMunicipalityCity || 'Region XII'}</strong></div>
                    <div>Record Type: <span className="px-1.5 py-0.2 rounded bg-slate-200 font-bold text-[10px]">{endorsement.parentRecordType}</span></div>
                    {endorsement.programName && (
                      <div className="text-[11px] text-blue-900">
                        Program: <strong>{endorsement.programAcronym ? `${endorsement.programAcronym} - ` : ''}{endorsement.programName}</strong>
                      </div>
                    )}
                  </div>
                </div>

                {/* Target Agency Profile */}
                <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 space-y-2">
                  <div className="font-bold text-blue-950 uppercase tracking-wider text-[11px] border-b border-blue-200 pb-1 flex items-center justify-between">
                    <span>Target Partner Agency</span>
                    <span className="bg-blue-200 text-blue-900 px-1.5 py-0.2 rounded font-mono font-bold text-[10px]">
                      {endorsement.agencyAcronym}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-800">
                    <div className="font-bold text-slate-900">{endorsement.agencyName}</div>
                    {endorsement.agencyOfficeUnit && (
                      <div className="text-slate-600 font-medium">{endorsement.agencyOfficeUnit}</div>
                    )}
                    {endorsement.agencyAddress && (
                      <div className="flex items-start gap-1 text-[11px] text-slate-600">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                        <span>{endorsement.agencyAddress}</span>
                      </div>
                    )}
                    {endorsement.agencyContactPerson && (
                      <div>Focal Officer: <strong>{endorsement.agencyContactPerson}</strong></div>
                    )}
                    {(endorsement.agencyContactNumber || endorsement.agencyEmail) && (
                      <div className="space-y-0.5 font-mono text-[10px] text-slate-600">
                        {endorsement.agencyContactNumber && <div>📞 {endorsement.agencyContactNumber}</div>}
                        {endorsement.agencyEmail && <div>✉️ {endorsement.agencyEmail}</div>}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Endorsement Details */}
              <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
                <div className="font-bold text-slate-900 border-b border-slate-100 pb-1">
                  Reason for Endorsement & Service Requested
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 font-medium">Reason:</span>
                    <div className="font-bold text-slate-900 mt-0.5 bg-slate-50 p-2 rounded border border-slate-200">
                      {endorsement.reasonForEndorsement}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Endorsed On:</span>
                    <div className="font-semibold text-slate-800 mt-0.5">
                      {new Date(endorsement.endorsementDate || endorsement.dateCreated).toLocaleDateString()}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      By: {endorsement.endorsedByName} ({endorsement.endorsedByUserRole})
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 font-medium">Service / Assistance Requested:</span>
                  <p className="mt-1 p-2.5 bg-slate-50 border border-slate-200 rounded text-slate-800 whitespace-pre-line leading-relaxed">
                    {endorsement.serviceRequested}
                  </p>
                </div>

                {endorsement.endorsementRemarks && (
                  <div>
                    <span className="text-slate-500 font-medium">Internal Endorsement Notes:</span>
                    <p className="mt-1 p-2 bg-amber-50/60 border border-amber-200 rounded text-amber-950">
                      {endorsement.endorsementRemarks}
                    </p>
                  </div>
                )}

                {/* Supporting Documents */}
                {endorsement.supportingDocuments && endorsement.supportingDocuments.length > 0 && (
                  <div>
                    <span className="text-slate-500 font-medium">Attached Documents / Endorsement Files:</span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {endorsement.supportingDocuments.map((doc, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-800 rounded border border-slate-200 font-mono text-[11px]"
                        >
                          <FileText className="w-3.5 h-3.5 text-blue-700" />
                          <span>{doc}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Agency Response & Outcome Section */}
              <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="font-bold text-slate-900">Agency Action & Response Status</span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${getStatusBadge(endorsement.status)}`}>
                    {endorsement.status}
                  </span>
                </div>

                {endorsement.agencyResponse ? (
                  <div className="space-y-2">
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded space-y-1">
                      <div className="font-bold text-blue-900 flex items-center justify-between">
                        <span>Official Response from {endorsement.agencyAcronym}:</span>
                        {endorsement.agencyResponseDate && (
                          <span className="text-[10px] font-normal text-slate-500">
                            {new Date(endorsement.agencyResponseDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-800 whitespace-pre-line">{endorsement.agencyResponse}</p>
                    </div>

                    {endorsement.agencyActionTaken && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded space-y-1">
                        <div className="font-bold text-emerald-900">Action Taken by Agency:</div>
                        <p className="text-slate-800 whitespace-pre-line">{endorsement.agencyActionTaken}</p>
                      </div>
                    )}

                    {endorsement.agencyHandledBy && (
                      <div className="text-[11px] text-slate-600">
                        Handled by Agency Officer: <strong>{endorsement.agencyHandledBy}</strong>
                      </div>
                    )}

                    {endorsement.finalOutcome && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-slate-800 font-semibold">
                        🏁 Final Outcome: {endorsement.finalOutcome}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded text-center text-slate-500">
                    <Clock className="w-5 h-5 mx-auto text-amber-500 mb-1" />
                    <p className="font-medium">Awaiting official agency response or action.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      When {endorsement.agencyAcronym} provides an update, click the "Update Agency Response & Status" tab to record findings.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: UPDATE AGENCY RESPONSE & STATUS */}
          {activeTab === 'update' && isAuthorizedToUpdate && (
            <form onSubmit={handleSaveChanges} className="space-y-4">
              <div className="bg-blue-50/60 border border-blue-200 rounded-lg p-3.5 text-xs text-blue-950">
                <div className="font-bold mb-1">Update Inter-Agency Referral Status</div>
                <p>
                  Record the latest feedback, services rendered, or case resolution provided by{' '}
                  <strong>{endorsement.agencyName} ({endorsement.agencyAcronym})</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800">Endorsement Status</label>
                  <select
                    value={currentStatus}
                    onChange={(e) => setCurrentStatus(e.target.value as EndorsementStatus)}
                    className="w-full border border-slate-300 rounded p-2 text-xs font-semibold focus:ring-2 focus:ring-blue-700 bg-white"
                  >
                    {STATUS_LIST.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Date of Agency Response</label>
                  <input
                    type="date"
                    value={agencyResponseDate}
                    onChange={(e) => setAgencyResponseDate(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800">Agency Response / Findings Summary</label>
                <textarea
                  rows={3}
                  value={agencyResponse}
                  onChange={(e) => setAgencyResponse(e.target.value)}
                  placeholder="e.g. DSWD Crisis Intervention Unit reviewed case. Scheduled client for AICS payout on April 12, 2026..."
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800">Specific Action Taken / Assistance Provided</label>
                <textarea
                  rows={2}
                  value={agencyActionTaken}
                  onChange={(e) => setAgencyActionTaken(e.target.value)}
                  placeholder="e.g. Disbursed Php 10,000 cash grant and issued 2 sacks of food relief..."
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Agency Case Officer Handled By</label>
                  <input
                    type="text"
                    value={agencyHandledBy}
                    onChange={(e) => setAgencyHandledBy(e.target.value)}
                    placeholder="e.g. Social Worker Maria Santos / Atty. Gomez"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Final Outcome & Resolution Notes</label>
                  <input
                    type="text"
                    value={finalOutcome}
                    onChange={(e) => setFinalOutcome(e.target.value)}
                    placeholder="e.g. Medical bill subsidized in full; case closed"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800">DMW Internal Remarks & Coordination Notes</label>
                <textarea
                  rows={2}
                  value={endorsementRemarks}
                  onChange={(e) => setEndorsementRemarks(e.target.value)}
                  placeholder="Internal remarks for DMW / OHDO team..."
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingChanges}
                  className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold px-5 py-2 rounded cursor-pointer disabled:bg-slate-400 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingChanges ? 'Saving Updates...' : 'Save Updates'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB: GENERATED ENDORSEMENT LETTERS & CASE DOCUMENTS (Requirements 15, 16, 17) */}
          {activeTab === 'letters' && (
            <div className="space-y-4">
              {/* Document Management Header */}
              <div className="bg-slate-50 border border-slate-300 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-900" />
                    <span>Case Documents & Generated Letters</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Official generated DMW Region XII Endorsement Letters and case files for {endorsement.endorsementNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLetterModal(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{endorsement.generatedLetters?.length ? 'Generate New Version' : 'Generate Endorsement Letter'}</span>
                </button>
              </div>

              {/* Requirement 16: Documents List (Endorsement Letter, Supporting Document, Agency Response) */}
              <div className="grid grid-cols-1 gap-3">
                {/* 1. Official Endorsement Letters */}
                <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                      <span>1. Official Endorsement Letters ({endorsement.generatedLetters?.length || 0})</span>
                    </div>
                    {endorsement.currentLetterNumber && (
                      <span className="font-mono text-[10px] font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        Current Active: {endorsement.currentLetterNumber}
                      </span>
                    )}
                  </div>

                  {(!endorsement.generatedLetters || endorsement.generatedLetters.length === 0) ? (
                    <div className="p-6 text-center text-slate-500 bg-slate-50/70 rounded border border-slate-200 space-y-2">
                      <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="font-medium text-slate-700">No endorsement letter has been generated yet for this record.</p>
                      <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                        Click "Generate Endorsement Letter" to create an official DMW Region XII letter addressed to {endorsement.agencyName}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowLetterModal(true)}
                        className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-4 py-1.5 rounded shadow-2xs inline-flex items-center gap-1.5 cursor-pointer mt-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Generate Endorsement Letter</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {endorsement.generatedLetters.map((doc, idx) => (
                        <div key={doc.id || idx} className="p-3.5 bg-slate-50/80 border border-slate-200 rounded-lg space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-blue-950 text-xs">{doc.letterNumber}</span>
                              <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                                Version {doc.version}
                              </span>
                              {idx === (endorsement.generatedLetters?.length || 0) - 1 && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                                  Latest
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-medium">
                              Generated: {new Date(doc.generatedAt).toLocaleString()}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700 bg-white p-2.5 rounded border border-slate-100">
                            <div>
                              <span className="text-slate-400 font-medium">Signatory:</span>{' '}
                              <strong className="text-slate-900">{doc.signatoryName}</strong> ({doc.signatoryPosition})
                            </div>
                            <div>
                              <span className="text-slate-400 font-medium">Addressee:</span>{' '}
                              <strong className="text-slate-900">{doc.agencyName}</strong>
                            </div>
                            <div>
                              <span className="text-slate-400 font-medium">Document Date:</span>{' '}
                              <span>{doc.letterDate}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 font-medium">Generated By:</span>{' '}
                              <span>{doc.generatedByName} ({doc.generatedByUserRole})</span>
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setShowLetterModal(true)}
                              className="px-2.5 py-1 bg-white hover:bg-slate-100 text-blue-900 border border-slate-300 rounded font-semibold text-xs cursor-pointer shadow-2xs flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Preview / View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowLetterModal(true)}
                              className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded font-semibold text-xs cursor-pointer shadow-2xs flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Print</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowLetterModal(true)}
                              className="px-2.5 py-1 bg-blue-900 hover:bg-blue-800 text-white rounded font-semibold text-xs cursor-pointer shadow-2xs flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download PDF</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Supporting Documents */}
                <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-2">
                  <div className="font-bold text-slate-900 text-xs border-b border-slate-100 pb-2 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                    <span>2. Supporting Documents & Case Attachments ({endorsement.supportingDocuments?.length || 0})</span>
                  </div>
                  {endorsement.supportingDocuments && endorsement.supportingDocuments.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {endorsement.supportingDocuments.map((doc, idx) => (
                        <div
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-800 rounded border border-slate-200 font-mono text-xs"
                        >
                          <FileText className="w-3.5 h-3.5 text-blue-700" />
                          <span>{doc}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 italic text-[11px] py-1">No separate attachments uploaded.</p>
                  )}
                </div>

                {/* 3. Agency Response Documents / Feedback */}
                <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-2">
                  <div className="font-bold text-slate-900 text-xs border-b border-slate-100 pb-2 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>3. Official Agency Response & Action Records</span>
                  </div>
                  {endorsement.agencyResponse ? (
                    <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded text-xs space-y-1">
                      <div className="font-bold text-emerald-950 flex items-center justify-between">
                        <span>Response from {endorsement.agencyAcronym}:</span>
                        {endorsement.agencyResponseDate && (
                          <span className="text-[10px] text-slate-500 font-normal">
                            {new Date(endorsement.agencyResponseDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-800">{endorsement.agencyResponse}</p>
                      {endorsement.agencyActionTaken && (
                        <div className="mt-2 pt-2 border-t border-emerald-200/60">
                          <strong className="text-emerald-900">Action Taken:</strong> {endorsement.agencyActionTaken}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-400 italic text-[11px] py-1">Pending response from {endorsement.agencyName}.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ACTIVITY & FOLLOW-UP HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              {/* Add Follow-up Form */}
              {isAuthorizedToUpdate && (
                <form onSubmit={handleAddFollowUp} className="bg-slate-50 border border-slate-300 rounded-lg p-4 space-y-3">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <MessageSquare className="w-4 h-4 text-blue-900" />
                    <span>Log New Agency Follow-Up / Contact Interaction</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="font-semibold text-slate-700">Follow-Up Note / Update Details</label>
                      <input
                        type="text"
                        required
                        value={newFollowUpNote}
                        onChange={(e) => setNewFollowUpNote(e.target.value)}
                        placeholder="e.g. Called TESDA coordinator; confirmed OFW slot for April batch..."
                        className="w-full border border-slate-300 rounded p-2 text-xs bg-white focus:ring-2 focus:ring-blue-700"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Update Status To</label>
                      <select
                        value={followUpStatus}
                        onChange={(e) => setFollowUpStatus(e.target.value as EndorsementStatus)}
                        className="w-full border border-slate-300 rounded p-2 text-xs bg-white focus:ring-2 focus:ring-blue-700"
                      >
                        {STATUS_LIST.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isSubmittingFollowUp || !newFollowUpNote.trim()}
                      className="bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white font-semibold text-xs px-4 py-1.5 rounded cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isSubmittingFollowUp ? 'Logging...' : 'Add Follow-Up Note'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* History Timeline */}
              <div className="space-y-2">
                <div className="font-bold text-slate-800 text-xs border-b border-slate-200 pb-1">
                  Chronological Follow-Up Timeline
                </div>

                {(!endorsement.followUpHistory || endorsement.followUpHistory.length === 0) ? (
                  <div className="p-6 text-center text-slate-500 bg-slate-50 rounded border border-slate-200">
                    No follow-up entries logged yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {endorsement.followUpHistory.map((item, idx) => (
                      <div key={item.id || idx} className="p-3 bg-white border border-slate-200 rounded-lg shadow-2xs space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900">
                            <Activity className="w-3.5 h-3.5 text-blue-700" />
                            <span>{item.updatedByName || 'Officer'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.2 rounded text-[10px] font-bold border ${getStatusBadge(item.status)}`}>
                              {item.status}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(item.date).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <p className="text-slate-700 whitespace-pre-line pl-5">{item.note}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              onClick={onClose}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Requirement 1: Endorsement Letter Preview, Print & PDF Modal */}
      {showLetterModal && (
        <EndorsementLetterModal
          isOpen={showLetterModal}
          endorsement={currentEndorsement}
          currentUser={currentUser}
          onClose={() => setShowLetterModal(false)}
          onLetterGenerated={(updated, doc) => {
            setCurrentEndorsement(updated);
            onUpdated?.(updated);
          }}
        />
      )}
    </div>
  );
};
