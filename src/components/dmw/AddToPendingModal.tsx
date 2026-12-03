/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, 
  CheckCircle2, 
  XCircle,
  Clock, 
  AlertCircle, 
  ShieldCheck, 
  ShieldAlert,
  FileText, 
  User as UserIcon,
  Phone,
  Building,
  HelpCircle,
  Tag,
  AlertTriangle
} from 'lucide-react';
import { api } from '../../services/api';
import { User, DMWProgram, QualificationStatus, PendingClientStatus } from '../../types';

interface AddToPendingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  sourceRecord: {
    id: string;
    referenceNumber: string;
    sourceType: 'PACD Walk-in' | 'OHDOS Referral' | 'OFW Follow-up' | string;
    source: string;
    ofwId?: string;
    clientName: string;
    contactNumber: string;
    email?: string;
    municipalityCity?: string;
    programId?: string;
    programName?: string;
    programAcronym?: string;
    concernDescription?: string;
  } | null;
  onSuccess?: () => void;
}

export const AddToPendingModal: React.FC<AddToPendingModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  sourceRecord,
  onSuccess
}) => {
  const [focalPrograms, setFocalPrograms] = useState<DMWProgram[]>([]);
  const [allPrograms, setAllPrograms] = useState<DMWProgram[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState('');
  
  // Qualification Result: 'Qualified' | 'Not Qualified' (Required)
  const [qualificationResult, setQualificationResult] = useState<'Qualified' | 'Not Qualified'>('Qualified');
  
  // Not Qualified Reason
  const [reasonPresetNotQualified, setReasonPresetNotQualified] = useState<string>(
    'Does not meet program eligibility requirements'
  );
  const [customReasonNotQualified, setCustomReasonNotQualified] = useState<string>('');

  // Assessment Status & Pending Status (For Qualified)
  const [assessmentStatus, setAssessmentStatus] = useState<'Assessment Completed' | 'For Assessment'>('Assessment Completed');
  const [pendingStatus, setPendingStatus] = useState<PendingClientStatus>('For Call');
  const [priority, setPriority] = useState<'Normal' | 'High' | 'Urgent'>('Normal');
  const [reasonForPending, setReasonForPending] = useState(
    'Client meets initial program requirements and is queued For Call.'
  );
  const [assessmentRemarks, setAssessmentRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadPrograms();
    }
  }, [isOpen]);

  useEffect(() => {
    if (sourceRecord && isOpen) {
      // Find matching program
      if (sourceRecord.programId && sourceRecord.programId !== 'general') {
        setSelectedProgramId(sourceRecord.programId);
      } else if (sourceRecord.programAcronym) {
        const found = allPrograms.find(p => 
          p.acronym?.toLowerCase() === sourceRecord.programAcronym?.toLowerCase() ||
          (sourceRecord.programAcronym === 'AKSYON' && p.name.toLowerCase().includes('aksyon'))
        );
        if (found) setSelectedProgramId(found.id);
      }
      
      setAssessmentRemarks(
        `Initial evaluation completed by ${currentUser.fullName}. Client records and supporting documents verified.`
      );
    }
  }, [sourceRecord, isOpen, allPrograms]);

  const loadPrograms = async () => {
    try {
      const [progs, myFocals] = await Promise.all([
        api.getPrograms(),
        api.getMyFocalPrograms().catch(() => [] as DMWProgram[])
      ]);
      setAllPrograms(progs);
      setFocalPrograms(myFocals);

      // Default program if not set
      if (!selectedProgramId && progs.length > 0) {
        // Prefer BPBH, AKSYON, or LDAP
        const preferred = progs.find(p => ['prog-004', 'prog-002', 'prog-003'].includes(p.id));
        if (preferred) setSelectedProgramId(preferred.id);
        else setSelectedProgramId(progs[0].id);
      }
    } catch (e) {
      console.error('Failed to load programs for assessment modal:', e);
    }
  };

  if (!isOpen || !sourceRecord) return null;

  const currentProgram = allPrograms.find(p => p.id === selectedProgramId);
  const isAuthorizedFocal = currentUser.role === 'Administrator' || focalPrograms.some(fp => fp.id === selectedProgramId);

  const notQualifiedOptions = [
    'Does not meet program eligibility requirements',
    'Exceeded maximum grant assistance limit / previously availed',
    'Incomplete required documentary requirements / non-compliant',
    'Not an active or returning OFW under regional coverage',
    'Employment category or tenure not covered under this program',
    'Duplicate application under another active DMW program',
    'Other / Custom reason (specify below)'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedProgramId) {
      setError('Please select an Approved DMW Program.');
      return;
    }

    if (!isAuthorizedFocal) {
      setError('Access restricted: You are not configured as an active Program Focal for the selected program.');
      return;
    }

    // Qualification specific validations
    let effectiveReasonForNotQualified = '';
    if (qualificationResult === 'Not Qualified') {
      if (reasonPresetNotQualified === 'Other / Custom reason (specify below)') {
        if (!customReasonNotQualified.trim()) {
          setError('Please provide the custom reason why the OFW is Not Qualified.');
          return;
        }
        effectiveReasonForNotQualified = customReasonNotQualified.trim();
      } else {
        effectiveReasonForNotQualified = reasonPresetNotQualified;
      }

      if (!assessmentRemarks.trim()) {
        setError('Please provide assessment remarks/justification for the Not Qualified determination.');
        return;
      }
    } else {
      if (!reasonForPending.trim()) {
        setError('Please provide the reason / remarks for placing on the For Call list.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await api.createPendingClient({
        ofwId: sourceRecord.ofwId || `OFW-12-${Math.floor(1000 + Math.random() * 9000)}`,
        ofwName: sourceRecord.clientName,
        ofwContact: sourceRecord.contactNumber,
        ofwEmail: sourceRecord.email,
        ofwMunicipalityCity: sourceRecord.municipalityCity,
        programId: selectedProgramId,
        programName: currentProgram?.name || sourceRecord.programName || 'Approved DMW Program',
        programAcronym: currentProgram?.acronym || sourceRecord.programAcronym || '—',
        sourceType: sourceRecord.sourceType,
        sourceRecordId: sourceRecord.id,
        sourceReferenceNumber: sourceRecord.referenceNumber,
        source: sourceRecord.source,
        assessmentStatus,
        qualificationStatus: qualificationResult,
        reasonForNotQualified: qualificationResult === 'Not Qualified' ? effectiveReasonForNotQualified : undefined,
        pendingStatus: qualificationResult === 'Qualified' ? 'For Call' : 'Not Qualified',
        reasonForPending: qualificationResult === 'Qualified' ? reasonForPending.trim() : effectiveReasonForNotQualified,
        assessmentRemarks: assessmentRemarks.trim(),
        priority: qualificationResult === 'Qualified' ? priority : 'Normal',
        dateAssessed: new Date().toISOString()
      });

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record program qualification assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const qualifiedReasonTemplates = [
    'Client meets initial program requirements and is queued For Call.',
    'Assessed and qualified for starter business package; queued For Call when slots open.',
    'Emergency assistance grant approved; queued For Call for check disbursement schedule.',
    'Simple business plan approved; queued For Call when program funding/availability allows.'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-2xl w-full my-8 overflow-hidden">
        {/* Header */}
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-800 rounded-md">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">
                Program Assessment & Qualification
              </h3>
              <p className="text-xs text-blue-200 mt-0.5">
                Balik Pinay, Balik Hanapbuhay (BPBH) • AKSYON • Livelihood Development Assistance (LDAP)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1 rounded-md hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Client & Originating Reference Overview */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
              <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-blue-700" />
                <span>{sourceRecord.clientName}</span>
                {sourceRecord.ofwId && (
                  <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                    {sourceRecord.ofwId}
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded text-[11px]">
                {sourceRecord.referenceNumber}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-slate-600">
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Contact Number:</span>
                <span className="font-semibold text-slate-800">{sourceRecord.contactNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Municipality / City:</span>
                <span className="font-semibold text-slate-800">{sourceRecord.municipalityCity || 'Region XII'}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Originating Source:</span>
                <span className="font-semibold text-slate-800">{sourceRecord.sourceType} ({sourceRecord.source})</span>
              </div>
            </div>

            {sourceRecord.concernDescription && (
              <div className="mt-2 pt-2 border-t border-slate-200 text-slate-700 text-[11px]">
                <strong className="text-slate-900">Original Concern: </strong>
                <span>{sourceRecord.concernDescription}</span>
              </div>
            )}
          </div>

          {/* Program Selection & Focal Authorization Verification */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Select Approved DMW Program <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
              required
            >
              <option value="">-- Choose Program --</option>
              {allPrograms.map((p) => {
                const isFocal = currentUser.role === 'Administrator' || focalPrograms.some(fp => fp.id === p.id);
                return (
                  <option key={p.id} value={p.id}>
                    {p.acronym && p.acronym !== '—' ? `[${p.acronym}] ` : ''}{p.name} {isFocal ? '✓ (You are Focal)' : '(Focal Only)'}
                  </option>
                );
              })}
            </select>

            {/* Focal Access Status Notice */}
            <div className="mt-1.5 flex items-center justify-between text-[11px]">
              {isAuthorizedFocal ? (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Authorized: You have Program Focal access to evaluate and manage this list.
                </span>
              ) : (
                <span className="text-red-600 font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                  Restricted: You must be an active Program Focal for this program.
                </span>
              )}

              {currentProgram && (
                <span className="text-slate-500">
                  Acronym: <strong>{currentProgram.acronym || '—'}</strong>
                </span>
              )}
            </div>
          </div>

          {/* STEP 1: QUALIFICATION RESULT (REQUIRED) */}
          <div className="p-4 rounded-lg border-2 bg-slate-50 border-slate-200">
            <label className="block text-xs font-bold text-slate-900 uppercase tracking-wide mb-2">
              Qualification Result <span className="text-red-500">*</span>
            </label>
            <p className="text-xs text-slate-600 mb-3">
              Assess OFW eligibility before queuing into BPBH, AKSYON, or LDAP lists. Unqualified clients will NOT enter the For Call queue.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option 1: Qualified */}
              <label
                className={`flex items-start gap-3 p-3.5 rounded-md border-2 cursor-pointer transition-all ${
                  qualificationResult === 'Qualified'
                    ? 'bg-emerald-50 border-emerald-600 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="qualificationResultRadio"
                  value="Qualified"
                  checked={qualificationResult === 'Qualified'}
                  onChange={() => setQualificationResult('Qualified')}
                  className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="font-bold text-xs text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>QUALIFIED</span>
                  </div>
                  <p className="text-[11px] text-emerald-800 mt-1 leading-snug">
                    Client meets program guidelines. Adds OFW to <strong>For Call</strong> list to await contact when funding/slot allows.
                  </p>
                </div>
              </label>

              {/* Option 2: Not Qualified */}
              <label
                className={`flex items-start gap-3 p-3.5 rounded-md border-2 cursor-pointer transition-all ${
                  qualificationResult === 'Not Qualified'
                    ? 'bg-red-50 border-red-600 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="qualificationResultRadio"
                  value="Not Qualified"
                  checked={qualificationResult === 'Not Qualified'}
                  onChange={() => setQualificationResult('Not Qualified')}
                  className="mt-0.5 text-red-600 focus:ring-red-500"
                />
                <div>
                  <div className="font-bold text-xs text-red-950 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4 text-red-600" />
                    <span>NOT QUALIFIED</span>
                  </div>
                  <p className="text-[11px] text-red-800 mt-1 leading-snug">
                    Client does not meet eligibility criteria. Record saved as Not Qualified; <strong>NOT added</strong> to pending queue.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* CONDITIONAL WORKFLOW A: QUALIFIED */}
          {qualificationResult === 'Qualified' && (
            <div className="space-y-4 p-4 rounded-lg bg-emerald-50/50 border border-emerald-200">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Qualified Workflow Configuration
                </span>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                  Default Queue: For Call
                </span>
              </div>

              {/* Status and Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Pending / For Call Status <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled
                    value="For Call (Default — Awaiting Contact when funding/slot opens)"
                    className="w-full text-xs px-2.5 py-1.5 border border-emerald-300 bg-emerald-100/60 rounded-md font-bold text-emerald-950"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    The OFW is queued and waiting to be contacted when program funding or slots allow.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Queue Priority</label>
                  <div className="flex gap-1.5">
                    {(['Normal', 'High', 'Urgent'] as const).map((p) => (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setPriority(p)}
                        className={`text-xs px-2.5 py-1.5 flex-1 rounded font-semibold border transition-colors cursor-pointer ${
                          priority === p
                            ? p === 'Urgent'
                              ? 'bg-red-600 text-white border-red-700'
                              : p === 'High'
                              ? 'bg-amber-500 text-slate-950 border-amber-600 font-bold'
                              : 'bg-emerald-800 text-white border-emerald-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Reason / Remarks for Placing on For Call */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    Reason / Remarks for Pending List <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400">Why queued For Call</span>
                </div>
                <textarea
                  rows={2}
                  value={reasonForPending}
                  onChange={(e) => setReasonForPending(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-emerald-300 rounded-md bg-white focus:ring-1 focus:ring-emerald-500 font-medium"
                  placeholder="e.g. Client meets initial program requirements and is queued For Call."
                  required
                />

                {/* Quick Templates */}
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <span className="text-[10px] text-slate-400 font-semibold self-center">Templates:</span>
                  {qualifiedReasonTemplates.map((t, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setReasonForPending(t)}
                      className="text-[10px] px-2 py-0.5 rounded bg-white hover:bg-emerald-100 text-slate-700 hover:text-emerald-900 border border-slate-200 transition-colors cursor-pointer"
                    >
                      {t.length > 42 ? `${t.slice(0, 42)}...` : t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CONDITIONAL WORKFLOW B: NOT QUALIFIED */}
          {qualificationResult === 'Not Qualified' && (
            <div className="space-y-4 p-4 rounded-lg bg-red-50/60 border border-red-200">
              <div className="flex items-start gap-2 p-3 bg-red-100/70 border border-red-300 rounded text-red-950 text-xs">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold block">OFW will NOT enter the Pending / For Call list:</strong>
                  <span>
                    Marking as Not Qualified completes the assessment and saves the official reason. This OFW will NOT appear in For Call, Pending, or Program waiting lists.
                  </span>
                </div>
              </div>

              {/* Program Status locked to Not Qualified */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Program Status
                </label>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-100 text-red-900 border border-red-300 rounded font-bold text-xs">
                  <XCircle className="w-3.5 h-3.5 text-red-600" />
                  <span>Not Qualified (End Program Pending Workflow)</span>
                </div>
              </div>

              {/* Reason for Not Qualified (Required) */}
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Reason for Not Qualified <span className="text-red-500">*</span>
                </label>
                <select
                  value={reasonPresetNotQualified}
                  onChange={(e) => setReasonPresetNotQualified(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-red-300 rounded-md bg-white focus:ring-1 focus:ring-red-500 font-medium text-slate-900"
                  required
                >
                  {notQualifiedOptions.map((opt, idx) => (
                    <option key={idx} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>

                {reasonPresetNotQualified === 'Other / Custom reason (specify below)' && (
                  <div className="mt-2">
                    <input
                      type="text"
                      value={customReasonNotQualified}
                      onChange={(e) => setCustomReasonNotQualified(e.target.value)}
                      placeholder="Specify the exact eligibility or documentary ground for disqualification..."
                      className="w-full text-xs px-3 py-2 border border-red-300 rounded-md bg-white focus:ring-1 focus:ring-red-500"
                      required
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Assessment Remarks / Documentation (Required for both) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Assessment Notes & Personnel Remarks <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              value={assessmentRemarks}
              onChange={(e) => setAssessmentRemarks(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-slate-700 font-medium"
              placeholder="Record notes on verified documents, interview observations, or reasons for decision."
              required
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <div className="text-[11px] text-slate-500">
              Assessor: <strong>{currentUser.fullName}</strong> ({currentUser.role})
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-md transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting || !isAuthorizedFocal}
                className={`px-5 py-2 text-xs font-bold rounded-md shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                  !isAuthorizedFocal
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : qualificationResult === 'Qualified'
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    : 'bg-red-700 hover:bg-red-800 text-white'
                }`}
              >
                {submitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving Assessment...</span>
                  </>
                ) : qualificationResult === 'Qualified' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>Add to For Call List (Qualified)</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-300" />
                    <span>Save Assessment (Not Qualified)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
