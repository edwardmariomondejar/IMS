/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Clock,
  User as UserIcon,
  Filter, 
  RefreshCw, 
  ArrowLeft,
  X, 
  Mail,
  Edit3,
  Layers,
  HelpCircle,
  FolderOpen,
  Users,
  Compass,
  Eye,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  MessageSquare,
  PlusCircle,
  PhoneCall,
  Share2,
  Building2
} from 'lucide-react';
import { api } from '../../services/api';
import { Referral, User, ReferralStatus, WalkInRecord, DMWProgram } from '../../types';
import { AddToPendingModal } from './AddToPendingModal';
import { AgencyEndorsementModal } from '../common/AgencyEndorsementModal';

interface AssignedReferralsViewProps {
  currentUser: User;
  onViewEmails?: () => void;
  onNavigateToDashboard?: () => void;
  onNavigateToProgramPendingList?: (programAcronym: 'BPBH' | 'AKSYON' | 'LDAP') => void;
  onReferralUpdated?: (updatedRef: Referral) => void;
  refreshTrigger?: number;
}

export type MainTabType = 'all' | 'referrals' | 'walk-ins';

/**
 * Consolidated display item for unified query/display without merging DB tables
 */
export interface ConsolidatedWorkloadItem {
  id: string;
  itemType: 'Referral' | 'Walk-in' | 'Follow-up';
  referenceNumber: string;
  queueNumber?: number;
  clientName: string;
  programId?: string;
  programName?: string;
  programAcronym?: string;
  concern: string;
  concernCategory: string;
  source: 'OHDOS' | 'OFW' | 'PACD' | string;
  assignedPersonnel: string;
  assignedPersonnelId?: string;
  dateTime: string;
  status: string;
  rawReferral?: Referral;
  rawWalkIn?: WalkInRecord;
}

export const getPersonnelNextAction = (status: ReferralStatus | string): string => {
  switch (status) {
    case 'Submitted':
      return 'Review referral and await assignment';
    case 'Waiting':
      return 'Client in waiting queue; call for intake/interview';
    case 'Referred':
      return 'Referred by PACD; assess eligibility and requirements';
    case 'Assigned':
      return 'Review referral and begin assessment';
    case 'Under Review':
      return 'Continue review and record action taken';
    case 'Action Taken':
      return 'Review/update response and determine if further action is needed';
    case 'For Additional Information':
      return 'Review requested information and continue processing';
    case 'Resolved':
    case 'Completed':
      return 'Case completed; verify final records';
    default:
      return 'Review record and begin assessment';
  }
};

export const AssignedReferralsView: React.FC<AssignedReferralsViewProps> = ({
  currentUser,
  onViewEmails,
  onNavigateToDashboard,
  onNavigateToProgramPendingList,
  onReferralUpdated,
  refreshTrigger = 0,
}) => {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [walkIns, setWalkIns] = useState<WalkInRecord[]>([]);
  const [focalPrograms, setFocalPrograms] = useState<DMWProgram[]>([]);
  const [loading, setLoading] = useState(true);

  // Tab & Filters
  const [activeTab, setActiveTab] = useState<MainTabType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [programFilter, setProgramFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');

  // Selected records for inspection/modal
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null);
  const [selectedWalkIn, setSelectedWalkIn] = useState<WalkInRecord | null>(null);
  const [pendingRecordToAssess, setPendingRecordToAssess] = useState<any | null>(null);
  const [endorseTargetRecord, setEndorseTargetRecord] = useState<{
    record: Referral | WalkInRecord;
    type: 'Referral' | 'Walk-in';
  } | null>(null);

  // Form states for Referral update
  const [targetStatus, setTargetStatus] = useState<ReferralStatus>('Under Review');
  const [actionTaken, setActionTaken] = useState('');
  const [responseMsg, setResponseMsg] = useState('');
  const [internalRemarks, setInternalRemarks] = useState('');
  const [focalNote, setFocalNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [statusSuccessNote, setStatusSuccessNote] = useState<string | null>(null);

  // Form states for Walk-In update
  const [walkInStatus, setWalkInStatus] = useState<string>('Waiting');
  const [walkInRemarks, setWalkInRemarks] = useState('');

  useEffect(() => {
    loadAllWorkload();
  }, [refreshTrigger]);

  const loadAllWorkload = async () => {
    setLoading(true);
    try {
      const [refData, walkData, progs] = await Promise.all([
        api.getReferrals(),
        api.getWalkIns().catch(() => [] as WalkInRecord[]),
        api.getMyFocalPrograms().catch(() => [] as DMWProgram[])
      ]);
      setReferrals(refData);
      setWalkIns(walkData);
      setFocalPrograms(progs);
    } catch (e) {
      console.error('Failed to load workload data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Determine user focal program IDs
  const userFocalProgramIds = focalPrograms.map(p => p.id);

  // Helper: Get Program Acronym / Name
  const getProgramDisplay = (programId?: string, fallbackAcronym?: string, fallbackName?: string) => {
    if (!programId && !fallbackAcronym) return { acronym: 'General', name: 'General Concern' };
    const prog = focalPrograms.find(p => p.id === programId);
    if (prog) return { acronym: prog.acronym || prog.name, name: prog.name };
    return {
      acronym: fallbackAcronym || 'DMW Program',
      name: fallbackName || 'Approved DMW Program'
    };
  };

  // 1. Referrals List
  const referralsList: Referral[] = referrals.filter(r => 
    r.recordType === 'Referral' || !r.recordType
  );

  // 2. Walk-ins List (preserves oldest arrival first)
  const walkInsList: WalkInRecord[] = [...walkIns].sort(
    (a, b) => new Date(a.arrivalTime).getTime() - new Date(b.arrivalTime).getTime()
  );

  // 3. Consolidated Workload Items (Referrals & Walk-ins combined at display level)
  const consolidatedItems: ConsolidatedWorkloadItem[] = [
    // Referrals
    ...referralsList.map(r => {
      const prog = getProgramDisplay(r.programId, r.programAcronym, r.programName);
      return {
        id: `ref-${r.id}`,
        itemType: 'Referral' as const,
        referenceNumber: r.referenceNumber,
        clientName: r.ofwName,
        programId: r.programId,
        programName: prog.name,
        programAcronym: prog.acronym,
        concern: r.concern,
        concernCategory: r.concernCategory,
        source: r.source || 'OHDOS',
        assignedPersonnel: r.assignedDmwPersonnelName || 'Unassigned',
        assignedPersonnelId: r.assignedDmwPersonnelId,
        dateTime: r.dateSubmitted || r.dateUpdated || new Date().toISOString(),
        status: r.status,
        rawReferral: r
      };
    }),
    // Walk-ins
    ...walkInsList.map(w => {
      const prog = getProgramDisplay(w.programId, w.programAcronym, w.programName);
      return {
        id: `walk-${w.id}`,
        itemType: 'Walk-in' as const,
        referenceNumber: w.ticketNumber,
        queueNumber: w.queueNumber,
        clientName: w.clientName,
        programId: w.programId,
        programName: prog.name,
        programAcronym: prog.acronym,
        concern: w.concernDescription,
        concernCategory: w.concernCategory,
        source: 'PACD',
        assignedPersonnel: w.assignedFocalName || 'Awaiting Focal',
        assignedPersonnelId: w.assignedFocalId,
        dateTime: w.arrivalTime,
        status: w.status,
        rawWalkIn: w
      };
    })
  ];

  // Filtering function for consolidated view
  const filterConsolidated = (items: ConsolidatedWorkloadItem[]) => {
    return items.filter(item => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        item.referenceNumber.toLowerCase().includes(q) ||
        item.clientName.toLowerCase().includes(q) ||
        item.concern.toLowerCase().includes(q) ||
        item.concernCategory.toLowerCase().includes(q) ||
        item.programAcronym?.toLowerCase().includes(q) ||
        item.programName?.toLowerCase().includes(q) ||
        item.assignedPersonnel.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || item.status.toLowerCase() === statusFilter.toLowerCase();
      const matchesProgram = programFilter === 'ALL' || item.programId === programFilter || item.programAcronym === programFilter;
      const matchesSource = sourceFilter === 'ALL' || item.source.toLowerCase() === sourceFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesProgram && matchesSource;
    });
  };

  // Filter dedicated Referrals
  const filteredReferrals = referralsList.filter(r => {
    const q = searchTerm.toLowerCase();
    const prog = getProgramDisplay(r.programId, r.programAcronym, r.programName);
    const matchesSearch =
      !q ||
      r.referenceNumber.toLowerCase().includes(q) ||
      r.ofwName.toLowerCase().includes(q) ||
      r.concern.toLowerCase().includes(q) ||
      r.concernCategory.toLowerCase().includes(q) ||
      (r.assignedDmwPersonnelName && r.assignedDmwPersonnelName.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'ALL' || r.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesProgram = programFilter === 'ALL' || r.programId === programFilter || prog.acronym === programFilter;
    const matchesSource = sourceFilter === 'ALL' || (r.source || 'OHDOS').toLowerCase() === sourceFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesProgram && matchesSource;
  });

  // Filter dedicated Walk-Ins
  const filteredWalkIns = walkInsList.filter(w => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      w.ticketNumber.toLowerCase().includes(q) ||
      w.clientName.toLowerCase().includes(q) ||
      w.concernDescription.toLowerCase().includes(q) ||
      w.concernCategory.toLowerCase().includes(q) ||
      w.programAcronym.toLowerCase().includes(q) ||
      (w.assignedFocalName && w.assignedFocalName.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'ALL' || w.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesProgram = programFilter === 'ALL' || w.programId === programFilter || w.programAcronym === programFilter;
    const matchesSource = sourceFilter === 'ALL' || 'pacd' === sourceFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesProgram && matchesSource;
  });

  const filteredConsolidated = filterConsolidated(consolidatedItems);

  // Open Inquiry / Referral Modal
  const openReferralModal = (ref: Referral) => {
    setSelectedReferral(ref);
    setSelectedWalkIn(null);
    setTargetStatus(ref.status);
    setActionTaken(ref.actionTaken || '');
    setResponseMsg(ref.response || '');
    setInternalRemarks(ref.remarks || '');
    setFocalNote('');
    setStatusSuccessNote(null);
  };

  // Open Walk-In Modal
  const openWalkInModal = (walkIn: WalkInRecord) => {
    setSelectedWalkIn(walkIn);
    setSelectedReferral(null);
    setWalkInStatus(walkIn.status);
    setWalkInRemarks(walkIn.additionalRemarks || '');
    setStatusSuccessNote(null);
  };

  // Handle Referral Update
  const handleUpdateReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReferral) return;

    setUpdating(true);
    setStatusSuccessNote(null);
    try {
      const isHandler = selectedReferral.assignedDmwPersonnelId === currentUser.id || currentUser.role === 'Administrator';

      let combinedRemarks = internalRemarks.trim();
      if (!isHandler && focalNote.trim()) {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const noteWithAuthor = `[Focal Note by ${currentUser.fullName} (${timestamp})]: ${focalNote.trim()}`;
        combinedRemarks = combinedRemarks ? `${combinedRemarks}\n${noteWithAuthor}` : noteWithAuthor;
      }

      const res = await api.updateReferralAction(selectedReferral.id, {
        status: isHandler ? targetStatus : selectedReferral.status,
        actionTaken: isHandler ? actionTaken.trim() : selectedReferral.actionTaken,
        response: isHandler ? responseMsg.trim() : selectedReferral.response,
        remarks: combinedRemarks,
      });

      setReferrals(prev => prev.map(r => r.id === selectedReferral.id ? res.referral : r));
      setSelectedReferral(res.referral);
      onReferralUpdated?.(res.referral);

      if (isHandler && targetStatus === 'Resolved') {
        setStatusSuccessNote('Concern marked as Resolved! Section 15 feedback email notification has been triggered for the OFW.');
      } else {
        setStatusSuccessNote('Record successfully updated in the official database.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update record');
    } finally {
      setUpdating(false);
    }
  };

  // Handle Walk-In Status Update
  const handleUpdateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWalkIn) return;

    setUpdating(true);
    setStatusSuccessNote(null);
    try {
      const res = await api.updateWalkInStatus(selectedWalkIn.id, {
        status: walkInStatus,
        remarks: walkInRemarks.trim()
      });

      setWalkIns(prev => prev.map(w => w.id === selectedWalkIn.id ? res.walkIn : w));
      setSelectedWalkIn(res.walkIn);
      setStatusSuccessNote('Walk-in client record updated successfully.');
    } catch (err: any) {
      alert(err.message || 'Failed to update walk-in status');
    } finally {
      setUpdating(false);
    }
  };

  // Badge Helpers
  const getTypeBadge = (type: 'Referral' | 'Walk-in' | 'Follow-up') => {
    switch (type) {
      case 'Referral':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold rounded">
            <FolderOpen className="w-3 h-3 text-indigo-600" />
            <span>Referral</span>
          </span>
        );
      case 'Walk-in':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold rounded">
            <Users className="w-3 h-3 text-emerald-600" />
            <span>Walk-in</span>
          </span>
        );
      case 'Follow-up':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold rounded">
            <MessageSquare className="w-3 h-3 text-amber-600" />
            <span>Follow-up</span>
          </span>
        );
    }
  };

  const getSourceBadge = (source: string) => {
    const s = (source || 'OHDOS').toUpperCase();
    if (s === 'PACD') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold rounded font-mono">
          PACD
        </span>
      );
    }
    if (s === 'OFW') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold rounded font-mono">
          OFW
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold rounded font-mono">
        OHDOS
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Resolved':
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold rounded">
            <CheckCircle2 className="w-3 h-3" />
            <span>{status}</span>
          </span>
        );
      case 'Waiting':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold rounded">
            <Clock className="w-3 h-3" />
            <span>Waiting</span>
          </span>
        );
      case 'Referred':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-100 text-purple-800 border border-purple-200 text-[11px] font-bold rounded">
            <FolderOpen className="w-3 h-3" />
            <span>Referred</span>
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold rounded">
            <Clock className="w-3 h-3" />
            <span>Under Review</span>
          </span>
        );
      case 'Action Taken':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold rounded">
            <CheckCircle2 className="w-3 h-3" />
            <span>Action Taken</span>
          </span>
        );
      case 'For Additional Information':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold rounded">
            <AlertCircle className="w-3 h-3 text-amber-700" />
            <span>Pending Info</span>
          </span>
        );
      case 'Assigned':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-cyan-100 text-cyan-800 border border-cyan-200 text-[11px] font-bold rounded">
            <UserIcon className="w-3 h-3" />
            <span>Assigned</span>
          </span>
        );
      case 'Submitted':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-800 border border-slate-200 text-[11px] font-bold rounded">
            <span>{status}</span>
          </span>
        );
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
            <h2 className="text-2xl font-bold text-slate-900">Assigned Inquiries and Referrals</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
            <span>Officer: <strong>{currentUser.fullName}</strong></span>
            <span>•</span>
            <span>Division: <strong>{currentUser.division || 'All Authorized'}</strong></span>
          </div>

          {/* Program Focal Badges */}
          {focalPrograms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-blue-600" />
                Your Program Focal Access:
              </span>
              {focalPrograms.map(p => (
                <span 
                  key={p.id}
                  className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200"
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
            onClick={loadAllWorkload}
            disabled={loading}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2.5 rounded-md shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            title="Refresh database records"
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

          {onNavigateToProgramPendingList && (
            <div className="hidden lg:flex items-center gap-1.5 ml-2 pl-2 border-l border-slate-300">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Pending Lists:
              </span>
              {(['BPBH', 'AKSYON', 'LDAP'] as const).map(acro => (
                <button
                  key={acro}
                  onClick={() => onNavigateToProgramPendingList(acro)}
                  className="text-xs bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-900 border border-slate-300 hover:border-blue-300 font-bold px-2.5 py-2 rounded transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                  title={`Open ${acro} Pending / For Call List`}
                >
                  <PhoneCall className="w-3 h-3 text-blue-700" />
                  <span>{acro}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="bg-white border-b border-slate-200 rounded-t-lg px-4 pt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'all'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>All ({consolidatedItems.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('referrals')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'referrals'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <FolderOpen className="w-4 h-4 text-indigo-600" />
          <span>Referrals ({referralsList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('walk-ins')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'walk-ins'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Users className="w-4 h-4 text-emerald-600" />
          <span>Walk-in Clients ({walkInsList.length})</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border-x border-b border-slate-200 p-4 shadow-xs mb-6 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reference/ticket, client, program, or concern..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Program Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">Program:</span>
              <select
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                className="border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:ring-2 focus:ring-blue-700"
              >
                <option value="ALL">All Programs</option>
                {focalPrograms.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.acronym || p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Source Filter */}
            {activeTab === 'all' && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">Source:</span>
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:ring-2 focus:ring-blue-700"
                >
                  <option value="ALL">All Sources</option>
                  <option value="OHDOS">OHDOS</option>
                  <option value="OFW">OFW</option>
                  <option value="PACD">PACD</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Status Filter Chips */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500 font-semibold mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            Status:
          </span>
          {['ALL', 'Waiting', 'Submitted', 'Assigned', 'Under Review', 'Action Taken', 'For Additional Information', 'Resolved', 'Completed'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer border ${
                statusFilter === s
                  ? 'bg-blue-900 text-white border-blue-950 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {s}
            </button>
          ))}
          {(statusFilter !== 'ALL' || programFilter !== 'ALL' || sourceFilter !== 'ALL' || searchTerm) && (
            <button
              onClick={() => {
                setStatusFilter('ALL');
                setProgramFilter('ALL');
                setSourceFilter('ALL');
                setSearchTerm('');
              }}
              className="text-xs text-blue-800 hover:underline ml-2 font-medium cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* TABLE 1: CONSOLIDATED ALL VIEW */}
      {activeTab === 'all' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-900" />
              <span>Consolidated Program Workload (Inquiries, Referrals, Walk-ins)</span>
            </div>
            <span className="text-xs text-slate-500">
              Showing {filteredConsolidated.length} of {consolidatedItems.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3 whitespace-nowrap">Type</th>
                  <th className="py-3 px-3 whitespace-nowrap">Reference / Ticket</th>
                  <th className="py-3 px-3">OFW / Client</th>
                  <th className="py-3 px-3">Program</th>
                  <th className="py-3 px-3">Concern</th>
                  <th className="py-3 px-3 whitespace-nowrap">Source</th>
                  <th className="py-3 px-3">Assigned / Focal</th>
                  <th className="py-3 px-3 whitespace-nowrap">Date / Time</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-800 mb-2"></div>
                      <p className="text-xs">Loading consolidated records from database...</p>
                    </td>
                  </tr>
                ) : filteredConsolidated.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      <Layers className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">No program records match criteria</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Try clearing search terms or status filters.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredConsolidated.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 whitespace-nowrap">
                        {getTypeBadge(item.itemType)}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                        <button
                          onClick={() => {
                            if (item.rawReferral) openReferralModal(item.rawReferral);
                            else if (item.rawWalkIn) openWalkInModal(item.rawWalkIn);
                          }}
                          className="hover:underline cursor-pointer text-left"
                        >
                          {item.referenceNumber}
                        </button>
                        {item.queueNumber !== undefined && (
                          <div className="text-[10px] text-emerald-700 font-bold">Queue #{item.queueNumber}</div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{item.clientName}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span 
                          className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200"
                          title={item.programName}
                        >
                          {item.programAcronym || 'Program'}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="font-medium text-slate-800">{item.concernCategory}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1" title={item.concern}>
                          {item.concern}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {getSourceBadge(item.source)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{item.assignedPersonnel}</div>
                        {item.assignedPersonnelId === currentUser.id && (
                          <span className="text-[10px] text-blue-700 font-semibold">(Assigned to you)</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                        {new Date(item.dateTime).toLocaleDateString()} {new Date(item.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          {getStatusBadge(item.status)}
                          {item.rawWalkIn?.qualificationResult === 'Not Qualified' || item.rawReferral?.qualificationResult === 'Not Qualified' ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-700 bg-red-100 px-1.5 py-0.5 rounded border border-red-200" title={item.rawWalkIn?.qualificationReason || item.rawReferral?.qualificationReason || 'Not Qualified'}>
                              ✕ Not Qualified
                            </span>
                          ) : item.rawWalkIn?.qualificationResult === 'Qualified' || item.rawReferral?.qualificationResult === 'Qualified' ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200">
                              ✓ Qualified (For Call)
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              if (item.rawWalkIn) {
                                const w = item.rawWalkIn;
                                setPendingRecordToAssess({
                                  id: w.id,
                                  referenceNumber: w.ticketNumber,
                                  sourceType: 'PACD Walk-in',
                                  source: 'PACD',
                                  ofwId: w.ofwId,
                                  clientName: w.clientName,
                                  contactNumber: w.contactNumber,
                                  email: w.email,
                                  municipalityCity: w.municipalityCity,
                                  programId: w.programId,
                                  programName: w.programName,
                                  programAcronym: w.programAcronym,
                                  concernDescription: w.concernDescription
                                });
                              } else if (item.rawReferral) {
                                const r = item.rawReferral;
                                setPendingRecordToAssess({
                                  id: r.id,
                                  referenceNumber: r.referenceNumber,
                                  sourceType: 'OHDOS Referral',
                                  source: r.source || 'OHDOS',
                                  ofwId: r.ofwId,
                                  clientName: r.ofwName,
                                  contactNumber: r.ofwContact,
                                  email: r.ofwEmail,
                                  municipalityCity: r.ofwMunicipalityCity,
                                  programId: r.programId,
                                  programName: r.programName,
                                  programAcronym: r.programAcronym,
                                  concernDescription: r.concern
                                });
                              }
                            }}
                            className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-semibold px-2.5 py-1.5 rounded transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                            title="Assess Program Qualification (BPBH / AKSYON / LDAP)"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-800" />
                            <span>Assess / Qualify</span>
                          </button>
                          <button
                            onClick={() => {
                              if (item.rawReferral) openReferralModal(item.rawReferral);
                              else if (item.rawWalkIn) openWalkInModal(item.rawWalkIn);
                            }}
                            className="text-xs bg-blue-800 hover:bg-blue-700 text-white font-semibold px-2.5 py-1.5 rounded shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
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
      )}

      {/* TABLE 2: DEDICATED REFERRALS VIEW */}
      {activeTab === 'referrals' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-indigo-700" />
              <span>Dedicated Referrals Table (Official Endorsed Cases)</span>
            </div>
            <span className="text-xs text-slate-500">
              Showing {filteredReferrals.length} of {referralsList.length} referrals
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 whitespace-nowrap">Reference Number</th>
                  <th className="py-3 px-4">OFW / Client Name</th>
                  <th className="py-3 px-4">Program</th>
                  <th className="py-3 px-4">Concern</th>
                  <th className="py-3 px-4 whitespace-nowrap">Source</th>
                  <th className="py-3 px-4">Assigned Personnel</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date / Time</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-800 mb-2"></div>
                      <p className="text-xs">Loading referrals...</p>
                    </td>
                  </tr>
                ) : filteredReferrals.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      <FolderOpen className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">No referral records found</p>
                      <p className="text-xs text-slate-500 mt-1">No referrals match the current criteria.</p>
                    </td>
                  </tr>
                ) : (
                  filteredReferrals.map((ref) => {
                    const prog = getProgramDisplay(ref.programId, ref.programAcronym, ref.programName);
                    return (
                      <tr key={ref.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                          <button
                            onClick={() => openReferralModal(ref)}
                            className="hover:underline cursor-pointer text-left"
                          >
                            {ref.referenceNumber}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{ref.ofwName}</div>
                          <div className="text-[11px] text-slate-500">{ref.ofwMunicipalityCity}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span 
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200"
                            title={prog.name}
                          >
                            {prog.acronym}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-medium text-slate-800">{ref.concernCategory}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1" title={ref.concern}>
                            {ref.concern}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {getSourceBadge(ref.source || 'OHDOS')}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">
                            {ref.assignedDmwPersonnelName || 'Unassigned'}
                          </div>
                          {ref.assignedDmwPersonnelId === currentUser.id && (
                            <span className="text-[10px] text-blue-700 font-semibold">(Assigned to you)</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                          {new Date(ref.dateSubmitted || ref.dateUpdated).toLocaleDateString()} {new Date(ref.dateSubmitted || ref.dateUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {getStatusBadge(ref.status)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openReferralModal(ref)}
                              className="text-xs bg-blue-800 hover:bg-blue-700 text-white font-semibold px-2.5 py-1.5 rounded shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1"
                              title="View full referral details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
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
      )}

      {/* TABLE 4: DEDICATED WALK-IN CLIENTS VIEW (Preserves Oldest Arrival First) */}
      {activeTab === 'walk-ins' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-700" />
              <span>Dedicated Walk-in Clients Table (PACD Arrival Queue Order)</span>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Sorted: Oldest Arrival First
              </span>
              <span>Showing {filteredWalkIns.length} of {walkInsList.length} walk-ins</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3 whitespace-nowrap">Queue</th>
                  <th className="py-3 px-3 whitespace-nowrap">Ticket No.</th>
                  <th className="py-3 px-4">Client Name</th>
                  <th className="py-3 px-3">Program</th>
                  <th className="py-3 px-4">Concern</th>
                  <th className="py-3 px-3">PACD Personnel</th>
                  <th className="py-3 px-3 whitespace-nowrap">Arrival Date / Time</th>
                  <th className="py-3 px-3">Assigned Focal</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-800 mb-2"></div>
                      <p className="text-xs">Loading walk-in queue records...</p>
                    </td>
                  </tr>
                ) : filteredWalkIns.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">No walk-in clients found</p>
                      <p className="text-xs text-slate-500 mt-1">No PACD walk-in records found for your authorized programs.</p>
                    </td>
                  </tr>
                ) : (
                  filteredWalkIns.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold font-mono inline-flex items-center justify-center text-xs">
                          {w.queueNumber}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                        <button
                          onClick={() => openWalkInModal(w)}
                          className="hover:underline cursor-pointer text-left"
                        >
                          {w.ticketNumber}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{w.clientName}</div>
                        <div className="text-[11px] text-slate-500">{w.contactNumber}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span 
                          className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200"
                          title={w.programName}
                        >
                          {w.programAcronym || 'Program'}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-800">{w.concernCategory}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1" title={w.concernDescription}>
                          {w.concernDescription}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {w.encodedByName || 'PACD Desk'}
                      </td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                        {new Date(w.arrivalTime).toLocaleDateString()} {new Date(w.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{w.assignedFocalName || 'Awaiting Focal'}</div>
                        {w.assignedFocalId === currentUser.id && (
                          <span className="text-[10px] text-emerald-700 font-semibold">(Assigned Focal)</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          {getStatusBadge(w.status)}
                          {w.qualificationResult === 'Not Qualified' ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-700 bg-red-100 px-1.5 py-0.5 rounded border border-red-200" title={w.qualificationReason || 'Not Qualified'}>
                              ✕ Not Qualified
                            </span>
                          ) : w.qualificationResult === 'Qualified' ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200">
                              ✓ Qualified (For Call)
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setPendingRecordToAssess({
                                id: w.id,
                                referenceNumber: w.ticketNumber,
                                sourceType: 'PACD Walk-in',
                                source: 'PACD',
                                ofwId: w.ofwId,
                                clientName: w.clientName,
                                contactNumber: w.contactNumber,
                                email: w.email,
                                municipalityCity: w.municipalityCity,
                                programId: w.programId,
                                programName: w.programName,
                                programAcronym: w.programAcronym,
                                concernDescription: w.concernDescription
                              });
                            }}
                            className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-semibold px-2.5 py-1.5 rounded transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                            title="Assess Program Qualification (BPBH / AKSYON / LDAP)"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-800" />
                            <span>Assess / Qualify</span>
                          </button>
                          <button
                            onClick={() => openWalkInModal(w)}
                            className="text-xs bg-emerald-800 hover:bg-emerald-700 text-white font-semibold px-3 py-1.5 rounded shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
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
      )}

      {/* MODAL 1: INQUIRY / REFERRAL DETAIL MODAL */}
      {selectedReferral && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full border border-slate-300 overflow-hidden my-8">
            <div className="bg-blue-950 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-blue-300 font-mono flex items-center gap-2">
                  <span>DMW PROGRAM RECORD</span>
                  <span>•</span>
                  <span>{selectedReferral.recordType || 'Referral'}</span>
                  <span>•</span>
                  <span>Source: {selectedReferral.source || 'OHDOS'}</span>
                </div>
                <h3 className="font-bold text-lg font-mono flex items-center gap-2 mt-0.5">
                  <span>{selectedReferral.referenceNumber}</span>
                  {selectedReferral.specialTrackingCode && (
                    <span className="text-xs bg-blue-900 text-blue-200 px-2 py-0.5 rounded font-normal">
                      Tracking Code: {selectedReferral.specialTrackingCode}
                    </span>
                  )}
                </h3>
              </div>
              <button
                onClick={() => setSelectedReferral(null)}
                className="text-slate-300 hover:text-white p-1 rounded cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateReferral} className="p-6 space-y-4 text-xs sm:text-sm">
              {statusSuccessNote && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{statusSuccessNote}</span>
                </div>
              )}

              {/* PROGRAM FOCAL vs ASSIGNED HANDLER SEPARATION BANNER */}
              {(() => {
                const isHandler = selectedReferral.assignedDmwPersonnelId === currentUser.id || currentUser.role === 'Administrator';
                const matchedProg = focalPrograms.find(p => p.id === selectedReferral.programId);
                const isFocalForProgram = userFocalProgramIds.includes(selectedReferral.programId || '');

                if (!isHandler && isFocalForProgram) {
                  return (
                    <div className="p-3 bg-blue-50 border-l-4 border-blue-700 rounded-r text-blue-950 text-xs">
                      <div className="font-bold flex items-center gap-1.5">
                        <Compass className="w-4 h-4 text-blue-700" />
                        <span>Program Focal Oversight Access</span>
                      </div>
                      <p className="mt-1 text-slate-700">
                        You are viewing this record because you are an authorized Program Focal for{' '}
                        <strong>{matchedProg?.name || selectedReferral.programName || 'this DMW Program'}</strong>.
                        Official case disposition and resolution is handled by the assigned personnel:{' '}
                        <strong>{selectedReferral.assignedDmwPersonnelName || 'Assigned Officer'}</strong>.
                      </p>
                    </div>
                  );
                } else if (isHandler) {
                  return (
                    <div className="p-2.5 bg-emerald-50 border-l-4 border-emerald-600 rounded-r text-emerald-950 text-xs flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span><strong>You are the Assigned Case Handler</strong> — authorized to update status, record actions taken, and resolve this case.</span>
                    </div>
                  );
                }
                return null;
              })()}

              {/* OFW Information */}
              <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 uppercase tracking-wider">OFW / Client Profile</span>
                  <span className="text-slate-500">Source: {selectedReferral.source || 'OHDOS'} ({selectedReferral.ohdosName || 'Frontline'})</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><strong>Name:</strong> {selectedReferral.ofwName}</div>
                  <div><strong>Contact:</strong> {selectedReferral.ofwContact}</div>
                  <div><strong>Email:</strong> {selectedReferral.ofwEmail}</div>
                  <div><strong>Location:</strong> {selectedReferral.ofwMunicipalityCity}</div>
                </div>

                <div className="pt-2 border-t border-slate-200 text-xs">
                  <div className="flex items-center gap-2 mb-1">
                    <strong>Program:</strong>
                    <span className="font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {selectedReferral.programName || 'Approved DMW Program'} ({selectedReferral.programAcronym || 'Program'})
                    </span>
                  </div>
                  <strong>Concern Category:</strong> {selectedReferral.concernCategory}
                  <p className="mt-1 text-slate-700 bg-white p-2.5 rounded border border-slate-200">
                    {selectedReferral.concern}
                  </p>
                </div>
              </div>

              {/* Attached Supporting Documents */}
              <div>
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Supporting Documents ({selectedReferral.documents?.length || 0})</span>
                  <span className="text-[10px] text-slate-400">Available to authorized program personnel</span>
                </div>
                {(!selectedReferral.documents || selectedReferral.documents.length === 0) ? (
                  <div className="text-xs text-slate-500 italic p-2 bg-slate-50 rounded border">
                    No attached files for this record.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {selectedReferral.documents.map((doc, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 border rounded text-xs">
                        <div className="flex items-center gap-2 font-mono text-slate-800">
                          <FileText className="w-3.5 h-3.5 text-blue-700" />
                          <span>{doc.fileName}</span>
                          <span className="text-slate-400 text-[10px]">({doc.fileSize})</span>
                        </div>
                        <span className="text-[10px] text-emerald-700 font-semibold">Authorized View</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Follow-up Tickets (Requirement 14) */}
              {selectedReferral.followUps && selectedReferral.followUps.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                    <span>Associated Follow-up Tickets ({selectedReferral.followUps.length})</span>
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {selectedReferral.followUps.map((fu, idx) => (
                      <div key={idx} className="p-2.5 bg-amber-50/60 border border-amber-200 rounded text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-950">From: {fu.senderName} ({fu.senderRole})</span>
                          <span className="text-[10px] text-slate-500">{new Date(fu.dateSubmitted).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-800 bg-white p-2 rounded border border-amber-100">{fu.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* EDITING WORKFLOW OR OVERSIGHT MODE */}
              {(() => {
                const isHandler = selectedReferral.assignedDmwPersonnelId === currentUser.id || currentUser.role === 'Administrator';

                if (isHandler) {
                  return (
                    <div className="space-y-3 pt-2 border-t border-slate-200">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                            Update Status <span className="text-red-600">*</span>
                          </label>
                          <select
                            value={targetStatus}
                            onChange={(e) => setTargetStatus(e.target.value as ReferralStatus)}
                            className="w-full border border-slate-300 rounded px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-700 font-semibold"
                          >
                            <option value="Submitted">Submitted</option>
                            <option value="Assigned">Assigned</option>
                            <option value="Under Review">Under Review</option>
                            <option value="Action Taken">Action Taken</option>
                            <option value="For Additional Information">For Additional Information</option>
                            <option value="Resolved">Resolved (Triggers Feedback Email)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                            Public Response (Visible to OFW Tracker)
                          </label>
                          <input
                            type="text"
                            value={responseMsg}
                            onChange={(e) => setResponseMsg(e.target.value)}
                            placeholder="e.g. Your concern is currently under review by our program focal team."
                            className="w-full border border-slate-300 rounded px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-700"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                          Record Action Taken:
                        </label>
                        <textarea
                          rows={2}
                          value={actionTaken}
                          onChange={(e) => setActionTaken(e.target.value)}
                          placeholder="e.g. Screened documents, coordinated with DepEd/PESO, scheduled interview..."
                          className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                          Internal Remarks / Specific Information Requested:
                        </label>
                        <textarea
                          rows={2}
                          value={internalRemarks}
                          onChange={(e) => setInternalRemarks(e.target.value)}
                          placeholder="Internal remarks for case file or OHDOS coordination..."
                          className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                        />
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div className="space-y-3 pt-2 border-t border-slate-200">
                      <div className="bg-slate-50 p-3 rounded border border-slate-200 space-y-2">
                        <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Current Action & Official Response
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div><strong>Status:</strong> {getStatusBadge(selectedReferral.status)}</div>
                          <div><strong>Assigned Handler:</strong> {selectedReferral.assignedDmwPersonnelName || 'Unassigned'}</div>
                        </div>
                        {selectedReferral.actionTaken && (
                          <div className="text-xs">
                            <strong>Action Taken:</strong>
                            <p className="text-slate-700 mt-0.5">{selectedReferral.actionTaken}</p>
                          </div>
                        )}
                        {selectedReferral.response && (
                          <div className="text-xs">
                            <strong>Public Response:</strong>
                            <p className="text-slate-700 mt-0.5">{selectedReferral.response}</p>
                          </div>
                        )}
                        {selectedReferral.remarks && (
                          <div className="text-xs">
                            <strong>Internal Remarks:</strong>
                            <p className="text-slate-600 italic mt-0.5 whitespace-pre-line">{selectedReferral.remarks}</p>
                          </div>
                        )}
                      </div>

                      {/* Program Focal Collaboration Note */}
                      <div>
                        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 flex items-center justify-between">
                          <span>Add Program Focal Collaboration Note:</span>
                          <span className="text-[10px] text-slate-500 font-normal">Appends to internal case remarks for handler review</span>
                        </label>
                        <textarea
                          rows={2}
                          value={focalNote}
                          onChange={(e) => setFocalNote(e.target.value)}
                          placeholder="Add advice or notes as Program Focal (e.g. Reviewed requirements, verified eligibility under LDAP)..."
                          className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                        />
                      </div>
                    </div>
                  );
                }
              })()}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <div className="text-[11px] text-slate-500">
                  {targetStatus === 'Resolved' && (
                    <span className="text-emerald-700 font-semibold">
                      ● Marking as Resolved will generate Section 15 feedback notification email.
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEndorseTargetRecord({
                        record: selectedReferral,
                        type: 'Referral'
                      });
                    }}
                    className="bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs px-3.5 py-2 rounded shadow-xs flex items-center gap-1.5 cursor-pointer mr-2"
                    title="Endorse OFW to partner agency (DSWD, TESDA, DOH, LGU, etc.)"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Endorse to Agency</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingRecordToAssess({
                        id: selectedReferral.id,
                        referenceNumber: selectedReferral.referenceNumber,
                        sourceType: 'OHDOS Referral',
                        source: selectedReferral.source || 'OHDOS',
                        ofwId: selectedReferral.ofwId,
                        clientName: selectedReferral.ofwName,
                        contactNumber: selectedReferral.ofwContact,
                        email: selectedReferral.ofwEmail,
                        municipalityCity: selectedReferral.ofwMunicipalityCity,
                        programId: selectedReferral.programId,
                        programName: selectedReferral.programName,
                        programAcronym: selectedReferral.programAcronym,
                        concernDescription: selectedReferral.concern
                      });
                    }}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3.5 py-2 rounded shadow-xs flex items-center gap-1.5 cursor-pointer mr-2"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Assess Program Qualification</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedReferral(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={updating}
                    className="bg-blue-800 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold text-xs px-5 py-2 rounded shadow-sm transition-colors cursor-pointer"
                  >
                    {updating ? 'Saving...' : 'Save Updates'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: WALK-IN DETAIL MODAL */}
      {selectedWalkIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full border border-slate-300 overflow-hidden my-8">
            <div className="bg-emerald-950 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-emerald-300 font-mono flex items-center gap-2">
                  <span>PACD WALK-IN CLIENT RECORD</span>
                  <span>•</span>
                  <span>Queue #{selectedWalkIn.queueNumber}</span>
                </div>
                <h3 className="font-bold text-lg font-mono flex items-center gap-2 mt-0.5">
                  <span>{selectedWalkIn.ticketNumber}</span>
                  <span className="text-xs bg-emerald-900 text-emerald-200 px-2 py-0.5 rounded font-normal">
                    Code: {selectedWalkIn.trackingCode}
                  </span>
                </h3>
              </div>
              <button
                onClick={() => setSelectedWalkIn(null)}
                className="text-slate-300 hover:text-white p-1 rounded cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateWalkIn} className="p-6 space-y-4 text-xs sm:text-sm">
              {statusSuccessNote && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{statusSuccessNote}</span>
                </div>
              )}

              {/* Focal Person Awareness Banner */}
              <div className="p-3 bg-blue-50 border-l-4 border-blue-700 rounded-r text-blue-950 text-xs">
                <div className="font-bold flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-blue-700" />
                  <span>Program Focal View: {selectedWalkIn.programName} ({selectedWalkIn.programAcronym})</span>
                </div>
                <p className="mt-1 text-slate-700">
                  Encoded by PACD: <strong>{selectedWalkIn.encodedByName || 'PACD Desk'}</strong> • Arrival: <strong>{new Date(selectedWalkIn.arrivalTime).toLocaleString()}</strong> • Assigned Focal: <strong>{selectedWalkIn.assignedFocalName || 'Awaiting Focal'}</strong>
                </p>
              </div>

              {/* Client Profile */}
              <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 uppercase tracking-wider text-xs block">Client & OFW Details</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><strong>Client Name:</strong> {selectedWalkIn.clientName}</div>
                  <div><strong>Contact No.:</strong> {selectedWalkIn.contactNumber}</div>
                  <div><strong>Email:</strong> {selectedWalkIn.email || 'None registered'}</div>
                  <div><strong>Address:</strong> {selectedWalkIn.address}</div>
                  <div><strong>Municipality/City:</strong> {selectedWalkIn.municipalityCity}</div>
                  <div><strong>Country of Employment:</strong> {selectedWalkIn.countryOfEmployment || 'N/A'}</div>
                  <div><strong>Passport:</strong> {selectedWalkIn.passportNumber || 'N/A'}</div>
                  <div><strong>OFW Category:</strong> {selectedWalkIn.ofwCategory || 'General'}</div>
                </div>

                <div className="pt-2 border-t border-slate-200 text-xs">
                  <strong>Concern Category:</strong> {selectedWalkIn.concernCategory}
                  <p className="mt-1 text-slate-700 bg-white p-2.5 rounded border border-slate-200">
                    {selectedWalkIn.concernDescription}
                  </p>
                </div>
              </div>

              {/* Status & Remarks Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                    Walk-in Status
                  </label>
                  <select
                    value={walkInStatus}
                    onChange={(e) => setWalkInStatus(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-emerald-700 font-semibold"
                  >
                    <option value="Waiting">Waiting</option>
                    <option value="Referred">Referred</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Action Taken">Action Taken</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                    Assigned Focal
                  </label>
                  <input
                    type="text"
                    disabled
                    value={selectedWalkIn.assignedFocalName || 'Awaiting Focal'}
                    className="w-full border border-slate-200 bg-slate-100 rounded px-3 py-2 text-xs text-slate-700 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                  Additional Focal Remarks:
                </label>
                <textarea
                  rows={2}
                  value={walkInRemarks}
                  onChange={(e) => setWalkInRemarks(e.target.value)}
                  placeholder="Record interview notes or focal remarks for this walk-in client..."
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-emerald-700 bg-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingRecordToAssess({
                      id: selectedWalkIn.id,
                      referenceNumber: selectedWalkIn.ticketNumber,
                      sourceType: 'PACD Walk-in',
                      source: 'PACD',
                      ofwId: selectedWalkIn.ofwId,
                      clientName: selectedWalkIn.clientName,
                      contactNumber: selectedWalkIn.contactNumber,
                      email: selectedWalkIn.email,
                      municipalityCity: selectedWalkIn.municipalityCity,
                      programId: selectedWalkIn.programId,
                      programName: selectedWalkIn.programName,
                      programAcronym: selectedWalkIn.programAcronym,
                      concernDescription: selectedWalkIn.concernDescription
                    });
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3.5 py-2 rounded shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Assess Program Qualification</span>
                </button>

                <div className="flex gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setSelectedWalkIn(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={updating}
                    className="bg-emerald-800 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-bold text-xs px-5 py-2 rounded shadow-sm transition-colors cursor-pointer"
                  >
                    {updating ? 'Saving...' : 'Update Walk-In'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add to Pending / For Call List Modal */}
      <AddToPendingModal
        isOpen={!!pendingRecordToAssess}
        onClose={() => setPendingRecordToAssess(null)}
        currentUser={currentUser}
        sourceRecord={pendingRecordToAssess}
        onSuccess={() => {
          loadAllWorkload();
          if (selectedReferral) {
            onReferralUpdated?.(selectedReferral);
          }
        }}
      />

      {/* Agency Endorsement Modal */}
      {endorseTargetRecord && (
        <AgencyEndorsementModal
          isOpen={true}
          currentUser={currentUser}
          parentRecord={endorseTargetRecord.record}
          parentType={endorseTargetRecord.type}
          onClose={() => setEndorseTargetRecord(null)}
          onSuccess={() => {
            setEndorseTargetRecord(null);
            loadAllWorkload();
          }}
        />
      )}
    </div>
  );
};
