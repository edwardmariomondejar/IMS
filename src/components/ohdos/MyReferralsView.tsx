/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  PlusCircle, 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  ArrowLeft, 
  Eye, 
  Building, 
  User as UserIcon,
  RefreshCw,
  Filter,
  FileText,
  Share2
} from 'lucide-react';
import { Referral, ReferralStatus, User } from '../../types';
import { api } from '../../services/api';
import { AgencyEndorsementModal } from '../common/AgencyEndorsementModal';

interface MyReferralsViewProps {
  currentUser: User;
  onOpenNewReferral: (prefill?: any) => void;
  onSelectReferralDetail: (referral: Referral) => void;
  onNavigateToDashboard?: () => void;
  refreshTrigger?: number;
}

export const getNextActionGuidance = (status: ReferralStatus | string): string => {
  switch (status) {
    case 'Submitted':
      return 'Review referral / Monitor assignment';
    case 'Assigned':
      return 'Review assigned referral';
    case 'Under Review':
      return 'Monitor DMW Personnel response';
    case 'Action Taken':
      return 'Review update and inform OFW';
    case 'For Additional Information':
      return 'Provide the requested information or coordinate with the OFW';
    case 'Resolved':
      return 'Inform OFW / Await feedback';
    default:
      return 'Monitor referral progress';
  }
};

export const MyReferralsView: React.FC<MyReferralsViewProps> = ({
  currentUser,
  onOpenNewReferral,
  onSelectReferralDetail,
  onNavigateToDashboard,
  refreshTrigger = 0,
}) => {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [endorseModalReferral, setEndorseModalReferral] = useState<Referral | null>(null);

  useEffect(() => {
    loadReferrals();
  }, [refreshTrigger]);

  const loadReferrals = async () => {
    setLoading(true);
    try {
      const data = await api.getReferrals();
      setReferrals(data);
    } catch (err) {
      console.error('Failed to load referrals for OHDOS:', err);
    } finally {
      setLoading(false);
    }
  };

  // Counts based on actual database data for logged-in OHDOS
  const total = referrals.length;
  const submittedCount = referrals.filter(r => r.status === 'Submitted').length;
  const assignedCount = referrals.filter(r => r.status === 'Assigned').length;
  const underReviewCount = referrals.filter(r => r.status === 'Under Review').length;
  const actionTakenCount = referrals.filter(r => r.status === 'Action Taken').length;
  const forAdditionalInfoCount = referrals.filter(r => r.status === 'For Additional Information').length;
  const resolvedCount = referrals.filter(r => r.status === 'Resolved').length;

  // Filter and search
  const filteredReferrals = referrals.filter((r) => {
    const matchesSearch = 
      r.referenceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.ofwName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.concernCategory.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.concern.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.assignedDivision.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' ? true : r.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: ReferralStatus | string) => {
    switch (status) {
      case 'Resolved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded">
            <CheckCircle2 className="w-3 h-3" />
            <span>Resolved</span>
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold rounded">
            <Clock className="w-3 h-3" />
            <span>Under Review</span>
          </span>
        );
      case 'Action Taken':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold rounded">
            <CheckCircle2 className="w-3 h-3" />
            <span>Action Taken</span>
          </span>
        );
      case 'For Additional Information':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold rounded">
            <AlertCircle className="w-3 h-3 text-amber-700" />
            <span>For Additional Information</span>
          </span>
        );
      case 'Assigned':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-bold rounded">
            <UserIcon className="w-3 h-3" />
            <span>Assigned</span>
          </span>
        );
      case 'Submitted':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold rounded">
            <span>{status}</span>
          </span>
        );
    }
  };

  const getNextActionStyle = (status: ReferralStatus | string) => {
    switch (status) {
      case 'For Additional Information':
        return 'text-amber-950 bg-amber-50/80 border-amber-200 font-semibold';
      case 'Action Taken':
        return 'text-indigo-950 bg-indigo-50/60 border-indigo-200';
      case 'Under Review':
        return 'text-blue-950 bg-blue-50/60 border-blue-200';
      case 'Resolved':
        return 'text-emerald-950 bg-emerald-50/60 border-emerald-200';
      case 'Assigned':
        return 'text-cyan-950 bg-cyan-50/60 border-cyan-200';
      default:
        return 'text-slate-800 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            {onNavigateToDashboard && (
              <button
                onClick={onNavigateToDashboard}
                className="text-slate-500 hover:text-blue-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                title="Back to Dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Dashboard</span>
              </button>
            )}
            {onNavigateToDashboard && <span className="text-slate-300">/</span>}
            <h2 className="text-2xl font-bold text-slate-900">My Referrals</h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Officer for Handling & Directing OFW Services • Desk Officer: <strong>{currentUser.fullName}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadReferrals}
            disabled={loading}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2.5 rounded-md shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            title="Refresh database records"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => onOpenNewReferral()}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-md shadow-xs transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Referral</span>
          </button>
        </div>
      </div>

      {/* Requirement 11: Prioritize Referrals Requiring Action (For Additional Information) */}
      {forAdditionalInfoCount > 0 && (
        <div className="mb-6 bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-amber-900">
                Action Required: {forAdditionalInfoCount} {forAdditionalInfoCount === 1 ? 'referral requires' : 'referrals require'} additional information
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                DMW focal officers have requested supplemental documentation or clarifications. Please coordinate with the OFW and submit the required details.
              </p>
            </div>
          </div>
          <button
            onClick={() => setStatusFilter('For Additional Information')}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-2 rounded shadow-xs shrink-0 cursor-pointer transition-colors"
          >
            Filter Pending Info ({forAdditionalInfoCount})
          </button>
        </div>
      )}

      {/* Search and Filters Card (Requirement 10) */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs mb-6 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Ref No., OFW name, concern, or division..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-700 focus:outline-none"
            />
          </div>

          <div className="text-xs text-slate-500 self-center sm:self-auto font-medium">
            Showing {filteredReferrals.length} of {total} referrals
          </div>
        </div>

        {/* Filter status buttons */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500 font-semibold mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            Status:
          </span>
          {[
            { id: 'ALL', label: 'All', count: total },
            { id: 'Submitted', label: 'Submitted', count: submittedCount },
            { id: 'Assigned', label: 'Assigned', count: assignedCount },
            { id: 'Under Review', label: 'Under Review', count: underReviewCount },
            { id: 'Action Taken', label: 'Action Taken', count: actionTakenCount },
            { id: 'For Additional Information', label: 'For Additional Information', count: forAdditionalInfoCount, highlight: forAdditionalInfoCount > 0 },
            { id: 'Resolved', label: 'Resolved', count: resolvedCount },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setStatusFilter(item.id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer border ${
                statusFilter === item.id
                  ? 'bg-blue-900 text-white border-blue-950 shadow-xs'
                  : item.highlight
                  ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {item.label} <span className="opacity-80 ml-0.5">({item.count})</span>
            </button>
          ))}
          {statusFilter !== 'ALL' && (
            <button
              onClick={() => setStatusFilter('ALL')}
              className="text-xs text-blue-800 hover:underline ml-2 font-medium cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Detailed Working Table (Requirements 6, 7, 8, 9) */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Reference No.</th>
                <th className="py-3 px-4">OFW</th>
                <th className="py-3 px-4">Concern</th>
                <th className="py-3 px-4 whitespace-nowrap">Division</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Date Updated</th>
                <th className="py-3 px-4 min-w-[200px]">Next Action</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-800 mb-2"></div>
                    <p className="text-xs">Loading authorized referrals from database...</p>
                  </td>
                </tr>
              ) : filteredReferrals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <FileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-700">No referrals found</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {searchTerm || statusFilter !== 'ALL'
                        ? 'Try adjusting your search criteria or status filter to find the referral record.'
                        : 'You currently have no registered referrals. Click "New Referral" to submit your first case.'}
                    </p>
                    {(searchTerm || statusFilter !== 'ALL') && (
                      <button
                        onClick={() => {
                          setSearchTerm('');
                          setStatusFilter('ALL');
                        }}
                        className="mt-3 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-3 py-1.5 rounded cursor-pointer transition-colors"
                      >
                        Clear Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredReferrals.map((r) => {
                  const nextActionText = getNextActionGuidance(r.status);
                  const isPendingInfo = r.status === 'For Additional Information';

                  return (
                    <tr 
                      key={r.id} 
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isPendingInfo ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      {/* 1. Reference No. */}
                      <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                        <button
                          onClick={() => onSelectReferralDetail(r)}
                          className="hover:underline cursor-pointer text-left"
                          title="Click to view referral details"
                        >
                          {r.referenceNumber}
                        </button>
                      </td>

                      {/* 2. OFW */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{r.ofwName}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.ofwMunicipalityCity || r.ofwContact}
                        </div>
                      </td>

                      {/* 3. Concern */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-800">{r.concernCategory}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1" title={r.concern}>
                          {r.concern}
                        </div>
                      </td>

                      {/* 4. Division */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-medium text-slate-700 flex items-center gap-1">
                          <Building className="w-3 h-3 text-blue-700 shrink-0" />
                          {r.assignedDivision}
                        </span>
                      </td>

                      {/* 5. Status (Requirement 7) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {getStatusBadge(r.status)}
                      </td>

                      {/* 6. Date Updated */}
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(r.dateUpdated || r.dateSubmitted).toLocaleDateString()}
                      </td>

                      {/* 7. Next Action (Requirement 8) */}
                      <td className="py-3 px-4">
                        <div className={`p-1.5 rounded border text-[11px] leading-tight ${getNextActionStyle(r.status)}`}>
                          {nextActionText}
                        </div>
                      </td>

                      {/* 8. Action (Requirement 9) */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onSelectReferralDetail(r)}
                            className={`text-xs font-semibold px-2.5 py-1.5 rounded border shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1 ${
                              isPendingInfo
                                ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700'
                                : 'bg-blue-800 hover:bg-blue-700 text-white border-blue-900'
                            }`}
                            title="View full referral details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isPendingInfo ? 'Provide Info' : 'View'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Agency Endorsement Modal */}
      {endorseModalReferral && (
        <AgencyEndorsementModal
          isOpen={true}
          currentUser={currentUser}
          parentRecord={endorseModalReferral}
          parentType="Referral"
          onClose={() => setEndorseModalReferral(null)}
          onSuccess={() => {
            setEndorseModalReferral(null);
            loadReferrals();
          }}
        />
      )}
    </div>
  );
};
