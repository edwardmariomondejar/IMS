/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Share2,
  Search,
  Filter,
  RefreshCw,
  Building2,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  UserCheck,
  MapPin,
  Layers,
  Users,
  MessageSquare,
  Plus
} from 'lucide-react';
import { api } from '../../services/api';
import { AgencyEndorsement, User, Agency } from '../../types';
import { AgencyEndorsementDetailModal } from './AgencyEndorsementDetailModal';
import { EndorsementLetterModal } from './EndorsementLetterModal';
import { AgencyEndorsementModal } from './AgencyEndorsementModal';

interface AgencyEndorsementsListViewProps {
  currentUser: User;
  onNavigateBack?: () => void;
  refreshTrigger?: number;
}

export const AgencyEndorsementsListView: React.FC<AgencyEndorsementsListViewProps> = ({
  currentUser,
  onNavigateBack,
  refreshTrigger = 0
}) => {
  const [endorsements, setEndorsements] = useState<AgencyEndorsement[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [agencyFilter, setAgencyFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Selected for detail modal and letter modal
  const [selectedEndorsement, setSelectedEndorsement] = useState<AgencyEndorsement | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<'details' | 'update' | 'history' | 'letters'>('details');
  const [selectedEndorsementForLetter, setSelectedEndorsementForLetter] = useState<AgencyEndorsement | null>(null);
  const [isNewEndorsementModalOpen, setIsNewEndorsementModalOpen] = useState(false);

  const canCreateEndorsement = ['OHDOS', 'DMW Personnel', 'Administrator', 'PACD'].includes(currentUser.role);

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [endList, agList] = await Promise.all([
        api.getEndorsements(),
        api.getAgencies().catch(() => [] as Agency[])
      ]);
      setEndorsements(endList);
      setAgencies(agList);
    } catch (err) {
      console.error('Failed to load endorsements list:', err);
    } finally {
      setLoading(false);
    }
  };

  // Metrics
  const total = endorsements.length;
  const pendingCount = endorsements.filter((e) => e.status === 'Endorsed').length;
  const inProcessCount = endorsements.filter(
    (e) => e.status === 'Acknowledged' || e.status === 'Under Agency Processing'
  ).length;
  const completedCount = endorsements.filter(
    (e) => e.status === 'Action Taken' || e.status === 'Completed' || e.status === 'Closed'
  ).length;
  const declinedCount = endorsements.filter(
    (e) => e.status === 'Declined' || e.status === 'Withdrawn'
  ).length;

  // Filtered endorsements
  const filteredEndorsements = endorsements.filter((e) => {
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      e.endorsementNumber.toLowerCase().includes(q) ||
      e.parentReferenceNumber.toLowerCase().includes(q) ||
      e.ofwName.toLowerCase().includes(q) ||
      e.agencyName.toLowerCase().includes(q) ||
      (e.agencyAcronym && e.agencyAcronym.toLowerCase().includes(q)) ||
      e.reasonForEndorsement.toLowerCase().includes(q) ||
      e.serviceRequested.toLowerCase().includes(q) ||
      (e.agencyResponse && e.agencyResponse.toLowerCase().includes(q)) ||
      (e.ofwMunicipalityCity && e.ofwMunicipalityCity.toLowerCase().includes(q));

    const matchesAgency = agencyFilter === 'ALL' || e.agencyId === agencyFilter;
    const matchesStatus = statusFilter === 'ALL' || e.status === statusFilter;
    const matchesType = typeFilter === 'ALL' || e.parentRecordType === typeFilter;

    return matchesSearch && matchesAgency && matchesStatus && matchesType;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Completed':
      case 'Action Taken':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>{status}</span>
          </span>
        );
      case 'Under Agency Processing':
      case 'Acknowledged':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold rounded">
            <Clock className="w-3 h-3 text-blue-600" />
            <span>{status}</span>
          </span>
        );
      case 'Declined':
      case 'Withdrawn':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-800 border border-red-200 text-xs font-bold rounded">
            <AlertCircle className="w-3 h-3 text-red-600" />
            <span>{status}</span>
          </span>
        );
      case 'Closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold rounded">
            <span>Closed</span>
          </span>
        );
      case 'Endorsed':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold rounded">
            <Clock className="w-3 h-3 text-amber-700" />
            <span>Endorsed</span>
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Title & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Share2 className="w-6 h-6 text-blue-900" />
            <h2 className="text-2xl font-bold text-slate-900">Inter-Agency Endorsement Tracking</h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Official record of OFWs endorsed by DMW Region XII and OHDOs to partner government agencies and external organizations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canCreateEndorsement && (
            <button
              onClick={() => setIsNewEndorsementModalOpen(true)}
              className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3.5 py-2 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Endorsement</span>
            </button>
          )}

          <button
            onClick={loadData}
            className="bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs px-3.5 py-2 rounded border border-slate-300 flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Total Endorsements
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{total}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Across all partner agencies</div>
        </div>

        <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs font-medium text-amber-800 uppercase tracking-wider">
            Pending Agency Action
          </div>
          <div className="text-2xl font-bold text-amber-950 mt-1">{pendingCount}</div>
          <div className="text-[11px] text-amber-700 mt-0.5">Newly endorsed cases</div>
        </div>

        <div className="bg-blue-50/60 border border-blue-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs font-medium text-blue-800 uppercase tracking-wider">
            Under Agency Processing
          </div>
          <div className="text-2xl font-bold text-blue-950 mt-1">{inProcessCount}</div>
          <div className="text-[11px] text-blue-700 mt-0.5">Acknowledged & evaluating</div>
        </div>

        <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs font-medium text-emerald-800 uppercase tracking-wider">
            Action Taken / Completed
          </div>
          <div className="text-2xl font-bold text-emerald-950 mt-1">{completedCount}</div>
          <div className="text-[11px] text-emerald-700 mt-0.5">Services rendered & resolved</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by OFW name, Endorsement Ref #, Parent Ref #, Agency, or Reason..."
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded text-xs focus:ring-2 focus:ring-blue-700 bg-slate-50 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Agency Dropdown */}
            <select
              value={agencyFilter}
              onChange={(e) => setAgencyFilter(e.target.value)}
              className="border border-slate-300 rounded px-2.5 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-700 w-full md:w-44"
            >
              <option value="ALL">All Agencies</option>
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.acronym} - {a.agencyName.length > 20 ? `${a.agencyName.substring(0, 20)}...` : a.agencyName}
                </option>
              ))}
            </select>

            {/* Status Dropdown */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded px-2.5 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-700 shrink-0"
            >
              <option value="ALL">All Statuses</option>
              <option value="Endorsed">Endorsed</option>
              <option value="Acknowledged">Acknowledged</option>
              <option value="Under Agency Processing">Under Agency Processing</option>
              <option value="Action Taken">Action Taken</option>
              <option value="Completed">Completed</option>
              <option value="Declined">Declined</option>
              <option value="Closed">Closed</option>
            </select>

            {/* Parent Type */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-slate-300 rounded px-2.5 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-700 shrink-0"
            >
              <option value="ALL">All Types</option>
              <option value="Referral">Referrals</option>
              <option value="Walk-in">Walk-ins</option>
            </select>

            {(searchTerm || agencyFilter !== 'ALL' || statusFilter !== 'ALL' || typeFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setAgencyFilter('ALL');
                  setStatusFilter('ALL');
                  setTypeFilter('ALL');
                }}
                className="text-xs text-blue-800 hover:underline font-medium cursor-pointer ml-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Endorsements Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Endorsement Ref</th>
                <th className="py-3 px-4 whitespace-nowrap">Parent Record</th>
                <th className="py-3 px-4">OFW / Beneficiary</th>
                <th className="py-3 px-4">Target Agency</th>
                <th className="py-3 px-4">Reason & Service</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Date / Endorsed By</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-800 mb-2"></div>
                    <p className="text-xs">Loading agency endorsements from database...</p>
                  </td>
                </tr>
              ) : filteredEndorsements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <Share2 className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-700">No endorsement records found</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {searchTerm || agencyFilter !== 'ALL' || statusFilter !== 'ALL' || typeFilter !== 'ALL'
                        ? 'Try adjusting your search criteria or filters.'
                        : 'No agency endorsements have been created yet. OHDOS and DMW personnel can endorse cases from Referral or Walk-in records.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEndorsements.map((end) => (
                  <tr key={end.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Endorsement Number */}
                    <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                      <button
                        onClick={() => setSelectedEndorsement(end)}
                        className="hover:underline cursor-pointer text-left"
                        title="Click to view endorsement tracking details"
                      >
                        {end.endorsementNumber}
                      </button>
                    </td>

                    {/* Parent Record */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-800">
                        {end.parentReferenceNumber}
                      </div>
                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                        end.parentRecordType === 'Walk-in'
                          ? 'bg-teal-50 text-teal-800 border border-teal-200'
                          : 'bg-blue-50 text-blue-800 border border-blue-200'
                      }`}>
                        {end.parentRecordType}
                      </span>
                    </td>

                    {/* OFW Profile */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{end.ofwName}</div>
                      <div className="text-[11px] text-slate-500">
                        {end.ofwMunicipalityCity || end.ofwContact}
                      </div>
                    </td>

                    {/* Target Agency */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-blue-900 shrink-0" />
                        <span>{end.agencyAcronym}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 line-clamp-1" title={end.agencyName}>
                        {end.agencyName}
                      </div>
                    </td>

                    {/* Reason & Service */}
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium text-slate-800 line-clamp-1" title={end.reasonForEndorsement}>
                        {end.reasonForEndorsement}
                      </div>
                      <div className="text-[11px] text-slate-500 line-clamp-1" title={end.serviceRequested}>
                        {end.serviceRequested}
                      </div>
                      {end.agencyResponse && (
                        <div className="text-[10px] text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-1 line-clamp-1" title={end.agencyResponse}>
                          💬 {end.agencyResponse}
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getStatusBadge(end.status)}
                    </td>

                    {/* Date / Endorsed By */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-500">
                      <div>{new Date(end.endorsementDate || end.dateCreated).toLocaleDateString()}</div>
                      <div className="text-[10px] text-slate-400">
                        By {end.endorsedByName} ({end.endorsedByUserRole})
                      </div>
                    </td>

                    {/* Action (Requirement 1 & 2: Actions [ View ], [ Generate Endorsement Letter ], [ Update Status ]) */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setDetailInitialTab('details');
                            setSelectedEndorsement(end);
                          }}
                          className="text-xs font-semibold px-2.5 py-1.5 rounded bg-white hover:bg-slate-100 text-blue-900 border border-slate-300 shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="View endorsement details"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-700" />
                          <span>View</span>
                        </button>

                        <button
                          onClick={() => setSelectedEndorsementForLetter(end)}
                          className="text-xs font-semibold px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1 font-bold"
                          title="Generate printable official DMW Region XII Endorsement Letter"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Generate Endorsement Letter</span>
                        </button>

                        <button
                          onClick={() => {
                            setDetailInitialTab('update');
                            setSelectedEndorsement(end);
                          }}
                          className="text-xs font-semibold px-2.5 py-1.5 rounded bg-blue-900 hover:bg-blue-800 text-white border border-blue-950 shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="Update agency response and status"
                        >
                          <span>Update Status</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Endorsement Detail Modal */}
      <AgencyEndorsementDetailModal
        endorsement={selectedEndorsement}
        currentUser={currentUser}
        initialTab={detailInitialTab}
        onClose={() => setSelectedEndorsement(null)}
        onUpdated={(updated) => {
          setSelectedEndorsement(updated);
          loadData();
        }}
      />

      {/* Standalone Endorsement Letter Modal (direct from table action) */}
      {selectedEndorsementForLetter && (
        <EndorsementLetterModal
          isOpen={!!selectedEndorsementForLetter}
          endorsement={selectedEndorsementForLetter}
          currentUser={currentUser}
          onClose={() => setSelectedEndorsementForLetter(null)}
          onLetterGenerated={(updated) => {
            loadData();
          }}
        />
      )}

      {/* Create New Endorsement Modal */}
      <AgencyEndorsementModal
        isOpen={isNewEndorsementModalOpen}
        onClose={() => setIsNewEndorsementModalOpen(false)}
        currentUser={currentUser}
        onSuccess={() => {
          loadData();
        }}
      />
    </div>
  );
};
