/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  Building2,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  MapPin,
  Phone,
  Mail,
  HelpCircle,
  ShieldCheck,
  Calendar,
  Layers,
  Sparkles,
  PenTool,
  Search,
  RefreshCw,
  FileCode
} from 'lucide-react';
import { api } from '../../services/api';
import { Referral, WalkInRecord, User, Agency, AgencyEndorsement, OhdoSignatory, AuthorizedSignatory, RegisteredOfwItem, OFWRecord } from '../../types';

interface AgencyEndorsementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  parentReferral?: Referral | null;
  parentWalkIn?: WalkInRecord | null;
  selectedOfw?: RegisteredOfwItem | OFWRecord | null;
  onSuccess?: (endorsement: AgencyEndorsement) => void;
}

const REASON_OPTIONS = [
  'Assistance outside DMW mandate',
  'Referral for medical assistance',
  'Legal assistance / PAO representation',
  'Skills / vocational training assistance (TESDA)',
  'Educational / scholarship assistance (DepEd / CHED)',
  'Livelihood capital / grant assistance (DSWD / DOLE)',
  'Housing / shelter assistance (DHSUD / 4PH)',
  'Social / welfare / disaster relief (DSWD / CSWDO)',
  'Health insurance / PhilHealth benefit claim',
  'Consular / repatriation documentation (DFA)',
  'Local employment facilitation (PESO / LGU)',
  'Other'
];

export const AgencyEndorsementModal: React.FC<AgencyEndorsementModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  parentReferral,
  parentWalkIn,
  selectedOfw,
  onSuccess
}) => {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loadingAgencies, setLoadingAgencies] = useState(true);
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('');
  const [reasonForEndorsement, setReasonForEndorsement] = useState<string>(REASON_OPTIONS[0]);
  const [otherReasonText, setOtherReasonText] = useState('');
  const [serviceRequested, setServiceRequested] = useState('');
  const [endorsementDate, setEndorsementDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [supportingDocsNote, setSupportingDocsNote] = useState('');
  const [endorsementRemarks, setEndorsementRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdEndorsement, setCreatedEndorsement] = useState<AgencyEndorsement | null>(null);

  // OHDO Signatory state
  const [ohdoSignatories, setOhdoSignatories] = useState<OhdoSignatory[]>([]);
  const [selectedOhdoSignatoryId, setSelectedOhdoSignatoryId] = useState<string>('');
  const [isChangingSignatory, setIsChangingSignatory] = useState<boolean>(false);

  // DMW Personnel / Admin Signatory state
  const [dmwSignatories, setDmwSignatories] = useState<AuthorizedSignatory[]>([]);
  const [selectedDmwSignatoryId, setSelectedDmwSignatoryId] = useState<string>('');

  // Originating Record Cases for selectedOfw
  const [availableCases, setAvailableCases] = useState<Array<{ id: string; refNo: string; type: 'Assistance' | 'Referral'; title: string }>>([]);
  const [selectedCaseChoice, setSelectedCaseChoice] = useState<string>('direct_ofw');
  const [loadingCases, setLoadingCases] = useState<boolean>(false);

  // Chosen OFW for standalone endorsement creation
  const [chosenOfw, setChosenOfw] = useState<RegisteredOfwItem | OFWRecord | null>(selectedOfw || null);
  const [ofwSearchTerm, setOfwSearchTerm] = useState('');
  const [ofwSearchResults, setOfwSearchResults] = useState<RegisteredOfwItem[]>([]);
  const [searchingOfw, setSearchingOfw] = useState(false);

  // Derived active OFW
  const effectiveOfw = chosenOfw || selectedOfw;

  // Derived parent information
  const parentType: 'Referral' | 'Walk-in' = parentWalkIn ? 'Walk-in' : 'Referral';
  const parentId = parentWalkIn ? parentWalkIn.id : (parentReferral ? parentReferral.id : '');
  const parentRefNo = parentWalkIn
    ? (parentWalkIn.ticketNumber || `TICKET-${parentWalkIn.queueNumber}`)
    : (parentReferral ? parentReferral.referenceNumber : '');
  const ofwName = effectiveOfw ? effectiveOfw.name : (parentWalkIn ? parentWalkIn.clientName : (parentReferral ? parentReferral.ofwName : ''));
  const ofwContact = effectiveOfw ? effectiveOfw.contactNumber : (parentWalkIn ? parentWalkIn.contactNumber : (parentReferral ? parentReferral.ofwContact : ''));
  const ofwEmail = effectiveOfw ? (effectiveOfw.email || '') : (parentWalkIn ? parentWalkIn.email : (parentReferral ? parentReferral.ofwEmail : ''));
  const ofwMunicipalityCity = effectiveOfw
    ? (effectiveOfw.municipalityCity || (effectiveOfw.province ? `${effectiveOfw.province}` : 'Region XII'))
    : (parentWalkIn ? parentWalkIn.municipalityCity : (parentReferral ? parentReferral.ofwMunicipalityCity : ''));
  const ofwId = effectiveOfw ? effectiveOfw.ofwId : (parentWalkIn ? parentWalkIn.ofwId : (parentReferral ? parentReferral.ofwId : ''));
  const programId = parentWalkIn ? parentWalkIn.programId : (parentReferral ? parentReferral.programId : undefined);
  const programName = parentWalkIn ? parentWalkIn.programName : (parentReferral ? parentReferral.programName : undefined);
  const programAcronym = parentWalkIn ? parentWalkIn.programAcronym : (parentReferral ? parentReferral.programAcronym : undefined);

  useEffect(() => {
    if (isOpen) {
      setCreatedEndorsement(null);
      setSubmitting(false);
      setIsChangingSignatory(false);
      setChosenOfw(selectedOfw || null);
      setOfwSearchTerm('');
      setOfwSearchResults([]);
      loadActiveAgencies();

      if (currentUser.role === 'OHDOS') {
        loadOhdoSignatories();
      } else {
        loadDmwSignatories();
      }

      if (selectedOfw) {
        loadCasesForOfw(selectedOfw);
      }

      // Suggest initial service requested based on concern
      const concernText = parentWalkIn
        ? parentWalkIn.concernDescription
        : (parentReferral ? parentReferral.concern : '');
      if (concernText) {
        setServiceRequested(
          `Endorsement for appropriate assistance and intervention regarding: ${concernText}`
        );
      } else if (selectedOfw) {
        setServiceRequested(`Endorsement for official agency assistance on behalf of OFW ${selectedOfw.name}.`);
      } else {
        setServiceRequested('');
      }
    }
  }, [isOpen, parentReferral, parentWalkIn, selectedOfw]);

  const handleSearchOfw = async (query: string) => {
    if (!query.trim()) {
      setOfwSearchResults([]);
      return;
    }
    setSearchingOfw(true);
    try {
      const res = await api.getRegisteredOfws({ search: query.trim(), limit: 10 });
      setOfwSearchResults(res.ofws || []);
    } catch (err) {
      console.warn('Failed to search OFWs:', err);
    } finally {
      setSearchingOfw(false);
    }
  };

  const handleSelectOfw = (ofw: RegisteredOfwItem) => {
    setChosenOfw(ofw);
    setOfwSearchResults([]);
    setOfwSearchTerm('');
    if (!serviceRequested || serviceRequested.startsWith('Endorsement for official agency assistance')) {
      setServiceRequested(`Endorsement for official agency assistance on behalf of OFW ${ofw.name}.`);
    }
    loadCasesForOfw(ofw);
  };

  const loadOhdoSignatories = async () => {
    try {
      const sigs = await api.getOhdoSignatories({ status: 'Active' });
      setOhdoSignatories(sigs);
      const defaultSig = sigs.find((s) => s.isDefault) || sigs[0];
      if (defaultSig) {
        setSelectedOhdoSignatoryId(defaultSig.id);
      }
    } catch (err) {
      console.warn('Failed to load OHDO signatories:', err);
    }
  };

  const loadDmwSignatories = async () => {
    try {
      const sigs = await api.getSignatories({ status: 'Active' });
      setDmwSignatories(sigs || []);
      const defaultSig = (sigs || []).find((s) => s.isDefault) || (sigs || [])[0];
      if (defaultSig) {
        setSelectedDmwSignatoryId(defaultSig.id);
      }
    } catch (err) {
      console.warn('Failed to load DMW signatories:', err);
    }
  };

  const loadCasesForOfw = async (targetOfw?: RegisteredOfwItem | OFWRecord | null) => {
    const ofwToUse = targetOfw || effectiveOfw;
    if (!ofwToUse) return;
    setLoadingCases(true);
    try {
      const [astList, refList] = await Promise.all([
        api.getOfwAssistance().catch(() => []),
        api.getReferrals().catch(() => [])
      ]);
      const matchedAst = (astList || []).filter(
        (a: any) => a.ofwId === ofwToUse.ofwId || (ofwToUse.id && a.ofwId === ofwToUse.id) || (a.ofwName && a.ofwName.toLowerCase() === ofwToUse.name.toLowerCase())
      ).map((a: any) => ({
        id: a.id,
        refNo: a.referenceNumber,
        type: 'Assistance' as const,
        title: `OFW Assistance: ${a.referenceNumber} (${a.concernCategory || 'Assistance Request'})`
      }));
      const matchedRef = (refList || []).filter(
        (r: any) => r.ofwId === ofwToUse.ofwId || (ofwToUse.id && r.ofwId === ofwToUse.id) || (r.ofwName && r.ofwName.toLowerCase() === ofwToUse.name.toLowerCase())
      ).map((r: any) => ({
        id: r.id,
        refNo: r.referenceNumber,
        type: 'Referral' as const,
        title: `DMW Referral: ${r.referenceNumber} (${r.concernCategory || 'Program Referral'})`
      }));
      const allMatched = [...matchedAst, ...matchedRef];
      setAvailableCases(allMatched);
      setSelectedCaseChoice('direct_ofw');
    } catch (e) {
      console.error('Failed to load cases for OFW:', e);
      setSelectedCaseChoice('direct_ofw');
    } finally {
      setLoadingCases(false);
    }
  };

  const loadActiveAgencies = async () => {
    setLoadingAgencies(true);
    try {
      const data = await api.getAgencies('Active');
      setAgencies(data);
      if (data.length > 0) {
        setSelectedAgencyId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load active agencies:', err);
    } finally {
      setLoadingAgencies(false);
    }
  };

  if (!isOpen) return null;

  const selectedAgency = agencies.find((a) => a.id === selectedAgencyId);
  const activeOhdoSignatories = ohdoSignatories.filter((s) => s.status === 'Active');
  const selectedOhdoSignatory = ohdoSignatories.find((s) => s.id === selectedOhdoSignatoryId) || ohdoSignatories[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOfw && !parentReferral && !parentWalkIn) {
      alert('Please select a registered OFW for endorsement.');
      return;
    }
    if (!selectedAgencyId) {
      alert('Please select a target partner agency.');
      return;
    }
    if (reasonForEndorsement === 'Other' && !otherReasonText.trim()) {
      alert('Please specify the reason for endorsement when "Other" is selected.');
      return;
    }
    if (!serviceRequested.trim()) {
      alert('Please provide details for Service / Assistance Requested.');
      return;
    }

    const finalReason = reasonForEndorsement === 'Other'
      ? `Other: ${otherReasonText.trim()}`
      : reasonForEndorsement;

    const supportingDocs = supportingDocsNote.trim()
      ? supportingDocsNote.split(',').map((s) => s.trim()).filter(Boolean)
      : (parentReferral?.documents?.map((d) => d.fileName) || []);

    const chosenOhdoSig = currentUser.role === 'OHDOS' ? selectedOhdoSignatory : undefined;
    const chosenDmwSig = currentUser.role !== 'OHDOS'
      ? (dmwSignatories.find(s => s.id === selectedDmwSignatoryId) || dmwSignatories[0])
      : undefined;

    setSubmitting(true);
    try {
      let finalParentType: 'Referral' | 'Walk-in' | 'Assistance' = parentType;
      let finalParentId = parentId;
      let finalParentRefNo = parentRefNo;

      if (effectiveOfw) {
        const matchedCase = availableCases.find(c => c.refNo === selectedCaseChoice);
        if (matchedCase) {
          finalParentType = matchedCase.type;
          finalParentId = matchedCase.id;
          finalParentRefNo = matchedCase.refNo;
        } else {
          finalParentType = 'Assistance';
          finalParentId = effectiveOfw.id || ofwId || `ofw-${Date.now()}`;
          finalParentRefNo = ofwId || `OFW-${Date.now()}`;
        }
      }

      const result = await api.createEndorsement({
        parentRecordType: finalParentType,
        parentRecordId: finalParentId,
        parentReferenceNumber: finalParentRefNo,
        ofwId,
        ofwName,
        ofwContact,
        ofwEmail,
        ofwMunicipalityCity,
        programId,
        programName,
        programAcronym,
        agencyId: selectedAgencyId,
        reasonForEndorsement: finalReason,
        serviceRequested: serviceRequested.trim(),
        endorsementDate: new Date(endorsementDate).toISOString(),
        supportingDocuments: supportingDocs,
        endorsementRemarks: endorsementRemarks.trim() || undefined,
        signatoryUserId: chosenOhdoSig?.userId || undefined,
        signatoryId: chosenOhdoSig?.id || chosenDmwSig?.id || undefined,
        signatoryName: chosenOhdoSig?.name || chosenDmwSig?.name || undefined,
        signatoryPosition: chosenOhdoSig?.position || chosenDmwSig?.position || undefined,
        signatoryOffice: chosenOhdoSig?.office || chosenDmwSig?.divisionOffice || undefined,
        signatoryNameSnapshot: chosenOhdoSig?.name || chosenDmwSig?.name || undefined,
        signatoryPositionSnapshot: chosenOhdoSig?.position || chosenDmwSig?.position || undefined,
        ohdoId: chosenOhdoSig?.ohdoId || currentUser.ohdoLocationId || 'loc-sc-01',
        ohdoName: chosenOhdoSig?.office || currentUser.ohdoName || 'Koronadal City OHDO'
      });

      setCreatedEndorsement(result);
      onSuccess?.(result);
    } catch (err: any) {
      alert(err.message || 'Failed to create agency endorsement');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
      {/* Wider Modal Container (max-w-6xl for ~85-90% desktop width) */}
      <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full border border-slate-300 overflow-hidden my-4 flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between shrink-0 border-b border-blue-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-800/80 rounded-lg border border-blue-700/60">
              <Share2 className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-[11px] text-blue-300 font-mono uppercase tracking-wider font-bold">
                INTER-AGENCY REFERRAL & COORDINATION
              </div>
              <h3 className="font-bold text-lg text-white">Create New Agency Endorsement</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1 rounded-md hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Confirmation View */}
        {createdEndorsement ? (
          <div className="p-8 space-y-6 text-xs text-center overflow-y-auto">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-xl font-bold text-slate-900">Agency Endorsement Successfully Recorded!</h4>
              <p className="text-slate-600 mt-1 max-w-lg mx-auto leading-relaxed">
                OFW <strong>{createdEndorsement.ofwName}</strong> has been officially endorsed to{' '}
                <strong>{createdEndorsement.agencyName} ({createdEndorsement.agencyAcronym})</strong>.
              </p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-left max-w-xl mx-auto space-y-3 shadow-2xs">
              <div className="flex justify-between items-center border-b border-emerald-200 pb-2.5">
                <span className="font-semibold text-emerald-900">Endorsement Reference:</span>
                <span className="font-mono font-bold text-emerald-950 text-base">
                  {createdEndorsement.endorsementNumber}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-emerald-800 font-medium">Target Agency:</span>
                <span className="font-bold text-emerald-950">
                  {createdEndorsement.agencyAcronym} — {createdEndorsement.agencyName}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-emerald-800 font-medium">Parent IMS Record:</span>
                <span className="font-mono text-emerald-950">{createdEndorsement.parentReferenceNumber} ({createdEndorsement.parentRecordType})</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-emerald-800 font-medium">Endorsed By:</span>
                <span className="font-semibold text-emerald-950">
                  {createdEndorsement.endorsedByName} ({createdEndorsement.endorsedByUserRole})
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-emerald-800 font-medium">Current Status:</span>
                <span className="px-2.5 py-1 rounded-md bg-blue-100 text-blue-900 font-bold border border-blue-200">
                  {createdEndorsement.status}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-center gap-3">
              <button
                onClick={onClose}
                className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-6 py-2.5 rounded-lg cursor-pointer transition-colors shadow-2xs"
              >
                Close & Return to Records
              </button>
            </div>
          </div>
        ) : (
          /* Main Form - Scrollable Container with Sticky Footer */
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="p-6 space-y-6 text-xs flex-1 overflow-y-auto">
              
              {/* SECTION 1: OFW & Link Selection (Responsive 2-Column Grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Column 1: OFW Profile or Search */}
                <div>
                  {effectiveOfw ? (
                    <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4 space-y-2.5 h-full flex flex-col justify-between">
                      <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                        <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                          <UserCheck className="w-4 h-4 text-blue-900" />
                          <span>Selected Registered OFW Profile</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-blue-950 bg-white px-2.5 py-0.5 rounded-md border border-blue-300 text-xs shadow-2xs">
                            {ofwId}
                          </span>
                          {(!selectedOfw && !parentReferral && !parentWalkIn) && (
                            <button
                              type="button"
                              onClick={() => {
                                setChosenOfw(null);
                                setOfwSearchTerm('');
                                setOfwSearchResults([]);
                              }}
                              className="text-[11px] text-blue-700 hover:text-blue-900 font-bold underline cursor-pointer"
                            >
                              Change
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-slate-800 text-xs">
                        <div>
                          <span className="text-slate-500 block text-[10px]">Full Name:</span>
                          <strong className="text-slate-950">{ofwName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Contact Number:</span>
                          <strong className="text-slate-950 font-mono">{ofwContact}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Email Address:</span>
                          <span className="text-slate-900 font-medium truncate block">{ofwEmail || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Municipality / City:</span>
                          <strong className="text-slate-950">{ofwMunicipalityCity || 'Region XII'}</strong>
                        </div>
                      </div>
                    </div>
                  ) : parentReferral || parentWalkIn ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 h-full flex flex-col justify-between">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                          Originating IMS Record
                        </span>
                        <span className="font-mono font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {parentRefNo} ({parentType})
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-slate-700 text-xs">
                        <div>
                          <span className="text-slate-500 block text-[10px]">OFW Client:</span>
                          <strong className="text-slate-900">{ofwName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Contact:</span>
                          <strong className="text-slate-900 font-mono">{ofwContact}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Location:</span>
                          <strong className="text-slate-900">{ofwMunicipalityCity || 'Region XII'}</strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                          <UserCheck className="w-4 h-4 text-blue-900" />
                          <span>Select Registered OFW for Endorsement</span>
                          <span className="text-red-600">*</span>
                        </label>
                        <span className="text-[11px] text-slate-500">Search directory</span>
                      </div>

                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            value={ofwSearchTerm}
                            onChange={(e) => {
                              setOfwSearchTerm(e.target.value);
                              handleSearchOfw(e.target.value);
                            }}
                            placeholder="Type OFW Name, OFW ID, or Contact #"
                            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs bg-white focus:ring-2 focus:ring-blue-700 font-medium"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSearchOfw(ofwSearchTerm)}
                          className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold px-4 py-2 rounded-md shadow-2xs cursor-pointer transition-colors"
                        >
                          Search
                        </button>
                      </div>

                      {searchingOfw && (
                        <div className="text-center py-2 text-slate-500 text-xs flex items-center justify-center gap-2">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-900" />
                          <span>Searching registered OFWs...</span>
                        </div>
                      )}

                      {!searchingOfw && ofwSearchResults.length > 0 && (
                        <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100 bg-white">
                          {ofwSearchResults.map((item) => (
                            <div
                              key={item.id}
                              className="p-2.5 hover:bg-blue-50/70 transition-colors flex items-center justify-between cursor-pointer"
                              onClick={() => handleSelectOfw(item)}
                            >
                              <div>
                                <div className="font-bold text-slate-900 flex items-center gap-2">
                                  <span>{item.name}</span>
                                  <span className="text-[10px] font-mono bg-blue-50 text-blue-900 px-1.5 py-0.5 rounded border border-blue-200">
                                    {item.ofwId}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                  <span>Contact: {item.contactNumber}</span>
                                  <span>•</span>
                                  <span>{item.municipalityCity}, {item.province}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleSelectOfw(item)}
                                className="text-xs font-bold text-blue-900 bg-blue-100 hover:bg-blue-200 px-3 py-1 rounded border border-blue-300 cursor-pointer"
                              >
                                Select
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {!searchingOfw && ofwSearchTerm.trim() !== '' && ofwSearchResults.length === 0 && (
                        <div className="p-2.5 text-center text-slate-500 bg-white border border-slate-200 rounded-md">
                          No registered OFWs found matching "{ofwSearchTerm}".
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Column 2: Originating Case / Link Selection */}
                <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4 space-y-2 flex flex-col justify-between">
                  <div>
                    <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs mb-1">
                      <FileText className="w-4 h-4 text-amber-800" />
                      <span>Originating Case Link (Optional)</span>
                    </label>
                    <p className="text-[11px] text-slate-600 mb-2 leading-relaxed">
                      Optionally link this agency endorsement to an existing referral or assistance record, or proceed as a direct standalone endorsement.
                    </p>
                    <select
                      value={selectedCaseChoice}
                      onChange={(e) => setSelectedCaseChoice(e.target.value)}
                      className="w-full border border-slate-300 rounded-md p-2.5 text-xs bg-white font-medium focus:ring-2 focus:ring-blue-700 shadow-2xs"
                    >
                      <option value="direct_ofw">
                        Direct Registered OFW Endorsement (No previous referral or assistance record required)
                      </option>
                      {availableCases.map((c) => (
                        <option key={c.id} value={c.refNo}>
                          Link to: {c.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="text-[10.5px] text-amber-900 bg-amber-100/60 p-2 rounded-md border border-amber-200">
                    ℹ️ <strong>Direct Endorsement Supported:</strong> Creates an official agency endorsement without requiring any previous intake record.
                  </div>
                </div>
              </div>

              {/* SECTION 2: Target Partner Agency Selection & Agency Snapshot (Side by Side) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Column 1: Agency Selector */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <Building2 className="w-4 h-4 text-blue-900" />
                    <span>Select Target Agency / Partner Organization</span>
                    <span className="text-red-600">*</span>
                  </label>

                  {loadingAgencies ? (
                    <div className="p-3 border border-slate-200 rounded-md bg-slate-50 text-slate-500 text-center">
                      Loading configured agencies...
                    </div>
                  ) : agencies.length === 0 ? (
                    <div className="p-3 border border-amber-300 rounded-md bg-amber-50 text-amber-900">
                      No active agencies configured. Please contact the Administrator to configure agencies in <strong>Admin → Settings → Agencies</strong>.
                    </div>
                  ) : (
                    <select
                      required
                      value={selectedAgencyId}
                      onChange={(e) => setSelectedAgencyId(e.target.value)}
                      className="w-full border border-slate-300 rounded-md p-2.5 text-xs font-semibold focus:ring-2 focus:ring-blue-700 bg-white shadow-2xs"
                    >
                      {agencies.map((agency) => (
                        <option key={agency.id} value={agency.id}>
                          [{agency.acronym}] {agency.agencyName} — ({agency.agencyType})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Column 2: Selected Agency Snapshot */}
                <div>
                  {selectedAgency ? (
                    <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-bold text-blue-950">
                        <span>{selectedAgency.agencyName} ({selectedAgency.acronym})</span>
                        <span className="px-2 py-0.5 rounded bg-blue-200 text-blue-900 text-[10px]">
                          {selectedAgency.agencyType}
                        </span>
                      </div>
                      {selectedAgency.officeUnit && (
                        <div className="text-slate-700 font-medium text-[11px]">{selectedAgency.officeUnit}</div>
                      )}
                      <div className="text-slate-600 flex items-start gap-1 text-[11px]">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{selectedAgency.address}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-blue-100 text-[11px] text-slate-700">
                        {selectedAgency.contactPerson && (
                          <div>👤 Focal: <strong>{selectedAgency.contactPerson}</strong></div>
                        )}
                        {selectedAgency.contactNumber && (
                          <div>📞 {selectedAgency.contactNumber}</div>
                        )}
                        {(selectedAgency.emailAddress || selectedAgency.email) && (
                          <div>✉️ {selectedAgency.emailAddress || selectedAgency.email}</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 text-xs italic flex items-center justify-center h-full">
                      Select a partner agency to view office details.
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 3: Reason for Endorsement & Service Requested */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Column 1: Reason for Endorsement */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 text-xs">
                    Reason for Endorsement <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={reasonForEndorsement}
                    onChange={(e) => setReasonForEndorsement(e.target.value)}
                    className="w-full border border-slate-300 rounded-md p-2.5 text-xs focus:ring-2 focus:ring-blue-700 bg-white shadow-2xs font-medium"
                  >
                    {REASON_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>

                  {reasonForEndorsement === 'Other' && (
                    <div className="mt-2 space-y-1">
                      <label className="font-semibold text-slate-700 text-xs">
                        Specify Reason <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={otherReasonText}
                        onChange={(e) => setOtherReasonText(e.target.value)}
                        placeholder="Enter specific reason for endorsing to this agency..."
                        className="w-full border border-amber-300 rounded-md p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-amber-50/40 font-medium"
                      />
                    </div>
                  )}
                </div>

                {/* Column 2: Endorsement Date & Logged-in Officer */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-800 flex items-center gap-1 text-xs">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>Endorsement Date</span>
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={endorsementDate}
                      onChange={(e) => setEndorsementDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-md p-2.5 text-xs focus:ring-2 focus:ring-blue-700 bg-white font-medium shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-800 flex items-center gap-1 text-xs">
                      <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                      <span>Endorsed By Officer</span>
                    </label>
                    <input
                      type="text"
                      disabled
                      value={`${currentUser.fullName} (${currentUser.role})`}
                      className="w-full border border-slate-200 rounded-md p-2.5 text-xs bg-slate-100 text-slate-800 font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* Full Width Field: Service / Assistance Requested */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 text-xs">
                  Service / Assistance Requested from Agency <span className="text-red-600">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={serviceRequested}
                  onChange={(e) => setServiceRequested(e.target.value)}
                  placeholder="Describe the exact assistance, intervention, or program the OFW is being endorsed for..."
                  className="w-full border border-slate-300 rounded-md p-2.5 text-xs focus:ring-2 focus:ring-blue-700 font-medium shadow-2xs"
                />
              </div>

              {/* SECTION 4: Signatory Selector & Attachments / Remarks (Side by Side) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Column 1: Signatory Selector */}
                <div>
                  {currentUser.role === 'OHDOS' ? (
                    <div className="bg-amber-50/80 border border-amber-300 rounded-xl p-3.5 space-y-2 h-full flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                          <PenTool className="w-4 h-4 text-amber-800" />
                          <span>Endorsement Signatory (OHDO)</span>
                          <span className="text-red-600">*</span>
                        </label>
                        {activeOhdoSignatories.length > 1 && !isChangingSignatory && (
                          <button
                            type="button"
                            onClick={() => setIsChangingSignatory(true)}
                            className="text-xs text-blue-700 hover:text-blue-900 font-semibold underline cursor-pointer"
                          >
                            Change
                          </button>
                        )}
                      </div>

                      {!isChangingSignatory ? (
                        <div className="flex items-center justify-between bg-white border border-amber-200 rounded-md p-2.5">
                          <div>
                            <div className="font-bold text-slate-900 text-xs">
                              {selectedOhdoSignatory?.name || currentUser.fullName}
                            </div>
                            <div className="text-[11px] text-slate-600">
                              {selectedOhdoSignatory?.position || currentUser.position || 'Desk Officer'} • {selectedOhdoSignatory?.office || currentUser.ohdoName || 'Koronadal City OHDO'}
                            </div>
                          </div>
                          {selectedOhdoSignatory?.isDefault && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-200">
                              Default
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <select
                            value={selectedOhdoSignatoryId}
                            onChange={(e) => {
                              setSelectedOhdoSignatoryId(e.target.value);
                              setIsChangingSignatory(false);
                            }}
                            className="w-full border border-slate-300 rounded-md p-2 text-xs font-semibold bg-white focus:ring-2 focus:ring-blue-700"
                          >
                            {activeOhdoSignatories.map((sig) => (
                              <option key={sig.id} value={sig.id}>
                                {sig.name} — {sig.position} {sig.isDefault ? '(Default)' : ''}
                              </option>
                            ))}
                          </select>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setIsChangingSignatory(false)}
                              className="text-[11px] text-slate-500 hover:text-slate-700 cursor-pointer"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 space-y-2 h-full flex flex-col justify-between">
                      <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                        <PenTool className="w-4 h-4 text-blue-900" />
                        <span>Authorized Signatory (DMW Region XII)</span>
                        <span className="text-red-600">*</span>
                      </label>
                      {dmwSignatories.length > 0 ? (
                        <select
                          value={selectedDmwSignatoryId}
                          onChange={(e) => setSelectedDmwSignatoryId(e.target.value)}
                          className="w-full border border-slate-300 rounded-md p-2 text-xs font-semibold bg-white focus:ring-2 focus:ring-blue-700 shadow-2xs"
                        >
                          {dmwSignatories.map((sig) => (
                            <option key={sig.id} value={sig.id}>
                              {sig.name} — {sig.position} ({sig.office}) {sig.isDefault ? '(Default)' : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="text-xs text-slate-600 bg-white p-2 rounded-md border border-slate-200">
                          Signing as logged-in personnel: <strong>{currentUser.fullName}</strong> ({currentUser.position || 'Staff'})
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Column 2: Supporting Documents & Remarks */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-800 text-xs">
                      Supporting Documents / Attachments
                    </label>
                    <input
                      type="text"
                      value={supportingDocsNote}
                      onChange={(e) => setSupportingDocsNote(e.target.value)}
                      placeholder="e.g. Barangay_Indigency.pdf, Valid_ID.pdf (comma-separated)"
                      className="w-full border border-slate-300 rounded-md p-2 text-xs focus:ring-2 focus:ring-blue-700 font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-800 text-xs">Remarks / Coordination Instructions</label>
                    <input
                      type="text"
                      value={endorsementRemarks}
                      onChange={(e) => setEndorsementRemarks(e.target.value)}
                      placeholder="Optional internal notes or coordination instructions..."
                      className="w-full border border-slate-300 rounded-md p-2 text-xs focus:ring-2 focus:ring-blue-700 font-medium"
                    />
                  </div>
                </div>
              </div>

            </div>

            {/* STICKY FORM FOOTER */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-[11px] text-slate-500 font-medium">
                <span className="text-red-600 font-bold">*</span> Required fields for official DMW Region XII endorsement.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg border border-slate-300 cursor-pointer transition-colors shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || loadingAgencies || agencies.length === 0}
                  className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold px-5 py-2 rounded-lg cursor-pointer disabled:bg-slate-400 flex items-center gap-1.5 transition-colors shadow-2xs"
                >
                  <Share2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>{submitting ? 'Creating Endorsement...' : 'Create Agency Endorsement'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
