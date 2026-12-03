/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  UserCheck,
  UserPlus,
  CheckCircle2,
  FileText,
  AlertCircle,
  Building2,
  ArrowRight,
  Sparkles,
  Layers,
  Clock,
  MapPin,
  Phone,
  Mail,
  Globe,
  Share2,
  PenTool,
  Upload,
  Copy,
  Check,
  HelpCircle,
  Calendar
} from 'lucide-react';
import { api } from '../../services/api';
import {
  User,
  OFWRecord,
  RegisteredOfwItem,
  DMWProgram,
  DMWDivision,
  Agency,
  OhdoSignatory,
  OfwAssistanceRecord,
  Referral,
  AgencyEndorsement,
  Province,
  Municipality
} from '../../types';

interface LogOfwAssistanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  prefilledOfw?: RegisteredOfwItem | OFWRecord | null;
  onSuccess?: (assistance: OfwAssistanceRecord, referral?: Referral, endorsement?: AgencyEndorsement) => void;
  onOpenEndorsementLetter?: (endorsement: AgencyEndorsement) => void;
}

const CONCERN_CATEGORIES = [
  'Program Requirements Inquiry',
  'Livelihood Assistance',
  'Repatriation Assistance',
  'Welfare & Financial Aid',
  'Educational / Scholarship Assistance',
  'Medical Assistance',
  'Document Verification & OEC Exemption',
  'Legal Assistance / Contract Advisory',
  'Employment & Skills Training',
  'General Advisory & Direction',
  'Other'
];

const ENDORSEMENT_REASONS = [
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

export const LogOfwAssistanceModal: React.FC<LogOfwAssistanceModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  prefilledOfw,
  onSuccess,
  onOpenEndorsementLetter
}) => {
  // Step navigation: 'search' -> 'record' -> 'success'
  const [step, setStep] = useState<'search' | 'record' | 'success'>('search');

  // Search & OFW state
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<OFWRecord[]>([]);
  const [selectedOfw, setSelectedOfw] = useState<OFWRecord | null>(null);
  const [showAddNewOfwForm, setShowAddNewOfwForm] = useState(false);

  // New OFW form fields
  const [newOfwName, setNewOfwName] = useState('');
  const [newOfwContact, setNewOfwContact] = useState('');
  const [newOfwEmail, setNewOfwEmail] = useState('');
  const [provincesList, setProvincesList] = useState<Province[]>([]);
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('');
  const [availableMunicipalities, setAvailableMunicipalities] = useState<Municipality[]>([]);
  const [selectedMunicipalityId, setSelectedMunicipalityId] = useState<string>('');
  const [newOfwBarangay, setNewOfwBarangay] = useState<string>('');
  const [loadingLocations, setLoadingLocations] = useState<boolean>(false);
  const [newOfwPassport, setNewOfwPassport] = useState('');
  const [newOfwCountry, setNewOfwCountry] = useState('');
  const [creatingOfw, setCreatingOfw] = useState(false);

  // Assistance Details
  const [concernCategory, setConcernCategory] = useState(CONCERN_CATEGORIES[0]);
  const [concern, setConcern] = useState('');
  const [assistanceProvided, setAssistanceProvided] = useState('');
  const [remarks, setRemarks] = useState('');
  const [dateTime, setDateTime] = useState(new Date().toISOString().slice(0, 16));

  // Action Selection
  const [actionType, setActionType] = useState<
    'assisted_only' | 'dmw_referral' | 'agency_endorsement' | 'dmw_referral_and_agency_endorsement'
  >('assisted_only');

  // DMW Program Referral configuration
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [programFocals, setProgramFocals] = useState<User[]>([]);
  const [selectedFocalId, setSelectedFocalId] = useState<string>('');
  const [divisions, setDivisions] = useState<DMWDivision[]>([]);
  const [selectedDivision, setSelectedDivision] = useState<string>('Protection');
  const [documents, setDocuments] = useState<Array<{ fileName: string; fileType: string; fileSize: string }>>([]);
  const [newDocName, setNewDocName] = useState('');

  // Agency Endorsement configuration
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('');
  const [endorsementReason, setEndorsementReason] = useState<string>(ENDORSEMENT_REASONS[0]);
  const [otherReasonText, setOtherReasonText] = useState('');
  const [serviceRequested, setServiceRequested] = useState('');
  const [endorsementRemarks, setEndorsementRemarks] = useState('');
  const [ohdoSignatories, setOhdoSignatories] = useState<OhdoSignatory[]>([]);
  const [selectedSignatoryId, setSelectedSignatoryId] = useState<string>('');

  // Submission & Result state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdAssistance, setCreatedAssistance] = useState<OfwAssistanceRecord | null>(null);
  const [createdReferral, setCreatedReferral] = useState<Referral | null>(null);
  const [createdEndorsement, setCreatedEndorsement] = useState<AgencyEndorsement | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    if (isOpen) {
      resetForm();
      loadInitialData();
      if (prefilledOfw) {
        setSelectedOfw({
          id: prefilledOfw.id,
          ofwId: prefilledOfw.ofwId,
          name: prefilledOfw.name,
          contactNumber: prefilledOfw.contactNumber || '',
          email: prefilledOfw.email || '',
          province: prefilledOfw.province || '',
          municipalityCity: prefilledOfw.municipalityCity || '',
          barangay: prefilledOfw.barangay || '',
          countryOfEmployment: prefilledOfw.countryOfEmployment || '',
          dateRegistered: prefilledOfw.dateRegistered || new Date().toISOString()
        } as OFWRecord);
        setStep('record');
      }
    }
  }, [isOpen, prefilledOfw]);

  const resetForm = () => {
    setStep('search');
    setSearchQuery('');
    setSearchResults([]);
    setSelectedOfw(null);
    setShowAddNewOfwForm(false);
    setNewOfwName('');
    setNewOfwContact('');
    setNewOfwEmail('');
    setSelectedProvinceId('');
    setAvailableMunicipalities([]);
    setSelectedMunicipalityId('');
    setNewOfwBarangay('');
    setNewOfwPassport('');
    setNewOfwCountry('');
    setConcernCategory(CONCERN_CATEGORIES[0]);
    setConcern('');
    setAssistanceProvided('');
    setRemarks('');
    setDateTime(new Date().toISOString().slice(0, 16));
    setActionType('assisted_only');
    setSelectedProgramId('');
    setSelectedFocalId('');
    setDocuments([]);
    setNewDocName('');
    setSelectedAgencyId('');
    setEndorsementReason(ENDORSEMENT_REASONS[0]);
    setOtherReasonText('');
    setServiceRequested('');
    setEndorsementRemarks('');
    setErrorMsg(null);
    setCreatedAssistance(null);
    setCreatedReferral(null);
    setCreatedEndorsement(null);
    setCopiedRef(false);
  };

  const loadInitialData = async () => {
    try {
      const [progs, divs, ags, sigs, initialOfws, provs] = await Promise.all([
        api.getPrograms().catch(() => [] as DMWProgram[]),
        api.getDivisions().catch(() => [] as DMWDivision[]),
        api.getAgencies('Active').catch(() => [] as Agency[]),
        api.getOhdoSignatories({ status: 'Active' }).catch(() => [] as OhdoSignatory[]),
        api.searchOfwRecords('').catch(() => [] as OFWRecord[]),
        api.getProvinces('Active').catch(() => [] as Province[])
      ]);

      setPrograms(progs.filter(p => p.status !== 'Inactive'));
      if (progs.length > 0) setSelectedProgramId(progs[0].id);

      const activeDivs = divs.filter(d => d.status !== 'Inactive');
      setDivisions(activeDivs);
      if (activeDivs.length > 0) setSelectedDivision(activeDivs[0].name);

      setAgencies(ags);
      if (ags.length > 0) setSelectedAgencyId(ags[0].id);

      setOhdoSignatories(sigs);
      const defaultSig = sigs.find(s => s.isDefault) || sigs[0];
      if (defaultSig) setSelectedSignatoryId(defaultSig.id);

      setSearchResults(initialOfws.slice(0, 8));
      setProvincesList(provs.filter(p => p.status !== 'Inactive'));
    } catch (err) {
      console.error('Error loading initial assistance data:', err);
    }
  };

  const handleProvinceChange = async (provId: string) => {
    setSelectedProvinceId(provId);
    setSelectedMunicipalityId('');
    setNewOfwBarangay('');
    if (!provId) {
      setAvailableMunicipalities([]);
      return;
    }
    setLoadingLocations(true);
    try {
      const muns = await api.getMunicipalities({ provinceId: provId, status: 'Active' });
      setAvailableMunicipalities(muns);
    } catch (err) {
      console.error('Failed to load municipalities for province:', err);
    } finally {
      setLoadingLocations(false);
    }
  };

  const handleMunicipalityChange = (munId: string) => {
    setSelectedMunicipalityId(munId);
    if (!munId) {
      setNewOfwBarangay('');
    }
  };

  const handleSearchOfws = async (query: string) => {
    setSearchQuery(query);
    setSearching(true);
    setErrorMsg(null);
    try {
      const results = await api.searchOfwRecords(query);
      setSearchResults(results);
    } catch (err: any) {
      console.error('Failed to search OFWs:', err);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectOfw = (ofw: OFWRecord) => {
    setSelectedOfw(ofw);
    setShowAddNewOfwForm(false);
    setStep('record');
    // Pre-populate service requested if empty
    if (!serviceRequested && concern) {
      setServiceRequested(`Endorsement for appropriate assistance regarding: ${concern}`);
    }
  };

  const handleCreateAndSelectNewOfw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfwName.trim()) {
      setErrorMsg('OFW Full Name is required.');
      return;
    }
    if (!newOfwContact.trim()) {
      setErrorMsg('Contact Number is required.');
      return;
    }
    if (!selectedProvinceId) {
      setErrorMsg('Province is required.');
      return;
    }
    if (!selectedMunicipalityId) {
      setErrorMsg('Municipality / City is required.');
      return;
    }
    if (!newOfwBarangay.trim()) {
      setErrorMsg('Barangay is required.');
      return;
    }

    const provObj = provincesList.find(p => p.id === selectedProvinceId);
    const munObj = availableMunicipalities.find(m => m.id === selectedMunicipalityId);
    const provName = provObj ? provObj.provinceName : '';
    const munName = munObj ? munObj.municipalityName : '';
    const formattedLocation = `${munName}, ${provName}`;

    setCreatingOfw(true);
    setErrorMsg(null);
    try {
      const res = await api.createOfwRecord({
        name: newOfwName.trim(),
        contactNumber: newOfwContact.trim(),
        email: newOfwEmail.trim() || undefined,
        provinceId: selectedProvinceId,
        province: provName,
        municipalityId: selectedMunicipalityId,
        municipalityCity: formattedLocation,
        barangay: newOfwBarangay.trim(),
        passportNumber: newOfwPassport.trim() || undefined,
        countryOfEmployment: newOfwCountry.trim() || undefined
      });

      setSelectedOfw(res.ofw);
      setShowAddNewOfwForm(false);
      setStep('record');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to register OFW record.');
    } finally {
      setCreatingOfw(false);
    }
  };

  // Program selection focal person auto-load
  const handleSelectProgram = (progId: string) => {
    setSelectedProgramId(progId);
    const prog = programs.find(p => p.id === progId);
    if (prog) {
      if (prog.assignedDivision) setSelectedDivision(prog.assignedDivision);
      // Fetch users who are focals
      api.getUsers().then(users => {
        const focals = users.filter(u => u.role === 'DMW Personnel' && u.status === 'Active');
        setProgramFocals(focals);
        if (focals.length > 0) setSelectedFocalId(focals[0].id);
      }).catch(() => {});
    }
  };

  const handleAddDocument = () => {
    if (!newDocName.trim()) return;
    setDocuments(prev => [
      ...prev,
      {
        fileName: newDocName.trim(),
        fileType: 'application/pdf',
        fileSize: '1.2 MB'
      }
    ]);
    setNewDocName('');
  };

  const handleRemoveDocument = (index: number) => {
    setDocuments(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmitAssistance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOfw) {
      setErrorMsg('Please select or register an OFW record first.');
      return;
    }
    if (!concern.trim()) {
      setErrorMsg('Please enter the OFW concern or request.');
      return;
    }
    if (!assistanceProvided.trim()) {
      setErrorMsg('Please record the advice, orientation, or assistance provided.');
      return;
    }

    // Validation for DMW Program Referral
    if (actionType === 'dmw_referral' || actionType === 'dmw_referral_and_agency_endorsement') {
      if (!selectedProgramId) {
        setErrorMsg('Please select a target DMW Program for referral.');
        return;
      }
    }

    // Validation for Agency Endorsement
    if (actionType === 'agency_endorsement' || actionType === 'dmw_referral_and_agency_endorsement') {
      if (!selectedAgencyId) {
        setErrorMsg('Please select a target Partner Agency for endorsement.');
        return;
      }
      if (endorsementReason === 'Other' && !otherReasonText.trim()) {
        setErrorMsg('Please specify the reason for endorsement.');
        return;
      }
    }

    const finalReason = endorsementReason === 'Other'
      ? `Other: ${otherReasonText.trim()}`
      : endorsementReason;

    const chosenSig = ohdoSignatories.find(s => s.id === selectedSignatoryId) || ohdoSignatories[0];

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await api.logOfwAssistance({
        ofwId: selectedOfw.ofwId,
        ofwName: selectedOfw.name,
        ofwContact: selectedOfw.contactNumber,
        ofwEmail: selectedOfw.email,
        ofwMunicipalityCity: selectedOfw.municipalityCity,
        passportNumber: selectedOfw.passportNumber,
        countryOfEmployment: selectedOfw.countryOfEmployment,
        dateTime: new Date(dateTime).toISOString(),
        concernCategory,
        concern: concern.trim(),
        assistanceProvided: assistanceProvided.trim(),
        actionType,
        remarks: remarks.trim() || undefined,
        // DMW Program referral
        programId: selectedProgramId || undefined,
        assignedDivision: selectedDivision || undefined,
        assignedDmwPersonnelId: selectedFocalId || undefined,
        documents: documents.length > 0 ? documents : undefined,
        // Agency Endorsement
        agencyId: selectedAgencyId || undefined,
        reasonForEndorsement: finalReason,
        serviceRequested: serviceRequested.trim() || concern.trim(),
        endorsementRemarks: endorsementRemarks.trim() || undefined,
        supportingDocuments: documents.map(d => d.fileName),
        signatoryId: chosenSig?.id,
        signatoryUserId: chosenSig?.userId || currentUser.id,
        signatoryName: chosenSig?.name || currentUser.fullName,
        signatoryPosition: chosenSig?.position || currentUser.position || 'Desk Officer',
        signatoryOffice: chosenSig?.office || currentUser.ohdoName || 'Koronadal City OHDO'
      });

      setCreatedAssistance(res.assistance);
      setCreatedReferral(res.referral || null);
      setCreatedEndorsement(res.endorsement || null);
      setStep('success');

      onSuccess?.(res.assistance, res.referral, res.endorsement);
    } catch (err: any) {
      console.error('Failed to log assistance:', err);
      setErrorMsg(err.message || 'Failed to submit assistance record.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyDetails = () => {
    if (!createdAssistance) return;
    const lines = [
      `DMW REGION XII – OFW HELP DESK ASSISTANCE SLIP`,
      `Assistance Ref: ${createdAssistance.referenceNumber}`,
      `Date/Time: ${new Date(createdAssistance.dateTime).toLocaleString()}`,
      `OFW Name: ${createdAssistance.ofwName} (${createdAssistance.ofwId})`,
      `Contact: ${createdAssistance.ofwContact}`,
      `OHDO Desk: ${createdAssistance.ohdoName} (Desk Officer: ${createdAssistance.deskOfficerName})`,
      `Concern: ${createdAssistance.concern}`,
      `Assistance Provided: ${createdAssistance.assistanceProvided}`,
      `Action Taken: ${createdAssistance.actionType.replace(/_/g, ' ').toUpperCase()}`,
      `Status: ${createdAssistance.status}`,
      ...(createdReferral ? [`DMW Referral Ref: ${createdReferral.referenceNumber}`, `Tracking Code: ${createdReferral.specialTrackingCode}`] : []),
      ...(createdEndorsement ? [`Agency Endorsement: ${createdEndorsement.endorsementNumber}`, `Agency: ${createdEndorsement.agencyName}`] : [])
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl max-w-4xl w-full border border-slate-300 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="bg-blue-950 text-white px-5 py-3.5 flex items-center justify-between shrink-0 border-b border-blue-900">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-amber-500 text-slate-950 rounded-md font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">Log OFW Assistance</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-800 text-blue-100 border border-blue-700">
                  OHDOS Intake
                </span>
              </div>
              <p className="text-xs text-blue-200 mt-0.5">
                {currentUser.ohdoName || 'Koronadal City OHDO'} • Desk Officer: <strong>{currentUser.fullName}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-blue-300 hover:text-white p-1 rounded-md hover:bg-blue-900 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workflow Breadcrumb Indicator */}
        <div className="bg-slate-100 border-b border-slate-200 px-5 py-2.5 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto">
            <div className={`flex items-center gap-1.5 font-semibold ${step === 'search' ? 'text-blue-900 font-bold' : selectedOfw ? 'text-emerald-700' : 'text-slate-500'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'search' ? 'bg-blue-900 text-white' : selectedOfw ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'}`}>
                1
              </span>
              <span>1. Search / Identify OFW</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className={`flex items-center gap-1.5 font-semibold ${step === 'record' ? 'text-blue-900 font-bold' : step === 'success' ? 'text-emerald-700' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'record' ? 'bg-blue-900 text-white' : step === 'success' ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'}`}>
                2
              </span>
              <span>2. Record Concern & Action</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className={`flex items-center gap-1.5 font-semibold ${step === 'success' ? 'text-emerald-700 font-bold' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'success' ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'}`}>
                3
              </span>
              <span>3. Confirmation</span>
            </div>
          </div>

          {step === 'record' && (
            <button
              onClick={() => setStep('search')}
              className="text-blue-800 hover:text-blue-950 font-semibold text-xs cursor-pointer underline"
            >
              Change OFW
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-950 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div>
                <strong>Notice:</strong>
                <p className="mt-0.5 text-rose-900">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* ================= STEP 1: SEARCH EXISTING OFW FIRST ================= */}
          {step === 'search' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-950 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-blue-950">Search Existing OFW Records First</h4>
                  <p className="text-blue-800 mt-1">
                    To prevent duplicate profiles and maintain complete assistance histories, please search the database by <strong>OFW Name</strong>, <strong>OFW ID</strong>, <strong>Contact Number</strong>, or <strong>Email</strong> before adding a new client.
                  </p>
                </div>
              </div>

              {!showAddNewOfwForm ? (
                <>
                  {/* Search Bar */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearchOfws(e.target.value)}
                        placeholder="Search by OFW Name, ID (OFW-12-XXXX), Contact Number, or Email..."
                        className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none shadow-2xs"
                        autoFocus
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddNewOfwForm(true)}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-2xs shrink-0"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>+ Register New OFW</span>
                    </button>
                  </div>

                  {/* Search Results Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
                      <span>
                        {searching ? 'Searching records...' : `Found ${searchResults.length} OFW profile(s)`}
                      </span>
                      <span>Click "Select" on the matching record to proceed to Step 2</span>
                    </div>

                    {searchResults.length === 0 ? (
                      <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                        <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
                        <p className="text-xs text-slate-700 font-semibold">
                          No OFW records found matching "{searchQuery}".
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Verify spelling or register a new OFW record if the client is not yet in the database.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setNewOfwName(searchQuery);
                            setShowAddNewOfwForm(true);
                          }}
                          className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5 shadow-2xs"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>+ Register New OFW for "{searchQuery || 'New Client'}"</span>
                        </button>
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-lg overflow-hidden shadow-2xs bg-white">
                        <div className="max-h-72 overflow-y-auto overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="sticky top-0 bg-slate-100 z-10 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10.5px]">
                              <tr>
                                <th className="py-2.5 px-3 whitespace-nowrap">OFW ID</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">OFW Name</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Contact Number</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Email</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Location</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Registered Date</th>
                                <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {searchResults.map((ofw) => (
                                <tr
                                  key={ofw.id}
                                  className="hover:bg-blue-50/70 transition-colors group"
                                >
                                  <td className="py-2.5 px-3 whitespace-nowrap font-mono font-bold text-blue-900">
                                    <span className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded border border-slate-200 text-[10.5px]">
                                      {ofw.ofwId}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                                    {ofw.name}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap font-medium">
                                    {ofw.contactNumber || '—'}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap max-w-[160px] truncate" title={ofw.email || ''}>
                                    {ofw.email || <span className="text-slate-400 italic">None</span>}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                    {ofw.barangay ? `${ofw.barangay}, ${ofw.municipalityCity}` : ofw.municipalityCity || 'Region XII'}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap text-[11px]">
                                    {ofw.dateRegistered
                                      ? new Date(ofw.dateRegistered).toLocaleDateString('en-US', {
                                          month: 'numeric',
                                          day: 'numeric',
                                          year: 'numeric'
                                        })
                                      : '—'}
                                  </td>
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleSelectOfw(ofw)}
                                      className="bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs px-3 py-1.5 rounded transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                    >
                                      <span>Select</span>
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* Add New OFW Form */
                <form onSubmit={handleCreateAndSelectNewOfw} className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-emerald-700" />
                      <h4 className="font-bold text-sm text-slate-900">Register New OFW Record</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddNewOfwForm(false)}
                      className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      Back to Search
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Full Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newOfwName}
                        onChange={(e) => setNewOfwName(e.target.value)}
                        placeholder="e.g. Juan Dela Cruz"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Contact Number <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newOfwContact}
                        onChange={(e) => setNewOfwContact(e.target.value)}
                        placeholder="e.g. 0917-123-4567"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={newOfwEmail}
                        onChange={(e) => setNewOfwEmail(e.target.value)}
                        placeholder="e.g. ofw.email@example.com"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                      />
                    </div>

                    {/* Province Dropdown */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Province <span className="text-rose-600">*</span>
                      </label>
                      <select
                        required
                        value={selectedProvinceId}
                        onChange={(e) => handleProvinceChange(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                      >
                        <option value="">Select Province</option>
                        {provincesList.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.provinceName}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Municipality / City Dropdown */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Municipality / City <span className="text-rose-600">*</span>
                      </label>
                      <select
                        required
                        disabled={!selectedProvinceId || loadingLocations}
                        value={selectedMunicipalityId}
                        onChange={(e) => handleMunicipalityChange(e.target.value)}
                        className={`w-full px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none ${
                          !selectedProvinceId ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white text-slate-900'
                        }`}
                      >
                        <option value="">
                          {!selectedProvinceId
                            ? 'Select Province First'
                            : loadingLocations
                            ? 'Loading municipalities...'
                            : 'Select Municipality / City'}
                        </option>
                        {availableMunicipalities.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.municipalityName}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Barangay Input */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Barangay <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        disabled={!selectedMunicipalityId}
                        value={newOfwBarangay}
                        onChange={(e) => setNewOfwBarangay(e.target.value)}
                        placeholder={!selectedMunicipalityId ? 'Select Municipality / City first' : 'Enter Barangay'}
                        className={`w-full px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none ${
                          !selectedMunicipalityId ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white text-slate-900'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Passport Number (Optional)
                      </label>
                      <input
                        type="text"
                        value={newOfwPassport}
                        onChange={(e) => setNewOfwPassport(e.target.value)}
                        placeholder="e.g. P1234567A"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Country of Employment (Optional)
                      </label>
                      <input
                        type="text"
                        value={newOfwCountry}
                        onChange={(e) => setNewOfwCountry(e.target.value)}
                        placeholder="e.g. Saudi Arabia, UAE, Kuwait, etc."
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowAddNewOfwForm(false)}
                      className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded hover:bg-slate-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingOfw}
                      className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{creatingOfw ? 'Registering...' : 'Save & Select OFW'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ================= STEP 2: RECORD CONCERN & SELECT ACTION ================= */}
          {step === 'record' && selectedOfw && (
            <form onSubmit={handleSubmitAssistance} className="space-y-5">
              {/* Selected OFW Identity Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{selectedOfw.name}</span>
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-900">
                      {selectedOfw.ofwId}
                    </span>
                  </div>
                  <div className="text-slate-600 flex flex-wrap items-center gap-3 text-[11px]">
                    <span>📞 {selectedOfw.contactNumber}</span>
                    {selectedOfw.email && <span>✉️ {selectedOfw.email}</span>}
                    <span>📍 {selectedOfw.barangay ? `${selectedOfw.barangay}, ${selectedOfw.municipalityCity}` : selectedOfw.municipalityCity}</span>
                    {selectedOfw.countryOfEmployment && <span>🌐 Destination: {selectedOfw.countryOfEmployment}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep('search')}
                  className="text-xs text-blue-900 font-semibold hover:underline cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  Change OFW
                </button>
              </div>

              {/* Interaction Metadata & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-800" />
                    <span>Date & Time of Interaction</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Concern Category <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={concernCategory}
                    onChange={(e) => setConcernCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                  >
                    {CONCERN_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* OFW Concern / Request Description */}
              <div className="text-xs">
                <label className="block font-bold text-slate-700 mb-1">
                  OFW Concern / Request <span className="text-rose-600">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={concern}
                  onChange={(e) => setConcern(e.target.value)}
                  placeholder="Describe the reason for visit, specific questions, complaints, or assistance requested by the OFW..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                />
              </div>

              {/* Assistance Provided at Help Desk */}
              <div className="text-xs">
                <label className="block font-bold text-slate-700 mb-1">
                  Assistance Provided by Desk Officer <span className="text-rose-600">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={assistanceProvided}
                  onChange={(e) => setAssistanceProvided(e.target.value)}
                  placeholder="Record what was explained, guided, advised, or performed at the desk (e.g. explained program requirements, guided portal registration, gave checklist, etc.)..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                />
              </div>

              {/* ACTION REQUIRED SELECTION (Section 4) */}
              <div className="border border-slate-300 rounded-xl p-4 bg-slate-50/60 space-y-3 text-xs">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                  <span className="font-bold text-sm text-slate-900">What action was taken?</span>
                  <span className="text-[11px] text-slate-500">• Select the appropriate official next step</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {/* 1. Assisted Only */}
                  <label
                    className={`border rounded-lg p-3 cursor-pointer transition-all flex flex-col justify-between ${
                      actionType === 'assisted_only'
                        ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500'
                        : 'border-slate-300 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <input
                          type="radio"
                          name="actionType"
                          value="assisted_only"
                          checked={actionType === 'assisted_only'}
                          onChange={() => setActionType('assisted_only')}
                          className="text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Complete
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-900 mt-2">1. Assisted Only</h5>
                      <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                        Information, guidance, or simple assistance given. No formal referral or endorsement needed.
                      </p>
                    </div>
                    <span className="text-[10px] text-emerald-800 font-semibold mt-2">✓ No referral created</span>
                  </label>

                  {/* 2. Refer to DMW Program */}
                  <label
                    className={`border rounded-lg p-3 cursor-pointer transition-all flex flex-col justify-between ${
                      actionType === 'dmw_referral'
                        ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500'
                        : 'border-slate-300 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <input
                          type="radio"
                          name="actionType"
                          value="dmw_referral"
                          checked={actionType === 'dmw_referral'}
                          onChange={() => setActionType('dmw_referral')}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                          Internal DMW
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-900 mt-2">2. Refer to DMW Program</h5>
                      <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                        Route to DMW Regional Program Focal (e.g. SPIMS, BPBH, AKSYON, LDAP).
                      </p>
                    </div>
                    <span className="text-[10px] text-blue-800 font-semibold mt-2">→ Creates DMW Referral</span>
                  </label>

                  {/* 3. Endorse to Agency */}
                  <label
                    className={`border rounded-lg p-3 cursor-pointer transition-all flex flex-col justify-between ${
                      actionType === 'agency_endorsement'
                        ? 'border-amber-600 bg-amber-50/80 ring-2 ring-amber-500'
                        : 'border-slate-300 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <input
                          type="radio"
                          name="actionType"
                          value="agency_endorsement"
                          checked={actionType === 'agency_endorsement'}
                          onChange={() => setActionType('agency_endorsement')}
                          className="text-amber-600 focus:ring-amber-500"
                        />
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                          External Agency
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-900 mt-2">3. Endorse to Agency</h5>
                      <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                        Endorse to partner government agency (e.g. DSWD, TESDA, CHED, PAO, DFA).
                      </p>
                    </div>
                    <span className="text-[10px] text-amber-900 font-semibold mt-2">→ Creates Endorsement</span>
                  </label>

                  {/* 4. Both Referral and Endorsement */}
                  <label
                    className={`border rounded-lg p-3 cursor-pointer transition-all flex flex-col justify-between ${
                      actionType === 'dmw_referral_and_agency_endorsement'
                        ? 'border-purple-600 bg-purple-50/80 ring-2 ring-purple-500'
                        : 'border-slate-300 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <input
                          type="radio"
                          name="actionType"
                          value="dmw_referral_and_agency_endorsement"
                          checked={actionType === 'dmw_referral_and_agency_endorsement'}
                          onChange={() => setActionType('dmw_referral_and_agency_endorsement')}
                          className="text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-900">
                          Dual Action
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-900 mt-2">4. Refer & Endorse Both</h5>
                      <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                        Both internal DMW referral and external agency endorsement needed for this case.
                      </p>
                    </div>
                    <span className="text-[10px] text-purple-900 font-semibold mt-2">→ Creates Both Linked</span>
                  </label>
                </div>

                {/* Sub-form: DMW Program Referral Section */}
                {(actionType === 'dmw_referral' || actionType === 'dmw_referral_and_agency_endorsement') && (
                  <div className="bg-white border border-blue-200 rounded-lg p-4 mt-3 space-y-3">
                    <div className="flex items-center gap-2 border-b border-blue-100 pb-2">
                      <Layers className="w-4 h-4 text-blue-800" />
                      <h5 className="font-bold text-slate-900 text-xs">Configure DMW Program Referral</h5>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Approved DMW Program <span className="text-rose-600">*</span>
                        </label>
                        <select
                          value={selectedProgramId}
                          onChange={(e) => handleSelectProgram(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs font-semibold"
                        >
                          {programs.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.acronym} — {p.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Assigned Division
                        </label>
                        <select
                          value={selectedDivision}
                          onChange={(e) => setSelectedDivision(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                        >
                          {divisions.map((d) => (
                            <option key={d.id} value={d.name}>
                              {d.name} ({d.code})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Program Focals Display */}
                    {programFocals.length > 0 && (
                      <div className="bg-blue-50/60 border border-blue-200 rounded p-2.5">
                        <span className="font-bold text-[11px] text-blue-950 block mb-1">
                          Active Program Focal Personnel for {programs.find(p => p.id === selectedProgramId)?.acronym}:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {programFocals.map((focal) => (
                            <label
                              key={focal.id}
                              className={`px-2.5 py-1 rounded text-xs border cursor-pointer flex items-center gap-1.5 ${
                                selectedFocalId === focal.id
                                  ? 'bg-blue-900 text-white border-blue-900'
                                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="radio"
                                name="focalSelection"
                                value={focal.id}
                                checked={selectedFocalId === focal.id}
                                onChange={() => setSelectedFocalId(focal.id)}
                                className="sr-only"
                              />
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{focal.fullName} ({focal.position || 'Focal'})</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Supporting Document Attachment */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Supporting Documents / Intake Files (Optional)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newDocName}
                          onChange={(e) => setNewDocName(e.target.value)}
                          placeholder="e.g. Passport Copy, Employment Contract, Medical Certificate..."
                          className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddDocument}
                          className="bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs px-3 py-1.5 rounded cursor-pointer"
                        >
                          + Add Document
                        </button>
                      </div>

                      {documents.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {documents.map((doc, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 rounded bg-slate-100 border border-slate-300 text-slate-800 text-[11px] flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3 text-blue-700" />
                              <span>{doc.fileName}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveDocument(idx)}
                                className="text-slate-400 hover:text-rose-600 ml-1 cursor-pointer"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Sub-form: Agency Endorsement Section */}
                {(actionType === 'agency_endorsement' || actionType === 'dmw_referral_and_agency_endorsement') && (
                  <div className="bg-white border border-amber-200 rounded-lg p-4 mt-3 space-y-3">
                    <div className="flex items-center gap-2 border-b border-amber-100 pb-2">
                      <Building2 className="w-4 h-4 text-amber-700" />
                      <h5 className="font-bold text-slate-900 text-xs">Configure Partner Agency Endorsement</h5>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Target Partner Agency <span className="text-rose-600">*</span>
                        </label>
                        <select
                          value={selectedAgencyId}
                          onChange={(e) => setSelectedAgencyId(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs font-semibold"
                        >
                          {agencies.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.acronym || 'Agency'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Reason for Endorsement <span className="text-rose-600">*</span>
                        </label>
                        <select
                          value={endorsementReason}
                          onChange={(e) => setEndorsementReason(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                        >
                          {ENDORSEMENT_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {endorsementReason === 'Other' && (
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Specify Other Reason <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={otherReasonText}
                          onChange={(e) => setOtherReasonText(e.target.value)}
                          placeholder="State specific reason for agency endorsement..."
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Specific Service / Assistance Requested from Agency <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={serviceRequested}
                        onChange={(e) => setServiceRequested(e.target.value)}
                        placeholder="e.g. Endorsement for AICS medical financial subsidy / skills training enrollment..."
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                      />
                    </div>

                    {/* OHDO Signatory Selector */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <PenTool className="w-3.5 h-3.5 text-blue-800" />
                        <span>Authorized OHDO Endorsement Signatory</span>
                      </label>
                      <select
                        value={selectedSignatoryId}
                        onChange={(e) => setSelectedSignatoryId(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs font-semibold"
                      >
                        {ohdoSignatories.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.position}) {s.isDefault ? '— Default Signatory' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Optional General Remarks */}
              <div className="text-xs">
                <label className="block font-bold text-slate-700 mb-1">
                  Desk Remarks & Monitoring Notes (Optional)
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Additional notes, client follow-up reminder, or special intake observations..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none text-xs"
                />
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setStep('search')}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded hover:bg-slate-100 cursor-pointer"
                >
                  ← Back
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-lg shadow-sm transition-colors cursor-pointer inline-flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? 'Recording Assistance...' : 'Complete & Save Assistance'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* ================= STEP 3: CONFIRMATION / SUCCESS ================= */}
          {step === 'success' && createdAssistance && (
            <div className="py-4 space-y-6 text-center">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h4 className="text-xl font-bold text-slate-900">
                  OFW Assistance Interaction Successfully Recorded
                </h4>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Assistance record registered for <strong>{createdAssistance.ofwName}</strong> at <strong>{createdAssistance.ohdoName}</strong>.
                </p>
              </div>

              {/* Generated Reference Numbers Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left text-xs">
                {/* OHDO Assistance Record */}
                <div className="bg-slate-50 border border-slate-300 rounded-lg p-3.5 space-y-1.5 shadow-2xs">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    OHDO Assistance Reference
                  </div>
                  <div className="font-mono font-bold text-base text-blue-900">
                    {createdAssistance.referenceNumber}
                  </div>
                  <div className="text-slate-600 text-[11px]">
                    Action: <strong>{createdAssistance.actionType.replace(/_/g, ' ').toUpperCase()}</strong> • Status: <span className="font-bold text-emerald-800">{createdAssistance.status}</span>
                  </div>
                </div>

                {/* DMW Program Referral (if created) */}
                {createdReferral && (
                  <div className="bg-blue-50 border border-blue-300 rounded-lg p-3.5 space-y-1.5 shadow-2xs">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-700">
                      DMW Referral Reference
                    </div>
                    <div className="font-mono font-bold text-base text-blue-950">
                      {createdReferral.referenceNumber}
                    </div>
                    <div className="text-blue-900 text-[11px]">
                      Program: <strong>{createdReferral.programAcronym || 'DMW'}</strong> • Code: <span className="font-mono font-bold">{createdReferral.specialTrackingCode}</span>
                    </div>
                  </div>
                )}

                {/* Agency Endorsement (if created) */}
                {createdEndorsement && (
                  <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1.5 shadow-2xs">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-900">
                      Agency Endorsement Number
                    </div>
                    <div className="font-mono font-bold text-base text-amber-950">
                      {createdEndorsement.endorsementNumber}
                    </div>
                    <div className="text-amber-900 text-[11px]">
                      Agency: <strong>{createdEndorsement.agencyName}</strong>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
                <button
                  onClick={handleCopyDetails}
                  className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs px-4 py-2.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                >
                  {copiedRef ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedRef ? 'Details Copied!' : 'Copy Assistance Slip'}</span>
                </button>

                {createdEndorsement && onOpenEndorsementLetter && (
                  <button
                    onClick={() => {
                      onOpenEndorsementLetter(createdEndorsement);
                      onClose();
                    }}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-2 shadow-2xs"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Generate Endorsement Letter</span>
                  </button>
                )}

                <button
                  onClick={resetForm}
                  className="bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Log Another OFW</span>
                </button>

                <button
                  onClick={onClose}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                >
                  Done & Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
