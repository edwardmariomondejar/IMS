/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Phone,
  PhoneCall,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  Compass,
  ArrowLeft,
  RefreshCw,
  Filter,
  FileText,
  Calendar,
  Layers,
  CheckSquare,
  ShieldCheck,
  ShieldAlert,
  ChevronRight,
  ExternalLink,
  PlusCircle,
  MessageSquare,
  Printer,
  ChevronDown,
  X
} from 'lucide-react';
import { api } from '../../services/api';
import { 
  User, 
  ProgramPendingClient, 
  DMWProgram, 
  ContactHistoryEntry, 
  PendingClientStatus, 
  QualificationStatus 
} from '../../types';

interface ProgramPendingListViewProps {
  currentUser: User;
  activeProgramAcronym?: 'BPBH' | 'AKSYON' | 'LDAP';
  onNavigateBack?: () => void;
  onSelectProgram?: (acronym: 'BPBH' | 'AKSYON' | 'LDAP') => void;
}

export const ProgramPendingListView: React.FC<ProgramPendingListViewProps> = ({
  currentUser,
  activeProgramAcronym = 'LDAP',
  onNavigateBack,
  onSelectProgram
}) => {
  const [selectedAcronym, setSelectedAcronym] = useState<'BPBH' | 'AKSYON' | 'LDAP'>(activeProgramAcronym);
  const [clients, setClients] = useState<ProgramPendingClient[]>([]);
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [focalPrograms, setFocalPrograms] = useState<DMWProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('For Call');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // Modals
  const [selectedClientForContact, setSelectedClientForContact] = useState<ProgramPendingClient | null>(null);
  const [selectedClientForProceed, setSelectedClientForProceed] = useState<ProgramPendingClient | null>(null);
  const [selectedClientForDetails, setSelectedClientForDetails] = useState<ProgramPendingClient | null>(null);

  // Form states for Contact modal
  const [dateContacted, setDateContacted] = useState<string>(new Date().toISOString().split('T')[0]);
  const [contactMethod, setContactMethod] = useState<'Phone Call' | 'SMS' | 'Email' | 'In-Person / Desk'>('Phone Call');
  const [contactResult, setContactResult] = useState<string>('Successfully Contacted');
  const [contactRemarks, setContactRemarks] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [newPendingStatus, setNewPendingStatus] = useState<string>('Contacted');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Form states for Proceed modal
  const [proceedStatus, setProceedStatus] = useState<'For Processing' | 'Completed'>('For Processing');
  const [proceedRemarks, setProceedRemarks] = useState('');

  useEffect(() => {
    setSelectedAcronym(activeProgramAcronym);
  }, [activeProgramAcronym]);

  useEffect(() => {
    loadData();
  }, [selectedAcronym]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allProgs, myFocals, pendingList] = await Promise.all([
        api.getPrograms(),
        api.getMyFocalPrograms().catch(() => [] as DMWProgram[]),
        api.getPendingClients({ programAcronym: selectedAcronym }).catch(() => [] as ProgramPendingClient[])
      ]);
      setPrograms(allProgs);
      setFocalPrograms(myFocals);
      setClients(pendingList);
    } catch (e) {
      console.error('Failed to load program pending list:', e);
    } finally {
      setLoading(false);
    }
  };

  // Find target program object
  const currentProgram = programs.find(p => {
    if (selectedAcronym === 'AKSYON') {
      return p.name.toLowerCase().includes('aksyon') || p.acronym === 'AKSYON' || p.acronym === '—';
    }
    return p.acronym?.toUpperCase() === selectedAcronym;
  });

  // Verify access authorization
  const isAuthorized = 
    currentUser.role === 'Administrator' || 
    focalPrograms.some(fp => fp.id === currentProgram?.id || fp.acronym?.toUpperCase() === selectedAcronym);

  // Program title config
  const programDetails = {
    BPBH: {
      title: 'BPBH — For Call List',
      fullTitle: 'Balik Pinay, Balik Hanapbuhay',
      acronym: 'BPBH',
      division: 'Welfare and Reintegration Division',
      description: 'Returning female OFWs assessed and qualified for livelihood starter kit packages, queued For Call when funding, slots, or program availability allows processing.'
    },
    AKSYON: {
      title: 'AKSYON — For Call List',
      fullTitle: 'AKSYON Emergency Fund',
      acronym: 'AKSYON',
      division: 'Protection Division',
      description: 'Distressed OFWs and families assessed and cleared for emergency financial relief, medical rescue, or repatriation grants queued For Call when disbursement allows.'
    },
    LDAP: {
      title: 'LDAP — For Call List',
      fullTitle: 'Livelihood Development Assistance Program',
      acronym: 'LDAP',
      division: 'Welfare and Reintegration Division',
      description: 'Returning undocumented or distressed OFWs evaluated and qualified for micro-enterprise livelihood capital, queued For Call when program funding allows.'
    }
  }[selectedAcronym];

  // Filtering
  const filteredClients = clients.filter(c => {
    // Unqualified clients must NEVER appear in the For Call or Pending list
    if (c.qualificationStatus === 'Not Qualified' || c.pendingStatus === 'Not Qualified') {
      return false;
    }
    if (statusFilter !== 'all' && c.pendingStatus?.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (priorityFilter !== 'all' && c.priority?.toLowerCase() !== priorityFilter.toLowerCase()) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        c.ofwName.toLowerCase().includes(q) ||
        c.ofwContact.includes(q) ||
        c.sourceReferenceNumber?.toLowerCase().includes(q) ||
        c.ofwMunicipalityCity?.toLowerCase().includes(q) ||
        c.reasonForPending?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Metrics
  const totalInQueue = clients.length;
  const pendingFundingCount = clients.filter(c => c.pendingStatus === 'Pending Funding').length;
  const pendingSlotCount = clients.filter(c => c.pendingStatus === 'Pending Slot').length;
  const forCallCount = clients.filter(c => c.pendingStatus === 'For Call').length;
  const contactedCount = clients.filter(c => c.pendingStatus === 'Contacted').length;
  const processingCount = clients.filter(c => c.pendingStatus === 'For Processing').length;
  const completedCount = clients.filter(c => c.pendingStatus === 'Completed').length;

  const handleProgramSwitch = (acro: 'BPBH' | 'AKSYON' | 'LDAP') => {
    setSelectedAcronym(acro);
    onSelectProgram?.(acro);
  };

  // Submit Contact Log
  const handleSubmitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientForContact) return;
    if (!contactRemarks.trim()) {
      setActionError('Please provide notes/remarks on the contact attempt.');
      return;
    }

    setSubmittingAction(true);
    setActionError(null);
    try {
      await api.recordPendingClientContact(selectedClientForContact.id, {
        dateContacted,
        method: contactMethod,
        result: contactResult,
        remarks: contactRemarks.trim(),
        nextFollowUpDate: nextFollowUpDate || undefined,
        newPendingStatus
      });

      setSelectedClientForContact(null);
      setContactRemarks('');
      setNextFollowUpDate('');
      loadData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to record contact attempt.');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Submit Proceed / Service Completed
  const handleSubmitProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientForProceed) return;

    setSubmittingAction(true);
    setActionError(null);
    try {
      await api.proceedPendingClientProcessing(selectedClientForProceed.id, {
        status: proceedStatus,
        remarks: proceedRemarks.trim()
      });

      setSelectedClientForProceed(null);
      setProceedRemarks('');
      loadData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to update processing status.');
    } finally {
      setSubmittingAction(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Pending Funding':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Pending Slot':
        return 'bg-purple-100 text-purple-900 border-purple-300';
      case 'For Call':
        return 'bg-cyan-100 text-cyan-900 border-cyan-300 font-bold';
      case 'Contacted':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'For Processing':
        return 'bg-indigo-100 text-indigo-900 border-indigo-300 font-bold';
      case 'Completed':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300 font-bold';
      case 'Unable to Contact':
      case 'Declined':
      case 'Withdrawn':
        return 'bg-rose-100 text-rose-900 border-rose-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Top Breadcrumb & Return to Dashboard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          {onNavigateBack && (
            <button
              onClick={onNavigateBack}
              className="p-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-md transition-colors cursor-pointer shadow-xs"
              title="Return to Dashboard / Assigned Inquiries"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-blue-900 uppercase tracking-wider">
                Program Management Tables
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-xs text-slate-500 font-medium">Region XII Focal Operations</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 leading-tight">
              {programDetails.title}
            </h1>
          </div>
        </div>

        {/* Refresh & Program Quick Switcher */}
        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2 rounded-md shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => window.print()}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2 rounded-md shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            title="Print Call Queue Sheet"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print Call List</span>
          </button>
        </div>
      </div>

      {/* Program Selector Tabs - BPBH | AKSYON | LDAP */}
      <div className="bg-slate-200 p-1.5 rounded-lg flex flex-wrap gap-1.5 mb-6">
        {(['BPBH', 'AKSYON', 'LDAP'] as const).map((acro) => {
          const isSelected = selectedAcronym === acro;
          const progObj = programs.find(p => {
            if (acro === 'AKSYON') return p.name.toLowerCase().includes('aksyon') || p.acronym === 'AKSYON' || p.acronym === '—';
            return p.acronym?.toUpperCase() === acro;
          });
          const hasFocalAccess = currentUser.role === 'Administrator' || focalPrograms.some(fp => fp.id === progObj?.id);

          return (
            <button
              key={acro}
              onClick={() => handleProgramSwitch(acro)}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-2xs ${
                isSelected
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900'
              }`}
            >
              <span>{acro} Pending / For Call List</span>
              {hasFocalAccess ? (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isSelected ? 'bg-amber-400 text-slate-950' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  Focal
                </span>
              ) : (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-500 font-medium">
                  Restricted
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Institutional Program Info Banner */}
      <div className="bg-white border-l-4 border-blue-900 border-y border-r border-slate-200 rounded-lg p-4 mb-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-900 border border-blue-200">
                {programDetails.acronym}
              </span>
              <h2 className="text-base font-bold text-slate-900">
                {programDetails.fullTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-4xl">
              {programDetails.description}
            </p>

            {/* Workflow Progression Path */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-600">
              <span className="text-slate-400 font-bold uppercase tracking-wider">Workflow:</span>
              <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">1. Intake & Assessment</span>
              <span className="text-slate-400">→</span>
              <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded border border-emerald-300 font-bold">2. Qualified</span>
              <span className="text-slate-400">→</span>
              <span className="bg-cyan-100 text-cyan-900 px-2 py-0.5 rounded border border-cyan-300 font-bold">3. For Call</span>
              <span className="text-slate-400">→</span>
              <span className="bg-blue-100 text-blue-900 px-2 py-0.5 rounded border border-blue-300 font-bold">4. Contacted</span>
              <span className="text-slate-400">→</span>
              <span className="bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded border border-indigo-300 font-bold">5. For Processing</span>
              <span className="text-slate-400">→</span>
              <span className="bg-emerald-800 text-white px-2 py-0.5 rounded font-bold">6. Completed</span>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Assigned Focals:
            </div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">
              {currentProgram?.programFocalNames?.join(', ') || currentProgram?.programFocalName || 'Configured DMW Focals'}
            </div>
            <div className="text-[11px] text-slate-500">
              {programDetails.division}
            </div>
          </div>
        </div>
      </div>

      {/* Access Restriction Guard Check */}
      {!isAuthorized ? (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-8 text-center max-w-2xl mx-auto my-8">
          <div className="w-12 h-12 bg-amber-100 text-amber-800 rounded-full flex items-center justify-center mx-auto mb-3">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Access Restricted</h3>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            You are logged in as <strong>{currentUser.fullName}</strong>. You are not configured as an active Program Focal for <strong>{programDetails.fullTitle} ({selectedAcronym})</strong>.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Program focal access is restricted exclusively to authorized focal personnel assigned to this program and Administrators.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              onClick={() => {
                // Switch to a program the user is actually a focal for
                const myFirst = focalPrograms.find(fp => ['BPBH', 'AKSYON', 'LDAP'].includes(fp.acronym || ''));
                if (myFirst && myFirst.acronym) {
                  setSelectedAcronym(myFirst.acronym as any);
                } else {
                  setSelectedAcronym('LDAP');
                }
              }}
              className="bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs px-4 py-2 rounded-md transition-colors cursor-pointer"
            >
              Switch to My Authorized Focal Program
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mb-6">
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Waiting</span>
              <div className="text-2xl font-extrabold text-slate-900 mt-0.5 font-mono">{totalInQueue}</div>
              <span className="text-[10px] text-slate-400">Assessed & qualified</span>
            </div>

            <div className="bg-white p-3 rounded-lg border border-amber-200 shadow-xs">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Pending Funding</span>
              <div className="text-2xl font-extrabold text-amber-700 mt-0.5 font-mono">{pendingFundingCount}</div>
              <span className="text-[10px] text-amber-600">Awaiting tranche</span>
            </div>

            <div className="bg-white p-3 rounded-lg border border-purple-200 shadow-xs">
              <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider block">Pending Slot</span>
              <div className="text-2xl font-extrabold text-purple-700 mt-0.5 font-mono">{pendingSlotCount}</div>
              <span className="text-[10px] text-purple-600">Awaiting batch slot</span>
            </div>

            <div className="bg-white p-3 rounded-lg border border-cyan-200 shadow-xs">
              <span className="text-[10px] font-bold text-cyan-800 uppercase tracking-wider block">For Call</span>
              <div className="text-2xl font-extrabold text-cyan-700 mt-0.5 font-mono">{forCallCount}</div>
              <span className="text-[10px] text-cyan-600">Ready to contact</span>
            </div>

            <div className="bg-white p-3 rounded-lg border border-blue-200 shadow-xs">
              <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Contacted</span>
              <div className="text-2xl font-extrabold text-blue-700 mt-0.5 font-mono">{contactedCount}</div>
              <span className="text-[10px] text-blue-600">Confirmed response</span>
            </div>

            <div className="bg-white p-3 rounded-lg border border-emerald-200 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Completed</span>
              <div className="text-2xl font-extrabold text-emerald-700 mt-0.5 font-mono">{completedCount + processingCount}</div>
              <span className="text-[10px] text-emerald-600">Service disbursed</span>
            </div>
          </div>

          {/* Workflow Callout Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 mb-6 text-xs text-blue-900 flex items-start gap-3">
            <PhoneCall className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Prioritized Contact Queue (FIFO): </span>
              <span>
                These clients have already been evaluated and identified as eligible for {programDetails.acronym}. When funding or slots open, call the clients waiting longest first, log their response, and proceed to program processing.
              </span>
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by OFW Name, Reference No, Contact, Municipality..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <span className="font-semibold">Status:</span>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:ring-1 focus:ring-blue-500 font-semibold text-slate-800"
              >
                <option value="For Call">For Call ({forCallCount}) [Default]</option>
                <option value="all">All Statuses ({totalInQueue})</option>
                <option value="Contacted">Contacted ({contactedCount})</option>
                <option value="For Processing">For Processing ({processingCount})</option>
                <option value="Pending Funding">Pending Funding ({pendingFundingCount})</option>
                <option value="Pending Slot">Pending Slot ({pendingSlotCount})</option>
                <option value="Completed">Completed ({completedCount})</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All Priorities</option>
                <option value="Urgent">Urgent Priority</option>
                <option value="High">High Priority</option>
                <option value="Normal">Normal Priority</option>
              </select>
            </div>
          </div>

          {/* Program Pending / For Call Table */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 w-16 text-center">Queue #</th>
                    <th className="py-3 px-3 min-w-[180px]">OFW / Client</th>
                    <th className="py-3 px-3 min-w-[160px]">Originating Source</th>
                    <th className="py-3 px-3 min-w-[140px]">Date Assessed</th>
                    <th className="py-3 px-3 min-w-[130px]">Assessment Result</th>
                    <th className="py-3 px-3 min-w-[150px]">Pending Status</th>
                    <th className="py-3 px-3 min-w-[160px]">Contact Log</th>
                    <th className="py-3 px-3 min-w-[130px]">Assigned Focal</th>
                    <th className="py-3 px-3 text-right min-w-[190px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-500">
                        <div className="w-6 h-6 border-2 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        <span>Loading {programDetails.title}...</span>
                      </td>
                    </tr>
                  ) : filteredClients.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-500">
                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <div className="font-bold text-slate-700">No OFWs on this Pending / For Call List</div>
                        <p className="text-xs text-slate-400 mt-1">
                          {searchQuery || statusFilter !== 'all'
                            ? 'No records match your active search and filter criteria.'
                            : `Assessed qualified clients for ${selectedAcronym} will appear here when added to the pending queue.`}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((client, index) => {
                      const daysWaiting = Math.floor(
                        (Date.now() - new Date(client.dateAssessed || client.dateAddedToPending).getTime()) / (1000 * 60 * 60 * 24)
                      );

                      return (
                        <tr key={client.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* Queue # / Priority */}
                          <td className="py-3 px-3 text-center align-middle font-mono font-bold text-slate-700">
                            <div className="flex flex-col items-center">
                              <span className="text-sm">{index + 1}</span>
                              {client.priority === 'Urgent' && (
                                <span className="text-[9px] uppercase px-1 py-0.2 bg-red-100 text-red-800 rounded font-bold">
                                  Urgent
                                </span>
                              )}
                              {client.priority === 'High' && (
                                <span className="text-[9px] uppercase px-1 py-0.2 bg-amber-100 text-amber-800 rounded font-bold">
                                  High
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Client Information */}
                          <td className="py-3 px-3 align-middle">
                            <div className="font-bold text-slate-900">{client.ofwName}</div>
                            <div className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{client.ofwContact}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {client.ofwMunicipalityCity || 'Region XII'}
                            </div>
                          </td>

                          {/* Originating Source & Ticket */}
                          <td className="py-3 px-3 align-middle">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                              {client.sourceType}
                            </span>
                            <div className="font-mono text-[11px] font-semibold text-blue-900 mt-1">
                              {client.sourceReferenceNumber || client.sourceRecordId}
                            </div>
                          </td>

                          {/* Date Assessed / Waiting time */}
                          <td className="py-3 px-3 align-middle text-slate-600">
                            <div className="font-medium text-slate-800">
                              {new Date(client.dateAssessed || client.dateAddedToPending).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {daysWaiting === 0 ? 'Added today' : `${daysWaiting} day${daysWaiting > 1 ? 's' : ''} waiting`}
                            </div>
                          </td>

                          {/* Qualification Status */}
                          <td className="py-3 px-3 align-middle">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{client.qualificationStatus}</span>
                            </span>
                            <div className="text-[10px] text-slate-500 mt-1 line-clamp-1" title={client.reasonForPending}>
                              {client.reasonForPending}
                            </div>
                          </td>

                          {/* Pending Status */}
                          <td className="py-3 px-3 align-middle">
                            <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${getStatusBadge(client.pendingStatus)}`}>
                              {client.pendingStatus}
                            </span>
                          </td>

                          {/* Contact Attempts & Last Outcome */}
                          <td className="py-3 px-3 align-middle">
                            {client.contactAttempts > 0 ? (
                              <div>
                                <div className="font-semibold text-slate-800 flex items-center gap-1">
                                  <PhoneCall className="w-3 h-3 text-blue-600" />
                                  <span>{client.contactAttempts} Attempt{client.contactAttempts > 1 ? 's' : ''}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 truncate max-w-[140px]" title={client.contactResult}>
                                  {client.contactResult}
                                </div>
                                {client.lastContactDate && (
                                  <div className="text-[10px] text-slate-400">
                                    Last: {new Date(client.lastContactDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">No contact yet</span>
                            )}
                          </td>

                          {/* Assigned Focal Officer */}
                          <td className="py-3 px-3 align-middle">
                            <div className="font-semibold text-slate-800">
                              {client.assignedFocalName || client.createdByName}
                            </div>
                            <div className="text-[10px] text-slate-400">Program Focal</div>
                          </td>

                          {/* Action Buttons */}
                          <td className="py-3 px-3 align-middle text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Log Contact Call */}
                              <button
                                onClick={() => {
                                  setSelectedClientForContact(client);
                                  setContactRemarks('');
                                  setNextFollowUpDate('');
                                  setDateContacted(new Date().toISOString().split('T')[0]);
                                  setNewPendingStatus(client.pendingStatus === 'For Call' ? 'Contacted' : client.pendingStatus);
                                }}
                                className="px-2.5 py-1.5 rounded bg-blue-900 hover:bg-blue-800 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                                title="Record phone call or contact attempt"
                              >
                                <PhoneCall className="w-3 h-3" />
                                <span>Contact OFW</span>
                              </button>

                              {/* Proceed with Program Processing */}
                              <button
                                onClick={() => {
                                  setSelectedClientForProceed(client);
                                  setProceedRemarks('');
                                  setProceedStatus(client.pendingStatus === 'For Processing' ? 'Completed' : 'For Processing');
                                }}
                                className="px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                                title="Proceed to Program Processing or Complete Service"
                              >
                                <CheckSquare className="w-3 h-3" />
                                <span>Proceed</span>
                              </button>

                              {/* View Details Modal */}
                              <button
                                onClick={() => setSelectedClientForDetails(client)}
                                className="p-1.5 rounded border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                                title="View full history and case details"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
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

            {/* Table Footer */}
            <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                Showing <strong>{filteredClients.length}</strong> of <strong>{clients.length}</strong> {selectedAcronym} pending records
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span>Oldest records sorted first for FIFO queue priority</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* 1. MODAL: Record Call / Contact Attempt */}
      {/* ========================================================================= */}
      {selectedClientForContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="bg-blue-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm">Record Contact Attempt with OFW</h3>
              </div>
              <button
                onClick={() => setSelectedClientForContact(null)}
                className="text-blue-200 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitContact} className="p-5 space-y-4">
              {actionError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
                  {actionError}
                </div>
              )}

              {/* OFW Summary */}
              <div className="bg-slate-50 p-3 rounded-md border border-slate-200 text-xs">
                <div className="font-bold text-slate-900">{selectedClientForContact.ofwName}</div>
                <div className="text-slate-600 flex items-center gap-2 mt-1">
                  <span>Phone: <strong>{selectedClientForContact.ofwContact}</strong></span>
                  <span>•</span>
                  <span>Program: <strong>{selectedAcronym}</strong></span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Reason for pending: {selectedClientForContact.reasonForPending}
                </div>
              </div>

              {/* Date Contacted & Contact Method */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Date Contacted <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={dateContacted}
                    onChange={(e) => setDateContacted(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white font-semibold text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Contact Method <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={contactMethod}
                    onChange={(e) => setContactMethod(e.target.value as any)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Phone Call">Phone Call</option>
                    <option value="SMS">SMS Notification</option>
                    <option value="Email">Email</option>
                    <option value="In-Person / Desk">In-Person / Office Desk</option>
                  </select>
                </div>
              </div>

              {/* Contact Result */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Contact Result / Outcome <span className="text-red-500">*</span>
                </label>
                <select
                  value={contactResult}
                  onChange={(e) => {
                    const val = e.target.value;
                    setContactResult(val);
                    if (val.includes('Successfully Contacted') || val === 'OFW Agreed to Proceed') {
                      setNewPendingStatus('Contacted');
                    }
                  }}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white font-semibold text-blue-900"
                >
                  <option value="Successfully Contacted - Confirmed Available">Successfully Contacted - Confirmed Available</option>
                  <option value="OFW Agreed to Proceed">OFW Agreed to Proceed</option>
                  <option value="No Answer / Ringing Only">No Answer / Ringing Only</option>
                  <option value="Number Unreachable / Out of Coverage">Number Unreachable / Out of Coverage</option>
                  <option value="OFW Requested Callback">OFW Requested Callback</option>
                  <option value="OFW Declined / Withdrawn">OFW Declined / Withdrawn</option>
                </select>
              </div>

              {/* Status Update Option */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Update Pending Status After Contact
                </label>
                <select
                  value={newPendingStatus}
                  onChange={(e) => setNewPendingStatus(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Contacted">Contacted (Awaiting Proceeding)</option>
                  <option value="For Call">Keep as 'For Call'</option>
                  <option value="For Processing">Move to 'For Processing'</option>
                  <option value="Unable to Contact">Unable to Contact</option>
                  <option value="Declined">Declined</option>
                  <option value="Withdrawn">Withdrawn</option>
                </select>
              </div>

              {/* Notes / Remarks */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Call Notes / Remarks <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={contactRemarks}
                  onChange={(e) => setContactRemarks(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-blue-500"
                  placeholder="Record summary of conversation with OFW, schedule confirmed, or reason for callback..."
                  required
                />
              </div>

              {/* Next Follow-up Date */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Next Follow-up Date (Optional)
                </label>
                <input
                  type="date"
                  value={nextFollowUpDate}
                  onChange={(e) => setNextFollowUpDate(e.target.value)}
                  className="w-full text-xs px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedClientForContact(null)}
                  className="px-3.5 py-1.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-4 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-md flex items-center gap-1.5"
                >
                  {submittingAction ? 'Saving...' : 'Save Contact Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MODAL: Proceed with Program Processing / Completed */}
      {/* ========================================================================= */}
      {selectedClientForProceed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="bg-emerald-800 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-amber-300" />
                <h3 className="font-bold text-sm">Proceed with Program Service Delivery</h3>
              </div>
              <button
                onClick={() => setSelectedClientForProceed(null)}
                className="text-emerald-200 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitProceed} className="p-5 space-y-4">
              {actionError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
                  {actionError}
                </div>
              )}

              <div className="bg-slate-50 p-3 rounded-md border border-slate-200 text-xs">
                <div className="font-bold text-slate-900">{selectedClientForProceed.ofwName}</div>
                <div className="text-slate-600 mt-1">
                  Program: <strong>{selectedAcronym} ({programDetails.fullTitle})</strong>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Originating Reference: <strong>{selectedClientForProceed.sourceReferenceNumber}</strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Next Program Stage <span className="text-red-500">*</span>
                </label>
                <select
                  value={proceedStatus}
                  onChange={(e) => setProceedStatus(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md bg-white font-bold text-emerald-900"
                >
                  <option value="For Processing">Proceed with Program Processing (Active Disbursement / Grant Phase)</option>
                  <option value="Completed">Program Service Completed (Grant / Relief / Package Issued)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Action Taken / Remarks
                </label>
                <textarea
                  rows={3}
                  value={proceedRemarks}
                  onChange={(e) => setProceedRemarks(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-emerald-500"
                  placeholder="Record tranche check details, orientation seminar attendance, or kit issuance details..."
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedClientForProceed(null)}
                  className="px-3.5 py-1.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-md"
                >
                  {submittingAction ? 'Updating...' : 'Confirm Program Progression'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. MODAL: Case & Complete Call History Details */}
      {/* ========================================================================= */}
      {selectedClientForDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-2xl w-full overflow-hidden my-8">
            <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">{selectedClientForDetails.ofwName}</h3>
                <p className="text-xs text-blue-200 mt-0.5 font-mono">
                  {selectedClientForDetails.sourceReferenceNumber} • {selectedAcronym} Pending Record
                </p>
              </div>
              <button
                onClick={() => setSelectedClientForDetails(null)}
                className="text-blue-200 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs max-h-[75vh] overflow-y-auto">
              {/* Status Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded-md">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Current Status</span>
                  <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold border mt-0.5 ${getStatusBadge(selectedClientForDetails.pendingStatus)}`}>
                    {selectedClientForDetails.pendingStatus}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Qualification</span>
                  <span className="font-bold text-emerald-800 text-xs">
                    {selectedClientForDetails.qualificationStatus}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Priority</span>
                  <span className="font-bold text-slate-800 text-xs">
                    {selectedClientForDetails.priority} Priority
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Waiting Since</span>
                  <span className="font-mono text-slate-800 text-xs">
                    {new Date(selectedClientForDetails.dateAssessed).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Assessment Details */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Assessment & Pending Reason</h4>
                <div className="bg-amber-50/60 border border-amber-200 p-3 rounded-md text-amber-950">
                  <div className="font-semibold">Reason for Pending:</div>
                  <div className="mt-0.5">{selectedClientForDetails.reasonForPending}</div>
                </div>
                {selectedClientForDetails.assessmentRemarks && (
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-md text-slate-700">
                    <div className="font-semibold text-slate-900">Evaluation Remarks:</div>
                    <div className="mt-0.5">{selectedClientForDetails.assessmentRemarks}</div>
                  </div>
                )}
              </div>

              {/* Complete Call & Contact Log History */}
              <div>
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2">
                  Call & Contact Log History ({selectedClientForDetails.contactHistory?.length || 0})
                </h4>

                {(!selectedClientForDetails.contactHistory || selectedClientForDetails.contactHistory.length === 0) ? (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-center text-slate-500 italic">
                    No contact logs recorded yet. Use the "Contact" button to log phone calls or updates.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedClientForDetails.contactHistory.map((entry, idx) => (
                      <div key={entry.id || idx} className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                        <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-200 text-[11px]">
                          <span className="font-bold text-blue-900">{entry.method} • {entry.result}</span>
                          <span className="text-slate-400 font-mono">
                            {new Date(entry.date).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-700 mt-1">{entry.remarks}</p>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                          <span>Logged by: <strong>{entry.contactPerson}</strong></span>
                          {entry.nextFollowUpDate && (
                            <span>Follow-up: <strong>{entry.nextFollowUpDate}</strong></span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedClientForDetails(null)}
                  className="px-4 py-2 bg-slate-800 text-white text-xs font-semibold rounded-md"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
