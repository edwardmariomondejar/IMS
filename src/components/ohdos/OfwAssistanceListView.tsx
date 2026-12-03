/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  Search,
  Filter,
  RefreshCw,
  FileText,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Building2,
  Layers,
  ArrowRight,
  Eye,
  Calendar,
  Clock,
  Download,
  Share2
} from 'lucide-react';
import { api } from '../../services/api';
import { OfwAssistanceRecord, User, AgencyEndorsement, Referral } from '../../types';

interface OfwAssistanceListViewProps {
  currentUser: User;
  onOpenLogAssistance: () => void;
  onSelectAssistanceDetail: (record: OfwAssistanceRecord) => void;
  onOpenEndorsementLetter?: (endorsement: AgencyEndorsement) => void;
  onSelectReferralDetail?: (referral: Referral) => void;
  refreshTrigger?: number;
}

export const OfwAssistanceListView: React.FC<OfwAssistanceListViewProps> = ({
  currentUser,
  onOpenLogAssistance,
  onSelectAssistanceDetail,
  onOpenEndorsementLetter,
  onSelectReferralDetail,
  refreshTrigger = 0
}) => {
  const [records, setRecords] = useState<OfwAssistanceRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedActionFilter, setSelectedActionFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [todayOnly, setTodayOnly] = useState<boolean>(false);

  useEffect(() => {
    loadAssistanceList();
  }, [refreshTrigger, selectedActionFilter, selectedStatusFilter, todayOnly]);

  const loadAssistanceList = async () => {
    setLoading(true);
    try {
      const data = await api.getOfwAssistance({
        actionType: selectedActionFilter !== 'ALL' ? selectedActionFilter : undefined,
        status: selectedStatusFilter !== 'ALL' ? selectedStatusFilter : undefined,
        today: todayOnly ? true : undefined
      });
      setRecords(data);
    } catch (err) {
      console.error('Failed to load OFW assistance records:', err);
    } finally {
      setLoading(false);
    }
  };

  // Local search filter
  const filteredRecords = records.filter((r) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      r.referenceNumber.toLowerCase().includes(q) ||
      r.ofwName.toLowerCase().includes(q) ||
      r.ofwId.toLowerCase().includes(q) ||
      (r.ofwContact && r.ofwContact.includes(q)) ||
      r.concern.toLowerCase().includes(q) ||
      r.concernCategory.toLowerCase().includes(q) ||
      r.assistanceProvided.toLowerCase().includes(q) ||
      (r.referralReferenceNumber && r.referralReferenceNumber.toLowerCase().includes(q)) ||
      (r.endorsementNumber && r.endorsementNumber.toLowerCase().includes(q)) ||
      (r.agencyName && r.agencyName.toLowerCase().includes(q)) ||
      (r.programName && r.programName.toLowerCase().includes(q))
    );
  });

  const totalAssisted = records.length;
  const assistedOnlyCount = records.filter((r) => r.actionType === 'assisted_only').length;
  const dmwReferralCount = records.filter(
    (r) => r.actionType === 'dmw_referral' || r.actionType === 'dmw_referral_and_agency_endorsement'
  ).length;
  const agencyEndorsementCount = records.filter(
    (r) => r.actionType === 'agency_endorsement' || r.actionType === 'dmw_referral_and_agency_endorsement'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
              OHDOS Intake Queue
            </span>
            <span className="text-xs text-slate-500">•</span>
            <span className="text-xs text-slate-600 font-semibold">{currentUser.ohdoName || 'Koronadal City OHDO'}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">OFW Assistance Working List</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Central registry of all OFW desk interactions, information guidance, DMW program referrals, and partner agency endorsements.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={loadAssistanceList}
            disabled={loading}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2.5 rounded-lg shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            title="Refresh List"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={onOpenLogAssistance}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log OFW Assistance</span>
          </button>
        </div>
      </div>

      {/* 2. Workload Statistics Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => {
            setSelectedActionFilter('ALL');
            setTodayOnly(false);
          }}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            selectedActionFilter === 'ALL' && !todayOnly
              ? 'bg-blue-900 text-white border-blue-900 shadow-xs'
              : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className={`text-[11px] font-medium ${selectedActionFilter === 'ALL' && !todayOnly ? 'text-blue-200' : 'text-slate-500'}`}>
            Total OFWs Assisted
          </div>
          <div className="text-2xl font-bold mt-0.5">{totalAssisted}</div>
          <div className={`text-[10px] mt-1 ${selectedActionFilter === 'ALL' && !todayOnly ? 'text-blue-200' : 'text-slate-400'}`}>
            All recorded interactions
          </div>
        </div>

        <div
          onClick={() => {
            setSelectedActionFilter('assisted_only');
            setTodayOnly(false);
          }}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            selectedActionFilter === 'assisted_only'
              ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
              : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className={`text-[11px] font-medium ${selectedActionFilter === 'assisted_only' ? 'text-emerald-200' : 'text-emerald-700'}`}>
            Assisted Only
          </div>
          <div className="text-2xl font-bold mt-0.5">{assistedOnlyCount}</div>
          <div className={`text-[10px] mt-1 ${selectedActionFilter === 'assisted_only' ? 'text-emerald-200' : 'text-slate-400'}`}>
            No formal referral created
          </div>
        </div>

        <div
          onClick={() => {
            setSelectedActionFilter('dmw_referral');
            setTodayOnly(false);
          }}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            selectedActionFilter === 'dmw_referral'
              ? 'bg-blue-800 text-white border-blue-800 shadow-xs'
              : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className={`text-[11px] font-medium ${selectedActionFilter === 'dmw_referral' ? 'text-blue-200' : 'text-blue-700'}`}>
            DMW Program Referrals
          </div>
          <div className="text-2xl font-bold mt-0.5">{dmwReferralCount}</div>
          <div className={`text-[10px] mt-1 ${selectedActionFilter === 'dmw_referral' ? 'text-blue-200' : 'text-slate-400'}`}>
            Routed to Program Focals
          </div>
        </div>

        <div
          onClick={() => {
            setSelectedActionFilter('agency_endorsement');
            setTodayOnly(false);
          }}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            selectedActionFilter === 'agency_endorsement'
              ? 'bg-amber-600 text-slate-950 border-amber-600 shadow-xs'
              : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className={`text-[11px] font-medium ${selectedActionFilter === 'agency_endorsement' ? 'text-amber-950 font-bold' : 'text-amber-800'}`}>
            Agency Endorsements
          </div>
          <div className="text-2xl font-bold mt-0.5">{agencyEndorsementCount}</div>
          <div className={`text-[10px] mt-1 ${selectedActionFilter === 'agency_endorsement' ? 'text-amber-950' : 'text-slate-400'}`}>
            External partner offices
          </div>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Reference Number (OHD-2026-XXXX), OFW Name, ID, Category, Concern, or Partner Agency..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-blue-800 outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedActionFilter}
              onChange={(e) => setSelectedActionFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="ALL">All Action Types</option>
              <option value="assisted_only">Assisted Only</option>
              <option value="dmw_referral">DMW Referral</option>
              <option value="agency_endorsement">Agency Endorsement</option>
              <option value="dmw_referral_and_agency_endorsement">Both Referral & Endorsement</option>
            </select>

            <button
              onClick={() => setTodayOnly(!todayOnly)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                todayOnly
                  ? 'bg-blue-900 text-white border-blue-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Today's Logs
            </button>
          </div>
        </div>
      </div>

      {/* 4. Table of OFW Assistance Records (Section 13) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10.5px]">
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">OFW Beneficiary</th>
                <th className="py-3 px-4">Date / Time</th>
                <th className="py-3 px-4">Concern & Assistance</th>
                <th className="py-3 px-4">Action Taken</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 italic">
                    Loading assistance records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 italic">
                    No OFW assistance records found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Reference */}
                    <td className="py-3.5 px-4 align-top">
                      <span className="font-mono font-bold text-blue-950 text-xs block">
                        {r.referenceNumber}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {r.ohdoName ? r.ohdoName.split(' ')[0] : 'OHDO'} Desk
                      </span>
                    </td>

                    {/* OFW */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-bold text-slate-900 text-xs">{r.ofwName}</div>
                      <div className="font-mono text-[10.5px] text-slate-500">{r.ofwId}</div>
                      <div className="text-[10.5px] text-slate-500">{r.ofwContact}</div>
                    </td>

                    {/* Date / Time */}
                    <td className="py-3.5 px-4 align-top whitespace-nowrap text-slate-600">
                      <div className="font-medium text-slate-900">
                        {new Date(r.dateTime).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="text-[10.5px] text-slate-400">
                        {new Date(r.dateTime).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </td>

                    {/* Concern & Assistance */}
                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <div className="font-semibold text-blue-950 text-[11px] mb-0.5">
                        {r.concernCategory}
                      </div>
                      <p className="text-slate-800 line-clamp-2 leading-relaxed">
                        {r.concern}
                      </p>
                      <p className="text-slate-500 text-[10.5px] mt-1 line-clamp-1 italic">
                        ↳ {r.assistanceProvided}
                      </p>
                    </td>

                    {/* Action Taken & Linked Badges */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="space-y-1">
                        <span
                          className={`inline-block font-bold text-[10px] px-2 py-0.5 rounded border uppercase tracking-wider ${
                            r.actionType === 'assisted_only'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : r.actionType === 'dmw_referral'
                              ? 'bg-blue-50 text-blue-900 border-blue-300'
                              : r.actionType === 'agency_endorsement'
                              ? 'bg-amber-50 text-amber-900 border-amber-300'
                              : 'bg-purple-50 text-purple-900 border-purple-300'
                          }`}
                        >
                          {r.actionType === 'assisted_only' && 'Assisted Only'}
                          {r.actionType === 'dmw_referral' && 'DMW Referral'}
                          {r.actionType === 'agency_endorsement' && 'Agency Endorsement'}
                          {r.actionType === 'dmw_referral_and_agency_endorsement' && 'Referral + Endorsement'}
                        </span>

                        {/* Linked Referral Badge */}
                        {r.referralReferenceNumber && (
                          <div className="text-[10.5px] text-blue-900 font-medium">
                            Referral: <span className="font-mono font-bold">{r.referralReferenceNumber}</span>
                          </div>
                        )}

                        {/* Linked Endorsement Badge */}
                        {r.endorsementNumber && (
                          <div className="text-[10.5px] text-amber-900 font-medium">
                            Endorsement: <span className="font-mono font-bold">{r.endorsementNumber}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 align-top">
                      <span
                        className={`inline-flex items-center gap-1 font-bold text-[11px] px-2 py-0.5 rounded ${
                          r.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {r.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                        <span>{r.status}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <button
                        onClick={() => onSelectAssistanceDetail(r)}
                        className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3 py-1.5 rounded transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
