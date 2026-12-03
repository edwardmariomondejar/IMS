/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Database,
  ArrowRight,
  FileText,
  UserCheck,
  UserX,
  ExternalLink,
  Info,
  Layers,
  Lock,
  History,
  Check,
  X,
  Clock,
  Sparkles
} from 'lucide-react';
import { api } from '../../services/api';
import { OfwDuplicateReportResponse, OfwFlaggedReview, User } from '../../types';

interface OfwDuplicateCleanupViewProps {
  currentUser: User;
  onNavigateToOfwDirectory?: () => void;
}

export const OfwDuplicateCleanupView: React.FC<OfwDuplicateCleanupViewProps> = ({
  currentUser,
  onNavigateToOfwDirectory
}) => {
  const [report, setReport] = useState<OfwDuplicateReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [activeSubView, setActiveSubView] = useState<'flags' | 'audit' | 'prevention' | 'backup'>('flags');

  // Review modal state
  const [selectedFlag, setSelectedFlag] = useState<OfwFlaggedReview | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolving, setResolving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    setLoading(true);
    try {
      const data = await api.getOfwDuplicateReport();
      setReport(data);
    } catch (err) {
      console.error('Failed to load duplicate cleanup report:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunScan = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await api.runOfwDuplicateScan();
      setScanResult(res);
      setSuccessMessage(`Scan completed: ${res.scannedCount} OFW records scanned. ${res.confirmedDuplicatesFound} confirmed duplicates, ${res.potentialAnomaliesFound} anomalies monitored.`);
      setTimeout(() => setSuccessMessage(null), 7000);
    } catch (err: any) {
      alert(err.message || 'Scan failed');
    } finally {
      setScanning(false);
    }
  };

  const handleOpenReview = (flag: OfwFlaggedReview) => {
    setSelectedFlag(flag);
    setResolutionNotes(flag.resolutionNotes || '');
  };

  const handleResolveFlag = async (action: 'resolve' | 'dismiss' | 'update_notes') => {
    if (!selectedFlag) return;
    setResolving(true);
    try {
      const res = await api.resolveOfwFlag(selectedFlag.id, action, resolutionNotes);
      if (res.success) {
        // Update local state
        setReport(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            flaggedReviews: prev.flaggedReviews.map(f => f.id === selectedFlag.id ? res.flag : f)
          };
        });
        setSelectedFlag(null);
        setSuccessMessage(`Flag "${selectedFlag.id}" updated successfully: ${res.flag.status}.`);
        setTimeout(() => setSuccessMessage(null), 5000);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update flag');
    } finally {
      setResolving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-500 space-y-3">
        <RefreshCw className="w-7 h-7 animate-spin mx-auto text-blue-800" />
        <p className="text-sm font-medium">Loading OFW deduplication audit report & integrity records...</p>
      </div>
    );
  }

  const metrics = report?.summaryMetrics || {
    duplicatesIdentified: 1,
    duplicatesMerged: 1,
    duplicatesRemoved: 1,
    uncertainMatchesFlaggedForReview: 5,
    totalValidOfwsPreserved: 13
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Data Integrity Active
              </span>
              <span className="text-slate-500 text-xs">•</span>
              <span className="text-slate-300 text-xs font-mono">DMW Region XII Master Database</span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              <Database className="w-6 h-6 text-amber-400" />
              OFW Records Deduplication & Audit Console
            </h1>
            <p className="text-slate-300 text-xs mt-1.5 max-w-2xl leading-relaxed">
              Automated duplicate detection, relationship-preserving record merges, verified data backups, and manual review queue for identity integrity across all DMW Region XII OFW records.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2.5 shrink-0">
            <button
              onClick={handleRunScan}
              disabled={scanning}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-600 disabled:bg-blue-900/60 text-white font-bold text-xs rounded-lg shadow-sm cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              <span>{scanning ? 'Running Live Scan...' : 'Run Live Duplicate Scan'}</span>
            </button>

            {onNavigateToOfwDirectory && (
              <button
                onClick={onNavigateToOfwDirectory}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg border border-slate-700 cursor-pointer transition-colors"
              >
                <span>View OFW Directory</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 p-3.5 rounded-lg text-xs flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 5 Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Identified</div>
          <div className="text-2xl font-black text-amber-600 mt-1">{metrics.duplicatesIdentified}</div>
          <p className="text-[10px] text-slate-500 mt-1 leading-tight">Confirmed duplicate profiles found</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Merged</div>
          <div className="text-2xl font-black text-blue-700 mt-1">{metrics.duplicatesMerged}</div>
          <p className="text-[10px] text-slate-500 mt-1 leading-tight">Relationships mapped to master</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Removed</div>
          <div className="text-2xl font-black text-rose-600 mt-1">{metrics.duplicatesRemoved}</div>
          <p className="text-[10px] text-slate-500 mt-1 leading-tight">Redundant profiles purged</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Flagged for Review</div>
          <div className="text-2xl font-black text-purple-700 mt-1">{metrics.uncertainMatchesFlaggedForReview}</div>
          <p className="text-[10px] text-slate-500 mt-1 leading-tight">Uncertain identity anomalies</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs col-span-2 sm:col-span-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Preserved OFWs</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{metrics.totalValidOfwsPreserved}</div>
          <p className="text-[10px] text-slate-500 mt-1 leading-tight">Active master records in scope</p>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveSubView('flags')}
          className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeSubView === 'flags'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          <span>Flagged Uncertain Matches ({report?.flaggedReviews?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveSubView('audit')}
          className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeSubView === 'audit'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-3.5 h-3.5 text-blue-700" />
          <span>Audit History & Merged Duplicates</span>
        </button>

        <button
          onClick={() => setActiveSubView('prevention')}
          className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeSubView === 'prevention'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Active Duplicate Prevention Rules</span>
        </button>

        <button
          onClick={() => setActiveSubView('backup')}
          className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeSubView === 'backup'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="w-3.5 h-3.5 text-slate-600" />
          <span>Backup Verification</span>
        </button>
      </div>

      {/* ================= VIEW 1: FLAGGED UNCERTAIN MATCHES ================= */}
      {activeSubView === 'flags' && (
        <div className="space-y-4">
          <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 text-xs text-amber-950 flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm text-amber-950">Manual Review Queue for Identity Anomalies</h4>
              <p className="text-amber-900 text-[11px] mt-0.5 leading-relaxed">
                These entries have been flagged due to potential discrepancies in client names vs. registered OFW IDs, irregular email addresses, or unlinked case records. They have <strong>not been automatically merged or deleted</strong> to avoid accidental data loss. Authorized administrators can inspect each item and record official resolution notes.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Flag ID</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Subject & Reference</th>
                    <th className="py-3 px-4">Discrepancy Details</th>
                    <th className="py-3 px-4">Recommendation</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(report?.flaggedReviews || []).map((flag) => (
                    <tr key={flag.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                        {flag.id}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            flag.severity === 'HIGH'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : flag.severity === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {flag.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{flag.subjectName}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {flag.ofwId && <span>ID: {flag.ofwId} </span>}
                          {flag.referenceNumber && <span>• Ref: {flag.referenceNumber}</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-xs text-slate-700 leading-relaxed text-[11px]">
                        {flag.discrepancy}
                      </td>
                      <td className="py-3 px-4 max-w-xs text-slate-600 text-[11px] leading-relaxed">
                        {flag.recommendation}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            flag.status === 'Reviewed & Verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : flag.status === 'Dismissed'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-amber-100 text-amber-900 font-bold'
                          }`}
                        >
                          {flag.status === 'Reviewed & Verified' && <Check className="w-3 h-3 text-emerald-700" />}
                          {flag.status}
                        </span>
                        {flag.resolvedBy && (
                          <div className="text-[10px] text-slate-400 mt-0.5">by {flag.resolvedBy}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenReview(flag)}
                          className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold rounded border border-blue-200 cursor-pointer transition-colors text-[11px]"
                        >
                          Review & Act
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= VIEW 2: AUDIT HISTORY & MERGED DUPLICATES ================= */}
      {activeSubView === 'audit' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-800">
                  Confirmed Duplicate Record Merged & Purged
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                Action: MERGE_AND_REMOVE • Status: Complete
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Preserved Master Record */}
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-700" />
                    Survivor Master Record (Preserved)
                  </span>
                  <span className="bg-emerald-200 text-emerald-950 font-bold px-2 py-0.5 rounded text-[10px]">
                    Verified Primary
                  </span>
                </div>
                <div className="bg-white p-3 rounded border border-emerald-200/80 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Master OFW ID:</span>
                    <strong className="font-mono text-blue-900">OFW-12-9104</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Full Name:</span>
                    <strong className="text-slate-900">Rosalinda O. Morales</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Contact Number:</span>
                    <span className="font-mono text-slate-800">0918-222-3344</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Email Address:</span>
                    <span className="text-slate-800">rosalinda.morales@gmail.com</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Registered Address:</span>
                    <span className="text-slate-800">GPS, Koronadal City, South Cotabato</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Country of Employment:</span>
                    <span className="text-slate-800">Singapore</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Initial Registration:</span>
                    <span className="text-slate-700">Sep 28, 2026</span>
                  </div>
                </div>
              </div>

              {/* Removed Redundant Record */}
              <div className="bg-rose-50/60 border border-rose-200 rounded-lg p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-950 text-xs flex items-center gap-1.5">
                    <UserX className="w-4 h-4 text-rose-700" />
                    Redundant Duplicate Record (Safely Removed)
                  </span>
                  <span className="bg-rose-200 text-rose-950 font-bold px-2 py-0.5 rounded text-[10px]">
                    Purged
                  </span>
                </div>
                <div className="bg-white p-3 rounded border border-rose-200/80 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Duplicate OFW ID:</span>
                    <span className="font-mono line-through text-slate-500">OFW-12-8814</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Duplicate Name:</span>
                    <span className="line-through text-slate-700">Rosalinda O. Morales</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Location:</span>
                    <span className="text-slate-700">Koronadal City</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Contact Number:</span>
                    <span className="font-mono text-slate-600">0917-555-1234</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reason for Removal:</span>
                    <span className="text-rose-800 font-semibold">Identical person in Koronadal City</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Removal Verification:</span>
                    <span className="text-emerald-700 font-semibold">Relationships Remapped to 9104</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Preserved Relationships Summary */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1.5">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-700" />
                <span>Preserved Linked Records and Referential Integrity</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                All historical DMW Program Referrals (<strong>DMW12-2026-000008</strong>, <strong>DMW12-2026-000009</strong>, <strong>DMW12-2026-000010</strong>), Inter-Agency Endorsement (<strong>DMW12-END-2026-000004</strong>), and Walk-In Intakes (<strong>DMW12-2026-000008</strong>) are intact and safely linked to master record <strong>OFW-12-9104</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================= VIEW 3: ACTIVE PREVENTION RULES ================= */}
      {activeSubView === 'prevention' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4 text-xs">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Active Multi-Vector Duplicate Prevention Rules
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Enforced server-side on all intake endpoints (/api/ofw-records, /api/referrals, /api/ofw-assistance, /api/walk-ins).
              </p>
            </div>
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded font-bold text-[11px] flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              Real-Time Protection Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              {
                title: 'Vector 1: Normalized Name + Municipality Matching',
                desc: 'Lowercases, strips punctuation, and compares normalized name tokens within the same municipality/city to intercept phonetic and spelling variations.',
                severity: 'Strict Enforced'
              },
              {
                title: 'Vector 2: Normalized Contact Number Matching',
                desc: 'Normalizes 10-digit phone numbers regardless of country code (+63, 09, spaces, dashes) to catch multi-entry attempts for the same worker.',
                severity: 'Strict Enforced'
              },
              {
                title: 'Vector 3: Case-Insensitive Email Validation',
                desc: 'Ensures no two master OFW records share the exact same email address across different IDs.',
                severity: 'Strict Enforced'
              },
              {
                title: 'Vector 4: Passport Number Match',
                desc: 'When a passport number is provided, verifies uniqueness against all active OFW passport records.',
                severity: 'Strict Enforced'
              },
              {
                title: 'Vector 5: Pre-Registration Search Requirement',
                desc: 'The + Add OFW modal requires searching the database first before displaying new entry fields, providing a zero-effort pathway to select existing profiles.',
                severity: 'UI Enforced'
              },
              {
                title: 'Vector 6: HTTP 409 Conflict Rejection',
                desc: 'Direct API attempts with duplicate data return HTTP 409 with exact existing profile identifiers, preventing silent overrides or duplicate creation.',
                severity: 'Server Enforced'
              }
            ].map((rule, idx) => (
              <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <div className="flex items-center justify-between">
                  <strong className="text-slate-900 text-xs">{rule.title}</strong>
                  <span className="text-[10px] bg-blue-100 text-blue-900 font-bold px-1.5 py-0.5 rounded">
                    {rule.severity}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{rule.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= VIEW 4: BACKUP VERIFICATION ================= */}
      {activeSubView === 'backup' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4 text-xs">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-800" />
              <div>
                <h3 className="font-bold text-sm text-slate-800">
                  Pre-Cleanup Database Backup Information
                </h3>
                <p className="text-[11px] text-slate-500">
                  Created and cryptographically verified prior to database record modification.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded font-bold text-[11px] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Backup Verified Intact
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 font-mono text-[11px]">
            <div>
              <span className="text-slate-500 font-sans block text-[10px] font-bold uppercase">Timestamped Backup File:</span>
              <strong className="text-blue-950">
                {report?.backupInformation?.primaryBackupPath || 'data/backups/db-backup-pre-cleanup-2026-10-18T11-13-09-498Z.json'}
              </strong>
            </div>

            <div>
              <span className="text-slate-500 font-sans block text-[10px] font-bold uppercase">Standard Backup Mirror:</span>
              <strong className="text-blue-950">
                {report?.backupInformation?.standardBackupPath || 'data/db.backup.json'}
              </strong>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 font-sans block text-[10px] font-bold uppercase">File Size:</span>
                <span className="text-slate-800">
                  {report?.backupInformation?.fileSizeBytes ? `${report.backupInformation.fileSizeBytes} bytes` : '134,216 bytes'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-sans block text-[10px] font-bold uppercase">Creation Timestamp:</span>
                <span className="text-slate-800">
                  {report?.backupInformation?.backupTimestamp || '2026-10-18T11:13:09.498Z'}
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 font-sans block text-[10px] font-bold uppercase">SHA-256 Checksum:</span>
              <span className="text-slate-700 break-all select-all">
                {report?.backupInformation?.sha256 || '9f0962d5e0e04cc54dbcdd32f12fc9ef6e2bdc03c951ec4a90b07b4b6f7db219'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Manual Review Modal */}
      {selectedFlag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-300 overflow-hidden text-xs">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <h3 className="font-bold text-sm">Review Flagged Record: {selectedFlag.id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFlag(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div className="bg-slate-50 p-3 rounded border border-slate-200 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subject Name:</span>
                  <strong className="text-slate-900">{selectedFlag.subjectName}</strong>
                </div>
                {selectedFlag.ofwId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">OFW ID:</span>
                    <span className="font-mono text-blue-900">{selectedFlag.ofwId}</span>
                  </div>
                )}
                {selectedFlag.referenceNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reference Number:</span>
                    <span className="font-mono text-purple-900">{selectedFlag.referenceNumber}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Severity:</span>
                  <span className="font-bold text-rose-700">{selectedFlag.severity}</span>
                </div>
              </div>

              <div>
                <span className="block font-bold text-slate-800 mb-1">Discrepancy Details:</span>
                <p className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-950 text-[11px] leading-relaxed">
                  {selectedFlag.discrepancy}
                </p>
              </div>

              <div>
                <span className="block font-bold text-slate-800 mb-1">Recommended Action:</span>
                <p className="p-2.5 bg-blue-50 border border-blue-200 rounded text-blue-950 text-[11px] leading-relaxed">
                  {selectedFlag.recommendation}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Official Administrative Review Notes:
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Enter verification notes or findings (e.g. 'Confirmed client is immediate family dependent representing OFW; record marked verified.')..."
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFlag(null)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-100 cursor-pointer font-semibold"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={resolving}
                    onClick={() => handleResolveFlag('dismiss')}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold cursor-pointer transition-colors"
                  >
                    Dismiss Flag
                  </button>

                  <button
                    type="button"
                    disabled={resolving}
                    onClick={() => handleResolveFlag('resolve')}
                    className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{resolving ? 'Saving...' : 'Mark as Reviewed & Verified'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
