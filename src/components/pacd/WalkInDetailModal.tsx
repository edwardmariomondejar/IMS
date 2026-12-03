/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  User,
  Ticket,
  Printer,
  Copy,
  Check,
  Building,
  Clock,
  ArrowRight,
  MessageSquare,
  Users,
  AlertCircle,
  ShieldCheck,
  Share2,
  Building2,
  Eye,
  Plus
} from 'lucide-react';
import { api } from '../../services/api';
import { WalkInRecord, User as UserType, DMWProgram, AgencyEndorsement } from '../../types';
import { AgencyEndorsementModal } from '../common/AgencyEndorsementModal';
import { AgencyEndorsementDetailModal } from '../common/AgencyEndorsementDetailModal';

interface WalkInDetailModalProps {
  walkIn: WalkInRecord | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserType;
  onUpdated: (updated: WalkInRecord) => void;
}

export const WalkInDetailModal: React.FC<WalkInDetailModalProps> = ({
  walkIn,
  isOpen,
  onClose,
  currentUser,
  onUpdated,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [showReferSection, setShowReferSection] = useState(false);
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [selectedFocalId, setSelectedFocalId] = useState<string>('');
  const [referNotes, setReferNotes] = useState('');
  const [isReferring, setIsReferring] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // New follow up note
  const [newFollowUpNote, setNewFollowUpNote] = useState('');
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false);

  // Agency Endorsement integration
  const [linkedEndorsements, setLinkedEndorsements] = useState<AgencyEndorsement[]>([]);
  const [showEndorseModal, setShowEndorseModal] = useState(false);
  const [selectedEndorsementDetail, setSelectedEndorsementDetail] = useState<AgencyEndorsement | null>(null);

  useEffect(() => {
    if (isOpen && walkIn) {
      loadLinkedEndorsements();
      api.getPrograms().then(progs => {
        setPrograms(progs);
        const prog = progs.find(p => p.id === walkIn.programId);
        if (prog && prog.programFocals && prog.programFocals.length > 0) {
          const active = prog.programFocals.filter(
            f => (f as any).status !== 'Inactive' && (f as any).userStatus !== 'Inactive'
          );
          if (active.length > 0) {
            setSelectedFocalId(walkIn.assignedFocalId || active[0].userId);
          }
        }
      }).catch(err => console.error(err));
    }
  }, [isOpen, walkIn]);

  const loadLinkedEndorsements = async () => {
    if (!walkIn) return;
    try {
      const data = await api.getEndorsements({
        parentRecordId: walkIn.id
      });
      const matched = data.filter(
        (e) => e.parentRecordId === walkIn.id || e.parentReferenceNumber === walkIn.ticketNumber
      );
      setLinkedEndorsements(matched);
    } catch (err) {
      console.warn('Could not load linked endorsements for walk-in:', err);
    }
  };

  const currentProgram = programs.find(p => p.id === walkIn?.programId);
  const activeFocals = useMemo(() => {
    if (!currentProgram || !currentProgram.programFocals) return [];
    return currentProgram.programFocals.filter(
      f => (f as any).status !== 'Inactive' && (f as any).userStatus !== 'Inactive'
    );
  }, [currentProgram]);

  if (!isOpen || !walkIn) return null;

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleExecuteRefer = async () => {
    setIsReferring(true);
    try {
      const res = await api.referWalkIn(walkIn.id, {
        programFocalId: selectedFocalId || undefined,
        assignedDivision: currentProgram?.contactDivision || walkIn.assignedDivision,
        notes: referNotes.trim() || undefined
      });
      onUpdated(res.walkIn);
      setShowReferSection(false);
    } catch (err: any) {
      alert(err.message || 'Failed to refer walk-in client');
    } finally {
      setIsReferring(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    setIsUpdatingStatus(true);
    try {
      const res = await api.updateWalkInStatus(walkIn.id, {
        status: newStatus
      });
      onUpdated(res.walkIn);
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleAddFollowUpNote = async () => {
    if (!newFollowUpNote.trim()) return;
    setIsSubmittingFollowUp(true);
    try {
      await api.submitFollowUp(walkIn.ticketNumber, {
        message: newFollowUpNote.trim(),
        senderName: `${currentUser.fullName} (PACD Desk)`
      });
      // Refresh walk-in record
      const refreshed = await api.getWalkIns({ search: walkIn.ticketNumber });
      if (refreshed.length > 0) {
        onUpdated(refreshed[0]);
      }
      setNewFollowUpNote('');
    } catch (err: any) {
      alert(err.message || 'Failed to add follow-up note');
    } finally {
      setIsSubmittingFollowUp(false);
    }
  };

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'Waiting':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">Waiting in Queue</span>;
      case 'Referred':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-900 border border-teal-300">Referred to Focal</span>;
      case 'Under Review':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">Under Review</span>;
      case 'Completed':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">Completed</span>;
      case 'Cancelled':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800">{st}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-teal-400">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-teal-400 tracking-wider">WALK-IN CLIENT RECORD</span>
                <span className="text-xs text-slate-400">• Queue #{walkIn.queueNumber}</span>
              </div>
              <h3 className="font-mono font-bold text-lg leading-tight">{walkIn.ticketNumber}</h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(walkIn.status)}
            <button
              onClick={onClose}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-5 text-xs">
          {/* Top Quick Info Bar */}
          <div className="bg-teal-50/70 border border-teal-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold text-teal-800 uppercase">Special Tracking Code</div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono font-bold text-sm text-teal-950 bg-white px-2 py-0.5 rounded border border-teal-300">
                  {walkIn.trackingCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(walkIn.trackingCode)}
                  className="text-teal-800 hover:text-teal-950 cursor-pointer"
                  title="Copy Tracking Code"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold text-teal-800 uppercase">Arrival / Logged Time</div>
              <div className="text-xs font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-teal-700" />
                <span>
                  {new Date(walkIn.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                  {new Date(walkIn.arrivalTime).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div>
                <div className="text-[10px] font-bold text-teal-800 uppercase">PACD Encoder</div>
                <div className="text-xs font-semibold text-slate-800 mt-0.5">
                  {walkIn.encodedByName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEndorseModal(true)}
                className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3 py-1.5 rounded flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Endorse to Agency</span>
              </button>
            </div>
          </div>

          {/* Client Details Grid */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
            <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
              <User className="w-4 h-4 text-slate-600" />
              <span>Client Information</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500 font-medium">Full Name:</span>
                <div className="font-bold text-slate-900 text-sm">{walkIn.clientName}</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">OFW System ID:</span>
                <div className="font-mono font-bold text-blue-900">{walkIn.ofwId}</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Contact Number:</span>
                <div className="font-semibold text-slate-800">{walkIn.contactNumber}</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Email Address:</span>
                <div className="text-slate-800">{walkIn.email || 'None provided'}</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Municipality / City:</span>
                <div className="text-slate-800">{walkIn.municipalityCity}</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Complete Address:</span>
                <div className="text-slate-800">{walkIn.address}</div>
              </div>
              {walkIn.passportNumber && (
                <div>
                  <span className="text-slate-500 font-medium">Passport Number:</span>
                  <div className="font-mono text-slate-800">{walkIn.passportNumber}</div>
                </div>
              )}
              {walkIn.countryOfEmployment && (
                <div>
                  <span className="text-slate-500 font-medium">Country of Destination/Work:</span>
                  <div className="text-slate-800">{walkIn.countryOfEmployment}</div>
                </div>
              )}
            </div>
          </div>

          {/* Program & Concern Details */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
            <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-teal-800" />
              <span>Program & Concern Details</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500 font-medium">Approved DMW Program:</span>
                <div className="font-bold text-slate-900">{walkIn.programName} ({walkIn.programAcronym})</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Assigned Division:</span>
                <div className="font-semibold text-blue-900">{walkIn.assignedDivision} Division</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Assigned Personnel:</span>
                <div className="font-bold text-teal-900">{walkIn.assignedFocalName || 'General Program Focal Pool'}</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Concern Category:</span>
                <div className="font-semibold text-slate-800">{walkIn.concernCategory}</div>
              </div>
            </div>

            <div>
              <span className="text-slate-500 font-medium">Concern Description:</span>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded mt-1 text-slate-800 leading-relaxed font-sans whitespace-pre-wrap">
                {walkIn.concernDescription}
              </div>
            </div>

            {walkIn.supportingDocuments && walkIn.supportingDocuments.length > 0 && (
              <div>
                <span className="text-slate-500 font-medium">Supporting Documents:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {walkIn.supportingDocuments.map((doc, idx) => (
                    <span key={idx} className="bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-[11px] text-slate-700">
                      📄 {doc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {walkIn.qualificationResult && (
              <div className={`p-3 rounded-lg border text-xs ${
                walkIn.qualificationResult === 'Not Qualified'
                  ? 'bg-red-50 border-red-300 text-red-950'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}>
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Program Assessment: {walkIn.programAcronym || walkIn.programName}</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                    walkIn.qualificationResult === 'Not Qualified'
                      ? 'bg-red-200 text-red-900'
                      : 'bg-emerald-200 text-emerald-900'
                  }`}>
                    {walkIn.qualificationResult === 'Not Qualified' ? '✕ Not Qualified' : '✓ Qualified (For Call)'}
                  </span>
                </div>
                {walkIn.qualificationReason && (
                  <p className="mt-1 text-slate-700">
                    <strong>Reason: </strong> {walkIn.qualificationReason}
                  </p>
                )}
                {walkIn.assessedByName && (
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Assessed by: {walkIn.assessedByName} {walkIn.qualificationDate ? `• ${new Date(walkIn.qualificationDate).toLocaleString()}` : ''}
                  </p>
                )}
              </div>
            )}

            {walkIn.additionalRemarks && (
              <div>
                <span className="text-slate-500 font-medium">PACD & Focal Remarks:</span>
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded mt-1 text-amber-950 font-sans whitespace-pre-wrap">
                  {walkIn.additionalRemarks}
                </div>
              </div>
            )}
          </div>

          {/* REFERRAL ACTION SECTION (For Waiting clients) */}
          {walkIn.status === 'Waiting' && (
            <div className="border-2 border-teal-600 rounded-lg p-4 bg-teal-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-teal-950 text-sm flex items-center gap-1.5">
                  <ArrowRight className="w-4 h-4 text-teal-700" />
                  Refer Waiting Client to Program Focal
                </span>
                {!showReferSection && (
                  <button
                    type="button"
                    onClick={() => setShowReferSection(true)}
                    className="px-3 py-1.5 bg-teal-800 hover:bg-teal-900 text-white rounded font-bold text-xs cursor-pointer shadow-xs"
                  >
                    Initiate Referral Now
                  </button>
                )}
              </div>

              {showReferSection && (
                <div className="space-y-3 pt-2">
                  {/* Automatic Program Focals Display */}
                  <div className="bg-white border border-teal-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between border-b border-teal-100 pb-1.5">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-teal-700" />
                        <span>Configured Program Focal(s) for {walkIn.programAcronym || walkIn.programName}:</span>
                      </span>
                      <span className="text-[10px] bg-teal-100 text-teal-900 font-bold px-2 py-0.5 rounded">
                        {activeFocals.length} Focal Officer(s)
                      </span>
                    </div>

                    {activeFocals.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeFocals.map((focal, idx) => (
                          <div
                            key={focal.userId || idx}
                            className="p-2 bg-teal-50/60 rounded border border-teal-200/80 text-xs"
                          >
                            <div className="font-bold text-teal-950">
                              {focal.fullName || (focal as any).userFullName}
                            </div>
                            <div className="text-[10px] text-slate-600">
                              {(focal as any).division || walkIn.assignedDivision} Division
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-2.5 bg-amber-50 border border-amber-300 rounded text-amber-950 text-xs flex items-start gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <strong>No Program Focal has been assigned to this program.</strong>
                          <div className="text-[11px] text-amber-900">
                            Referral will be routed to the general {walkIn.assignedDivision} Division.
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Assign Specific Handling Personnel */}
                  {activeFocals.length > 0 && (
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">
                        Select Assigned Personnel for this Referral:
                      </label>
                      <select
                        value={selectedFocalId}
                        onChange={e => setSelectedFocalId(e.target.value)}
                        className="w-full border border-slate-300 p-2 rounded text-xs bg-white font-medium"
                      >
                        {activeFocals.map(f => (
                          <option key={f.userId} value={f.userId}>
                            {f.fullName || (f as any).userFullName} ({(f as any).division || currentProgram?.contactDivision} Division)
                          </option>
                        ))}
                        <option value="">General Program Focal Pool (Not yet assigned)</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Referral Notes / Instructions
                    </label>
                    <input
                      type="text"
                      value={referNotes}
                      onChange={e => setReferNotes(e.target.value)}
                      placeholder="e.g. Endorsed for immediate interview at 3rd Floor"
                      className="w-full border border-slate-300 p-2 rounded text-xs"
                    />
                  </div>

                  {/* Pre-referral Summary */}
                  <div className="p-2.5 bg-teal-50 border border-teal-200 rounded text-xs text-teal-950">
                    <span className="font-bold">Referral Notice: </span>
                    Client <strong>{walkIn.clientName}</strong> will be referred to <strong>{walkIn.programAcronym}</strong> focal{' '}
                    <strong>
                      {activeFocals.find(f => f.userId === selectedFocalId)?.fullName || 'Program Focal Pool'}
                    </strong>.
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowReferSection(false)}
                      className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isReferring}
                      onClick={handleExecuteRefer}
                      className="px-4 py-1.5 bg-teal-800 hover:bg-teal-900 disabled:bg-slate-300 text-white font-bold rounded text-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>{isReferring ? 'Referring...' : 'Confirm Referral'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Status Update Section */}
          <div className="border border-slate-200 rounded-lg p-3.5 bg-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-bold text-slate-800">Change Status:</span>
              <span className="text-slate-500 ml-1.5">Current: <strong>{walkIn.status}</strong></span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {walkIn.status !== 'Completed' && (
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleUpdateStatus('Completed')}
                  className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-medium text-xs cursor-pointer"
                >
                  Mark Completed
                </button>
              )}
              {walkIn.status !== 'Waiting' && (
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleUpdateStatus('Waiting')}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-medium text-xs cursor-pointer"
                >
                  Return to Waiting
                </button>
              )}
              {walkIn.status !== 'Cancelled' && (
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleUpdateStatus('Cancelled')}
                  className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded font-medium text-xs cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* LINKED INTER-AGENCY ENDORSEMENTS */}
          <div className="border border-blue-200 rounded-lg p-4 bg-blue-50/40 space-y-3">
            <div className="flex items-center justify-between border-b border-blue-100 pb-2">
              <span className="font-bold text-blue-950 text-sm flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-blue-800" />
                <span>Inter-Agency Endorsements ({linkedEndorsements.length})</span>
              </span>
              <button
                type="button"
                onClick={() => setShowEndorseModal(true)}
                className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3 py-1.5 rounded flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Endorsement</span>
              </button>
            </div>

            {linkedEndorsements.length === 0 ? (
              <div className="text-xs text-slate-500 italic p-3 bg-white rounded border border-blue-100 text-center">
                No partner agency endorsements recorded for this walk-in client yet. Click <strong>New Endorsement</strong> to endorse to DSWD, TESDA, DOH, LGU, etc.
              </div>
            ) : (
              <div className="space-y-2">
                {linkedEndorsements.map((end) => (
                  <div
                    key={end.id}
                    className="p-3 bg-white border border-blue-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shadow-2xs hover:border-blue-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-900">{end.endorsementNumber}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                          {end.agencyAcronym || end.agencyName}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {end.status}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-1 font-medium">{end.reasonForEndorsement}</p>
                      {end.agencyResponse && (
                        <p className="text-emerald-800 text-[11px] mt-0.5">
                          <strong>Agency Response:</strong> {end.agencyResponse}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEndorsementDetail(end)}
                      className="self-end sm:self-auto bg-slate-100 hover:bg-blue-50 text-blue-900 border border-slate-300 font-semibold text-xs px-3 py-1.5 rounded flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View / Update</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* FOLLOW-UP INQUIRIES & NOTES TIMELINE */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
            <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-blue-700" />
              <span>Follow-up History & Client Inquiries</span>
            </h4>

            {walkIn.followUps && walkIn.followUps.length > 0 ? (
              <div className="space-y-2">
                {walkIn.followUps.map((flw, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-900">{flw.senderName} ({flw.senderRole})</span>
                      <span className="text-slate-500">{new Date(flw.dateSubmitted).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-800 text-xs">{flw.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-slate-400 italic text-center py-2">
                No follow-ups recorded yet.
              </div>
            )}

            {/* Add PACD Note */}
            <div className="pt-2 border-t border-slate-100 flex gap-2">
              <input
                type="text"
                value={newFollowUpNote}
                onChange={e => setNewFollowUpNote(e.target.value)}
                placeholder="Add PACD desk follow-up note or case update..."
                className="flex-1 border border-slate-300 p-1.5 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
              />
              <button
                type="button"
                disabled={isSubmittingFollowUp || !newFollowUpNote.trim()}
                onClick={handleAddFollowUpNote}
                className="px-3 py-1.5 bg-teal-800 hover:bg-teal-900 disabled:bg-slate-300 text-white font-semibold rounded text-xs cursor-pointer"
              >
                {isSubmittingFollowUp ? 'Adding...' : 'Add Note'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Agency Endorsement Modal */}
      <AgencyEndorsementModal
        isOpen={showEndorseModal}
        currentUser={currentUser}
        parentRecord={walkIn}
        parentType="Walk-in"
        onClose={() => setShowEndorseModal(false)}
        onSuccess={() => {
          loadLinkedEndorsements();
        }}
      />

      {/* Endorsement Detail & Update Modal */}
      {selectedEndorsementDetail && (
        <AgencyEndorsementDetailModal
          endorsement={selectedEndorsementDetail}
          currentUser={currentUser}
          onClose={() => setSelectedEndorsementDetail(null)}
          onUpdated={(updated) => {
            setSelectedEndorsementDetail(updated);
            loadLinkedEndorsements();
          }}
        />
      )}
    </div>
  );
};
