/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  History,
  FileText,
  Share2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  UserCheck,
  Send,
  Eye,
  RefreshCw,
  MapPin,
  Phone,
  Mail,
  Printer,
  ChevronRight,
  User as UserIcon
} from 'lucide-react';
import { api } from '../../services/api';
import { Referral, AgencyEndorsement, User, OfwHistoryResponse } from '../../types';
import { ReferralDetailModal } from '../ohdos/ReferralDetailModal';
import { AgencyEndorsementDetailModal } from './AgencyEndorsementDetailModal';
import { EndorsementLetterModal } from './EndorsementLetterModal';

interface OfwHistoryModalProps {
  isOpen: boolean;
  ofwId: string | null;
  ofwName?: string;
  currentUser: User;
  onClose: () => void;
}

export const OfwHistoryModal: React.FC<OfwHistoryModalProps> = ({
  isOpen,
  ofwId,
  ofwName,
  currentUser,
  onClose
}) => {
  if (!isOpen || !ofwId) return null;

  const [activeTab, setActiveTab] = useState<'referrals' | 'endorsements'>('referrals');
  const [data, setData] = useState<OfwHistoryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sub-modal states
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null);
  const [selectedEndorsement, setSelectedEndorsement] = useState<AgencyEndorsement | null>(null);
  const [selectedLetterEndorsement, setSelectedLetterEndorsement] = useState<AgencyEndorsement | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getRegisteredOfwHistory(ofwId);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Unable to load OFW referral and endorsement history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && ofwId) {
      loadHistory();
    }
  }, [isOpen, ofwId]);

  const getReferralStatusBadge = (status: string) => {
    switch (status) {
      case 'Action Taken':
      case 'Resolved':
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
            <span>{status}</span>
          </span>
        );
      case 'In Process':
      case 'Assigned':
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
            <Clock className="w-3 h-3 text-blue-700" />
            <span>{status}</span>
          </span>
        );
      case 'Closed':
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
            <span>{status}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <AlertCircle className="w-3 h-3 text-amber-700" />
            <span>{status || 'Pending'}</span>
          </span>
        );
    }
  };

  const getEndorsementStatusBadge = (status: string) => {
    switch (status) {
      case 'Action Taken':
      case 'Completed':
      case 'Closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
            <span>{status}</span>
          </span>
        );
      case 'Acknowledged':
      case 'Under Agency Processing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
            <Clock className="w-3 h-3 text-blue-700" />
            <span>{status}</span>
          </span>
        );
      case 'Declined':
      case 'Withdrawn':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
            <X className="w-3 h-3 text-rose-700" />
            <span>{status}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-300">
            <Share2 className="w-3 h-3 text-purple-700" />
            <span>{status || 'Endorsed'}</span>
          </span>
        );
    }
  };

  const ofwInfo = data?.ofw;

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          
          {/* Header */}
          <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600/30 text-blue-300 rounded-lg border border-blue-500/30">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>OFW Referral &amp; Endorsement History</span>
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Complete official history of DMW Program Referrals and Inter-Agency Endorsements
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close history modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* OFW Profile Overview Summary Header */}
          <div className="bg-slate-50 border-b border-slate-200 p-4 px-6 shrink-0">
            {loading && !data ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-700" />
                <span>Fetching OFW records...</span>
              </div>
            ) : error ? (
              <div className="bg-rose-50 border border-rose-200 rounded p-3 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            ) : ofwInfo ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-base font-bold text-slate-900">{ofwInfo.name}</span>
                    <span className="font-mono text-xs font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded border border-blue-200">
                      OFW ID: {ofwInfo.ofwId}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{ofwInfo.municipalityCity}, {ofwInfo.province}</span>
                      {ofwInfo.barangay && ofwInfo.barangay !== '—' && (
                        <span className="text-slate-400">({ofwInfo.barangay})</span>
                      )}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono">{ofwInfo.contactNumber}</span>
                    </span>
                    {ofwInfo.countryOfEmployment && (
                      <span className="flex items-center gap-1 text-slate-500">
                        <span>Country: {ofwInfo.countryOfEmployment}</span>
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={loadHistory}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            ) : null}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center border-b border-slate-200 bg-white px-6 shrink-0">
            <button
              onClick={() => setActiveTab('referrals')}
              className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                activeTab === 'referrals'
                  ? 'border-blue-900 text-blue-900 bg-blue-50/50'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>DMW Referrals</span>
              <span
                className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === 'referrals'
                    ? 'bg-blue-900 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {data?.referralsCount ?? 0}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('endorsements')}
              className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                activeTab === 'endorsements'
                  ? 'border-purple-900 text-purple-900 bg-purple-50/50'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Share2 className="w-4 h-4" />
              <span>Agency Endorsements</span>
              <span
                className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === 'endorsements'
                    ? 'bg-purple-900 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {data?.endorsementsCount ?? 0}
              </span>
            </button>
          </div>

          {/* Tab Contents */}
          <div className="p-6 overflow-y-auto space-y-4 flex-1">
            {loading ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700" />
                <p>Loading OFW history records...</p>
              </div>
            ) : activeTab === 'referrals' ? (
              /* REFERRALS TAB */
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-2">
                  <span className="font-semibold text-slate-700">
                    Total Referrals: <span className="text-blue-900 font-bold">{data?.referralsCount || 0}</span>
                  </span>
                  <span>Sorted newest first</span>
                </div>

                {!data?.referrals || data.referrals.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-10 text-center space-y-2">
                    <div className="w-12 h-12 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center mx-auto">
                      <Send className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-slate-800 text-sm">No referrals found for this OFW</div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      There are currently no official DMW Program Referrals recorded for this registered OFW.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.referrals.map((ref) => (
                      <div
                        key={ref.id}
                        className="bg-white border border-slate-200 hover:border-blue-300 rounded-lg p-4 shadow-2xs hover:shadow-xs transition-all space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-900 text-sm">
                              {ref.referenceNumber}
                            </span>
                            <span className="text-[11px] font-semibold bg-blue-50 text-blue-800 px-2 py-0.5 rounded border border-blue-200">
                              {ref.programAcronym || 'DMW Program'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {getReferralStatusBadge(ref.status)}
                            <span className="text-xs text-slate-500 font-medium">
                              Referred: {new Date(ref.dateSubmitted).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                              Program Name
                            </div>
                            <div className="font-medium text-slate-900 mt-0.5">
                              {ref.programName || 'DMW Regional Assistance Program'}
                            </div>
                          </div>

                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                              Assigned Personnel / Division
                            </div>
                            <div className="font-medium text-slate-800 mt-0.5">
                              {ref.assignedDmwPersonnelName || ref.assignedDivision || ref.ohdosName || 'Unassigned / Focal Team'}
                            </div>
                          </div>
                        </div>

                        {/* Concern / Remarks / Response */}
                        {(ref.concern || ref.response || ref.remarks) && (
                          <div className="bg-slate-50 rounded p-2.5 border border-slate-100 text-xs space-y-1">
                            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              Latest Details &amp; Response:
                            </div>
                            <div className="text-slate-700 line-clamp-2">
                              {ref.response || ref.remarks || ref.concern}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-500">
                            Origin: <span className="font-medium text-slate-700">{ref.ohdosName || 'DMW Region XII'}</span>
                          </span>

                          <button
                            type="button"
                            onClick={() => setSelectedReferral(ref)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs rounded shadow-2xs transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* ENDORSEMENTS TAB */
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-2">
                  <span className="font-semibold text-slate-700">
                    Total Endorsements: <span className="text-purple-900 font-bold">{data?.endorsementsCount || 0}</span>
                  </span>
                  <span>Sorted newest first</span>
                </div>

                {!data?.endorsements || data.endorsements.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-10 text-center space-y-2">
                    <div className="w-12 h-12 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center mx-auto">
                      <Share2 className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-slate-800 text-sm">No endorsements found for this OFW</div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      There are currently no Inter-Agency Endorsements recorded for this registered OFW.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.endorsements.map((end) => (
                      <div
                        key={end.id}
                        className="bg-white border border-slate-200 hover:border-purple-300 rounded-lg p-4 shadow-2xs hover:shadow-xs transition-all space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-purple-900 text-sm">
                              {end.endorsementNumber}
                            </span>
                            <span className="text-[11px] font-semibold bg-purple-50 text-purple-800 px-2 py-0.5 rounded border border-purple-200 flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-purple-700" />
                              <span>{end.agencyAcronym || end.agencyName}</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {getEndorsementStatusBadge(end.status)}
                            <span className="text-xs text-slate-500 font-medium">
                              Endorsed: {new Date(end.endorsementDate || end.dateCreated).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                              Target Partner Agency
                            </div>
                            <div className="font-bold text-slate-900 mt-0.5">
                              {end.agencyName}
                            </div>
                          </div>

                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                              Prepared By / Originating Office
                            </div>
                            <div className="font-medium text-slate-800 mt-0.5">
                              {end.endorsedByName || end.createdByName || 'DMW Region XII'}
                              {end.endorsedByUserRole && (
                                <span className="text-slate-500 text-[11px] font-normal ml-1">
                                  ({end.endorsedByUserRole})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Reason / Service Requested */}
                        {(end.serviceRequested || end.reasonForEndorsement || end.agencyResponse) && (
                          <div className="bg-slate-50 rounded p-2.5 border border-slate-100 text-xs space-y-1">
                            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              Service Requested / Latest Update:
                            </div>
                            <div className="text-slate-700 line-clamp-2">
                              {end.agencyResponse || end.serviceRequested || end.reasonForEndorsement}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-500">
                            Parent Record: <span className="font-medium text-slate-700">{end.parentRecordType} ({end.parentReferenceNumber || 'Direct'})</span>
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedLetterEndorsement(end)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded border border-slate-300 transition-colors cursor-pointer"
                              title="Preview printable Endorsement Letter"
                            >
                              <Printer className="w-3.5 h-3.5 text-slate-600" />
                              <span>View Letter</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedEndorsement(end)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-900 hover:bg-purple-800 text-white font-semibold text-xs rounded shadow-2xs transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Details</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between shrink-0">
            <span className="text-xs text-slate-500">
              Showing official registered history for {ofwInfo?.name || ofwName || 'selected OFW'}
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Modal: Referral Detail Modal */}
      {selectedReferral && (
        <ReferralDetailModal
          referral={selectedReferral}
          currentUser={currentUser}
          onClose={() => setSelectedReferral(null)}
          onUpdated={(updated) => {
            setSelectedReferral(updated);
            loadHistory();
          }}
        />
      )}

      {/* Sub-Modal: Endorsement Detail Modal */}
      {selectedEndorsement && (
        <AgencyEndorsementDetailModal
          endorsement={selectedEndorsement}
          currentUser={currentUser}
          onClose={() => setSelectedEndorsement(null)}
          onUpdated={(updated) => {
            setSelectedEndorsement(updated);
            loadHistory();
          }}
        />
      )}

      {/* Sub-Modal: Printable Endorsement Letter Modal */}
      {selectedLetterEndorsement && (
        <EndorsementLetterModal
          isOpen={!!selectedLetterEndorsement}
          endorsement={selectedLetterEndorsement}
          currentUser={currentUser}
          onClose={() => setSelectedLetterEndorsement(null)}
          onLetterGenerated={() => {
            loadHistory();
          }}
        />
      )}
    </>
  );
};
