/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  PlusCircle, 
  ArrowRight, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  FileText, 
  RefreshCw, 
  Layers,
  Activity,
  ListFilter,
  UserCheck,
  Building2,
  PenTool,
  Star,
  User as UserIcon,
  HelpCircle,
  Eye,
  Calendar,
  Share2,
  Users
} from 'lucide-react';
import { api } from '../../services/api';
import { Referral, User, OhdoSignatory, OfwAssistanceRecord } from '../../types';

interface OhdosDashboardProps {
  currentUser: User;
  onOpenLogAssistance?: () => void;
  onNavigateToOfwAssistance: () => void;
  onNavigateToMyReferrals: () => void;
  onNavigateToProfile?: () => void;
  onNavigateToActivities?: () => void;
  onNavigateToRegisteredOfws?: () => void;
  onSelectAssistanceDetail?: (record: OfwAssistanceRecord) => void;
  refreshTrigger?: number;
}

export const OhdosDashboard: React.FC<OhdosDashboardProps> = ({
  currentUser,
  onOpenLogAssistance,
  onNavigateToOfwAssistance,
  onNavigateToMyReferrals,
  onNavigateToProfile,
  onNavigateToActivities,
  onNavigateToRegisteredOfws,
  onSelectAssistanceDetail,
  refreshTrigger = 0,
}) => {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [signatories, setSignatories] = useState<OhdoSignatory[]>([]);
  const [assistanceLogs, setAssistanceLogs] = useState<OfwAssistanceRecord[]>([]);
  const [assistanceStats, setAssistanceStats] = useState<{
    todayTotalAssisted: number;
    todayAssistedOnly: number;
    todayDmwReferrals: number;
    todayAgencyEndorsements: number;
    todayBoth: number;
    totalAssisted: number;
    totalAssistedOnly: number;
    totalDmwReferrals: number;
    totalAgencyEndorsements: number;
    totalBoth: number;
    pendingFollowUps: number;
  }>({
    todayTotalAssisted: 0,
    todayAssistedOnly: 0,
    todayDmwReferrals: 0,
    todayAgencyEndorsements: 0,
    todayBoth: 0,
    totalAssisted: 0,
    totalAssistedOnly: 0,
    totalDmwReferrals: 0,
    totalAgencyEndorsements: 0,
    totalBoth: 0,
    pendingFollowUps: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [refs, sigs, astList, stats] = await Promise.all([
        api.getReferrals().catch(() => [] as Referral[]),
        api.getOhdoSignatories().catch(() => [] as OhdoSignatory[]),
        api.getOfwAssistance().catch(() => [] as OfwAssistanceRecord[]),
        api.getOfwAssistanceStats().catch(() => ({
          todayTotalAssisted: 0,
          todayAssistedOnly: 0,
          todayDmwReferrals: 0,
          todayAgencyEndorsements: 0,
          todayBoth: 0,
          totalAssisted: 0,
          totalAssistedOnly: 0,
          totalDmwReferrals: 0,
          totalAgencyEndorsements: 0,
          totalBoth: 0,
          pendingFollowUps: 0
        }))
      ]);
      setReferrals(refs);
      setSignatories(sigs);
      setAssistanceLogs(astList);
      setAssistanceStats(stats);
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* 1. Header & Desk Officer Identity */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
              OHDOS Desk Station
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-700 font-bold">{currentUser.ohdoName || 'Koronadal City OHDO'}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5 tracking-tight">OHDOS Dashboard</h2>
          <p className="text-xs text-slate-600 mt-1">
            Officer for Handling & Directing OFW Services • Desk Officer: <strong className="text-slate-800">{currentUser.fullName}</strong> ({currentUser.position || 'Desk Officer'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={loadData}
            disabled={loading}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3.5 py-2.5 rounded-xl shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            title="Refresh statistics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {onNavigateToProfile && (
            <button
              onClick={onNavigateToProfile}
              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3.5 py-2.5 rounded-xl shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <UserIcon className="w-3.5 h-3.5 text-blue-800" />
              <span>My Profile & Signatories</span>
            </button>
          )}
          {onNavigateToActivities && (
            <button
              onClick={onNavigateToActivities}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <Calendar className="w-4 h-4" />
              <span>Calendar of Activities</span>
            </button>
          )}
          {onNavigateToRegisteredOfws && (
            <button
              onClick={onNavigateToRegisteredOfws}
              className="bg-white hover:bg-slate-50 text-blue-900 border border-blue-200 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <Users className="w-4 h-4 text-blue-700" />
              <span>Registered OFWs</span>
            </button>
          )}
          <button
            onClick={onNavigateToOfwAssistance}
            className="bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <ListFilter className="w-4 h-4" />
            <span>OFW Assistance</span>
          </button>
        </div>
      </div>

      {/* 2. SECTION 12: WORKLOAD METRICS (TODAY vs OVERALL) */}
      <div className="space-y-4">
        {/* Today's Overview Banner */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white rounded-2xl p-6 shadow-sm border border-blue-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-800/80 pb-3.5 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center border border-amber-400/30">
                <Clock className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-white">Today's Help Desk Activity</h3>
                <p className="text-xs text-blue-200">Real-time daily intake summary for {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white/10 backdrop-blur-xs p-4 rounded-xl border border-white/10">
              <div className="text-xs text-blue-200 font-semibold">OFWs Assisted Today</div>
              <div className="text-3xl font-extrabold text-white mt-1 tabular-nums">{assistanceStats.todayTotalAssisted}</div>
              <div className="text-[11px] text-blue-300 mt-1">Total walk-in/desk logs</div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs p-4 rounded-xl border border-white/10">
              <div className="text-xs text-emerald-300 font-semibold">Assisted Only (Today)</div>
              <div className="text-3xl font-extrabold text-emerald-200 mt-1 tabular-nums">{assistanceStats.todayAssistedOnly}</div>
              <div className="text-[11px] text-emerald-300/80 mt-1">Information & guidance</div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs p-4 rounded-xl border border-white/10">
              <div className="text-xs text-blue-200 font-semibold">DMW Referrals (Today)</div>
              <div className="text-3xl font-extrabold text-white mt-1 tabular-nums">{assistanceStats.todayDmwReferrals}</div>
              <div className="text-[11px] text-blue-300 mt-1">Forwarded to program focals</div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs p-4 rounded-xl border border-white/10">
              <div className="text-xs text-amber-300 font-semibold">Agency Endorsements (Today)</div>
              <div className="text-3xl font-extrabold text-amber-200 mt-1 tabular-nums">{assistanceStats.todayAgencyEndorsements}</div>
              <div className="text-[11px] text-amber-300/80 mt-1">Partner offices endorsed</div>
            </div>
          </div>
        </div>

        {/* Overall Registry Overview Cards */}
        <div>
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Overall Workload Registry
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Cumulative records for {currentUser.fullName}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-2xs hover:border-blue-300 transition-colors">
              <div className="text-xs text-slate-600 font-medium">Total Assisted</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{assistanceStats.totalAssisted}</div>
              <div className="text-[11px] text-slate-400 mt-1">All logged interactions</div>
            </div>

            <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-2xs hover:border-emerald-300 transition-colors">
              <div className="text-xs text-emerald-700 font-medium">Assisted Only</div>
              <div className="text-2xl font-extrabold text-emerald-800 mt-1 tabular-nums">{assistanceStats.totalAssistedOnly}</div>
              <div className="text-[11px] text-slate-400 mt-1">Guidance & advice only</div>
            </div>

            <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-2xs hover:border-blue-300 transition-colors">
              <div className="text-xs text-blue-700 font-medium">DMW Referrals</div>
              <div className="text-2xl font-extrabold text-blue-900 mt-1 tabular-nums">{assistanceStats.totalDmwReferrals}</div>
              <div className="text-[11px] text-slate-400 mt-1">Formal DMW referrals</div>
            </div>

            <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-2xs hover:border-amber-300 transition-colors">
              <div className="text-xs text-amber-800 font-medium">Agency Endorsements</div>
              <div className="text-2xl font-extrabold text-amber-900 mt-1 tabular-nums">{assistanceStats.totalAgencyEndorsements}</div>
              <div className="text-[11px] text-slate-400 mt-1">External agency letters</div>
            </div>

            <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-colors col-span-2 sm:col-span-1">
              <div className="text-xs text-slate-700 font-medium">Active Referrals Queue</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {referrals.filter(r => r.status !== 'Resolved').length}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Cases in progress</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. SECTION 13: MY PROFILE & ENDORSEMENT SIGNATORIES OVERVIEW */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-800 rounded-md">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">My Profile & Endorsement Signatories</h3>
              <p className="text-xs text-slate-500">
                Personal desk information, registered OHDO office address, and authorized endorsement letter signatories
              </p>
            </div>
          </div>
          {onNavigateToProfile && (
            <button
              onClick={onNavigateToProfile}
              className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-4 py-2 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>Manage Profile & Signatories</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          {/* Personal Information */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-lg p-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <UserCheck className="w-3.5 h-3.5 text-blue-700" />
              <span>Personal Information</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">Full Name:</span>
              <p className="font-bold text-slate-900 text-sm">{currentUser.fullName}</p>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">Position:</span>
              <p className="font-semibold text-blue-900">{currentUser.position || 'Desk Officer'}</p>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">Email:</span>
              <p className="font-mono text-slate-800">{currentUser.email}</p>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">Contact Number:</span>
              <p className="text-slate-800">{currentUser.contactNumber || 'Not specified'}</p>
            </div>
          </div>

          {/* OHDO Information */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-lg p-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <Building2 className="w-3.5 h-3.5 text-blue-700" />
              <span>OHDO Information</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">OHDO Name / Office:</span>
              <p className="font-bold text-slate-900">{currentUser.ohdoName || 'Koronadal City OHDO'}</p>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">Office Address:</span>
              <p className="text-slate-700 leading-snug">{currentUser.officeAddress || '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City'}</p>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">Office Contact:</span>
              <p className="text-slate-800">{currentUser.officeContactNumber || '(083) 228-1234'}</p>
            </div>
            <div>
              <span className="text-slate-500 text-[10.5px]">Office Email:</span>
              <p className="text-slate-800 font-mono text-[11px]">{currentUser.officeEmailAddress || 'koronadal.ohdo@dmw.gov.ph'}</p>
            </div>
          </div>

          {/* Endorsement Signatories */}
          <div className="bg-slate-50/70 border border-slate-200/80 rounded-lg p-4 space-y-2.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5 text-blue-700" />
                  <span>Endorsement Signatories</span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                  {signatories.length} Registered
                </span>
              </div>

              {signatories.length === 0 ? (
                <div className="py-4 text-center text-slate-400 italic text-[11px]">
                  No signatories configured yet.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {signatories.slice(0, 3).map((sig) => (
                    <div
                      key={sig.id}
                      className="bg-white border border-slate-200 rounded p-2 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
                          <span>{sig.name}</span>
                          {sig.isDefault && (
                            <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300">
                              DEFAULT
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">{sig.position}</div>
                      </div>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        sig.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {sig.status}
                      </span>
                    </div>
                  ))}
                  {signatories.length > 3 && (
                    <div className="text-[10px] text-slate-500 text-center pt-1">
                      + {signatories.length - 3} more signatories
                    </div>
                  )}
                </div>
              )}
            </div>

            {onNavigateToProfile && (
              <button
                onClick={onNavigateToProfile}
                className="w-full mt-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold text-[11px] py-1.5 rounded transition-colors cursor-pointer flex items-center justify-center gap-1"
              >
                <span>+ Configure Signatories</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
