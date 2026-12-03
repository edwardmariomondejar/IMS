/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  UserPlus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  UserCheck,
  Globe,
  ArrowRight,
  RefreshCw,
  Info
} from 'lucide-react';
import { api } from '../../services/api';
import { User, Province, Municipality, OFWRecord } from '../../types';

interface AddOfwModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  authorizedMunicipalities?: string[];
  authorizedProvince?: string | null;
  onSuccess: (newOfw: OFWRecord) => void;
}

export const AddOfwModal: React.FC<AddOfwModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  authorizedMunicipalities = [],
  authorizedProvince = null,
  onSuccess
}) => {
  // Step: 'search' | 'form' | 'duplicate_found'
  const [activeStep, setActiveStep] = useState<'search' | 'form' | 'duplicate_found'>('search');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<OFWRecord[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedExistingOfw, setSelectedExistingOfw] = useState<OFWRecord | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [selectedMunicipalityId, setSelectedMunicipalityId] = useState('');
  const [barangay, setBarangay] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [countryOfEmployment, setCountryOfEmployment] = useState('');

  // Location master data
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);

  // Status & error handling
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load locations on open
  useEffect(() => {
    if (isOpen) {
      resetModal();
      setLoadingLocations(true);
      Promise.all([
        api.getProvinces('Active'),
        api.getMunicipalities({ status: 'Active' })
      ])
        .then(([provList, munList]) => {
          setProvinces(provList || []);
          setMunicipalities(munList || []);

          // Pre-select province for OHDOS if assigned
          if (currentUser.role === 'OHDOS' && authorizedProvince) {
            const matchedP = (provList || []).find(
              p => p.provinceName.toLowerCase() === authorizedProvince.toLowerCase()
            );
            if (matchedP) {
              setSelectedProvinceId(matchedP.id);
            }
          }
        })
        .catch(err => {
          console.error('Failed to load locations:', err);
        })
        .finally(() => {
          setLoadingLocations(false);
        });
    }
  }, [isOpen]);

  const resetModal = () => {
    setActiveStep('search');
    setSearchQuery('');
    setSearchResults([]);
    setIsSearching(false);
    setSelectedExistingOfw(null);
    setFullName('');
    setContactNumber('');
    setEmail('');
    setSelectedProvinceId('');
    setSelectedMunicipalityId('');
    setBarangay('');
    setPassportNumber('');
    setCountryOfEmployment('');
    setSubmitting(false);
    setErrorMessage(null);
  };

  const handleSearch = async (queryText: string) => {
    setSearchQuery(queryText);
    const trimmed = queryText.trim();
    if (!trimmed) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    setErrorMessage(null);
    try {
      const results = await api.searchOfwRecords(trimmed);
      setSearchResults(results || []);
    } catch (err: any) {
      console.error('OFW Search failed:', err);
      setErrorMessage(err.message || 'Failed to search existing OFW records');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectExisting = (ofw: OFWRecord) => {
    setSelectedExistingOfw(ofw);
    setActiveStep('duplicate_found');
  };

  const handleProceedToForm = () => {
    // If the search query looks like a name or phone, pre-fill it
    if (searchQuery.trim()) {
      const isDigits = /^[\d\s\-\+\(\)]+$/.test(searchQuery.trim());
      if (isDigits) {
        setContactNumber(searchQuery.trim());
      } else {
        setFullName(searchQuery.trim());
      }
    }
    setActiveStep('form');
  };

  // Available municipalities based on selected province and user role
  const availableMunicipalities = useMemo(() => {
    let list = municipalities;
    if (selectedProvinceId) {
      list = list.filter(m => m.provinceId === selectedProvinceId);
    }

    if (currentUser.role === 'OHDOS' && authorizedMunicipalities.length > 0) {
      list = list.filter(m =>
        authorizedMunicipalities.some(
          authMun => authMun.toLowerCase() === m.municipalityName.toLowerCase()
        )
      );
    }

    return list;
  }, [municipalities, selectedProvinceId, currentUser.role, authorizedMunicipalities]);

  const handleProvinceChange = (provId: string) => {
    setSelectedProvinceId(provId);
    setSelectedMunicipalityId('');
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMessage('OFW Full Name is required.');
      return;
    }
    if (!contactNumber.trim()) {
      setErrorMessage('Contact Number is required.');
      return;
    }
    if (!selectedProvinceId) {
      setErrorMessage('Province is required.');
      return;
    }
    if (!selectedMunicipalityId) {
      setErrorMessage('Municipality / City is required.');
      return;
    }
    if (!barangay.trim()) {
      setErrorMessage('Barangay is required.');
      return;
    }

    const provObj = provinces.find(p => p.id === selectedProvinceId);
    const munObj = municipalities.find(m => m.id === selectedMunicipalityId);
    const provName = provObj ? provObj.provinceName : '';
    const munName = munObj ? munObj.municipalityName : '';

    // Geographic check for OHDOS
    if (currentUser.role === 'OHDOS') {
      const isAuthorized = authorizedMunicipalities.some(
        m => m.toLowerCase() === munName.toLowerCase()
      );
      if (!isAuthorized) {
        setErrorMessage(
          `Unauthorized location: OHDOS users can only register OFWs residing within assigned municipal coverage (${authorizedMunicipalities.join(', ')}).`
        );
        return;
      }
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await api.createOfwRecord({
        name: fullName.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim() || undefined,
        provinceId: selectedProvinceId,
        province: provName,
        municipalityId: selectedMunicipalityId,
        municipalityCity: munName,
        barangay: barangay.trim(),
        passportNumber: passportNumber.trim() || undefined,
        countryOfEmployment: countryOfEmployment.trim() || undefined,
        preventDuplicate: true
      });

      if (res.isExisting) {
        // Duplicate prevented
        setSelectedExistingOfw(res.ofw);
        setActiveStep('duplicate_found');
        return;
      }

      onSuccess(res.ofw);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to register OFW record.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-300 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                DMW Region XII Master Directory
              </div>
              <h3 className="font-black text-base text-white tracking-tight">
                Register Overseas Filipino Worker (OFW)
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Tabs / Mode Switcher */}
        <div className="bg-slate-100 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveStep('search')}
              className={`font-semibold cursor-pointer px-2.5 py-1 rounded transition-colors ${
                activeStep === 'search'
                  ? 'bg-blue-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              1. Search Existing Records First
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
              onClick={handleProceedToForm}
              className={`font-semibold cursor-pointer px-2.5 py-1 rounded transition-colors ${
                activeStep === 'form'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              2. Register New OFW Profile
            </button>
          </div>

          <div className="text-[11px] text-slate-500 hidden sm:block">
            Scope: <strong>{currentUser.role === 'OHDOS' ? authorizedMunicipalities.join(', ') : 'Region XII Scope'}</strong>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-950 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div>
                <strong>Notice:</strong>
                <p className="mt-0.5 text-rose-900">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* ================= STEP 1: SEARCH FIRST ================= */}
          {activeStep === 'search' && (
            <div className="space-y-4">
              <div className="bg-blue-50/80 border border-blue-200 rounded-lg p-4 text-xs text-blue-950 flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-800 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-blue-950">
                    Mandatory Duplicate Prevention Step
                  </h4>
                  <p className="text-blue-800 leading-relaxed text-[11px]">
                    Before registering a new record, please verify if the OFW is already registered in the system. Search by <strong>Full Name</strong>, <strong>OFW ID</strong> (e.g. OFW-12-8821), <strong>Contact Number</strong>, or <strong>Email</strong>.
                  </p>
                </div>
              </div>

              {/* Search Bar */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Search OFW name, OFW ID, mobile number, or email..."
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={handleProceedToForm}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shadow-2xs shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ New OFW</span>
                </button>
              </div>

              {/* Search Results */}
              {isSearching ? (
                <div className="p-8 text-center text-slate-500">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-700" />
                  <span>Searching registered OFW records...</span>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="border border-slate-200 rounded-lg overflow-hidden shadow-2xs bg-white space-y-1">
                  <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 flex justify-between items-center text-[11px] font-semibold text-slate-700">
                    <span>Found {searchResults.length} matching profile(s) in system:</span>
                    <span className="text-amber-800 font-bold">Duplicate protection active</span>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                    {searchResults.map((ofw) => (
                      <div
                        key={ofw.id}
                        className="p-3 hover:bg-blue-50/70 transition-colors flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-900 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-[11px]">
                              {ofw.ofwId}
                            </span>
                            <strong className="text-slate-900 text-sm">{ofw.name}</strong>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                            <span>📞 {ofw.contactNumber}</span>
                            <span>📍 {ofw.barangay ? `${ofw.barangay}, ` : ''}{ofw.municipalityCity}</span>
                            {ofw.email && <span>✉️ {ofw.email}</span>}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectExisting(ofw)}
                          className="bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold px-3 py-1.5 rounded border border-amber-300 transition-colors cursor-pointer shrink-0"
                        >
                          View Existing
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : searchQuery.trim() ? (
                <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
                  <div className="font-bold text-slate-800">No matching OFW found for "{searchQuery}"</div>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    The OFW does not appear to be registered yet in Region XII. You can safely proceed to register their new profile.
                  </p>
                  <button
                    type="button"
                    onClick={handleProceedToForm}
                    className="mt-2 inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-2xs"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Proceed to Register "{searchQuery}"</span>
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {/* ================= DUPLICATE FOUND WARNING VIEW ================= */}
          {activeStep === 'duplicate_found' && selectedExistingOfw && (
            <div className="p-5 bg-amber-50 border border-amber-300 rounded-xl space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-amber-950">
                    Existing OFW Profile Detected — Duplicate Registration Prevented
                  </h4>
                  <p className="text-amber-900 text-[11px] leading-relaxed">
                    This Overseas Filipino Worker is already registered under official record ID <strong>{selectedExistingOfw.ofwId}</strong>.
                    In accordance with DMW data integrity regulations, duplicate profiles are prevented.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-amber-200 rounded-lg p-4 space-y-2 text-slate-800">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="text-slate-500 text-[11px]">Official OFW ID:</span>
                  <span className="font-mono font-bold text-blue-900 text-sm">{selectedExistingOfw.ofwId}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="text-slate-500 text-[11px]">Full Name:</span>
                  <span className="font-bold text-slate-900">{selectedExistingOfw.name}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="text-slate-500 text-[11px]">Contact Number:</span>
                  <span className="font-mono font-semibold text-slate-900">{selectedExistingOfw.contactNumber}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="text-slate-500 text-[11px]">Recorded Location:</span>
                  <span className="text-slate-900">{selectedExistingOfw.municipalityCity}</span>
                </div>
                {selectedExistingOfw.dateRegistered && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 text-[11px]">Date Registered:</span>
                    <span className="text-slate-700">{new Date(selectedExistingOfw.dateRegistered).toLocaleDateString()}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveStep('search')}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded hover:bg-slate-100 cursor-pointer"
                >
                  Back to Search
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded cursor-pointer transition-colors"
                >
                  Return to Directory
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 2: REGISTRATION FORM ================= */}
          {activeStep === 'form' && (
            <form onSubmit={handleSubmitRegistration} className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  New OFW Profile Details
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStep('search')}
                  className="text-xs text-blue-700 hover:text-blue-900 underline font-semibold cursor-pointer"
                >
                  ← Back to Search
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Full Name */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    OFW Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Maria Clara Santos"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>

                {/* Contact Number */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Contact Number <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="e.g. 0917-123-4567"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white font-mono"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. maria.santos@gmail.com"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>

                {/* Passport Number */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Passport Number <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={passportNumber}
                    onChange={(e) => setPassportNumber(e.target.value)}
                    placeholder="e.g. P1234567A"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white uppercase font-mono"
                  />
                </div>

                {/* Province */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Province <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    value={selectedProvinceId}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  >
                    <option value="">Select Province</option>
                    {provinces.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.provinceName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Municipality / City */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Municipality / City <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    disabled={!selectedProvinceId}
                    value={selectedMunicipalityId}
                    onChange={(e) => setSelectedMunicipalityId(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="">
                      {!selectedProvinceId ? 'Select Province First' : 'Select Municipality / City'}
                    </option>
                    {availableMunicipalities.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.municipalityName}
                      </option>
                    ))}
                  </select>
                  {currentUser.role === 'OHDOS' && authorizedMunicipalities.length > 0 && (
                    <p className="text-[10px] text-amber-800 mt-1">
                      Restricted to assigned OHDOS coverage: {authorizedMunicipalities.join(', ')}
                    </p>
                  )}
                </div>

                {/* Barangay */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Barangay <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={barangay}
                    onChange={(e) => setBarangay(e.target.value)}
                    placeholder="e.g. Poblacion, Zone 1, etc."
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>

                {/* Country of Employment */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Country of Employment <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={countryOfEmployment}
                    onChange={(e) => setCountryOfEmployment(e.target.value)}
                    placeholder="e.g. Saudi Arabia, UAE, Qatar, Singapore, etc."
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActiveStep('search')}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded hover:bg-slate-100 cursor-pointer"
                >
                  Back
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Registering...' : 'Complete OFW Registration'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
