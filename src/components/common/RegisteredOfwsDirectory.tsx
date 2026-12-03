/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Filter,
  Users,
  MapPin,
  Calendar,
  Phone,
  Mail,
  Eye,
  AlertTriangle,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Building2,
  FileText,
  UserCheck,
  UserPlus,
  Send,
  Share2,
  CheckCircle2,
  History
} from 'lucide-react';
import { User, RegisteredOfwItem, Province, Municipality, OFWRecord } from '../../types';
import { api } from '../../services/api';
import { AddOfwModal } from './AddOfwModal';
import { NewReferralModal } from '../ohdos/NewReferralModal';
import { AgencyEndorsementModal } from './AgencyEndorsementModal';
import { OfwHistoryModal } from './OfwHistoryModal';
import { LogOfwAssistanceModal } from '../ohdos/LogOfwAssistanceModal';

interface RegisteredOfwsDirectoryProps {
  currentUser: User;
  onNavigateHome?: () => void;
}

export const RegisteredOfwsDirectory: React.FC<RegisteredOfwsDirectoryProps> = ({
  currentUser,
  onNavigateHome
}) => {
  const [ofws, setOfws] = useState<RegisteredOfwItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalAccessible, setTotalAccessible] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Geographic coverage info returned by server
  const [hasCoverageConfigured, setHasCoverageConfigured] = useState<boolean>(true);
  const [authorizedMunicipalities, setAuthorizedMunicipalities] = useState<string[]>([]);
  const [authorizedProvince, setAuthorizedProvince] = useState<string | null>(null);

  // Search and Filter states
  const [searchInput, setSearchInput] = useState<string>('');
  const [activeSearch, setActiveSearch] = useState<string>('');
  const [selectedProvince, setSelectedProvince] = useState<string>('');
  const [selectedMunicipality, setSelectedMunicipality] = useState<string>('');

  // Modals and action states
  const [isAddOfwOpen, setIsAddOfwOpen] = useState<boolean>(false);
  const [isReferralOpen, setIsReferralOpen] = useState<boolean>(false);
  const [selectedOfwForReferral, setSelectedOfwForReferral] = useState<RegisteredOfwItem | null>(null);
  const [isEndorsementOpen, setIsEndorsementOpen] = useState<boolean>(false);
  const [selectedOfwForEndorsement, setSelectedOfwForEndorsement] = useState<RegisteredOfwItem | null>(null);
  const [isAssistanceOpen, setIsAssistanceOpen] = useState<boolean>(false);
  const [selectedOfwForAssistance, setSelectedOfwForAssistance] = useState<RegisteredOfwItem | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [selectedOfwForHistory, setSelectedOfwForHistory] = useState<RegisteredOfwItem | null>(null);
  const [successNotification, setSuccessNotification] = useState<string | null>(null);

  // Master provinces and municipalities for filter dropdowns
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);

  // Selected OFW Profile modal
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<any | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Fetch provinces & municipalities for dropdown filters
  useEffect(() => {
    let isMounted = true;
    Promise.all([
      api.getProvinces('Active'),
      api.getMunicipalities({ status: 'Active' })
    ])
      .then(([provList, munList]) => {
        if (!isMounted) return;
        setProvinces(provList || []);
        setMunicipalities(munList || []);
      })
      .catch((err) => {
        console.error('Failed to load locations:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch directory records
  const fetchDirectory = async (targetPage = page) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.getRegisteredOfws({
        page: targetPage,
        limit,
        search: activeSearch,
        province: selectedProvince,
        municipality: selectedMunicipality
      });

      setOfws(res.ofws || []);
      setTotal(res.total || 0);
      setTotalAccessible(res.totalAccessible || 0);
      setPage(res.page || targetPage);
      setTotalPages(res.totalPages || 1);
      setHasCoverageConfigured(res.hasCoverageConfigured);
      setAuthorizedMunicipalities(res.authorizedMunicipalities || []);
      setAuthorizedProvince(res.authorizedProvince || null);
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to retrieve Registered OFWs Directory');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectory(page);
  }, [page, limit, activeSearch, selectedProvince, selectedMunicipality]);

  // Load OFW Profile modal data
  const handleOpenProfile = async (ofwId: string) => {
    setViewingProfileId(ofwId);
    setProfileData(null);
    setProfileError(null);
    setIsLoadingProfile(true);
    try {
      const data = await api.getRegisteredOfwProfile(ofwId);
      setProfileData(data);
    } catch (err: any) {
      setProfileError(err.message || 'Failed to load OFW profile details');
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleCloseProfile = () => {
    setViewingProfileId(null);
    setProfileData(null);
    setProfileError(null);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setActiveSearch('');
    setSelectedProvince('');
    setSelectedMunicipality('');
    setPage(1);
  };

  const handleOpenReferral = (ofw: RegisteredOfwItem) => {
    setSelectedOfwForReferral(ofw);
    setIsReferralOpen(true);
  };

  const handleOpenEndorsement = (ofw: RegisteredOfwItem) => {
    setSelectedOfwForEndorsement(ofw);
    setIsEndorsementOpen(true);
  };

  const handleOpenAssistance = (ofw: RegisteredOfwItem) => {
    setSelectedOfwForAssistance(ofw);
    setIsAssistanceOpen(true);
  };

  const handleActionSelect = (ofw: RegisteredOfwItem, actionValue: string) => {
    if (actionValue === 'assistance') {
      handleOpenAssistance(ofw);
    } else if (actionValue === 'referral') {
      handleOpenReferral(ofw);
    } else if (actionValue === 'endorsement') {
      handleOpenEndorsement(ofw);
    }
  };

  const handleOpenHistory = (ofw: RegisteredOfwItem) => {
    setSelectedOfwForHistory(ofw);
    setIsHistoryOpen(true);
  };

  const handleAddOfwSuccess = (newOfw: OFWRecord) => {
    setSuccessNotification(`OFW "${newOfw.name}" successfully registered with OFW ID: ${newOfw.ofwId}.`);
    fetchDirectory(1);
    setTimeout(() => {
      setSuccessNotification(null);
    }, 8000);
  };

  const handleReferralSuccess = (ref: any) => {
    const refNo = ref?.referenceNumber || ref?.referral?.referenceNumber || 'Recorded';
    setSuccessNotification(`DMW Program Referral successfully submitted for ${selectedOfwForReferral?.name}. Generated Reference Number: ${refNo}.`);
    setIsReferralOpen(false);
    setSelectedOfwForReferral(null);
    setTimeout(() => {
      setSuccessNotification(null);
    }, 8000);
  };

  const handleEndorsementSuccess = (end: any) => {
    setSuccessNotification(`Agency Endorsement recorded successfully for ${selectedOfwForEndorsement?.name}. Endorsement Reference: ${end?.endorsementNumber}.`);
    setIsEndorsementOpen(false);
    setSelectedOfwForEndorsement(null);
    setTimeout(() => {
      setSuccessNotification(null);
    }, 8000);
  };

  const handleAssistanceSuccess = (ast: any) => {
    const refNo = ast?.referenceNumber || 'Recorded';
    setSuccessNotification(`OFW Assistance record successfully logged for ${selectedOfwForAssistance?.name}. Reference Number: ${refNo}.`);
    setIsAssistanceOpen(false);
    setSelectedOfwForAssistance(null);
    setTimeout(() => {
      setSuccessNotification(null);
    }, 8000);
  };

  // Available municipality options based on user role and coverage
  const availableMunicipalities = useMemo(() => {
    if (currentUser.role === 'OHDOS') {
      // OHDOS users can only filter within their authorized coverage
      if (authorizedMunicipalities.length > 0) {
        return authorizedMunicipalities;
      }
      return [];
    }

    // DMW Personnel and Admin: filter by selectedProvince if set, or all Region XII
    if (selectedProvince) {
      const matchedProv = provinces.find(
        (p) => p.provinceName.toLowerCase() === selectedProvince.toLowerCase()
      );
      if (matchedProv) {
        return municipalities
          .filter((m) => m.provinceId === matchedProv.id)
          .map((m) => m.municipalityName);
      }
    }
    return municipalities.map((m) => m.municipalityName);
  }, [currentUser.role, authorizedMunicipalities, selectedProvince, provinces, municipalities]);

  return (
    <div className="space-y-6">
      {/* Top Banner / Breadcrumb */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                DMW Region XII Master Directory
              </span>
              <span className="text-slate-400 text-xs">•</span>
              <span className="text-slate-300 text-xs font-medium">Role-Based Geographic Access</span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              <Users className="w-6 h-6 text-amber-400" />
              Registered OFWs Directory
            </h1>
            <p className="text-slate-300 text-xs mt-1 max-w-2xl leading-relaxed">
              Official inquiry and assistance directory of overseas Filipino workers registered within authorized jurisdictions of Region XII (SOCCSKSARGEN).
            </p>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-3 text-right shrink-0">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Current User Access Scope</div>
            <div className="text-sm font-bold text-amber-300 flex items-center justify-end gap-1.5 mt-0.5">
              <MapPin className="w-4 h-4 text-amber-400" />
              {currentUser.role === 'OHDOS' ? (
                hasCoverageConfigured && authorizedMunicipalities.length > 0 ? (
                  <span>Coverage: {authorizedMunicipalities.join(', ')}</span>
                ) : (
                  <span className="text-rose-400">Coverage: Not Configured</span>
                )
              ) : currentUser.role === 'DMW Personnel' ? (
                <span>Region XII Scope (All 5 Provinces)</span>
              ) : (
                <span>Administrative System Scope</span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Logged in as: <strong className="text-slate-200">{currentUser.fullName}</strong> ({currentUser.role})
            </div>
          </div>
        </div>
      </div>

      {/* Warning Alert if OHDOS has no municipal coverage configured (Section 1 requirement) */}
      {currentUser.role === 'OHDOS' && !hasCoverageConfigured && (
        <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-lg p-5 shadow-sm text-slate-800">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-full text-amber-800 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-sm text-amber-950">
                Authorized Municipal Coverage Not Configured
              </h3>
              <p className="text-xs text-amber-900 leading-relaxed">
                Your OHDOS account currently does not have an assigned municipality or city coverage configured in the database.
                In accordance with DMW Region XII data governance and privacy policies, an <strong>Administrator must configure your authorized municipal coverage</strong> in User Management before registered OFW records can be accessed.
              </p>
              <div className="pt-2 text-xs text-slate-600 font-medium">
                Please contact the DMW Region XII System Administrator to assign your official One-Stop Help Desk municipal coverage.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area: only show directory controls & table if authorized/configured */}
      {(currentUser.role !== 'OHDOS' || hasCoverageConfigured) && (
        <>
          {/* Success Notification Banner */}
          {successNotification && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 p-3.5 rounded-lg text-xs flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="font-semibold">{successNotification}</span>
              </div>
              <button
                onClick={() => setSuccessNotification(null)}
                className="text-emerald-700 hover:text-emerald-950 p-0.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">Total Accessible in Scope</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{totalAccessible}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                {currentUser.role === 'OHDOS'
                  ? `Registered in ${authorizedMunicipalities.join(', ')}`
                  : 'Total registered OFWs across Region XII jurisdiction'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">Filtered Results</div>
                  <div className="text-2xl font-black text-blue-800 mt-1">{total}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center">
                  <Filter className="w-5 h-5" />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Matching current search keywords and geographic filters
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">Jurisdiction Status</div>
                  <div className="text-base font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Authorized Access
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Server-side geographic authorization strictly active
              </p>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by OFW Full Name, OFW ID (e.g. OFW-12-8821), contact number, or email..."
                  className="w-full pl-9 pr-8 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800 bg-slate-50/50"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setActiveSearch('');
                      setPage(1);
                    }}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-colors shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Records</span>
              </button>

              {(activeSearch || selectedProvince || selectedMunicipality) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3 py-2 rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-colors shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </form>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold shrink-0">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span>Geographic Filter:</span>
              </div>

              {/* Province Selector */}
              <div className="flex items-center gap-1">
                <label className="text-slate-600 text-[11px] font-medium">Province:</label>
                <select
                  value={selectedProvince}
                  onChange={(e) => {
                    setSelectedProvince(e.target.value);
                    setSelectedMunicipality('');
                    setPage(1);
                  }}
                  disabled={currentUser.role === 'OHDOS' && authorizedMunicipalities.length > 0}
                  className="border border-slate-300 rounded px-2.5 py-1 text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-800 disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {currentUser.role === 'OHDOS' ? (
                    <option value={authorizedProvince || ''}>
                      {authorizedProvince || 'Assigned Province'}
                    </option>
                  ) : (
                    <>
                      <option value="">All Region XII Provinces</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.provinceName}>
                          {p.provinceName}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              {/* Municipality / City Selector */}
              <div className="flex items-center gap-1">
                <label className="text-slate-600 text-[11px] font-medium">Municipality / City:</label>
                <select
                  value={selectedMunicipality}
                  onChange={(e) => {
                    setSelectedMunicipality(e.target.value);
                    setPage(1);
                  }}
                  className="border border-slate-300 rounded px-2.5 py-1 text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-800"
                >
                  <option value="">
                    {currentUser.role === 'OHDOS' ? 'All Assigned Municipalities' : 'All Municipalities'}
                  </option>
                  {availableMunicipalities.map((mun, idx) => (
                    <option key={idx} value={mun}>
                      {mun}
                    </option>
                  ))}
                </select>
              </div>

              {/* Limit per page */}
              <div className="ml-auto flex items-center gap-1 text-[11px] text-slate-500">
                <span>Rows:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-lg text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action Toolbar above table */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Registered Overseas Filipino Workers
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Manage worker records, initiate DMW Program Referrals, or endorse to partner government agencies.
              </p>
            </div>

            {(currentUser.role === 'OHDOS' || currentUser.role === 'DMW Personnel' || currentUser.role === 'Administrator') && (
              <button
                type="button"
                onClick={() => setIsAddOfwOpen(true)}
                className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer flex items-center justify-center gap-1.5 shadow-xs transition-colors shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Add OFW</span>
              </button>
            )}
          </div>

          {/* Registered OFWs Table */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-800 uppercase tracking-wide">
                  Registered OFW Directory
                </span>
                <span className="bg-blue-100 text-blue-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {total} Records Matching
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Showing <strong>{ofws.length > 0 ? (page - 1) * limit + 1 : 0}</strong> to{' '}
                <strong>{Math.min(page * limit, total)}</strong> of <strong>{total}</strong> results
                (Total Accessible: <strong>{totalAccessible}</strong>)
              </div>
            </div>

            {isLoading ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700" />
                <p>Loading Registered OFWs records...</p>
              </div>
            ) : ofws.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs space-y-2">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                  <Users className="w-6 h-6" />
                </div>
                <div className="font-bold text-slate-700 text-sm">No Registered OFWs Found</div>
                <p className="text-slate-500 max-w-md mx-auto">
                  {activeSearch || selectedProvince || selectedMunicipality
                    ? 'No registered OFW records match your search criteria within your authorized jurisdiction.'
                    : 'There are currently no registered OFW records recorded under your assigned municipal coverage.'}
                </p>
                {(activeSearch || selectedProvince || selectedMunicipality) && (
                  <button
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 rounded border border-blue-200 cursor-pointer"
                  >
                    Clear Search & Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">OFW ID</th>
                      <th className="py-3 px-4">Full Name</th>
                      <th className="py-3 px-4">Province</th>
                      <th className="py-3 px-4">Municipality / City</th>
                      <th className="py-3 px-4">Barangay</th>
                      <th className="py-3 px-4">Contact Number</th>
                      <th className="py-3 px-4">Registration Date</th>
                      <th className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {ofws.map((ofw) => (
                      <tr key={ofw.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                          {ofw.ofwId}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {ofw.name}
                          {ofw.countryOfEmployment && (
                            <div className="text-[10px] text-slate-500 font-normal">
                              Country: {ofw.countryOfEmployment}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {ofw.province || '—'}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {ofw.municipalityCity}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {ofw.barangay || '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-mono whitespace-nowrap">
                          {ofw.contactNumber}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {new Date(ofw.dateRegistered).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenProfile(ofw.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-blue-900 font-semibold rounded border border-slate-200 cursor-pointer transition-colors text-[11px]"
                              title="View authorized OFW profile"
                            >
                              <Eye className="w-3 h-3 text-slate-500" />
                              <span>View Profile</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenHistory(ofw)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold rounded border border-amber-200 cursor-pointer transition-colors text-[11px]"
                              title="View complete referral and endorsement history for this OFW"
                            >
                              <History className="w-3 h-3 text-amber-700" />
                              <span>View History</span>
                            </button>

                            <div className="relative inline-block text-left">
                              <select
                                value=""
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val) {
                                    handleActionSelect(ofw, val);
                                  }
                                }}
                                className="bg-white hover:bg-slate-50 text-slate-800 font-semibold text-[11px] px-2.5 py-1 rounded border border-slate-300 shadow-2xs focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer transition-colors"
                                aria-label={`Select action for ${ofw.name}`}
                              >
                                <option value="" disabled>
                                  Select Action
                                </option>
                                <option value="assistance">Assistance</option>
                                <option value="referral">Referral</option>
                                <option value="endorsement">Endorsement</option>
                              </select>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="p-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1.5 border border-slate-300 rounded font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`w-7 h-7 rounded text-xs font-semibold cursor-pointer transition-colors ${
                        page === pageNum
                          ? 'bg-blue-800 text-white'
                          : 'text-slate-700 hover:bg-slate-200 border border-slate-300'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-3 py-1.5 border border-slate-300 rounded font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Privacy & Compliance Statement Footer */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-[11px] text-slate-600 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Data Privacy Act of 2012 (RA 10173) Notice:</strong> This directory contains protected personal data of registered Overseas Filipino Workers for official inquiry and program assistance.
              Sensitive information, including passport credentials, confidential case records, and supporting documentation, is shielded in accordance with DMW data governance standards. Unauthorized copying or redistribution is strictly prohibited.
            </div>
          </div>
        </>
      )}

      {/* OFW Profile Modal (Section 5: View Profile with Authorization & Privacy) */}
      {viewingProfileId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Registered OFW Profile</h3>
                  <p className="text-[11px] text-slate-400">Official verified record • DMW Region XII</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseProfile}
                className="text-slate-400 hover:text-white p-1 rounded cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {isLoadingProfile ? (
                <div className="py-12 text-center text-slate-500">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700" />
                  <p>Loading authorized profile details...</p>
                </div>
              ) : profileError ? (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Access Restriction</strong>
                    <span>{profileError}</span>
                  </div>
                </div>
              ) : profileData ? (
                <div className="space-y-4">
                  {/* Status Banner */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-blue-900 tracking-wider">OFW Master ID</span>
                      <div className="text-base font-black font-mono text-blue-950">{profileData.ofwId}</div>
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Active Registered OFW
                    </span>
                  </div>

                  {/* Personal & Contact Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div>
                      <span className="text-[11px] text-slate-500 font-medium">Full Name:</span>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">{profileData.name}</div>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 font-medium">Date Registered:</span>
                      <div className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(profileData.dateRegistered).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-500 font-medium">Contact Number:</span>
                      <div className="font-mono font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {profileData.contactNumber}
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 font-medium">Email Address:</span>
                      <div className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {profileData.email || '—'}
                      </div>
                    </div>
                  </div>

                  {/* Geographic & Address Details */}
                  <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                    <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <MapPin className="w-3.5 h-3.5 text-blue-700" />
                      <span>Permanent / Registered Address in Region XII</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div>
                        <span className="text-[10px] text-slate-500 font-medium uppercase">Province</span>
                        <div className="font-semibold text-slate-800 mt-0.5">{profileData.province}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-medium uppercase">Municipality / City</span>
                        <div className="font-semibold text-slate-800 mt-0.5">{profileData.municipalityCity}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-medium uppercase">Barangay</span>
                        <div className="font-semibold text-slate-800 mt-0.5">{profileData.barangay}</div>
                      </div>
                    </div>
                  </div>

                  {/* Employment & Linked Activities Summary */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <span className="text-[11px] text-slate-500 font-medium">Country of Employment:</span>
                      <div className="font-bold text-slate-900 mt-0.5">{profileData.countryOfEmployment}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <span className="text-[11px] text-slate-500 font-medium">Inquiries & Referrals on File:</span>
                      <div className="font-bold text-blue-900 mt-0.5">
                        {profileData.referralsCount + profileData.assistanceCount} official case records
                      </div>
                    </div>
                  </div>

                  {/* Operational and Privacy Notice */}
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-[11px] text-amber-900 leading-relaxed">
                    <strong>Read-Only Directory Profile:</strong> Modification or deletion of OFW master records is not permitted through the directory interface. To log a new inquiry, referral, or assistance case, use the official OFW Assistance or Walk-In intake module.
                  </div>
                </div>
              ) : null}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const matched = ofws.find(o => o.id === viewingProfileId) || {
                      id: profileData.id,
                      ofwId: profileData.ofwId,
                      name: profileData.name,
                      contactNumber: profileData.contactNumber,
                      email: profileData.email,
                      municipalityCity: profileData.municipalityCity,
                      province: profileData.province,
                      barangay: profileData.barangay,
                      countryOfEmployment: profileData.countryOfEmployment,
                      dateRegistered: profileData.dateRegistered
                    };
                    handleCloseProfile();
                    handleOpenReferral(matched as any);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded border border-blue-200 text-xs cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-blue-700" />
                  <span>Create Referral</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matched = ofws.find(o => o.id === viewingProfileId) || {
                      id: profileData.id,
                      ofwId: profileData.ofwId,
                      name: profileData.name,
                      contactNumber: profileData.contactNumber,
                      email: profileData.email,
                      municipalityCity: profileData.municipalityCity,
                      province: profileData.province,
                      barangay: profileData.barangay,
                      countryOfEmployment: profileData.countryOfEmployment,
                      dateRegistered: profileData.dateRegistered
                    };
                    handleCloseProfile();
                    handleOpenEndorsement(matched as any);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold rounded border border-purple-200 text-xs cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-purple-700" />
                  <span>Create Endorsement</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCloseProfile}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded text-xs cursor-pointer transition-colors"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add OFW Modal */}
      <AddOfwModal
        isOpen={isAddOfwOpen}
        onClose={() => setIsAddOfwOpen(false)}
        currentUser={currentUser}
        authorizedMunicipalities={authorizedMunicipalities}
        authorizedProvince={authorizedProvince}
        onSuccess={handleAddOfwSuccess}
      />

      {/* DMW Referral Modal */}
      {isReferralOpen && selectedOfwForReferral && (
        <NewReferralModal
          isOpen={isReferralOpen}
          onClose={() => {
            setIsReferralOpen(false);
            setSelectedOfwForReferral(null);
          }}
          onSuccess={handleReferralSuccess}
          prefillData={{
            ofwId: selectedOfwForReferral.ofwId,
            ofwRecordId: selectedOfwForReferral.id,
            ofwName: selectedOfwForReferral.name,
            ofwContact: selectedOfwForReferral.contactNumber,
            ofwEmail: selectedOfwForReferral.email,
            ofwMunicipalityCity: selectedOfwForReferral.municipalityCity,
          }}
        />
      )}

      {/* Agency Endorsement Modal */}
      {isEndorsementOpen && selectedOfwForEndorsement && (
        <AgencyEndorsementModal
          isOpen={isEndorsementOpen}
          onClose={() => {
            setIsEndorsementOpen(false);
            setSelectedOfwForEndorsement(null);
          }}
          currentUser={currentUser}
          selectedOfw={selectedOfwForEndorsement}
          onSuccess={handleEndorsementSuccess}
        />
      )}

      {/* OFW Assistance Intake Modal */}
      {isAssistanceOpen && selectedOfwForAssistance && (
        <LogOfwAssistanceModal
          isOpen={isAssistanceOpen}
          onClose={() => {
            setIsAssistanceOpen(false);
            setSelectedOfwForAssistance(null);
          }}
          currentUser={currentUser}
          prefilledOfw={selectedOfwForAssistance}
          onSuccess={handleAssistanceSuccess}
        />
      )}

      {/* OFW History Modal */}
      {isHistoryOpen && selectedOfwForHistory && (
        <OfwHistoryModal
          isOpen={isHistoryOpen}
          ofwId={selectedOfwForHistory.id}
          ofwName={selectedOfwForHistory.name}
          currentUser={currentUser}
          onClose={() => {
            setIsHistoryOpen(false);
            setSelectedOfwForHistory(null);
          }}
        />
      )}
    </div>
  );
};
