/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  UserCheck, 
  ArrowRight, 
  RefreshCw, 
  Mail,
  Layers,
  Inbox,
  Users,
  Compass,
  HelpCircle,
  FolderOpen,
  PhoneCall,
  ShieldCheck,
  ShieldAlert,
  Calendar
} from 'lucide-react';
import { api } from '../../services/api';
import { Referral, User, WalkInRecord, DMWProgram, ProgramPendingClient } from '../../types';

interface DmwPersonnelDashboardProps {
  currentUser: User;
  onViewEmails?: () => void;
  onNavigateToAssignedReferrals: () => void;
  onNavigateToProgramPendingList?: (programAcronym: 'BPBH' | 'AKSYON' | 'LDAP') => void;
  onNavigateToActivities?: () => void;
  onNavigateToRegisteredOfws?: () => void;
  refreshTrigger?: number;
}

export const DmwPersonnelDashboard: React.FC<DmwPersonnelDashboardProps> = ({
  currentUser,
  onViewEmails,
  onNavigateToAssignedReferrals,
  onNavigateToProgramPendingList,
  onNavigateToActivities,
  onNavigateToRegisteredOfws,
  refreshTrigger = 0,
}) => {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [walkIns, setWalkIns] = useState<WalkInRecord[]>([]);
  const [focalPrograms, setFocalPrograms] = useState<DMWProgram[]>([]);
  const [pendingClients, setPendingClients] = useState<ProgramPendingClient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [refData, walkData, progs, pendingData] = await Promise.all([
        api.getReferrals(),
        api.getWalkIns().catch(() => [] as WalkInRecord[]),
        api.getMyFocalPrograms().catch(() => [] as DMWProgram[]),
        api.getPendingClients().catch(() => [] as ProgramPendingClient[])
      ]);
      setReferrals(refData);
      setWalkIns(walkData);
      setFocalPrograms(progs);
      setPendingClients(pendingData);
    } catch (e) {
      console.error('Failed to load DMW personnel workload data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Program Focal Workload Breakdown
  const totalReferrals = referrals.filter(r => r.recordType === 'Referral' || !r.recordType).length;
  const totalWalkIns = walkIns.length;
  const totalCombined = totalReferrals + totalWalkIns;

  // Status breakdown based on all program records
  const newAssignedCount = referrals.filter(r => r.status === 'Submitted' || r.status === 'Assigned').length + walkIns.filter(w => w.status === 'Waiting').length;
  const underReviewCount = referrals.filter(r => r.status === 'Under Review').length + walkIns.filter(w => w.status === 'Under Review' || w.status === 'Referred').length;
  const actionTakenCount = referrals.filter(r => r.status === 'Action Taken').length + walkIns.filter(w => w.status === 'Action Taken').length;
  const forAddtlInfoCount = referrals.filter(r => r.status === 'For Additional Information').length;
  const resolvedCount = referrals.filter(r => r.status === 'Resolved').length + walkIns.filter(w => w.status === 'Completed').length;
  const unresolvedCount = totalCombined - resolvedCount;

  // Status breakdown items
  const statusItems = [
    {
      name: 'New / Assigned / Waiting',
      count: newAssignedCount,
      color: 'bg-cyan-500',
      textColor: 'text-cyan-700',
      badgeBg: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      description: 'Newly submitted referrals or walk-ins awaiting assessment',
    },
    {
      name: 'Under Review / Referred',
      count: underReviewCount,
      color: 'bg-blue-600',
      textColor: 'text-blue-700',
      badgeBg: 'bg-blue-50 text-blue-800 border-blue-200',
      description: 'Active case evaluations and technical assessments underway',
    },
    {
      name: 'Action Taken',
      count: actionTakenCount,
      color: 'bg-indigo-600',
      textColor: 'text-indigo-700',
      badgeBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      description: 'Endorsements, partner coordination, or program packages processed',
    },
    {
      name: 'For Additional Information',
      count: forAddtlInfoCount,
      color: 'bg-amber-500',
      textColor: 'text-amber-800',
      badgeBg: 'bg-amber-50 text-amber-900 border-amber-300',
      description: 'Awaiting requested documents or details from OFW / OHDOS',
    },
    {
      name: 'Resolved / Completed',
      count: resolvedCount,
      color: 'bg-emerald-600',
      textColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      description: 'Completed referrals with feedback notifications triggered',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">DMW Personnel Dashboard</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
            <span>Focal Officer: <strong>{currentUser.fullName}</strong></span>
            <span>•</span>
            <span>Division: <strong>{currentUser.division || 'All Authorized'}</strong></span>
          </div>

          {/* Configured Program Focal Badges */}
          {focalPrograms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Compass className="w-3 h-3 text-blue-600" />
                Active Program Focal:
              </span>
              {focalPrograms.map((p) => (
                <span 
                  key={p.id}
                  className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200 shadow-2xs"
                  title={p.name}
                >
                  {p.acronym || p.name}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadData}
            disabled={loading}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2.5 rounded-md shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            title="Refresh statistics from database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {onViewEmails && (
            <button
              onClick={onViewEmails}
              className="text-xs bg-white hover:bg-slate-50 text-blue-800 border border-blue-200 px-3 py-2.5 rounded-md font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 text-blue-700" />
              <span>Feedback Emails</span>
            </button>
          )}

          {/* Dedicated Navigation to Assigned Referrals and Walk-Ins */}
          <button
            onClick={onNavigateToAssignedReferrals}
            className="text-xs bg-blue-900 hover:bg-blue-800 text-white px-4 py-2.5 rounded-md font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Assigned Referrals and Walk-Ins</span>
          </button>

          {onNavigateToActivities && (
            <button
              onClick={onNavigateToActivities}
              className="text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3.5 py-2.5 rounded-md flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendar of Activities</span>
            </button>
          )}

          {onNavigateToRegisteredOfws && (
            <button
              onClick={onNavigateToRegisteredOfws}
              className="text-xs bg-white hover:bg-slate-50 text-blue-900 border border-blue-200 font-bold px-3.5 py-2.5 rounded-md flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-blue-700" />
              <span>Registered OFWs</span>
            </button>
          )}
        </div>
      </div>

      {/* Program-Level Workload Category Cards (Referral, Walk-in) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">All Program Records</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">{loading ? '...' : totalCombined}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Consolidated workload</div>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-indigo-700 uppercase tracking-wider">Referrals</div>
            <div className="text-2xl font-extrabold text-indigo-900 mt-1 font-mono">{loading ? '...' : totalReferrals}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Official endorsed cases</div>
          </div>
          <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
            <FolderOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Walk-in Clients</div>
            <div className="text-2xl font-extrabold text-emerald-900 mt-1 font-mono">{loading ? '...' : totalWalkIns}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">PACD registered queue</div>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Status Breakdown Visualization */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Program Workload by Status</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live status tracking for referrals and walk-in clients across your authorized programs
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1 rounded">
            Total Records: {totalCombined} ({unresolvedCount} active)
          </div>
        </div>

        {/* Combined distribution bar */}
        {totalCombined > 0 && (
          <div className="mb-6">
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
              {statusItems.map((item, idx) => {
                const percentage = totalCombined > 0 ? (item.count / totalCombined) * 100 : 0;
                if (item.count === 0) return null;
                return (
                  <div
                    key={idx}
                    style={{ width: `${percentage}%` }}
                    className={`${item.color} transition-all duration-300`}
                    title={`${item.name}: ${item.count} (${percentage.toFixed(1)}%)`}
                  />
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 px-0.5">
              <span>Program Workload Distribution</span>
              <span>100% of authorized cases</span>
            </div>
          </div>
        )}

        {/* Individual Status Breakdown Meters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {statusItems.map((item, idx) => {
            const percentage = totalCombined > 0 ? Math.round((item.count / totalCombined) * 100) : 0;
            return (
              <div 
                key={idx} 
                className="p-3.5 bg-slate-50/70 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${item.color}`}></span>
                    <span className="text-xs font-bold text-slate-800">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono">
                    <span className="text-sm font-bold text-slate-900">{item.count}</span>
                    <span className="text-xs text-slate-400">({percentage}%)</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden mb-1.5">
                  <div
                    className={`h-full ${item.color} rounded-full transition-all duration-300`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="text-[11px] text-slate-500">
                  {item.description}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Program-Specific Pending / For Call Lists Section (BPBH, AKSYON, LDAP) */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-blue-900" />
              <h3 className="text-base font-bold text-slate-900">Program-Specific Pending / For Call Lists</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Dedicated FIFO queues for OFWs assessed and qualified through IMS, waiting for funding, slots, or program availability
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider bg-slate-100 px-2.5 py-1 rounded">
            Focal Access Enforced
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. BPBH Card */}
          {(() => {
            const bpbhClients = pendingClients.filter(c => c.programAcronym?.toUpperCase() === 'BPBH');
            const isFocal = currentUser.role === 'Administrator' || focalPrograms.some(fp => fp.acronym?.toUpperCase() === 'BPBH' || fp.id === 'prog-002');
            const awaitingFund = bpbhClients.filter(c => c.pendingStatus === 'Pending Funding').length;
            const readyCall = bpbhClients.filter(c => c.pendingStatus === 'For Call').length;

            return (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-300 transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-pink-100 text-pink-900 border border-pink-200">
                      BPBH
                    </span>
                    {isFocal ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Authorized Focal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded">
                        Restricted Access
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-slate-900 text-sm">
                    BPBH — For Call List
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Balik Pinay, Balik Hanapbuhay
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    Female returnees qualified for livelihood starter kit packages, queued For Call when funding allows.
                  </p>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-200 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Total Waiting</span>
                      <span className="text-base font-extrabold text-slate-900 font-mono">{bpbhClients.length}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-cyan-700 block font-semibold uppercase">For Call</span>
                      <span className="text-base font-extrabold text-cyan-700 font-mono">{readyCall}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-amber-700 block font-semibold uppercase">Funding</span>
                      <span className="text-base font-extrabold text-amber-700 font-mono">{awaitingFund}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  <button
                    onClick={() => onNavigateToProgramPendingList?.('BPBH')}
                    className={`w-full py-2 px-3 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      isFocal
                        ? 'bg-blue-900 hover:bg-blue-800 text-white shadow-2xs'
                        : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                    }`}
                  >
                    <span>Open BPBH For Call List</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* 2. AKSYON Card */}
          {(() => {
            const aksyonClients = pendingClients.filter(c => 
              c.programAcronym?.toUpperCase() === 'AKSYON' || 
              c.programAcronym === '—' || 
              c.programName?.toLowerCase().includes('aksyon')
            );
            const isFocal = currentUser.role === 'Administrator' || focalPrograms.some(fp => fp.name?.toLowerCase().includes('aksyon') || fp.id === 'prog-003');
            const awaitingFund = aksyonClients.filter(c => c.pendingStatus === 'Pending Funding').length;
            const readyCall = aksyonClients.filter(c => c.pendingStatus === 'For Call').length;

            return (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-300 transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-900 border border-rose-200">
                      AKSYON
                    </span>
                    {isFocal ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Authorized Focal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded">
                        Restricted Access
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-slate-900 text-sm">
                    AKSYON — For Call List
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    AKSYON Emergency Fund
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    Distressed OFWs cleared for emergency medical relief or repatriation, queued For Call for release.
                  </p>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-200 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Total Waiting</span>
                      <span className="text-base font-extrabold text-slate-900 font-mono">{aksyonClients.length}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-cyan-700 block font-semibold uppercase">For Call</span>
                      <span className="text-base font-extrabold text-cyan-700 font-mono">{readyCall}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-amber-700 block font-semibold uppercase">Funding</span>
                      <span className="text-base font-extrabold text-amber-700 font-mono">{awaitingFund}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  <button
                    onClick={() => onNavigateToProgramPendingList?.('AKSYON')}
                    className={`w-full py-2 px-3 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      isFocal
                        ? 'bg-blue-900 hover:bg-blue-800 text-white shadow-2xs'
                        : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                    }`}
                  >
                    <span>Open AKSYON For Call List</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* 3. LDAP Card */}
          {(() => {
            const ldapClients = pendingClients.filter(c => c.programAcronym?.toUpperCase() === 'LDAP');
            const isFocal = currentUser.role === 'Administrator' || focalPrograms.some(fp => fp.acronym?.toUpperCase() === 'LDAP' || fp.id === 'prog-004');
            const awaitingFund = ldapClients.filter(c => c.pendingStatus === 'Pending Funding').length;
            const readyCall = ldapClients.filter(c => c.pendingStatus === 'For Call').length;

            return (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-300 transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                      LDAP
                    </span>
                    {isFocal ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Authorized Focal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded">
                        Restricted Access
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-slate-900 text-sm">
                    LDAP — For Call List
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Livelihood Development Assistance Program
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    Undocumented / distressed returnees qualified for livelihood capital grants, queued For Call when available.
                  </p>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-200 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Total Waiting</span>
                      <span className="text-base font-extrabold text-slate-900 font-mono">{ldapClients.length}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-cyan-700 block font-semibold uppercase">For Call</span>
                      <span className="text-base font-extrabold text-cyan-700 font-mono">{readyCall}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-amber-700 block font-semibold uppercase">Funding</span>
                      <span className="text-base font-extrabold text-amber-700 font-mono">{awaitingFund}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  <button
                    onClick={() => onNavigateToProgramPendingList?.('LDAP')}
                    className={`w-full py-2 px-3 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      isFocal
                        ? 'bg-blue-900 hover:bg-blue-800 text-white shadow-2xs'
                        : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                    }`}
                  >
                    <span>Open LDAP For Call List</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Navigation Banner to Assigned Inquiries and Referrals */}
      <div className="bg-linear-to-r from-blue-900 to-indigo-900 rounded-lg p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <div className="text-xs uppercase tracking-wider text-blue-200 font-semibold mb-1">
            Program Focal Working Area
          </div>
          <h3 className="text-lg font-bold">Assigned Inquiries and Referrals</h3>
          <p className="text-xs text-blue-100 mt-1 max-w-xl">
            Access the dedicated <strong>Assigned Inquiries and Referrals</strong> module to view all inquiries, official referrals, and PACD walk-in client records for your authorized DMW programs in one consolidated workspace.
          </p>
        </div>

        <button
          onClick={onNavigateToAssignedReferrals}
          className="bg-white hover:bg-blue-50 text-blue-950 font-bold text-xs px-5 py-3 rounded-md shadow-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
        >
          <span>Open Inquiries & Referrals</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
