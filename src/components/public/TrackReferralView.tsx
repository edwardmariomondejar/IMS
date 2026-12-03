/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  KeyRound, 
  Building, 
  Clock, 
  AlertTriangle, 
  Mail, 
  ShieldAlert, 
  CheckCircle2, 
  MessageSquare, 
  Send, 
  ChevronDown, 
  ChevronUp, 
  PhoneCall,
  UserCheck,
  FileText,
  HelpCircle,
  Footprints,
  CornerDownRight,
  Filter,
  Eye,
  ArrowLeft,
  ExternalLink,
  Star,
  ThumbsUp,
  X
} from 'lucide-react';
import { api } from '../../services/api';
import { PublicTrackingResult, OFWConcernItem, OFWRecordType, FeedbackRecord } from '../../types';

interface TrackReferralViewProps {
  initialRefNo?: string;
  onNavigateToFeedback?: (refNo: string) => void;
}

export const TrackReferralView: React.FC<TrackReferralViewProps> = ({
  initialRefNo,
  onNavigateToFeedback,
}) => {
  const [refInput, setRefInput] = useState(initialRefNo || '');
  const [codeInput, setCodeInput] = useState('');
  const [result, setResult] = useState<PublicTrackingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Selected concern / referral record for detail inspection and follow-up
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Follow-up ticket state
  const [showFollowUpForm, setShowFollowUpForm] = useState(false);
  const [followUpMessage, setFollowUpMessage] = useState('');
  const [followUpContact, setFollowUpContact] = useState('');
  const [followUpDocs, setFollowUpDocs] = useState('');
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false);
  const [followUpSuccessMsg, setFollowUpSuccessMsg] = useState<string | null>(null);
  const [followUpErrorMsg, setFollowUpErrorMsg] = useState<string | null>(null);

  // Contextual Feedback modal states
  const [feedbackModalRecord, setFeedbackModalRecord] = useState<OFWConcernItem | null>(null);
  const [viewFeedbackRecord, setViewFeedbackRecord] = useState<OFWConcernItem | null>(null);
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackOverallRating, setFeedbackOverallRating] = useState<'Outstanding' | 'Very Satisfactory' | 'Satisfactory' | 'Fair' | 'Poor'>('Very Satisfactory');
  const [feedbackWhatAppreciated, setFeedbackWhatAppreciated] = useState('');
  const [feedbackWhatCanBeImproved, setFeedbackWhatCanBeImproved] = useState('');
  const [feedbackComments, setFeedbackComments] = useState('');
  const [feedbackSuggestions, setFeedbackSuggestions] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSuccessMsg, setFeedbackSuccessMsg] = useState<string | null>(null);
  const [feedbackErrorMsg, setFeedbackErrorMsg] = useState<string | null>(null);

  // If initialRefNo is passed from URL or navigation, set the input field only.
  useEffect(() => {
    if (initialRefNo) {
      setRefInput(initialRefNo);
      setResult(null);
    }
  }, [initialRefNo]);

  const handleTrack = async (targetRef?: string, targetCode?: string) => {
    const refToUse = (targetRef !== undefined ? targetRef : refInput).trim().toUpperCase();
    const codeToUse = (targetCode !== undefined ? targetCode : codeInput).trim().toUpperCase();

    // Security Constraint: Both fields are strictly required. Do not allow tracking when either field is missing.
    if (!refToUse || !codeToUse) {
      setResult(null);
      setErrorMsg('Both Reference / Ticket Number and Special Tracking Code are required.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const data = await api.trackReferral(refToUse, codeToUse);
      if (!data.found) {
        setResult(null);
        setErrorMsg(data.errorMessage || 'Unable to verify your tracking information. Please check your Reference Number and Special Tracking Code and try again.');
      } else {
        setResult(data);
        setErrorMsg(null);
        // By default, select the record matching the verified reference number or first available
        if (data.relatedRecords && data.relatedRecords.length > 0) {
          const match = data.relatedRecords.find(r => r.referenceNumber.toUpperCase() === refToUse);
          setSelectedRecordId(match ? match.id : data.relatedRecords[0].id);
        } else {
          setSelectedRecordId(null);
        }
      }
    } catch {
      setResult(null);
      setErrorMsg('Unable to verify your tracking information. Please check your Reference Number and Special Tracking Code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setRefInput('');
    setCodeInput('');
    setErrorMsg(null);
    setSelectedRecordId(null);
    setShowFollowUpForm(false);
    setFollowUpSuccessMsg(null);
    setFollowUpErrorMsg(null);
  };

  const samplePairs = [
    { ref: 'DMW12-2026-000001', code: 'MAYA-7K4P-92QX', label: 'Juan Dela Cruz (Multi-Record: LDAP, BPBH, AKSYON)' },
    { ref: 'DMW12-2026-000002', code: 'MAYA-4B8W-39TJ', label: 'Pedro Reyes (LDAP Proposal Follow-up)' },
    { ref: 'DMW12-2026-000003', code: 'MAYA-6N2M-81VL', label: 'Grace Alcantara (SPIMS Teacher)' },
    { ref: 'DMW12-2026-000004', code: 'MAYA-9D5Y-73KP', label: 'Arnold Pendatun (For Additional Info)' },
    { ref: 'WI-2026-000015', code: 'MAYA-7K4P-92QX', label: 'Juan Dela Cruz (Walk-in Entry)' }
  ];

  // Derive active selected record from relatedRecords or main result
  const activeRecord: OFWConcernItem | null = React.useMemo(() => {
    if (!result) return null;
    if (result.relatedRecords && result.relatedRecords.length > 0) {
      if (selectedRecordId) {
        const found = result.relatedRecords.find(r => r.id === selectedRecordId || r.referenceNumber === selectedRecordId);
        if (found) return found;
      }
      return result.relatedRecords[0];
    }
    // Fallback if relatedRecords is empty
    return {
      id: result.referenceNumber,
      recordType: 'Referral',
      referenceNumber: result.referenceNumber,
      programName: result.programName,
      programAcronym: result.programAcronym,
      concern: result.concern || result.concernCategory,
      date: result.dateUpdated,
      status: result.status,
      dateUpdated: result.dateUpdated,
      response: result.response,
      assignedDivision: result.assignedDivision,
      assignedPersonnel: result.assignedPersonnel,
      isEligibleForFollowUp: true,
      followUps: result.followUps
    };
  }, [result, selectedRecordId]);

  const handleSubmitFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpMessage.trim()) {
      setFollowUpErrorMsg('Please enter your follow-up message.');
      return;
    }
    if (!activeRecord || !activeRecord.referenceNumber) return;

    setIsSubmittingFollowUp(true);
    setFollowUpErrorMsg(null);
    setFollowUpSuccessMsg(null);

    try {
      const docs = followUpDocs.trim()
        ? followUpDocs.split(',').map(d => d.trim()).filter(Boolean)
        : [];

      // If this is a follow-up item itself, submit to its parent
      const targetRef = activeRecord.parentReferenceNumber || activeRecord.referenceNumber;

      const response = await api.submitFollowUp(targetRef, {
        trackingCode: codeInput.trim().toUpperCase(),
        message: followUpMessage.trim(),
        contactNumber: followUpContact.trim() || undefined,
        documents: docs
      });

      setFollowUpSuccessMsg(`Your follow-up has been submitted and attached to ticket ${targetRef}. The handling focal officer will review your update.`);
      setFollowUpMessage('');
      setFollowUpDocs('');
      setShowFollowUpForm(false);

      // Refresh tracking result to display updated table and timeline
      if (response.relatedRecords) {
        setResult(prev => prev ? { ...prev, relatedRecords: response.relatedRecords } : prev);
      } else {
        handleTrack();
      }
    } catch (err: any) {
      setFollowUpErrorMsg(err.message || 'Failed to submit follow-up. Please verify your tracking code.');
    } finally {
      setIsSubmittingFollowUp(false);
    }
  };

  const handleOpenFeedbackModal = (rec: OFWConcernItem) => {
    setFeedbackModalRecord(rec);
    setFeedbackRating(5);
    setFeedbackOverallRating('Very Satisfactory');
    setFeedbackWhatAppreciated('');
    setFeedbackWhatCanBeImproved('');
    setFeedbackComments('');
    setFeedbackSuggestions('');
    setFeedbackSuccessMsg(null);
    setFeedbackErrorMsg(null);
  };

  const handleOpenViewFeedback = (rec: OFWConcernItem) => {
    setViewFeedbackRecord(rec);
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackModalRecord) return;
    setIsSubmittingFeedback(true);
    setFeedbackErrorMsg(null);
    setFeedbackSuccessMsg(null);

    try {
      const res = await api.submitFeedback({
        referenceNumber: feedbackModalRecord.referenceNumber,
        trackingCode: codeInput,
        feedbackToken: feedbackModalRecord.feedbackToken,
        ofwId: result?.verifiedOfwId,
        requestType: feedbackModalRecord.recordType as 'Walk-in' | 'Referral',
        programId: feedbackModalRecord.programId,
        programAcronym: feedbackModalRecord.programAcronym,
        ofwName: result?.verifiedOfwName,
        satisfactionRating: feedbackRating,
        overallRating: feedbackOverallRating,
        whatTheyAppreciated: feedbackWhatAppreciated,
        whatCanBeImproved: feedbackWhatCanBeImproved,
        comments: feedbackComments,
        suggestions: feedbackSuggestions
      });

      setFeedbackSuccessMsg(res.message || 'Thank you! Your feedback has been submitted successfully.');

      // Update in local state
      if (result && result.relatedRecords) {
        const updated = result.relatedRecords.map(r => {
          if (r.id === feedbackModalRecord.id || r.referenceNumber === feedbackModalRecord.referenceNumber) {
            return {
              ...r,
              isFeedbackEligible: false,
              feedbackSubmitted: true,
              feedbackRating: feedbackRating,
              feedbackRecord: res.feedback
            };
          }
          return r;
        });
        setResult({
          ...result,
          relatedRecords: updated
        });
      }

      setTimeout(() => {
        setFeedbackModalRecord(null);
        setFeedbackSuccessMsg(null);
      }, 1500);
    } catch (err: any) {
      setFeedbackErrorMsg(err.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Resolved':
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-xs border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            {status}
          </span>
        );
      case 'For Call':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-cyan-100 text-cyan-900 font-bold rounded-full text-xs border border-cyan-300">
            <PhoneCall className="w-3 h-3 text-cyan-700" />
            For Call
          </span>
        );
      case 'Contacted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-100 text-blue-900 font-bold rounded-full text-xs border border-blue-300">
            Contacted
          </span>
        );
      case 'For Processing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-100 text-indigo-900 font-bold rounded-full text-xs border border-indigo-300">
            For Processing
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded-full text-xs border border-blue-300">
            Under Review
          </span>
        );
      case 'Action Taken':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-100 text-indigo-800 font-bold rounded-full text-xs border border-indigo-300">
            Action Taken
          </span>
        );
      case 'For Additional Information':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-100 text-amber-900 font-bold rounded-full text-xs border border-amber-300">
            <AlertTriangle className="w-3 h-3 text-amber-700" />
            For Additional Information
          </span>
        );
      case 'Assigned':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-purple-100 text-purple-800 font-bold rounded-full text-xs border border-purple-300">
            Assigned
          </span>
        );
      case 'Received':
      case 'Submitted':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-100 text-slate-800 font-bold rounded-full text-xs border border-slate-300">
            {status || 'Submitted'}
          </span>
        );
    }
  };

  const getTypeBadge = (type: OFWRecordType | string) => {
    switch (type) {
      case 'Referral':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-800 font-semibold rounded text-[11px] border border-blue-200">
            <FileText className="w-3 h-3 text-blue-600" />
            Referral
          </span>
        );
      case 'Walk-in':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-900 font-semibold rounded text-[11px] border border-amber-200">
            <Footprints className="w-3 h-3 text-amber-600" />
            Walk-in
          </span>
        );
      case 'Follow-up':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-teal-50 text-teal-900 font-semibold rounded text-[11px] border border-teal-200">
            <CornerDownRight className="w-3 h-3 text-teal-600" />
            Follow-up
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 text-slate-700 font-semibold rounded text-[11px] border border-slate-200">
            {type || 'Record'}
          </span>
        );
    }
  };

  // Filtered records for the table
  const filteredRecords = React.useMemo(() => {
    if (!result || !result.relatedRecords) return [];
    return result.relatedRecords.filter(item => {
      const matchType = typeFilter === 'ALL' || item.recordType === typeFilter;
      const term = searchTerm.trim().toLowerCase();
      const matchSearch = !term || 
        item.referenceNumber.toLowerCase().includes(term) ||
        (item.programAcronym && item.programAcronym.toLowerCase().includes(term)) ||
        (item.programName && item.programName.toLowerCase().includes(term)) ||
        (item.concern && item.concern.toLowerCase().includes(term)) ||
        (item.status && item.status.toLowerCase().includes(term));
      return matchType && matchSearch;
    });
  }, [result, typeFilter, searchTerm]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* 1. INITIAL VERIFICATION FORM (When Not Verified Yet) */}
      {!result && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm mb-6 text-center">
            <div className="w-14 h-14 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-amber-600 shadow-2xs">
              <Search className="w-7 h-7" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold mb-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-700" />
              <span>DMW Region XII Secure OFW Verification</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              Track My Request
            </h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto mb-2 leading-relaxed">
              Ilagay ang inyong opisyal na Reference / Ticket Number at kumpidensyal na Special Tracking Code upang masubaybayan ang estado ng inyong kahilingan o referral.
            </p>
            <p className="text-xs text-slate-500 mb-6 italic">
              (Enter your official Reference / Ticket Number and confidential Special Tracking Code to securely view your records.)
            </p>

            {/* Input Form with Both Fields */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTrack();
              }}
              className="space-y-4 text-left"
            >
              {/* Field 1: Reference / Ticket Number */}
              <div>
                <label htmlFor="refInput" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Reference / Ticket Number <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    id="refInput"
                    type="text"
                    required
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value)}
                    placeholder="e.g. DMW12-2026-000001 or WI-2026-000015"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800 font-mono uppercase tracking-wider placeholder:normal-case placeholder:font-sans placeholder:text-slate-400"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Found on your official intake slip or SMS confirmation</p>
              </div>

              {/* Field 2: Special Tracking Code */}
              <div>
                <label htmlFor="codeInput" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Special Tracking Code <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    id="codeInput"
                    type="text"
                    required
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="e.g. MAYA-7K4P-92QX"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800 font-mono uppercase tracking-wider placeholder:normal-case placeholder:font-sans placeholder:text-slate-400"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Provided by the PESO / OHDOS / PACD desk upon ticket intake</p>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                id="trackMyRequestBtn"
                disabled={loading}
                className="w-full bg-blue-800 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold py-3 px-4 rounded-lg shadow-sm transition-colors cursor-pointer text-sm flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>{loading ? 'Verifying Ticket Authorization...' : 'Track My Request'}</span>
              </button>
            </form>

            {/* Security / Confidentiality Notice */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-start justify-center gap-2 text-xs text-slate-500 text-left">
              <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                To protect privacy, the system retrieves only records linked to your verified client ID (ofw_id). Tracking codes are confidential and cannot be viewed without valid authorization.
              </span>
            </div>

            {/* Quick Test Samples */}
            <div className="mt-6 pt-4 border-t border-slate-100 text-left">
              <div className="text-xs font-semibold text-slate-600 mb-2">
                Quick Test Verified Accounts:
              </div>
              <div className="grid grid-cols-1 gap-2">
                {samplePairs.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRefInput(item.ref);
                      setCodeInput(item.code);
                      handleTrack(item.ref, item.code);
                    }}
                    className="text-left text-xs bg-slate-50 hover:bg-blue-50 hover:border-blue-300 p-2.5 rounded-lg border border-slate-200 cursor-pointer transition-colors flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono font-bold text-blue-900">{item.ref}</div>
                      <div className="text-[11px] text-slate-600">{item.label}</div>
                    </div>
                    <div className="text-right font-mono text-[11px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Code: {item.code}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3 text-red-800 text-sm max-w-2xl mx-auto">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
          <div className="leading-relaxed">{errorMsg}</div>
        </div>
      )}

      {/* 2. VERIFIED OFW "MY CONCERNS AND REFERRALS" TABLE VIEW */}
      {result && result.found && (
        <div className="space-y-6">
          {/* Page Title & OFW Record Summary Header */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  MY CONCERNS AND REFERRALS
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Below are your referrals, walk-in records, and related concerns recorded in the DMW Information Management System.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer border border-slate-300 transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Track Another Concern</span>
                </button>
              </div>
            </div>

            {/* Verified Client Badge Bar */}
            <div className="mt-4 pt-1 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-1.5 rounded-lg">
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Verified Client Record: <strong className="font-mono">{result.verifiedOfwId || 'OFW-12-8821'}</strong> ({result.verifiedOfwName || 'OFW Client'})
                </span>
              </div>
              <div className="text-slate-500 font-medium">
                Showing <strong>{filteredRecords.length}</strong> of <strong>{result.relatedRecords?.length || 1}</strong> total records
              </div>
            </div>
          </div>

          {/* Search & Filter Controls for the Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search reference, program, concern..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>

            {/* Type Filter Tabs */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs text-slate-500 font-semibold flex items-center gap-1 mr-1">
                <Filter className="w-3 h-3" />
                Type:
              </span>
              {(['ALL', 'Referral', 'Walk-in', 'Follow-up'] as const).map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    typeFilter === type
                      ? 'bg-blue-800 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {type === 'ALL' ? 'All Records' : type}
                </button>
              ))}
            </div>
          </div>

          {/* MAIN TABLE: MY CONCERNS AND REFERRALS */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Reference No.</th>
                    <th className="py-3 px-4">Program</th>
                    <th className="py-3 px-4">Concern Summary</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Feedback</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.length > 0 ? (
                    filteredRecords.map((rec) => {
                      const isSelected = activeRecord?.id === rec.id || activeRecord?.referenceNumber === rec.referenceNumber;
                      return (
                        <tr
                          key={rec.id}
                          onClick={() => setSelectedRecordId(rec.id)}
                          className={`hover:bg-blue-50/50 transition-colors cursor-pointer ${
                            isSelected ? 'bg-blue-50/80 border-l-4 border-l-blue-800 font-medium' : ''
                          }`}
                        >
                          {/* Type */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            {getTypeBadge(rec.recordType)}
                          </td>

                          {/* Reference Number */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-mono font-bold text-blue-900 bg-blue-50/60 px-2 py-1 rounded border border-blue-100">
                              {rec.referenceNumber}
                            </span>
                            {rec.parentReferenceNumber && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                On {rec.parentReferenceNumber}
                              </div>
                            )}
                          </td>

                          {/* Program */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            {rec.programAcronym && rec.programAcronym !== '—' ? (
                              <span className="font-bold text-teal-900 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 text-[11px]" title={rec.programName}>
                                {rec.programAcronym}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-normal">—</span>
                            )}
                          </td>

                          {/* Concern Summary */}
                          <td className="py-3 px-4 max-w-xs sm:max-w-sm">
                            <p className="line-clamp-2 text-slate-800 text-xs leading-relaxed">
                              {rec.concern}
                            </p>
                          </td>

                          {/* Date */}
                          <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                            {new Date(rec.date).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </td>

                          {/* Status */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            {getStatusBadge(rec.status)}
                          </td>

                          {/* Feedback Column */}
                          <td className="py-3 px-4 whitespace-nowrap text-center">
                            {rec.recordType === 'Follow-up' ? (
                              <span className="text-slate-400 italic text-[11px]">—</span>
                            ) : rec.feedbackSubmitted || rec.feedbackRecord ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenViewFeedback(rec);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[11px] cursor-pointer transition-colors shadow-2xs"
                                title="Click to view submitted feedback"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Feedback Submitted {rec.feedbackRating ? `(${rec.feedbackRating}★)` : ''}</span>
                              </button>
                            ) : (rec.status === 'Resolved' || rec.status === 'Completed' || rec.isFeedbackEligible) ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenFeedbackModal(rec);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer transition-all shadow-xs hover:shadow"
                              >
                                <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                                <span>Give Feedback</span>
                              </button>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">Not Available</span>
                            )}
                          </td>

                          {/* Action */}
                          <td className="py-3 px-4 whitespace-nowrap text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRecordId(rec.id);
                                }}
                                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer border transition-colors flex items-center gap-1 ${
                                  isSelected
                                    ? 'bg-blue-800 text-white border-blue-900'
                                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                                }`}
                              >
                                <Eye className="w-3 h-3" />
                                <span>{rec.isEligibleForFollowUp ? 'View / Follow-up' : 'View'}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 italic">
                        No concerns or referrals match your search or filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. SELECTED RECORD DETAIL & FOLLOW-UP MANAGEMENT VIEW */}
          {activeRecord && (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              {/* Header for Selected Record */}
              <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div>
                    <div className="text-xs text-blue-300 font-semibold tracking-wider flex items-center gap-2">
                      <span>SELECTED RECORD DETAILS</span>
                      <span>•</span>
                      <span>{activeRecord.recordType.toUpperCase()}</span>
                    </div>
                    <div className="text-lg font-mono font-bold tracking-wider flex items-center gap-2 mt-0.5">
                      <span>{activeRecord.referenceNumber}</span>
                      {activeRecord.parentReferenceNumber && (
                        <span className="text-xs font-sans text-slate-300 font-normal">
                          (Attached to {activeRecord.parentReferenceNumber})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(activeRecord.status)}
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Visual Status Flow Progression (if not a follow-up sub-ticket) */}
                {activeRecord.recordType !== 'Follow-up' && (
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      Progression Timeline
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                      {['Submitted', 'Assigned', 'Under Review', 'Action Taken', 'For Additional Information', 'Resolved'].map((step) => {
                        const isCurrent = activeRecord.status === step;
                        const isPassed =
                          (activeRecord.status === 'Resolved' && step !== 'For Additional Information') ||
                          (activeRecord.status === 'Action Taken' && ['Submitted', 'Assigned', 'Under Review'].includes(step)) ||
                          (activeRecord.status === 'Under Review' && ['Submitted', 'Assigned'].includes(step)) ||
                          (activeRecord.status === 'Assigned' && step === 'Submitted');

                        return (
                          <div
                            key={step}
                            className={`p-2 rounded border ${
                              isCurrent
                                ? 'bg-blue-800 text-white font-bold border-blue-900 shadow-xs'
                                : isPassed
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-medium'
                                : 'bg-white text-slate-400 border-slate-200'
                            }`}
                          >
                            <div className="text-[11px] leading-tight">{step}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="border border-slate-200 p-3 rounded-lg bg-white">
                    <div className="text-slate-500 font-semibold mb-1">Record Type</div>
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      {getTypeBadge(activeRecord.recordType)}
                    </div>
                  </div>

                  <div className="border border-slate-200 p-3 rounded-lg bg-white">
                    <div className="text-slate-500 font-semibold mb-1">Handling Division</div>
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-blue-700" />
                      <span>{activeRecord.assignedDivision || 'Welfare and Reintegration'}</span>
                    </div>
                  </div>

                  <div className="border border-slate-200 p-3 rounded-lg bg-white">
                    <div className="text-slate-500 font-semibold mb-1">Associated Program</div>
                    <div className="font-bold text-slate-800">
                      {activeRecord.programName ? (
                        <span title={activeRecord.programName}>
                          {activeRecord.programName} ({activeRecord.programAcronym})
                        </span>
                      ) : (
                        <span className="text-slate-400 font-normal">General Assistance / Frontline Concern</span>
                      )}
                    </div>
                  </div>

                  <div className="border border-slate-200 p-3 rounded-lg bg-white">
                    <div className="text-slate-500 font-semibold mb-1">Date Logged / Updated</div>
                    <div className="font-medium text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {new Date(activeRecord.dateUpdated || activeRecord.date).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Concern Description */}
                {activeRecord.concern && (
                  <div className="border border-slate-200 p-4 rounded-lg bg-white">
                    <div className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1.5">
                      Concern Description
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {activeRecord.concern}
                    </p>
                  </div>
                )}

                {/* Public Response / Remarks */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="text-xs font-bold text-blue-900 mb-1">Official Response / Public Remarks:</div>
                  <p className="text-sm text-slate-800 leading-relaxed font-medium">
                    {activeRecord.response || 'Your concern is currently being reviewed by the handling division.'}
                  </p>
                </div>

                {/* Status Notice if For Call */}
                {activeRecord.status === 'For Call' && (
                  <div className="bg-cyan-50 border-2 border-cyan-300 rounded-lg p-4 text-cyan-950 text-xs">
                    <div className="font-bold text-sm text-cyan-900 flex items-center gap-1.5 mb-1.5">
                      <PhoneCall className="w-4 h-4 text-cyan-700" />
                      <span>Program Application Status: For Call</span>
                    </div>
                    <p className="leading-relaxed text-slate-800 font-medium">
                      Your application has been assessed and you are included in the program&apos;s list for follow-up. You may be contacted when program funding, slots, or availability allows processing.
                    </p>
                  </div>
                )}

                {/* Status Notice if For Additional Information */}
                {activeRecord.status === 'For Additional Information' && (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-4 text-amber-950 text-xs">
                    <div className="font-bold text-sm text-amber-900 flex items-center gap-1.5 mb-1">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Action Required from OFW / Client</span>
                    </div>
                    <p className="leading-relaxed">
                      The handling division requires additional details or documents to process your concern. Please use the <strong>Follow-up & Additional Information</strong> form below to submit your response.
                    </p>
                  </div>
                )}

                {/* OFW Follow-Up Section */}
                {activeRecord.isEligibleForFollowUp && (
                  <div className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-white space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                          <MessageSquare className="w-4 h-4 text-teal-700" />
                          <span>Submit Follow-up for {activeRecord.referenceNumber}</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Follow up on case status, reply to requested information, or attach additional documents.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowFollowUpForm(!showFollowUpForm)}
                        className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold border border-teal-300 rounded text-xs cursor-pointer flex items-center gap-1"
                      >
                        <span>{showFollowUpForm ? 'Hide Form' : '+ New Follow-up'}</span>
                        {showFollowUpForm ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {/* Follow-up Submission Form */}
                    {showFollowUpForm && (
                      <form onSubmit={handleSubmitFollowUp} className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
                        <div className="font-bold text-slate-800 border-b border-slate-200 pb-1.5 flex items-center justify-between">
                          <span>Submit Follow-up / Additional Information for {activeRecord.referenceNumber}</span>
                        </div>

                        {followUpSuccessMsg && (
                          <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded text-xs flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>{followUpSuccessMsg}</span>
                          </div>
                        )}

                        {followUpErrorMsg && (
                          <div className="p-2.5 bg-red-50 border border-red-300 text-red-800 rounded text-xs flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                            <span>{followUpErrorMsg}</span>
                          </div>
                        )}

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Follow-up Message / Details <span className="text-red-600">*</span>
                          </label>
                          <textarea
                            rows={3}
                            required
                            value={followUpMessage}
                            onChange={e => setFollowUpMessage(e.target.value)}
                            placeholder="State your follow-up details, answers to requested info, or additional circumstances..."
                            className="w-full border border-slate-300 p-2 rounded text-xs bg-white focus:ring-1 focus:ring-teal-700 outline-none leading-relaxed"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              Updated Contact / Mobile Number <span className="text-slate-400 font-normal">(Optional)</span>
                            </label>
                            <input
                              type="text"
                              value={followUpContact}
                              onChange={e => setFollowUpContact(e.target.value)}
                              placeholder="e.g. 0917-000-0000"
                              className="w-full border border-slate-300 p-1.5 rounded text-xs bg-white focus:ring-1 focus:ring-teal-700 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              Supporting Documents / References <span className="text-slate-400 font-normal">(Comma separated)</span>
                            </label>
                            <input
                              type="text"
                              value={followUpDocs}
                              onChange={e => setFollowUpDocs(e.target.value)}
                              placeholder="e.g. Updated Business Plan, Valid ID, Proof of Return"
                              className="w-full border border-slate-300 p-1.5 rounded text-xs bg-white focus:ring-1 focus:ring-teal-700 outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="submit"
                            disabled={isSubmittingFollowUp || !followUpMessage.trim()}
                            className="px-4 py-2 bg-teal-800 hover:bg-teal-900 disabled:bg-slate-300 text-white font-bold rounded text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isSubmittingFollowUp ? 'Submitting...' : 'Submit Follow-Up'}</span>
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Past Follow-ups on this record */}
                    {activeRecord.followUps && activeRecord.followUps.length > 0 ? (
                      <div className="space-y-2.5 pt-1">
                        <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                          Follow-up History ({activeRecord.followUps.length})
                        </div>
                        {activeRecord.followUps.map(flw => (
                          <div key={flw.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-teal-950">
                                {flw.senderName} ({flw.senderRole})
                              </span>
                              <span className="text-slate-500 font-mono text-[10px]">
                                {new Date(flw.dateSubmitted).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                              </span>
                            </div>
                            <p className="text-slate-800 text-xs leading-relaxed">{flw.message}</p>
                            {flw.documents && flw.documents.length > 0 && (
                              <div className="text-[11px] text-teal-800 font-medium">
                                📎 Attached references: {flw.documents.join(', ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 italic p-3 bg-slate-50 rounded-lg text-center">
                        No follow-up inquiries have been submitted yet for this record. Use &quot;+ New Follow-up&quot; above to inquire on status.
                      </div>
                    )}
                  </div>
                )}

                {/* Feedback Section for Resolved / Completed Records */}
                {activeRecord.recordType !== 'Follow-up' && (activeRecord.status === 'Resolved' || activeRecord.status === 'Completed') && (
                  <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-300 rounded-xl p-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-emerald-950 font-bold text-sm sm:text-base flex items-center gap-2 mb-1">
                          <Star className="w-5 h-5 text-amber-500 fill-amber-500 shrink-0" />
                          <span>Client Service Feedback & Satisfaction</span>
                        </div>
                        <p className="text-xs sm:text-sm text-emerald-900/80 leading-relaxed max-w-2xl">
                          {activeRecord.feedbackSubmitted || activeRecord.feedbackRecord
                            ? `Client feedback has been recorded for this ${activeRecord.recordType}. Thank you for helping us improve DMW Region XII services.`
                            : `Your ${activeRecord.recordType} request has been resolved. Please take a moment to evaluate the service and assistance you received.`}
                        </p>
                      </div>

                      <div className="shrink-0">
                        {activeRecord.feedbackSubmitted || activeRecord.feedbackRecord ? (
                          <button
                            type="button"
                            onClick={() => handleOpenViewFeedback(activeRecord)}
                            className="px-4 py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-xs rounded-lg shadow-2xs cursor-pointer flex items-center gap-1.5 transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>View Submitted Feedback</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenFeedbackModal(activeRecord)}
                            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5 transition-all hover:scale-[1.02]"
                          >
                            <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                            <span>Give Feedback</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* If feedback was submitted, display summary right here */}
                    {(activeRecord.feedbackSubmitted || activeRecord.feedbackRecord) && activeRecord.feedbackRecord && (
                      <div className="mt-4 pt-4 border-t border-emerald-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white/70 p-3.5 rounded-lg">
                        <div>
                          <span className="text-slate-500 font-medium block">Rating:</span>
                          <span className="font-bold text-emerald-900 flex items-center gap-1 mt-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= (activeRecord.feedbackRecord?.satisfactionRating || 5)
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                            <span className="ml-1 text-slate-700">
                              ({activeRecord.feedbackRecord.satisfactionRating}/5 - {activeRecord.feedbackRecord.overallRating || 'Satisfactory'})
                            </span>
                          </span>
                        </div>
                        {activeRecord.feedbackRecord.whatTheyAppreciated && (
                          <div className="sm:col-span-2">
                            <span className="text-slate-500 font-medium block">Client Feedback:</span>
                            <span className="text-slate-800 italic mt-0.5 block">
                              &ldquo;{activeRecord.feedbackRecord.whatTheyAppreciated}&rdquo;
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. MODAL: GIVE CLIENT FEEDBACK */}
      {feedbackModalRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full border border-slate-300 overflow-hidden my-8">
            <div className="bg-emerald-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-700 flex items-center justify-center">
                  <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Client Satisfaction Feedback</h3>
                  <p className="text-xs text-emerald-200">
                    Republic Act No. 11032 & DMW Citizen&apos;s Charter
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackModalRecord(null)}
                className="text-emerald-200 hover:text-white p-1 rounded-md cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitFeedback} className="p-6 space-y-4 text-xs">
              {/* Linked Request Context Banner */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Request Information
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Request Type:</span>
                    <span className="font-bold text-slate-800">{feedbackModalRecord.recordType}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Reference No:</span>
                    <span className="font-mono font-bold text-blue-900">{feedbackModalRecord.referenceNumber}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Program:</span>
                    <span className="font-semibold text-teal-900">{feedbackModalRecord.programAcronym || feedbackModalRecord.programName || 'General Service'}</span>
                  </div>
                </div>
                {result?.verifiedOfwName && (
                  <div className="pt-1 border-t border-slate-200 text-[11px] text-slate-600">
                    Client Name: <strong>{result.verifiedOfwName}</strong>
                  </div>
                )}
              </div>

              {feedbackSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">{feedbackSuccessMsg}</span>
                </div>
              )}

              {feedbackErrorMsg && (
                <div className="p-3 bg-red-50 border border-red-300 text-red-800 rounded-lg flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span className="font-medium">{feedbackErrorMsg}</span>
                </div>
              )}

              {/* Satisfaction Rating Buttons 1 to 5 */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Please rate the assistance and service you received: <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {[
                    { num: 1, label: 'Poor' },
                    { num: 2, label: 'Fair' },
                    { num: 3, label: 'Satisfactory' },
                    { num: 4, label: 'Very Satisfactory' },
                    { num: 5, label: 'Outstanding' },
                  ].map(option => (
                    <button
                      key={option.num}
                      type="button"
                      onClick={() => {
                        setFeedbackRating(option.num);
                        setFeedbackOverallRating(option.label as any);
                      }}
                      className={`p-2.5 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                        feedbackRating === option.num
                          ? 'bg-emerald-800 text-white font-bold border-emerald-900 shadow-sm scale-105'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span className="text-base font-bold flex items-center gap-0.5">
                        {option.num} <Star className={`w-3.5 h-3.5 ${feedbackRating === option.num ? 'text-amber-300 fill-amber-300' : 'text-slate-400'}`} />
                      </span>
                      <span className="text-[10px] leading-tight line-clamp-1">{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* What was appreciated */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  What aspects of our assistance did you appreciate most?
                </label>
                <textarea
                  rows={2}
                  value={feedbackWhatAppreciated}
                  onChange={e => setFeedbackWhatAppreciated(e.target.value)}
                  placeholder="e.g. Prompt handling, clear requirements, polite staff guidance..."
                  className="w-full border border-slate-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-emerald-700 outline-none leading-relaxed"
                />
              </div>

              {/* What can be improved / suggestions */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Suggestions for improvement / Additional Comments:
                </label>
                <textarea
                  rows={2}
                  value={feedbackSuggestions}
                  onChange={e => setFeedbackSuggestions(e.target.value)}
                  placeholder="Share any ideas or suggestions to help us improve..."
                  className="w-full border border-slate-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-emerald-700 outline-none leading-relaxed"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setFeedbackModalRecord(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingFeedback}
                  className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-400 text-white font-bold rounded-lg cursor-pointer shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL: VIEW SUBMITTED FEEDBACK */}
      {viewFeedbackRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-300 overflow-hidden my-8">
            <div className="bg-emerald-950 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Recorded Client Feedback</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewFeedbackRecord(null)}
                className="text-emerald-200 hover:text-white p-1 rounded-md cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5">
                <div className="text-xs text-slate-500">Official Reference:</div>
                <div className="font-mono font-bold text-blue-900 text-sm mt-0.5">
                  {viewFeedbackRecord.referenceNumber} ({viewFeedbackRecord.recordType})
                </div>
                <div className="text-slate-600 text-xs mt-1">
                  Program: <strong>{viewFeedbackRecord.programName || viewFeedbackRecord.programAcronym || 'DMW Region XII'}</strong>
                </div>
              </div>

              <div>
                <div className="text-slate-500 font-semibold mb-1">Satisfaction Rating:</div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= (viewFeedbackRecord.feedbackRating || viewFeedbackRecord.feedbackRecord?.satisfactionRating || 5)
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                  <span className="ml-2">
                    {viewFeedbackRecord.feedbackRating || viewFeedbackRecord.feedbackRecord?.satisfactionRating || 5} / 5
                    {viewFeedbackRecord.feedbackRecord?.overallRating ? ` (${viewFeedbackRecord.feedbackRecord.overallRating})` : ''}
                  </span>
                </div>
              </div>

              {viewFeedbackRecord.feedbackRecord?.whatTheyAppreciated && (
                <div>
                  <div className="text-slate-500 font-semibold mb-1">Appreciated Aspects:</div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-800 italic leading-relaxed">
                    &ldquo;{viewFeedbackRecord.feedbackRecord.whatTheyAppreciated}&rdquo;
                  </div>
                </div>
              )}

              {viewFeedbackRecord.feedbackRecord?.suggestions && (
                <div>
                  <div className="text-slate-500 font-semibold mb-1">Suggestions & Comments:</div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-800 leading-relaxed">
                    {viewFeedbackRecord.feedbackRecord.suggestions}
                  </div>
                </div>
              )}

              {viewFeedbackRecord.feedbackRecord?.dateSubmitted && (
                <div className="text-[11px] text-slate-400 text-right">
                  Submitted on {new Date(viewFeedbackRecord.feedbackRecord.dateSubmitted).toLocaleString()}
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewFeedbackRecord(null)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg cursor-pointer text-xs"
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
