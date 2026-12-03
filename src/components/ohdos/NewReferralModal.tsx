/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { X, Upload, CheckCircle2, FileText, AlertCircle, Trash2, Copy } from 'lucide-react';
import { api } from '../../services/api';
import { DMWProgram } from '../../types';

interface NewReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newRef: any) => void;
  prefillData?: {
    ofwName?: string;
    ofwContact?: string;
    ofwEmail?: string;
    ofwMunicipalityCity?: string;
    concern?: string;
    assistanceRequestId?: string;
    ofwId?: string;
    ofwRecordId?: string;
  };
}

interface RoutingResolution {
  matchedProgram: DMWProgram | null;
  division: string;
  activeFocals: Array<{ userId: string; fullName: string; division?: string }>;
}

const CONCERN_CATEGORY_PROGRAM_MAP: Record<string, { programIds: string[]; keywords: string[]; defaultDivision: string }> = {
  'repatriation assistance': {
    programIds: ['prog-005', 'prog-003'],
    keywords: ['repatriation', 'aksyon'],
    defaultDivision: 'Protection',
  },
  'repatriation & medical distress': {
    programIds: ['prog-005', 'prog-003'],
    keywords: ['repatriation', 'aksyon'],
    defaultDivision: 'Protection',
  },
  'livelihood & reintegration assistance': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'livelihood & reintegration': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'reintegration programs': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'welfare / reintegration': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'contract violation & unpaid wages': {
    programIds: ['prog-008'],
    keywords: ['conciliation', 'mediation', 'labor assistance', 'contract violation', 'unpaid wages'],
    defaultDivision: 'Protection',
  },
  'labor dispute & employer breach': {
    programIds: ['prog-008'],
    keywords: ['conciliation', 'mediation', 'labor assistance', 'contract violation', 'unpaid wages'],
    defaultDivision: 'Protection',
  },
  'physical/mental distress & welfare': {
    programIds: ['prog-006'],
    keywords: ['assistance to nationals', 'atn', 'distress', 'welfare counseling'],
    defaultDivision: 'Protection',
  },
  'social welfare & family counseling': {
    programIds: ['prog-006'],
    keywords: ['assistance to nationals', 'atn', 'distress', 'welfare counseling'],
    defaultDivision: 'Protection',
  },
  'illegal recruitment & legal assistance': {
    programIds: ['prog-007'],
    keywords: ['legal assistance', 'illegal recruitment'],
    defaultDivision: 'Protection',
  },
  'illegal recruitment & legal aid': {
    programIds: ['prog-007'],
    keywords: ['legal assistance', 'illegal recruitment'],
    defaultDivision: 'Protection',
  },
  'document verification & oec advisory': {
    programIds: ['prog-010', 'prog-011', 'prog-009'],
    keywords: ['balik-manggagawa', 'e-registration', 'oec', 'g2g'],
    defaultDivision: 'Processing',
  },
  'contract verification & oec': {
    programIds: ['prog-010', 'prog-011', 'prog-009'],
    keywords: ['balik-manggagawa', 'e-registration', 'oec', 'g2g'],
    defaultDivision: 'Processing',
  },
};

function getActiveFocalsForProgram(prog: DMWProgram): Array<{ userId: string; fullName: string; division?: string }> {
  if (!prog.programFocals || prog.programFocals.length === 0) return [];
  const seen = new Set<string>();
  const active: Array<{ userId: string; fullName: string; division?: string }> = [];
  for (const focal of prog.programFocals) {
    if (!focal.userId || seen.has(focal.userId)) continue;
    const isActive = !focal.status || focal.status === 'Active';
    const isAuthorizedRole = !focal.role || focal.role === 'DMW Personnel' || focal.role === 'Administrator';
    if (isActive && isAuthorizedRole) {
      seen.add(focal.userId);
      active.push({
        userId: focal.userId,
        fullName: focal.fullName,
        division: focal.division || prog.contactDivision,
      });
    }
  }
  return active;
}

function normalizeCategoryText(val: string): string {
  return (val || '')
    .trim()
    .toLowerCase()
    .replace(/[‘’‛′`']/g, '')
    .replace(/\s+/g, ' ');
}

function resolveConcernCategoryRouting(category: string, programs: DMWProgram[]): RoutingResolution {
  const activePrograms = programs.filter(p => p.status !== 'Inactive');
  const rawNorm = (category || '').trim().toLowerCase();
  const norm = normalizeCategoryText(category);
  if (!norm) {
    return { matchedProgram: null, division: 'Protection', activeFocals: [] };
  }

  // 1. Direct match with an Approved DMW Program (by id, name, acronym, or "Name (Acronym)")
  const directProg = activePrograms.find(p => {
    const pName = normalizeCategoryText(p.name);
    const pAcronym = normalizeCategoryText(p.acronym || '');
    const combined = pAcronym && pAcronym !== '—' ? `${pName} (${pAcronym})` : pName;
    return p.id.toLowerCase() === rawNorm || pName === norm || (pAcronym && pAcronym !== '—' && pAcronym === norm) || combined === norm;
  });

  if (directProg) {
    return {
      matchedProgram: directProg,
      division: directProg.contactDivision || 'Protection',
      activeFocals: getActiveFocalsForProgram(directProg),
    };
  }

  // 2. Match via Concern Category mapping
  const candidates: DMWProgram[] = [];
  const addedIds = new Set<string>();
  const pushCandidate = (p: DMWProgram | undefined) => {
    if (p && !addedIds.has(p.id)) {
      addedIds.add(p.id);
      candidates.push(p);
    }
  };

  const mapped = CONCERN_CATEGORY_PROGRAM_MAP[rawNorm];
  if (mapped) {
    for (const pid of mapped.programIds) {
      pushCandidate(activePrograms.find(p => p.id === pid));
    }
    for (const prog of activePrograms) {
      const haystack = `${prog.name} ${prog.acronym || ''} ${(prog.keywords || []).join(' ')}`.toLowerCase();
      if (mapped.keywords.some(kw => haystack.includes(kw))) {
        pushCandidate(prog);
      }
    }
  } else {
    // Fallback token/name matching against active programs
    for (const prog of activePrograms) {
      const pName = prog.name.toLowerCase();
      const pAcronym = prog.acronym && prog.acronym !== '—' ? prog.acronym.toLowerCase() : '';
      const escapedAcronym = pAcronym ? pAcronym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
      const acronymMatch = escapedAcronym ? new RegExp(`\\b${escapedAcronym}\\b`, 'i').test(norm) : false;
      if (norm.includes(pName) || pName.includes(norm) || acronymMatch) {
        pushCandidate(prog);
      }
    }
  }

  if (candidates.length === 0) {
    return {
      matchedProgram: null,
      division: mapped?.defaultDivision || 'Protection',
      activeFocals: [],
    };
  }

  const withActiveFocal = candidates.find(p => getActiveFocalsForProgram(p).length > 0);
  const chosen = withActiveFocal || candidates[0];
  return {
    matchedProgram: chosen,
    division: chosen.contactDivision || mapped?.defaultDivision || 'Protection',
    activeFocals: getActiveFocalsForProgram(chosen),
  };
}

export const NewReferralModal: React.FC<NewReferralModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  prefillData,
}) => {
  const [ofwId, setOfwId] = useState('');
  const [ofwRecordId, setOfwRecordId] = useState('');
  const [ofwName, setOfwName] = useState('');
  const [ofwContact, setOfwContact] = useState('');
  const [ofwEmail, setOfwEmail] = useState('');
  const [ofwMunicipalityCity, setOfwMunicipalityCity] = useState('');
  const [concernCategory, setConcernCategory] = useState('Repatriation Assistance');
  const [concern, setConcern] = useState('');
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [programsLoaded, setProgramsLoaded] = useState(false);

  // Supporting documents
  const [documents, setDocuments] = useState<Array<{ fileName: string; fileType: string; fileSize: string }>>([]);
  const [newDocName, setNewDocName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [resultNumber, setResultNumber] = useState<string | null>(null);
  const [resultTrackingCode, setResultTrackingCode] = useState<string | null>(null);
  const [submittedDivision, setSubmittedDivision] = useState<string>('Protection');
  const [submittedFocalName, setSubmittedFocalName] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadFormData();
      if (prefillData) {
        if (prefillData.ofwName) setOfwName(prefillData.ofwName);
        if (prefillData.ofwContact) setOfwContact(prefillData.ofwContact);
        if (prefillData.ofwEmail) setOfwEmail(prefillData.ofwEmail);
        if (prefillData.ofwMunicipalityCity) setOfwMunicipalityCity(prefillData.ofwMunicipalityCity);
        if (prefillData.concern) setConcern(prefillData.concern);
        if (prefillData.ofwId) setOfwId(prefillData.ofwId);
        if (prefillData.ofwRecordId) setOfwRecordId(prefillData.ofwRecordId);
      } else {
        setOfwId('');
        setOfwRecordId('');
      }
      setResultNumber(null);
      setResultTrackingCode(null);
      setErrorMsg(null);
    }
  }, [isOpen, prefillData]);

  const loadFormData = async () => {
    try {
      const progs = await api.getPrograms();
      const activeProgs = progs.filter(p => p.status !== 'Inactive');
      setPrograms(activeProgs);
      setProgramsLoaded(true);
    } catch (e) {
      console.error(e);
      setProgramsLoaded(true);
    }
  };

  const routing = useMemo(
    () => resolveConcernCategoryRouting(concernCategory, programs),
    [concernCategory, programs]
  );

  if (!isOpen) return null;

  const handleAddSampleDoc = (name: string, type = 'application/pdf', size = '1.2 MB') => {
    setDocuments(prev => [...prev, { fileName: name, fileType: type, fileSize: size }]);
    setNewDocName('');
  };

  const handleRemoveDoc = (index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ofwName.trim() || !ofwContact.trim() || !ofwMunicipalityCity.trim() || !concernCategory.trim() || !concern.trim()) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    if (programsLoaded && routing.activeFocals.length === 0) {
      setErrorMsg(
        `No Program Focal is configured for the selected Concern Category ("${concernCategory}"). Please coordinate with the Administrator to assign an active Program Focal before submitting this referral.`
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await api.createReferral({
        ofwName: ofwName.trim(),
        ofwContact: ofwContact.trim(),
        ofwEmail: ofwEmail.trim(),
        ofwMunicipalityCity: ofwMunicipalityCity.trim(),
        ofwId: ofwId || undefined,
        ofwRecordId: ofwRecordId || undefined,
        concernCategory,
        concern: concern.trim(),
        documents,
        sourceAssistanceRequestId: prefillData?.assistanceRequestId
      });

      setResultNumber(res.referenceNumber);
      setSubmittedDivision(res.referral?.assignedDivision || routing.division);
      setSubmittedFocalName(res.referral?.assignedDmwPersonnelName || null);
      const trackingCode = res.specialTrackingCode || res.referral?.specialTrackingCode;
      if (trackingCode) {
        setResultTrackingCode(trackingCode);
      }
      onSuccess(res.referral);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create official referral');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setOfwId('');
    setOfwRecordId('');
    setOfwName('');
    setOfwContact('');
    setOfwEmail('');
    setOfwMunicipalityCity('');
    setConcernCategory('Repatriation Assistance');
    setConcern('');
    setDocuments([]);
    setResultNumber(null);
    setResultTrackingCode(null);
    setSubmittedDivision('Protection');
    setSubmittedFocalName(null);
    setCopiedRef(false);
    setCopiedCode(false);
    setCopiedAll(false);
    setErrorMsg(null);
  };

  const isMissingConfiguredFocal = programsLoaded && routing.activeFocals.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full border border-slate-300 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg">Official Referral Creation Form</h3>
            <p className="text-xs text-blue-200">
              Department of Migrant Workers Region XII — OHDOS Intake
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Display with Reference Number & Special Tracking Code */}
        {resultNumber ? (
          <div className="p-8 text-center space-y-5">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-xl font-bold text-slate-900">
                Referral submitted successfully.
              </h4>
              <p className="text-xs text-slate-600 mt-1">
                {submittedFocalName ? (
                  <>
                    The referral has been registered and automatically routed to{' '}
                    <strong>{submittedFocalName}</strong> (<strong>{submittedDivision} Division</strong>).
                  </>
                ) : (
                  <>
                    The referral has been registered and forwarded to the{' '}
                    <strong>{submittedDivision} Division</strong>.
                  </>
                )}
              </p>
            </div>

            {/* Credentials Card */}
            <div className="bg-slate-50 border-2 border-blue-200 rounded-lg p-5 max-w-lg mx-auto text-left space-y-4">
              <div className="text-xs font-bold text-blue-950 uppercase tracking-wider border-b border-blue-200 pb-2">
                Official OFW Tracking Credentials
              </div>

              {/* Reference Number */}
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Reference / Ticket Number:
                </span>
                <div className="flex items-center justify-between gap-2 mt-1 bg-white p-2.5 rounded border border-slate-200">
                  <span className="text-xl font-mono font-bold text-blue-950 tracking-wider">
                    {resultNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(resultNumber);
                      setCopiedRef(true);
                      setTimeout(() => setCopiedRef(false), 2000);
                    }}
                    className="text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-slate-700 font-medium px-2.5 py-1 rounded border border-slate-300 cursor-pointer flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedRef ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Special Tracking Code */}
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Special Tracking Code:
                </span>
                <div className="flex items-center justify-between gap-2 mt-1 bg-white p-2.5 rounded border border-slate-200">
                  <span className="text-xl font-mono font-bold text-emerald-800 tracking-wider">
                    {resultTrackingCode || 'MAYA-XXXX-XXXX'}
                  </span>
                  {resultTrackingCode && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(resultTrackingCode);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }}
                      className="text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium px-2.5 py-1 rounded border border-emerald-300 cursor-pointer flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedCode ? 'Copied!' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>

              {/* Copy All Button */}
              {resultTrackingCode && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const text = `DMW Region XII - Official Referral Tracking Credentials\nReference Number: ${resultNumber}\nSpecial Tracking Code: ${resultTrackingCode}\nTrack online at: DMW Region XII Inquiry Management System -> Track My Request`;
                      navigator.clipboard.writeText(text);
                      setCopiedAll(true);
                      setTimeout(() => setCopiedAll(false), 2500);
                    }}
                    className="w-full text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 py-2 px-3 rounded flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                    {copiedAll ? 'Tracking Details Copied to Clipboard!' : 'Copy All Tracking Credentials for OFW Handout'}
                  </button>
                </div>
              )}

              {/* Required Handout Notice */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-950 font-medium leading-relaxed">
                <strong>Important Instructions for OHDOS:</strong> Please provide both the <strong>Reference Number</strong> and the <strong>Special Tracking Code</strong> to the OFW. Both pieces of information are required for the OFW to track the status of this concern online.
              </div>
            </div>

            <div className="pt-3 flex justify-center gap-3">
              <button
                onClick={() => {
                  resetForm();
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
              >
                Create Another Referral
              </button>
              <button
                onClick={onClose}
                className="bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold px-5 py-2 rounded cursor-pointer"
              >
                Close & View in Dashboard
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs sm:text-sm">
            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded text-xs">
                {errorMsg}
              </div>
            )}

            {/* OFW Information (Section 10) */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-700">OFW Information</span>
                {ofwId && (
                  <span className="bg-blue-100 text-blue-900 font-mono font-bold px-2 py-0.5 rounded text-[11px] border border-blue-200">
                    ID: {ofwId}
                  </span>
                )}
              </div>

              {ofwId && (
                <div className="bg-blue-50/80 border border-blue-200 rounded p-2.5 flex items-center justify-between text-xs text-blue-950">
                  <div>
                    <span className="font-bold">{ofwName}</span>
                    <span className="text-slate-600"> • {ofwMunicipalityCity || 'Region XII'}</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                    Registered OFW Preselected
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    OFW Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={ofwName}
                    onChange={(e) => setOfwName(e.target.value)}
                    placeholder="e.g. Maria G. Delos Santos"
                    className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Contact Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={ofwContact}
                    onChange={(e) => setOfwContact(e.target.value)}
                    placeholder="e.g. 0917-555-0199"
                    className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={ofwEmail}
                    onChange={(e) => setOfwEmail(e.target.value)}
                    placeholder="e.g. maria.ofw@gmail.com"
                    className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Municipality / City in Region XII <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={ofwMunicipalityCity}
                    onChange={(e) => setOfwMunicipalityCity(e.target.value)}
                    placeholder="e.g. General Santos City / Koronadal City"
                    className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Concern (Section 10) */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
              <div className="font-bold text-xs uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1.5">
                Concern Details
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Concern Category <span className="text-red-600">*</span>
                </label>
                <select
                  value={concernCategory}
                  onChange={(e) => {
                    setConcernCategory(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs bg-white focus:ring-2 focus:ring-blue-700"
                >
                  <optgroup label="Standard Concern Categories">
                    <option value="Repatriation Assistance">Repatriation Assistance (AKSYON)</option>
                    <option value="Contract Violation & Unpaid Wages">Contract Violation & Unpaid Wages</option>
                    <option value="Livelihood & Reintegration Assistance">Livelihood & Reintegration (BPBH / LDAP / SPIMS)</option>
                    <option value="Physical/Mental Distress & Welfare">Physical/Mental Distress & Welfare</option>
                    <option value="Illegal Recruitment & Legal Assistance">Illegal Recruitment & Legal Assistance</option>
                    <option value="Document Verification & OEC Advisory">Document Verification & OEC Advisory</option>
                  </optgroup>
                  {programs.length > 0 && (
                    <optgroup label="Approved DMW Programs">
                      {programs.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} {p.acronym && p.acronym !== '—' ? `(${p.acronym})` : ''}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  Referrals are automatically routed to the configured Program Focal based on the selected Concern Category.
                </p>
              </div>

              {programsLoaded && routing.activeFocals.length > 0 && (
                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Automatic Routing:</strong> This referral will be automatically routed to{' '}
                    <strong>{routing.activeFocals.map(f => f.fullName).join(', ')}</strong>
                    {routing.matchedProgram ? ` (${routing.matchedProgram.name} — ${routing.division} Division)` : ` (${routing.division} Division)`}.
                  </span>
                </div>
              )}

              {isMissingConfiguredFocal && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      No Program Focal is configured for "{concernCategory}".
                    </div>
                    <div className="text-[11px] text-red-800 mt-0.5">
                      Submission is prevented until an Administrator assigns an active Program Focal to this concern category/program in Admin Settings.
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description of Concern <span className="text-red-600">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={concern}
                  onChange={(e) => setConcern(e.target.value)}
                  placeholder="Provide precise details of the OFW concern, employer/agency involved, foreign country, and requested assistance..."
                  className="w-full border border-slate-300 rounded p-2.5 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                />
              </div>
            </div>

            {/* Supporting Documents */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
              <div className="font-bold text-xs uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1.5">
                Supporting Documents
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supporting Documents (When applicable):
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newDocName}
                    onChange={(e) => setNewDocName(e.target.value)}
                    placeholder="Attach file (e.g. passport_copy.pdf, contract.pdf, payslip.jpg)"
                    className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newDocName.trim()) {
                        handleAddSampleDoc(newDocName.trim());
                      }
                    }}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded cursor-pointer whitespace-nowrap flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" /> Attach
                  </button>
                </div>

                {/* Common quick attach samples */}
                <div className="flex flex-wrap gap-1 mb-2">
                  <span className="text-[11px] text-slate-500 mr-1">Quick Attach:</span>
                  {['passport_scan.pdf', 'employment_contract.pdf', 'medical_report.pdf', 'affidavit.pdf'].map((docName) => (
                    <button
                      key={docName}
                      type="button"
                      onClick={() => handleAddSampleDoc(docName)}
                      className="text-[10px] bg-slate-200/70 hover:bg-slate-200 px-2 py-0.5 rounded text-slate-700 cursor-pointer"
                    >
                      + {docName}
                    </button>
                  ))}
                </div>

                {documents.length > 0 && (
                  <div className="space-y-1 mt-2">
                    {documents.map((doc, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white border border-slate-200 px-2.5 py-1.5 rounded text-xs">
                        <div className="flex items-center gap-2 text-slate-700">
                          <FileText className="w-3.5 h-3.5 text-blue-700" />
                          <span className="font-mono">{doc.fileName}</span>
                          <span className="text-[10px] text-slate-400">({doc.fileSize})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveDoc(idx)}
                          className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Buttons */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || isMissingConfiguredFocal}
                className="bg-blue-800 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-xs px-6 py-2.5 rounded shadow-sm transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Referral...' : 'Submit Referral'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
