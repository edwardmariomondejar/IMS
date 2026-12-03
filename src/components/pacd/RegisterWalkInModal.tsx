/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  UserCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building,
  User as UserIcon,
  Globe,
  FileText,
  Clock,
  Send,
  Ticket,
  Printer,
  Copy,
  Check,
  Users,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { api } from '../../services/api';
import { User, DMWProgram, OFWRecord, WalkInRecord, Referral } from '../../types';

interface RegisterWalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onSuccess: (walkIn: WalkInRecord, referral?: Referral) => void;
}

export const RegisterWalkInModal: React.FC<RegisterWalkInModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSuccess,
}) => {
  // Step navigation: 1 = Client Info & Duplicate Check, 2 = Program & Concern Info, 3 = Confirmation / Slip
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Client Information
  const [clientName, setClientName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [municipalityCity, setMunicipalityCity] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [countryOfEmployment, setCountryOfEmployment] = useState('');
  const [agencyOrEmployer, setAgencyOrEmployer] = useState('');
  const [ofwCategory, setOfwCategory] = useState('Landbased OFW');

  // Existing OFW search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<OFWRecord[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedExistingOfw, setSelectedExistingOfw] = useState<OFWRecord | null>(null);

  // Program & Concern Information
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [concernCategory, setConcernCategory] = useState('');
  const [concernDescription, setConcernDescription] = useState('');
  const [supportingDocsInput, setSupportingDocsInput] = useState('');
  const [documentsList, setDocumentsList] = useState<string[]>([]);
  const [additionalRemarks, setAdditionalRemarks] = useState('');

  // Referral / Focal assignment
  const [selectedFocalId, setSelectedFocalId] = useState<string>('');
  const [routingMode, setRoutingMode] = useState<'Waiting' | 'Referred'>('Referred');

  // Submission & Result state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{ walkIn: WalkInRecord; referral?: Referral } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Load programs on modal open
  useEffect(() => {
    if (isOpen) {
      api.getPrograms().then(progs => {
        const activeProgs = progs.filter(p => p.status !== 'Inactive');
        setPrograms(activeProgs);
        if (activeProgs.length > 0 && !selectedProgramId) {
          setSelectedProgramId(activeProgs[0].id);
        }
      }).catch(err => console.error('Failed to load programs:', err));
    }
  }, [isOpen]);

  // Selected program metadata
  const currentProgram = programs.find(p => p.id === selectedProgramId);

  // Active Program Focals only (filter out inactive focals/users)
  const activeFocals = useMemo(() => {
    if (!currentProgram || !currentProgram.programFocals) return [];
    return currentProgram.programFocals.filter(f => {
      const isFocalActive = (f as any).status === undefined || (f as any).status === 'Active';
      const isUserActive = (f as any).userStatus === undefined || (f as any).userStatus === 'Active';
      return isFocalActive && isUserActive;
    });
  }, [currentProgram]);

  // Reset or default selected focal when program changes
  useEffect(() => {
    if (activeFocals.length > 0) {
      setSelectedFocalId(activeFocals[0].userId);
    } else {
      setSelectedFocalId('');
    }
  }, [selectedProgramId, activeFocals]);

  // Selected assigned focal name
  const assignedFocalUser = activeFocals.find(f => f.userId === selectedFocalId);
  const assignedFocalDisplayName = assignedFocalUser 
    ? (assignedFocalUser.fullName || (assignedFocalUser as any).userFullName || 'Assigned Focal')
    : (selectedFocalId === '' && activeFocals.length > 0 ? 'Not yet assigned (Program Focal Pool)' : 'Not yet assigned');

  // Handle OFW Search
  const handleSearchOfw = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await api.searchOfwRecords(searchQuery.trim());
      setSearchResults(results);
    } catch (err) {
      console.error('OFW Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectExistingOfw = (ofw: OFWRecord) => {
    setSelectedExistingOfw(ofw);
    setClientName(ofw.name);
    setContactNumber(ofw.contactNumber || '');
    setEmail(ofw.email || '');
    setAddress(ofw.municipalityCity || '');
    setMunicipalityCity(ofw.municipalityCity || '');
    if (ofw.passportNumber) setPassportNumber(ofw.passportNumber);
    if (ofw.countryOfEmployment) setCountryOfEmployment(ofw.countryOfEmployment);
    setSearchResults([]);
  };

  const handleClearExistingSelection = () => {
    setSelectedExistingOfw(null);
  };

  const handleAddDocument = () => {
    if (supportingDocsInput.trim()) {
      setDocumentsList(prev => [...prev, supportingDocsInput.trim()]);
      setSupportingDocsInput('');
    }
  };

  const handleRemoveDocument = (index: number) => {
    setDocumentsList(prev => prev.filter((_, i) => i !== index));
  };

  // Submit Registration
  const handleSubmit = async () => {
    if (!clientName.trim() || !contactNumber.trim()) {
      setErrorMsg('Client Full Name and Contact Number are required.');
      setStep(1);
      return;
    }
    if (!concernDescription.trim()) {
      setErrorMsg('Please enter a detailed description of the client concern.');
      setStep(2);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const payload = {
        clientName: clientName.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim() || undefined,
        address: address.trim() || municipalityCity.trim() || 'Region XII',
        municipalityCity: municipalityCity.trim() || address.trim() || 'Region XII',
        passportNumber: passportNumber.trim() || undefined,
        countryOfEmployment: countryOfEmployment.trim() || undefined,
        agencyOrEmployer: agencyOrEmployer.trim() || undefined,
        ofwCategory,
        programId: selectedProgramId || undefined,
        concernCategory: concernCategory.trim() || 'General Walk-in Concern',
        concernDescription: concernDescription.trim(),
        supportingDocuments: documentsList,
        additionalRemarks: additionalRemarks.trim() || undefined,
        assignedFocalId: selectedFocalId || undefined,
        status: routingMode
      };

      const result = await api.createWalkIn(payload);
      setCreatedResult(result);
      onSuccess(result.walkIn, result.referral);
      setStep(3);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to register walk-in client. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setClientName('');
    setContactNumber('');
    setEmail('');
    setAddress('');
    setMunicipalityCity('');
    setPassportNumber('');
    setCountryOfEmployment('');
    setAgencyOrEmployer('');
    setOfwCategory('Landbased OFW');
    setSearchQuery('');
    setSearchResults([]);
    setSelectedExistingOfw(null);
    setConcernCategory('');
    setConcernDescription('');
    setSupportingDocsInput('');
    setDocumentsList([]);
    setAdditionalRemarks('');
    setSelectedFocalId('');
    setRoutingMode('Referred');
    setErrorMsg(null);
    setCreatedResult(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="bg-teal-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-lg bg-teal-800 border border-teal-700 flex items-center justify-center text-teal-200">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Register Walk-in Client & Referral</h3>
              <p className="text-xs text-teal-200">
                Public Assistance & Complaints Desk (PACD) • DMW Region XII
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-md text-teal-200 hover:text-white hover:bg-teal-800/80 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator (Only for steps 1 and 2) */}
        {step < 3 && (
          <div className="bg-slate-50 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
                  step === 1 ? 'text-teal-800' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                  step === 1 ? 'bg-teal-800 text-white' : 'bg-slate-200 text-slate-700'
                }`}>1</span>
                <span>Client Identification & OFW Record</span>
              </button>
              <span className="text-slate-300">/</span>
              <button
                type="button"
                onClick={() => {
                  if (clientName.trim() && contactNumber.trim()) {
                    setStep(2);
                  }
                }}
                className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
                  step === 2 ? 'text-teal-800' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                  step === 2 ? 'bg-teal-800 text-white' : 'bg-slate-200 text-slate-700'
                }`}>2</span>
                <span>Program Selection & Program Focal(s)</span>
              </button>
            </div>
            <div className="text-[11px] text-slate-500 font-medium hidden sm:block">
              PACD Encoder: <strong className="text-slate-700">{currentUser.fullName}</strong>
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: CLIENT IDENTIFICATION & OFW RECORD SEARCH */}
          {step === 1 && (
            <div className="space-y-5 text-xs">
              {/* Existing Record Verification Box */}
              <div className="bg-teal-50/60 border border-teal-200 rounded-lg p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-teal-900 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-teal-700" />
                    Determine Existing OFW / Client Record (Duplicate Prevention)
                  </span>
                  {selectedExistingOfw && (
                    <span className="px-2 py-0.5 rounded bg-teal-200 text-teal-900 font-bold text-[10px]">
                      Linked to {selectedExistingOfw.ofwId}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-teal-800 mb-2.5">
                  Search by name, contact number, passport, or email to verify if client already exists in IMS.
                </p>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleSearchOfw())}
                      placeholder="Search existing OFW (e.g. Juan Dela Cruz, 0917, or OFW-12-...)"
                      className="w-full pl-8 pr-3 py-1.5 border border-teal-300 rounded text-xs bg-white focus:outline-none focus:ring-1 focus:ring-teal-700"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchOfw}
                    disabled={isSearching || !searchQuery.trim()}
                    className="px-3 py-1.5 bg-teal-800 hover:bg-teal-900 disabled:bg-slate-300 text-white font-semibold rounded text-xs cursor-pointer"
                  >
                    {isSearching ? 'Searching...' : 'Search'}
                  </button>
                </div>

                {/* Search Results dropdown list */}
                {searchResults.length > 0 && (
                  <div className="mt-2 bg-white border border-teal-200 rounded divide-y divide-slate-100 shadow-sm max-h-40 overflow-y-auto">
                    <div className="px-2.5 py-1 text-[10px] font-bold text-slate-500 uppercase bg-slate-50">
                      Matching OFW Records Found ({searchResults.length}):
                    </div>
                    {searchResults.map(ofw => (
                      <div
                        key={ofw.id}
                        className="p-2 hover:bg-teal-50 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-800">{ofw.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {ofw.ofwId} • {ofw.contactNumber} • {ofw.municipalityCity}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectExistingOfw(ofw)}
                          className="px-2 py-1 bg-teal-700 hover:bg-teal-800 text-white rounded font-medium text-[11px] cursor-pointer"
                        >
                          Use This Record
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedExistingOfw && (
                  <div className="mt-2.5 p-2 bg-white border border-teal-300 rounded flex items-center justify-between">
                    <div className="text-[11px] text-teal-900">
                      Using existing record for <strong>{selectedExistingOfw.name}</strong> ({selectedExistingOfw.ofwId}). No duplicate will be created.
                    </div>
                    <button
                      type="button"
                      onClick={handleClearExistingSelection}
                      className="text-red-700 hover:underline font-semibold text-[11px] cursor-pointer"
                    >
                      Clear Link
                    </button>
                  </div>
                )}
              </div>

              {/* Client Information Form */}
              <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3.5">
                <div className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                  <UserIcon className="w-4 h-4 text-slate-600" />
                  <span>Client Personal Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={e => setClientName(e.target.value)}
                      placeholder="e.g. Juan Dela Cruz"
                      className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Contact / Mobile Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={contactNumber}
                      onChange={e => setContactNumber(e.target.value)}
                      placeholder="e.g. 0917-123-4567"
                      className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="e.g. client@email.com"
                      className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Municipality / City / Province <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={municipalityCity}
                      onChange={e => setMunicipalityCity(e.target.value)}
                      placeholder="e.g. Koronadal City, South Cotabato"
                      className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Complete Street Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="Barangay, Purok, Street number"
                    className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                  />
                </div>
              </div>

              {/* OFW-Related Background Information */}
              <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
                <div className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-slate-600" />
                  <span>OFW Employment & Travel Background (Where Applicable)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">OFW Category</label>
                    <select
                      value={ofwCategory}
                      onChange={e => setOfwCategory(e.target.value)}
                      className="w-full border border-slate-300 p-2 rounded text-xs bg-white focus:ring-1 focus:ring-teal-700 outline-none"
                    >
                      <option value="Landbased OFW">Landbased OFW</option>
                      <option value="Seabased OFW">Seabased OFW</option>
                      <option value="Returning / Balik-Manggagawa">Returning / Balik-Manggagawa</option>
                      <option value="Returning Distressed OFW">Returning Distressed OFW</option>
                      <option value="Undocumented Worker">Undocumented Worker</option>
                      <option value="Family Member / Dependent">Family Member / Dependent</option>
                      <option value="Aspiring OFW / Applicant">Aspiring OFW / Applicant</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Passport Number</label>
                    <input
                      type="text"
                      value={passportNumber}
                      onChange={e => setPassportNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. P1234567A"
                      className="w-full border border-slate-300 p-2 rounded text-xs uppercase font-mono focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Country of Employment</label>
                    <input
                      type="text"
                      value={countryOfEmployment}
                      onChange={e => setCountryOfEmployment(e.target.value)}
                      placeholder="e.g. United Arab Emirates"
                      className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Agency or Foreign Employer Name</label>
                  <input
                    type="text"
                    value={agencyOrEmployer}
                    onChange={e => setAgencyOrEmployer(e.target.value)}
                    placeholder="Local recruitment agency or principal employer name"
                    className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                  />
                </div>
              </div>

              {/* Next Step Button */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!clientName.trim() || !contactNumber.trim()) {
                      setErrorMsg('Client Full Name and Contact Number are required before proceeding.');
                      return;
                    }
                    setErrorMsg(null);
                    setStep(2);
                  }}
                  className="bg-teal-800 hover:bg-teal-900 text-white font-semibold text-xs px-5 py-2.5 rounded-lg shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <span>Proceed to Concern & Program</span>
                  <span className="font-bold">→</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: PROGRAM SELECTION, PROGRAM FOCALS & CONCERN DETAILS */}
          {step === 2 && (
            <div className="space-y-4 text-xs">
              {/* Client Summary Ribbon */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-slate-500 font-medium">Walk-in Client:</span>{' '}
                  <strong className="text-slate-900">{clientName}</strong> ({contactNumber})
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-teal-800 font-semibold hover:underline cursor-pointer text-[11px]"
                >
                  Edit Client Info
                </button>
              </div>

              {/* 1. Program Selection Box */}
              <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
                <div className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-teal-800" />
                    Select Applicable Approved DMW Program
                  </span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    (Single Source of Truth: Approved DMW Program Directory)
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Program <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={selectedProgramId}
                    onChange={e => setSelectedProgramId(e.target.value)}
                    className="w-full border border-slate-300 p-2.5 rounded text-xs bg-white font-semibold text-slate-900 focus:ring-1 focus:ring-teal-700 outline-none"
                  >
                    {programs.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.acronym}) — {p.contactDivision || 'Regional Office'} Division
                      </option>
                    ))}
                  </select>
                </div>

                {currentProgram && (
                  <div className="bg-slate-50/80 border border-slate-200 rounded-md p-3 space-y-3">
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      {currentProgram.shortDescription || currentProgram.fullDescription || currentProgram.description}
                    </p>

                    {/* AUTOMATIC PROGRAM FOCALS DISPLAY */}
                    <div className="pt-3 border-t border-slate-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                          <Users className="w-4 h-4 text-teal-700" />
                          <span>Program Focal(s) Configured for {currentProgram.acronym || currentProgram.name}:</span>
                        </span>
                        <span className="text-[10px] bg-teal-100 text-teal-900 font-bold px-2 py-0.5 rounded border border-teal-200">
                          {activeFocals.length} Active Focal Officer{activeFocals.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      {activeFocals.length > 0 ? (
                        <div className="bg-white border border-teal-200 rounded-lg p-3 space-y-2">
                          <div className="text-[11px] text-slate-600 font-medium mb-1">
                            The following active personnel are designated as Program Focals for <strong>{currentProgram.name}</strong>. PACD personnel may inform the OFW/client regarding these focal officers:
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {activeFocals.map((focal, idx) => (
                              <div
                                key={focal.userId || idx}
                                className="p-2.5 bg-teal-50/60 rounded-md border border-teal-200/80 flex items-start gap-2 text-xs"
                              >
                                <div className="w-6 h-6 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                                  {idx + 1}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-teal-950 truncate">
                                    {focal.fullName || (focal as any).userFullName || 'Program Focal Officer'}
                                  </div>
                                  <div className="text-[11px] text-slate-600">
                                    {(focal as any).role || 'DMW Personnel / Program Focal'}
                                  </div>
                                  <div className="text-[10px] text-teal-800 font-semibold">
                                    {(focal as any).division || currentProgram.contactDivision} Division
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-amber-950 text-xs flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold">No Program Focal has been assigned to this program.</div>
                            <div className="text-[11px] text-amber-900 mt-0.5">
                              The Administrator can configure Program Focals through <strong>Admin → Settings → Approved DMW Program Information</strong>. This referral will be queued for the general <strong>{currentProgram.contactDivision} Division</strong>.
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* SPECIFIC ASSIGNED PERSONNEL SELECTOR (Distinguished from Program Focal Group) */}
                    {activeFocals.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200">
                        <label className="block font-bold text-slate-800 mb-1">
                          Designate Specific Assigned Personnel for this Referral:
                        </label>
                        <p className="text-[11px] text-slate-500 mb-2">
                          Select the specific focal officer handling this individual client referral, or choose general pool.
                        </p>

                        <div className="space-y-1.5">
                          {activeFocals.map(focal => (
                            <label
                              key={focal.userId}
                              className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-colors ${
                                selectedFocalId === focal.userId
                                  ? 'bg-teal-100/90 border-teal-600 text-teal-950 font-semibold'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name="programFocalSelection"
                                  checked={selectedFocalId === focal.userId}
                                  onChange={() => setSelectedFocalId(focal.userId)}
                                  className="text-teal-700 focus:ring-teal-700"
                                />
                                <span>{focal.fullName || (focal as any).userFullName || 'Assigned Focal'}</span>
                                <span className="text-[10px] text-slate-500">
                                  ({(focal as any).division || currentProgram.contactDivision} Division)
                                </span>
                              </div>
                              {selectedFocalId === focal.userId && (
                                <span className="text-[10px] bg-teal-800 text-white px-2 py-0.5 rounded font-bold">
                                  Assigned Personnel
                                </span>
                              )}
                            </label>
                          ))}

                          <label
                            className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-colors ${
                              selectedFocalId === ''
                                ? 'bg-slate-200 border-slate-400 text-slate-900 font-semibold'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="programFocalSelection"
                                checked={selectedFocalId === ''}
                                onChange={() => setSelectedFocalId('')}
                                className="text-teal-700 focus:ring-teal-700"
                              />
                              <span>General Program Focal Pool (Not yet assigned to a single officer)</span>
                            </div>
                            {selectedFocalId === '' && (
                              <span className="text-[10px] bg-slate-600 text-white px-2 py-0.5 rounded font-bold">
                                Program Pool
                              </span>
                            )}
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Concern Details */}
              <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
                <div className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-slate-600" />
                  <span>Concern & Assistance Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Concern Category <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={concernCategory}
                      onChange={e => setConcernCategory(e.target.value)}
                      placeholder="e.g. Livelihood Grant Application, Repatriation, Salary Claims"
                      className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Processing / Routing Mode
                    </label>
                    <select
                      value={routingMode}
                      onChange={e => setRoutingMode(e.target.value as 'Waiting' | 'Referred')}
                      className="w-full border border-slate-300 p-2 rounded text-xs bg-white font-semibold focus:ring-1 focus:ring-teal-700 outline-none"
                    >
                      <option value="Referred">Directly Refer to Program Focal (Generates Official Ticket)</option>
                      <option value="Waiting">Place in Waiting Queue (Client Waiting in Lobby)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Detailed Concern Description <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={concernDescription}
                    onChange={e => setConcernDescription(e.target.value)}
                    placeholder="Provide specific details of the client concern, factual circumstances, overseas employer/agency details, or assistance requested..."
                    className="w-full border border-slate-300 p-2.5 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none leading-relaxed"
                  />
                </div>

                {/* Supporting Documents */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Supporting Documents Presented by Client
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={supportingDocsInput}
                      onChange={e => setSupportingDocsInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddDocument())}
                      placeholder="e.g. Employment Contract, Passport copy, Air Ticket, Barangay Certificate"
                      className="flex-1 border border-slate-300 p-1.5 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddDocument}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded font-semibold text-xs cursor-pointer"
                    >
                      + Add Document
                    </button>
                  </div>
                  {documentsList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {documentsList.map((doc, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-[11px] text-slate-800"
                        >
                          <span>{doc}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocument(idx)}
                            className="text-slate-400 hover:text-red-700 font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Additional PACD Remarks */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    PACD Internal Observations / Remarks
                  </label>
                  <input
                    type="text"
                    value={additionalRemarks}
                    onChange={e => setAdditionalRemarks(e.target.value)}
                    placeholder="e.g. Client arrived with complete physical documentary proof; waiting in lobby"
                    className="w-full border border-slate-300 p-2 rounded text-xs focus:ring-1 focus:ring-teal-700 outline-none"
                  />
                </div>
              </div>

              {/* 3. PRE-SUBMISSION CONFIRMATION SUMMARY CARD (Section 3) */}
              <div className="border-2 border-teal-700 bg-teal-50/50 rounded-lg p-4 space-y-2 text-xs">
                <div className="font-black text-teal-950 flex items-center gap-1.5 border-b border-teal-200 pb-1">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                  <span>Referral Pre-Submission Summary</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 font-medium">OFW / Client:</span>{' '}
                    <strong className="text-slate-900">{clientName}</strong>
                  </div>

                  <div>
                    <span className="text-slate-500 font-medium">Program:</span>{' '}
                    <strong className="text-teal-950">{currentProgram?.name} ({currentProgram?.acronym})</strong>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-slate-500 font-medium">Program Focal(s):</span>{' '}
                    {activeFocals.length > 0 ? (
                      <span className="font-bold text-slate-900">
                        {activeFocals.map(f => f.fullName || (f as any).userFullName).join(' • ')}
                      </span>
                    ) : (
                      <span className="text-amber-800 italic font-semibold">None configured</span>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-500 font-medium">Assigned Personnel:</span>{' '}
                    <strong className="text-blue-900">{assignedFocalDisplayName}</strong>
                  </div>

                  <div>
                    <span className="text-slate-500 font-medium">Routing Status:</span>{' '}
                    <strong className="text-teal-900">{routingMode}</strong>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-slate-500 font-medium">Concern:</span>{' '}
                    <span className="text-slate-800 line-clamp-1">{concernCategory} — {concernDescription}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer"
                >
                  ← Back to Client Details
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="bg-teal-800 hover:bg-teal-900 disabled:bg-slate-300 text-white font-bold text-xs px-6 py-2.5 rounded-lg shadow-sm cursor-pointer flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Registering...' : routingMode === 'Referred' ? 'Submit Referral & Generate Ticket' : 'Register in Walk-In Queue'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: CONFIRMATION & CLIENT ACKNOWLEDGMENT SLIP (Section 4 & 10) */}
          {step === 3 && createdResult && (
            <div className="space-y-5 text-xs">
              {/* PACD Client Communication Message (Section 4) */}
              <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-5 text-left space-y-2">
                <div className="flex items-center gap-2 text-emerald-950 font-black text-base">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Referral submitted successfully.</span>
                </div>
                
                <p className="text-xs text-emerald-900 leading-relaxed font-medium">
                  Your concern has been referred to the <strong>{createdResult.walkIn.programName} ({createdResult.walkIn.programAcronym})</strong>.
                </p>

                <div className="p-3 bg-white/90 border border-emerald-200 rounded-lg text-xs space-y-1">
                  <div className="text-[11px] font-bold text-emerald-950 uppercase tracking-wider">
                    Program Focal(s):
                  </div>
                  {activeFocals.length > 0 ? (
                    <ul className="list-disc list-inside space-y-0.5 text-slate-800 font-bold">
                      {activeFocals.map((f, i) => (
                        <li key={i}>
                          {f.fullName || (f as any).userFullName} 
                          <span className="font-normal text-slate-600 text-[11px]"> — {(f as any).division || createdResult.walkIn.assignedDivision} Division</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-slate-600 italic">Division Personnel ({createdResult.walkIn.assignedDivision} Division)</div>
                  )}

                  {createdResult.walkIn.assignedFocalName && (
                    <div className="pt-1 text-[11px] text-slate-700">
                      <strong>Assigned Personnel:</strong> <span className="font-bold text-blue-900">{createdResult.walkIn.assignedFocalName}</span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-emerald-800 italic">
                  Please coordinate with the assigned DMW personnel for further assistance.
                </p>
              </div>

              {/* Official Printable Client Slip (Section 10 Summary) */}
              <div id="pacd-client-slip" className="border-2 border-slate-300 rounded-xl p-5 bg-white shadow-xs space-y-4">
                <div className="border-b border-slate-200 pb-3 text-center">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Republic of the Philippines • Department of Migrant Workers
                  </div>
                  <div className="text-sm font-black text-slate-900">
                    DMW REGION XII — PUBLIC ASSISTANCE AND COMPLAINTS DESK (PACD)
                  </div>
                  <div className="text-xs font-semibold text-teal-800">
                    REFERRAL CONFIRMATION & ACKNOWLEDGMENT SLIP
                  </div>
                </div>

                {/* Big Ticket and Tracking Code Display */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Reference / Ticket Number</div>
                    <div className="text-base font-black font-mono text-blue-900">
                      {createdResult.walkIn.ticketNumber}
                    </div>
                    <div className="text-[10px] text-slate-500">Queue #{createdResult.walkIn.queueNumber} Today</div>
                  </div>

                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Confidential Tracking Code</div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold font-mono text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                        {createdResult.walkIn.trackingCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(createdResult.walkIn.trackingCode)}
                        className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                        title="Copy tracking code"
                      >
                        {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="text-[10px] text-slate-500">Keep this code strictly confidential</div>
                  </div>
                </div>

                {/* Clear Summary Details (Section 10) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500">Reference No.:</span>{' '}
                    <strong className="text-slate-900 font-mono">{createdResult.walkIn.ticketNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">OFW:</span>{' '}
                    <strong className="text-slate-900">{createdResult.walkIn.clientName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Program:</span>{' '}
                    <strong className="text-slate-900">{createdResult.walkIn.programAcronym || createdResult.walkIn.programName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Status:</span>{' '}
                    <span className="font-bold text-teal-800">{createdResult.walkIn.status}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">Program Focal(s):</span>{' '}
                    <strong className="text-slate-900">
                      {activeFocals.length > 0
                        ? activeFocals.map(f => f.fullName || (f as any).userFullName).join(', ')
                        : 'Division Focal Pool'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Assigned Personnel:</span>{' '}
                    <strong className="text-blue-900">{createdResult.walkIn.assignedFocalName || 'Not yet assigned'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Date/Time:</span>{' '}
                    <span className="text-slate-900 font-medium">
                      {new Date(createdResult.walkIn.arrivalTime).toLocaleDateString(undefined, {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                      })} – {new Date(createdResult.walkIn.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {/* Instructions */}
                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded text-[11px] text-blue-950 leading-relaxed">
                  <strong>Online Tracking & Follow-up Instructions:</strong><br />
                  Visit the public portal at <strong>dmw12.gov.ph</strong> and click <strong>Track My Request</strong>. Enter your Reference Number and confidential Special Tracking Code above to check real-time case updates or submit follow-up notes.
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-semibold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Client Slip</span>
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-900 font-semibold rounded-lg text-xs cursor-pointer"
                  >
                    + Register Another Client
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-lg text-xs cursor-pointer"
                  >
                    Done & Return to Queue
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
