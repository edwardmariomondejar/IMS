/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  ArrowRight,
  Filter,
  RefreshCw,
  Building,
  UserCheck,
  Calendar,
  Ticket,
  FileText,
  Printer,
  ChevronRight,
  Eye
} from 'lucide-react';
import { api } from '../../services/api';
import { WalkInRecord, User as UserType, DMWProgram, Referral } from '../../types';
import { RegisterWalkInModal } from './RegisterWalkInModal';
import { WalkInDetailModal } from './WalkInDetailModal';

interface PacdDashboardProps {
  currentUser: UserType;
  onOpenRegisterModal?: () => void;
  refreshTrigger?: number;
}

export const PacdDashboard: React.FC<PacdDashboardProps> = ({
  currentUser,
  refreshTrigger = 0,
}) => {
  const [walkIns, setWalkIns] = useState<WalkInRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'today' | 'waiting' | 'referred' | 'completed' | 'all'>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Modals
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedWalkIn, setSelectedWalkIn] = useState<WalkInRecord | null>(null);

  // Load walk-ins
  const loadWalkIns = async () => {
    setLoading(true);
    try {
      const records = await api.getWalkIns({
        today: activeTab === 'today' && !selectedDate,
        date: selectedDate || undefined,
        status: activeTab === 'waiting' ? 'Waiting' : activeTab === 'referred' ? 'Referred' : activeTab === 'completed' ? 'Completed' : undefined,
        search: searchQuery.trim() || undefined
      });
      setWalkIns(records);
    } catch (err) {
      console.error('Failed to load walk-in records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWalkIns();
  }, [activeTab, selectedDate, refreshTrigger]);

  // Statistics counters
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayWalkIns = walkIns.filter(w => (w.arrivalTime || '').slice(0, 10) === todayStr);
  const waitingCount = walkIns.filter(w => w.status === 'Waiting').length;
  const referredCount = walkIns.filter(w => w.status === 'Referred' || w.status === 'Under Review' || w.status === 'Action Taken').length;
  const completedCount = walkIns.filter(w => w.status === 'Completed').length;

  // Filtered list based on active tab and search
  const filteredRecords = walkIns.filter(w => {
    if (activeTab === 'today') {
      return (w.arrivalTime || '').slice(0, 10) === todayStr;
    }
    if (activeTab === 'waiting') {
      return w.status === 'Waiting';
    }
    if (activeTab === 'referred') {
      return w.status === 'Referred' || w.status === 'Under Review' || w.status === 'Action Taken';
    }
    if (activeTab === 'completed') {
      return w.status === 'Completed';
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Waiting':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
            Waiting
          </span>
        );
      case 'Referred':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-900 border border-teal-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
            Referred
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">
            Under Review
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
            Completed
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-700/60 border border-teal-500/40 text-teal-200 text-xs font-semibold mb-2">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Public Assistance and Complaints Desk (PACD)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Walk-in Client Queue & Case Referral Portal
            </h1>
            <p className="text-xs sm:text-sm text-teal-100/90 mt-1 max-w-2xl leading-relaxed">
              Official intake for walk-in OFWs and family members at DMW Region XII. Encode clients, record inquiries, identify applicable DMW programs, and route official referrals to designated Program Focals.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              onClick={() => setShowRegisterModal(true)}
              className="bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold px-4 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer transition-transform hover:scale-102"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Register Walk-in Client</span>
            </button>
            <button
              onClick={loadWalkIns}
              className="bg-teal-800/80 hover:bg-teal-700 text-teal-100 px-3 py-2.5 rounded-xl border border-teal-600/50 flex items-center justify-center gap-1.5 text-xs cursor-pointer"
              title="Refresh queue"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Current Officer Badge */}
        <div className="mt-4 pt-4 border-t border-teal-700/50 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-200">
          <div className="flex items-center gap-2">
            <span>On-Duty Desk Officer:</span>
            <strong className="text-white bg-teal-800/90 px-2 py-0.5 rounded border border-teal-600 font-medium">
              {currentUser.fullName}
            </strong>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <Clock className="w-3.5 h-3.5 text-teal-300" />
            <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Total */}
        <div
          onClick={() => setActiveTab('today')}
          className={`bg-white border rounded-xl p-4.5 shadow-xs cursor-pointer transition-all hover:shadow-md ${
            activeTab === 'today' ? 'border-teal-700 ring-2 ring-teal-700/20' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Today's Walk-ins</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center font-bold">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{todayWalkIns.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">Logged clients today</div>
        </div>

        {/* Waiting / Pending */}
        <div
          onClick={() => setActiveTab('waiting')}
          className={`bg-white border rounded-xl p-4.5 shadow-xs cursor-pointer transition-all hover:shadow-md ${
            activeTab === 'waiting' ? 'border-amber-600 ring-2 ring-amber-600/20' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Waiting / In Lobby</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-700 flex items-center gap-2">
            <span>{waitingCount}</span>
            {waitingCount > 0 && (
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Clients awaiting focal referral</div>
        </div>

        {/* Referred */}
        <div
          onClick={() => setActiveTab('referred')}
          className={`bg-white border rounded-xl p-4.5 shadow-xs cursor-pointer transition-all hover:shadow-md ${
            activeTab === 'referred' ? 'border-teal-700 ring-2 ring-teal-700/20' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Referred to Focals</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center font-bold">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-teal-800">{referredCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">Active referrals to program units</div>
        </div>

        {/* Completed */}
        <div
          onClick={() => setActiveTab('completed')}
          className={`bg-white border rounded-xl p-4.5 shadow-xs cursor-pointer transition-all hover:shadow-md ${
            activeTab === 'completed' ? 'border-emerald-600 ring-2 ring-emerald-600/20' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Completed Today</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-800">{completedCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">Resolved walk-in concerns</div>
        </div>
      </div>

      {/* Main Queue & Walk-In Records Section */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {/* Navigation Tabs & Search Controls */}
        <div className="border-b border-slate-200 bg-slate-50 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Tab Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveTab('today')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'today'
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Today's Walk-in Queue ({todayWalkIns.length})
            </button>
            <button
              onClick={() => setActiveTab('waiting')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'waiting'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Waiting ({waitingCount})
            </button>
            <button
              onClick={() => setActiveTab('referred')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'referred'
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Referred ({referredCount})
            </button>
            <button
              onClick={() => setActiveTab('completed')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'completed'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Completed ({completedCount})
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'all'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Records ({walkIns.length})
            </button>
          </div>

          {/* Search & Date Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && loadWalkIns()}
                placeholder="Search name, ticket #, program..."
                className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-teal-700"
              />
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="border border-slate-300 p-1.5 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-teal-700"
            />
            {selectedDate && (
              <button
                onClick={() => setSelectedDate('')}
                className="text-xs text-slate-500 hover:text-red-700 underline cursor-pointer"
              >
                Clear Date
              </button>
            )}
          </div>
        </div>

        {/* Queue Notice Header */}
        {activeTab === 'today' && (
          <div className="bg-teal-50/50 border-b border-teal-100 px-6 py-2.5 flex items-center justify-between text-xs text-teal-900">
            <span className="font-semibold flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-teal-700" />
              Walk-in clients ordered by actual recorded arrival time (Queue Flow)
            </span>
            <span className="text-[11px] text-teal-700">
              Arrivals for {new Date().toLocaleDateString()}
            </span>
          </div>
        )}

        {/* Table / Queue List */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-700" />
              <span>Loading walk-in client queue...</span>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <Ticket className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-700 text-sm">No walk-in clients found</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No walk-in client records match the current tab filter or search query. Click "+ Register Walk-in Client" to encode a new visitor.
              </p>
              <button
                onClick={() => setShowRegisterModal(true)}
                className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                + Register Walk-in Client
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-xs text-slate-800">
              <thead className="bg-slate-100/80 text-[11px] font-bold text-slate-700 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 w-28">Queue & Time</th>
                  <th className="py-3 px-4">Ticket Number</th>
                  <th className="py-3 px-4">Client Name & Details</th>
                  <th className="py-3 px-4">Program & Concern</th>
                  <th className="py-3 px-4">Program Focal</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((w, index) => {
                  const arrivalTimeFormatted = new Date(w.arrivalTime).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  return (
                    <tr
                      key={w.id}
                      className="hover:bg-teal-50/40 transition-colors group cursor-pointer"
                      onClick={() => setSelectedWalkIn(w)}
                    >
                      {/* Queue & Time */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-teal-100 text-teal-900 font-black flex items-center justify-center text-xs">
                            {w.queueNumber || index + 1}
                          </span>
                          <div>
                            <div className="font-bold text-slate-900">{arrivalTimeFormatted}</div>
                            <div className="text-[10px] text-slate-400">
                              {new Date(w.arrivalTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Ticket Number & Tracking Code */}
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-blue-900 text-xs">
                          {w.ticketNumber}
                        </div>
                        <div className="font-mono text-[10px] text-teal-800 font-medium">
                          {w.trackingCode}
                        </div>
                      </td>

                      {/* Client Name & Details */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{w.clientName}</div>
                        <div className="text-[11px] text-slate-500">
                          {w.contactNumber} • {w.municipalityCity}
                        </div>
                        {w.ofwId && (
                          <div className="text-[10px] font-mono text-slate-400">
                            ID: {w.ofwId}
                          </div>
                        )}
                      </td>

                      {/* Program & Concern */}
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1 font-bold text-teal-950">
                          <span className="bg-teal-100/80 px-1.5 py-0.5 rounded text-[11px]">
                            {w.programAcronym}
                          </span>
                          <span className="text-[11px] text-slate-600 truncate max-w-[140px]">
                            {w.programName}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-700 truncate max-w-xs mt-0.5">
                          {w.concernCategory}
                        </div>
                      </td>

                      {/* Program Focal */}
                      <td className="py-3 px-4">
                        {w.assignedFocalName ? (
                          <div>
                            <div className="font-semibold text-slate-800">{w.assignedFocalName}</div>
                            <div className="text-[10px] text-slate-500">{w.assignedDivision} Div</div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(w.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {w.status === 'Waiting' && (
                            <button
                              type="button"
                              onClick={() => setSelectedWalkIn(w)}
                              className="px-2.5 py-1 bg-teal-800 hover:bg-teal-900 text-white rounded text-[11px] font-bold cursor-pointer shadow-xs"
                            >
                              Refer Now
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedWalkIn(w)}
                            className="p-1.5 text-slate-500 hover:text-teal-800 hover:bg-slate-100 rounded cursor-pointer"
                            title="View Walk-in Details & Client Slip"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Register Walk-in Modal */}
      <RegisterWalkInModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        currentUser={currentUser}
        onSuccess={(newWalkIn) => {
          loadWalkIns();
        }}
      />

      {/* Walk-in Detail / Client Slip Modal */}
      <WalkInDetailModal
        walkIn={selectedWalkIn}
        isOpen={Boolean(selectedWalkIn)}
        onClose={() => setSelectedWalkIn(null)}
        currentUser={currentUser}
        onUpdated={(updated) => {
          setSelectedWalkIn(updated);
          loadWalkIns();
        }}
      />
    </div>
  );
};
