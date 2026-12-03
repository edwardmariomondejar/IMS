/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import {
  FileText,
  Calendar,
  Building2,
  Filter,
  Printer,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  ArrowRight,
  Eye,
  Layers,
  Clock,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { api } from '../../services/api';
import { User, Agency, AgencyEndorsement, RegionalOfficeInfo, DMWProgram, Referral } from '../../types';

interface OhdosReportsViewProps {
  currentUser: User;
  onOpenEndorsementLetter?: (endorsement: AgencyEndorsement) => void;
  onNavigateBack?: () => void;
}

export const OhdosReportsView: React.FC<OhdosReportsViewProps> = ({
  currentUser,
  onOpenEndorsementLetter,
  onNavigateBack
}) => {
  // Tabs: 'agency_endorsements' | 'referral_tracking_by_program'
  const [activeReportTab, setActiveReportTab] = useState<'agency_endorsements' | 'referral_tracking_by_program'>('agency_endorsements');

  // Agency Endorsement Filter state
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('ALL');
  
  // Default date range: first day of current month to today
  const todayStr = new Date().toISOString().slice(0, 10);
  const firstDayOfMonthStr = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  
  const [dateFrom, setDateFrom] = useState<string>(firstDayOfMonthStr);
  const [dateTo, setDateTo] = useState<string>(todayStr);
  
  // Agency Endorsement Data state
  const [loading, setLoading] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [reportGenerated, setReportGenerated] = useState<boolean>(false);
  const [reportData, setReportData] = useState<AgencyEndorsement[]>([]);
  const [regionalOffice, setRegionalOffice] = useState<RegionalOfficeInfo | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string>('');

  // Referral Tracking Report state
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('ALL');
  const [refDateFrom, setRefDateFrom] = useState<string>(firstDayOfMonthStr);
  const [refDateTo, setRefDateTo] = useState<string>(todayStr);
  const [refLoading, setRefLoading] = useState<boolean>(false);
  const [refReportGenerated, setRefReportGenerated] = useState<boolean>(false);
  const [refReportData, setRefReportData] = useState<Referral[]>([]);
  const [refSummary, setRefSummary] = useState<{
    total: number;
    pending: number;
    received: number;
    served: number;
    closed: number;
  }>({ total: 0, pending: 0, received: 0, served: 0, closed: 0 });
  const [refValidationError, setRefValidationError] = useState<string | null>(null);
  const [refGeneratedAt, setRefGeneratedAt] = useState<string>('');

  // Initial load: agencies, regional office info, and programs
  useEffect(() => {
    loadInitialMasterData();
  }, []);

  const loadInitialMasterData = async () => {
    try {
      const [agList, regOff, progList] = await Promise.all([
        api.getAgencies('Active').catch(() => [] as Agency[]),
        api.getRegionalOffice().catch(() => null),
        api.getPrograms().catch(() => [] as DMWProgram[])
      ]);
      setAgencies(agList);
      setRegionalOffice(regOff);
      setPrograms(progList);
    } catch (err) {
      console.error('Error loading report master data:', err);
    }
  };

  const handleGenerateReport = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setValidationError(null);

    // Validate date range
    if (dateFrom && dateTo) {
      const dFrom = new Date(dateFrom);
      const dTo = new Date(dateTo);
      if (dFrom > dTo) {
        setValidationError("Invalid Date Range: 'Date From' cannot be later than 'Date To'.");
        return;
      }
    }

    setLoading(true);
    try {
      // Retrieve Agency Endorsements
      const endorsements = await api.getEndorsements({
        agencyId: selectedAgencyId !== 'ALL' ? selectedAgencyId : undefined
      });

      // Filter by date range (using endorsementDate or dateCreated)
      const filtered = endorsements.filter((item) => {
        const itemDateStr = (item.endorsementDate || item.dateCreated || '').slice(0, 10);
        if (!itemDateStr) return true;

        if (dateFrom && itemDateStr < dateFrom) return false;
        if (dateTo && itemDateStr > dateTo) return false;

        return true;
      });

      // Sort newest first
      filtered.sort((a, b) => {
        const timeA = new Date(a.endorsementDate || a.dateCreated).getTime();
        const timeB = new Date(b.endorsementDate || b.dateCreated).getTime();
        return timeB - timeA;
      });

      setReportData(filtered);
      setReportGenerated(true);
      setGeneratedAt(new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }));

      if (filtered.length === 0) {
        setValidationError('No agency endorsement records found for the selected criteria.');
      }
    } catch (err: any) {
      console.error('Failed to generate agency endorsement report:', err);
      setValidationError(err.message || 'Failed to retrieve endorsement records. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to get selected agency name
  const getSelectedAgencyLabel = () => {
    if (selectedAgencyId === 'ALL') return 'All Agencies';
    const found = agencies.find((a) => a.id === selectedAgencyId);
    if (!found) return 'Selected Agency';
    return found.acronym ? `${found.acronym} - ${found.agencyName}` : found.agencyName;
  };

  const handlePrint = () => {
    window.print();
  };

  // Client-side fallback PDF builder
  const generateClientPdfBlob = (): Blob => {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = 297;
    const pageHeight = 210;
    const marginX = 14;
    let cursorY = 14;
    const agencyLabel = getSelectedAgencyLabel();
    const dateRangeLabel = dateFrom && dateTo ? `${dateFrom} to ${dateTo}` : (dateFrom ? `From ${dateFrom}` : (dateTo ? `Up to ${dateTo}` : 'All Dates'));

    const drawHeader = (pageNum: number) => {
      doc.setFont('times', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(50, 50, 50);
      doc.text('Republic of the Philippines', pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 4.5;

      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text('DEPARTMENT OF MIGRANT WORKERS', pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 4.5;

      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text(regionalOffice?.officeName || 'REGIONAL OFFICE XII', pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 4;

      doc.setFont('times', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 100, 100);
      doc.text(regionalOffice?.address || '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato, Philippines', pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 3.5;
      doc.text(`Tel: ${regionalOffice?.contactNumber || '(083) 228-1234'} • Email: ${regionalOffice?.emailAddress || 'region12@dmw.gov.ph'}`, pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 5;

      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.5);
      doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('AGENCY ENDORSEMENT REPORT', pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 5;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(marginX, cursorY, pageWidth - (marginX * 2), 12, 1, 1, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(`Target Agency: ${agencyLabel}`, marginX + 4, cursorY + 4.5);
      doc.text(`Date Range: ${dateRangeLabel}`, marginX + 4, cursorY + 9);

      doc.text(`Station: ${currentUser.ohdoName || 'Koronadal City OHDO'}`, pageWidth / 2, cursorY + 4.5);
      doc.text(`Total Endorsements: ${reportData.length}`, pageWidth / 2, cursorY + 9);

      doc.text(`Prepared By: ${currentUser.fullName} (${currentUser.position || 'Desk Officer'})`, pageWidth - marginX - 4, cursorY + 4.5, { align: 'right' });
      doc.text(`Generated: ${generatedAt || new Date().toLocaleString('en-US')}`, pageWidth - marginX - 4, cursorY + 9, { align: 'right' });

      cursorY += 15;

      const colWidths = [32, 22, 45, 42, 26, 76, 26];
      const colHeaders = ['Ref. No.', 'Date', 'OFW Beneficiary', 'Target Agency', 'Program', 'Service / Assistance Requested', 'Status'];

      doc.setFillColor(30, 58, 138);
      doc.rect(marginX, cursorY, pageWidth - (marginX * 2), 7, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);

      let currentX = marginX + 2;
      colHeaders.forEach((hdr, idx) => {
        doc.text(hdr, currentX, cursorY + 4.8);
        currentX += colWidths[idx];
      });

      cursorY += 7;
    };

    drawHeader(1);

    const colWidths = [32, 22, 45, 42, 26, 76, 26];

    reportData.forEach((item, idx) => {
      const rowHeight = 7.5;
      if (cursorY + rowHeight > pageHeight - 20) {
        doc.addPage('landscape');
        cursorY = 14;
        drawHeader(doc.getNumberOfPages());
      }

      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, cursorY, pageWidth - (marginX * 2), rowHeight, 'F');
      }

      doc.setDrawColor(241, 245, 249);
      doc.line(marginX, cursorY + rowHeight, pageWidth - marginX, cursorY + rowHeight);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);

      let currentX = marginX + 2;

      // Ref No
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 58, 138);
      doc.text(item.endorsementNumber || '—', currentX, cursorY + 4.8);
      currentX += colWidths[0];

      // Date
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      const dStr = item.endorsementDate ? new Date(item.endorsementDate).toLocaleDateString() : '—';
      doc.text(dStr, currentX, cursorY + 4.8);
      currentX += colWidths[1];

      // OFW Name
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const ofwStr = doc.splitTextToSize(item.ofwName || '—', colWidths[2] - 3)[0] || '';
      doc.text(ofwStr, currentX, cursorY + 4.8);
      currentX += colWidths[2];

      // Agency
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      const agStr = doc.splitTextToSize(item.agencyAcronym || item.agencyName || '—', colWidths[3] - 3)[0] || '';
      doc.text(agStr, currentX, cursorY + 4.8);
      currentX += colWidths[3];

      // Program
      const progStr = item.programAcronym || item.programName || '—';
      doc.text(progStr, currentX, cursorY + 4.8);
      currentX += colWidths[4];

      // Service / Assistance Requested
      const servRaw = item.serviceRequested || item.reasonForEndorsement || '—';
      const servStr = doc.splitTextToSize(servRaw, colWidths[5] - 3)[0] || '';
      doc.text(servStr, currentX, cursorY + 4.8);
      currentX += colWidths[5];

      // Status
      doc.setFont('helvetica', 'bold');
      if (item.status === 'Completed' || item.status === 'Closed') doc.setTextColor(22, 101, 52);
      else if (item.status === 'Under Agency Processing' || item.status === 'Action Taken') doc.setTextColor(30, 58, 138);
      else if (item.status === 'Acknowledged') doc.setTextColor(180, 83, 9);
      else doc.setTextColor(71, 85, 105);
      doc.text(item.status || 'Endorsed', currentX, cursorY + 4.8);

      cursorY += rowHeight;
    });

    // Signature certification footer
    if (cursorY + 22 > pageHeight - 10) {
      doc.addPage('landscape');
      cursorY = 20;
    } else {
      cursorY += 6;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Official report summary generated by DMW Regional Office XII • Total Records: ${reportData.length}`, marginX, cursorY + 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('Certified Correct:', pageWidth - marginX - 50, cursorY, { align: 'center' });
    cursorY += 8;

    doc.setFont('helvetica', 'bold');
    doc.text(currentUser.fullName, pageWidth - marginX - 50, cursorY, { align: 'center' });
    cursorY += 3.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 100, 100);
    doc.text(currentUser.position || 'OFW Help Desk Officer', pageWidth - marginX - 50, cursorY, { align: 'center' });
    cursorY += 3;
    doc.text(currentUser.ohdoName || 'DMW Region XII OHDO Station', pageWidth - marginX - 50, cursorY, { align: 'center' });

    return doc.output('blob');
  };

  const handleDownloadPdf = async () => {
    setValidationError(null);

    // Rule: If there are no matching records, show a clear message and do not generate an empty/corrupt PDF
    if (!reportData || reportData.length === 0) {
      setValidationError('No agency endorsement records found for the selected criteria.');
      return;
    }

    setIsDownloadingPdf(true);
    const downloadFilename = `OHDO_Agency_Endorsement_Report_${todayStr}.pdf`;

    try {
      let pdfBlob: Blob | null = null;

      // Try server-side PDF generator first
      try {
        pdfBlob = await api.downloadAgencyEndorsementReportPdf({
          agencyId: selectedAgencyId !== 'ALL' ? selectedAgencyId : undefined,
          startDate: dateFrom || undefined,
          endDate: dateTo || undefined
        });
      } catch (serverErr) {
        console.warn('Server-side PDF generation failed, switching to client jsPDF generator:', serverErr);
      }

      // If server returned empty or failed, use client-side jsPDF generator
      if (!pdfBlob || pdfBlob.size === 0) {
        pdfBlob = generateClientPdfBlob();
      }

      if (!pdfBlob || pdfBlob.size === 0) {
        throw new Error('Failed to generate a valid PDF binary file.');
      }

      // Trigger browser download via safe Blob URL
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', downloadFilename);
      document.body.appendChild(link);
      link.click();

      // Revoke the blob URL safely after 5 seconds to ensure browser has started download
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
      }, 5000);
    } catch (err: any) {
      console.error('Error downloading PDF:', err);
      setValidationError(err.message || 'Failed to download PDF report. Please try again.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleExportCSV = () => {
    if (reportData.length === 0) return;

    const headers = [
      'Endorsement Number',
      'Date',
      'OFW Name',
      'OFW Contact',
      'Agency',
      'Agency Acronym',
      'Program',
      'Service Requested / Reason',
      'Status',
      'Endorsed By',
      'OHDO Station'
    ];

    const rows = reportData.map((e) => [
      `"${e.endorsementNumber || ''}"`,
      `"${e.endorsementDate ? new Date(e.endorsementDate).toLocaleDateString() : ''}"`,
      `"${e.ofwName || ''}"`,
      `"${e.ofwContact || ''}"`,
      `"${e.agencyName || ''}"`,
      `"${e.agencyAcronym || ''}"`,
      `"${e.programAcronym || e.programName || 'N/A'}"`,
      `"${(e.serviceRequested || e.reasonForEndorsement || '').replace(/"/g, '""')}"`,
      `"${e.status || ''}"`,
      `"${e.endorsedByName || currentUser.fullName}"`,
      `"${currentUser.ohdoName || 'Koronadal City OHDO'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `OHDO_Agency_Endorsement_Report_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to get selected program label
  const getSelectedProgramLabel = () => {
    if (selectedProgramId === 'ALL') return 'All Programs';
    const found = programs.find((p) => p.id === selectedProgramId);
    if (!found) return 'Selected Program';
    return found.acronym ? `${found.acronym} — ${found.name}` : found.name;
  };

  // Referral Tracking Report generator
  const handleGenerateReferralReport = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setRefValidationError(null);

    // Rule: Both Date From and Date To are required
    if (!refDateFrom || !refDateTo || !refDateFrom.trim() || !refDateTo.trim()) {
      setRefValidationError("Both 'Date From' and 'Date To' are required to generate this report.");
      return;
    }

    // Rule: Date From must not be later than Date To
    const dFrom = new Date(refDateFrom);
    const dTo = new Date(refDateTo);
    if (dFrom > dTo) {
      setRefValidationError("Invalid Date Range: 'Date From' cannot be later than 'Date To'.");
      return;
    }

    setRefLoading(true);
    try {
      const result = await api.getReferralTrackingByProgramReport({
        programId: selectedProgramId !== 'ALL' ? selectedProgramId : undefined,
        startDate: refDateFrom,
        endDate: refDateTo
      });

      setRefReportData(result.referrals || []);
      setRefSummary(result.summary || { total: 0, pending: 0, received: 0, served: 0, closed: 0 });
      setRefReportGenerated(true);
      setRefGeneratedAt(new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }));

      if (!result.referrals || result.referrals.length === 0) {
        setRefValidationError('No referral records found for the selected criteria.');
      }
    } catch (err: any) {
      console.error('Failed to generate referral tracking report:', err);
      setRefValidationError(err.message || 'Failed to retrieve referral records. Please try again.');
    } finally {
      setRefLoading(false);
    }
  };

  // Export CSV for Referral Tracking
  const handleExportReferralCSV = () => {
    const headers = [
      'No.',
      'Referral Date',
      'Ticket Number',
      'OFW Name',
      'DMW Program',
      'Referred To',
      'Purpose/Concern',
      'Referral Status',
      'Date Received',
      'Date Served/Closed'
    ];

    const rows = (refReportData || []).map((r, index) => {
      const refDateStr = r.dateSubmitted
        ? new Date(r.dateSubmitted).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'N/A';
      
      const progStr = r.programAcronym
        ? (r.programName ? `${r.programAcronym} - ${r.programName}` : r.programAcronym)
        : (r.programName || 'N/A');

      const referredToStr = r.assignedDivision || r.assignedDmwPersonnelName || 'N/A';
      const concernStr = (r.concern || r.concernCategory || 'N/A').replace(/"/g, '""');
      const statusStr = r.status || 'N/A';

      // Date received: if received/under review/action taken/resolved
      let dateReceivedStr = 'N/A';
      if (r.status !== 'Submitted' && r.dateUpdated) {
        dateReceivedStr = new Date(r.dateUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      }

      // Date served/closed: if action taken / resolved / closed
      let dateServedClosedStr = 'N/A';
      if (r.status === 'Resolved' || r.status === 'Closed' || r.status === 'Action Taken') {
        const resolvedDate = r.dateResolved || r.dateUpdated;
        if (resolvedDate) {
          dateServedClosedStr = new Date(resolvedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
      }

      return [
        `"${index + 1}"`,
        `"${refDateStr}"`,
        `"${r.referenceNumber || 'N/A'}"`,
        `"${(r.ofwName || 'N/A').replace(/"/g, '""')}"`,
        `"${progStr.replace(/"/g, '""')}"`,
        `"${referredToStr.replace(/"/g, '""')}"`,
        `"${concernStr}"`,
        `"${statusStr}"`,
        `"${dateReceivedStr}"`,
        `"${dateServedClosedStr}"`
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `OHDO_Referral_Tracking_Report_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* ================= SCREEN-ONLY VIEW ================= */}
      <div className="print:hidden space-y-6">
        {/* 1. Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                OHDOS Reporting Suite
              </span>
              <span className="text-xs text-slate-500">•</span>
              <span className="text-xs text-slate-600 font-semibold">{currentUser.ohdoName || 'Koronadal City OHDO'}</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">OHDOS Reports</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Generate statistical summaries, official agency endorsement logs, and inter-agency coordination reports for DMW Region XII.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800">{currentUser.fullName}</div>
              <div className="text-[11px] text-slate-500">{currentUser.position || 'Desk Officer'}</div>
            </div>
          </div>
        </div>

        {/* 2. Report Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200">
          <button
            onClick={() => setActiveReportTab('agency_endorsements')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer inline-flex items-center gap-2 ${
              activeReportTab === 'agency_endorsements'
                ? 'border-blue-900 text-blue-900 bg-blue-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Building2 className="w-4 h-4 text-blue-800" />
            <span>Agency Endorsements</span>
            <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-blue-100 text-blue-900 font-bold">
              Official
            </span>
          </button>
          <button
            onClick={() => setActiveReportTab('referral_tracking_by_program')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer inline-flex items-center gap-2 ${
              activeReportTab === 'referral_tracking_by_program'
                ? 'border-blue-900 text-blue-900 bg-blue-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4 text-blue-800" />
            <span>Referral Tracking by DMW Program</span>
            <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-indigo-100 text-indigo-900 font-bold">
              Programs
            </span>
          </button>
        </div>

        {/* ================= TAB 1: AGENCY ENDORSEMENTS ================= */}
        {activeReportTab === 'agency_endorsements' && (
          <>
            {/* 3. Filter Controls Card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-blue-800" />
                  <h3 className="font-bold text-sm text-slate-900">Report Filter Parameters</h3>
                </div>
                <span className="text-[11px] text-slate-500">Filter by target partner agency and endorsement timeframe</span>
              </div>

              {validationError && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-950 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>Validation Notice:</strong>
                    <p className="mt-0.5 text-rose-900">{validationError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleGenerateReport} className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
                {/* Agency Dropdown */}
                <div className="sm:col-span-5">
                  <label className="block font-bold text-slate-700 mb-1">
                    Agency <span className="text-slate-400 font-normal">(Partner Institution)</span>
                  </label>
                  <select
                    value={selectedAgencyId}
                    onChange={(e) => setSelectedAgencyId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none"
                  >
                    <option value="ALL">All Agencies</option>
                    {agencies.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.acronym ? `${ag.acronym} — ${ag.agencyName}` : ag.agencyName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date From */}
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-800" />
                    <span>Date From</span>
                  </label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none text-xs"
                  />
                </div>

                {/* Date To */}
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-800" />
                    <span>Date To</span>
                  </label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none text-xs"
                  />
                </div>

                {/* Submit Action */}
                <div className="sm:col-span-1 flex items-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs py-2 px-3 rounded-lg shadow-2xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 h-[38px]"
                  >
                    {loading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <FileText className="w-4 h-4" />
                        <span className="hidden sm:inline">Generate</span>
                        <span className="sm:hidden">Generate Report</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Quick Date Range Presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-600">Quick Presets:</span>
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom(todayStr);
                    setDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const firstDayOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
                    setDateFrom(firstDayOfWeek.toISOString().slice(0, 10));
                    setDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  This Week
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom(firstDayOfMonthStr);
                    setDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  This Month
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10);
                    setDateFrom(yearStart);
                    setDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  Year to Date
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom('');
                    setDateTo('');
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  All Time
                </button>
              </div>
            </div>

            {/* 4. Report Results Section */}
            {reportGenerated && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden space-y-4 p-5">
                {/* Report Summary & Export Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-slate-900">Agency Endorsement Report Results</h3>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-900 font-bold text-xs rounded-full border border-emerald-300">
                        Total: {reportData.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        <strong>Agency:</strong> {getSelectedAgencyLabel()}
                      </span>
                      <span>•</span>
                      <span>
                        <strong>Date Range:</strong>{' '}
                        {dateFrom && dateTo
                          ? `${new Date(dateFrom).toLocaleDateString()} — ${new Date(dateTo).toLocaleDateString()}`
                          : dateFrom
                          ? `From ${new Date(dateFrom).toLocaleDateString()}`
                          : dateTo
                          ? `Up to ${new Date(dateTo).toLocaleDateString()}`
                          : 'All Records'}
                      </span>
                      {generatedAt && (
                        <>
                          <span>•</span>
                          <span className="text-slate-500">Generated: {generatedAt}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      disabled={reportData.length === 0}
                      className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
                      title="Export to CSV spreadsheet"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {/* Results Table */}
                {reportData.length === 0 ? (
                  <div className="py-12 text-center bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
                    <p className="font-bold text-slate-700 text-sm">No agency endorsements found matching criteria.</p>
                    <p className="text-xs text-slate-500">
                      Try selecting a different date range or choosing "All Agencies" to view records.
                    </p>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-lg overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10.5px]">
                        <tr>
                          <th className="py-3 px-3 whitespace-nowrap">Endorsement Ref.</th>
                          <th className="py-3 px-3 whitespace-nowrap">Date</th>
                          <th className="py-3 px-3 whitespace-nowrap">OFW Name</th>
                          <th className="py-3 px-3 whitespace-nowrap">Agency</th>
                          <th className="py-3 px-3 whitespace-nowrap">Program</th>
                          <th className="py-3 px-3">Service / Assistance</th>
                          <th className="py-3 px-3 whitespace-nowrap">Status</th>
                          {onOpenEndorsementLetter && (
                            <th className="py-3 px-3 text-right whitespace-nowrap">Action</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {reportData.map((endorsement) => (
                          <tr key={endorsement.id} className="hover:bg-blue-50/50 transition-colors">
                            <td className="py-2.5 px-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                              {endorsement.endorsementNumber}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                              {endorsement.endorsementDate
                                ? new Date(endorsement.endorsementDate).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric'
                                  })
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="font-bold text-slate-900">{endorsement.ofwName}</div>
                              <div className="text-[10.5px] text-slate-500">{endorsement.ofwContact}</div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="font-bold text-slate-900">
                                {endorsement.agencyAcronym || endorsement.agencyName}
                              </span>
                              {endorsement.agencyAcronym && endorsement.agencyAcronym !== endorsement.agencyName && (
                                <div className="text-[10px] text-slate-500 max-w-[180px] truncate" title={endorsement.agencyName}>
                                  {endorsement.agencyName}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                              {endorsement.programAcronym ? (
                                <span className="font-bold text-blue-900 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded text-[10.5px]">
                                  {endorsement.programAcronym}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 max-w-xs">
                              <div className="line-clamp-2" title={endorsement.serviceRequested || endorsement.reasonForEndorsement}>
                                {endorsement.serviceRequested || endorsement.reasonForEndorsement}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block font-bold text-[10px] px-2 py-0.5 rounded border uppercase tracking-wider ${
                                  endorsement.status === 'Completed' || endorsement.status === 'Closed'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                    : endorsement.status === 'Action Taken' || endorsement.status === 'Under Agency Processing'
                                    ? 'bg-blue-50 text-blue-900 border-blue-300'
                                    : endorsement.status === 'Acknowledged'
                                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                                    : 'bg-slate-100 text-slate-800 border-slate-300'
                                }`}
                              >
                                {endorsement.status}
                              </span>
                            </td>
                            {onOpenEndorsementLetter && (
                              <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onOpenEndorsementLetter(endorsement)}
                                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-[11px] rounded transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                  title="View official endorsement letter"
                                >
                                  <FileText className="w-3.5 h-3.5 text-blue-800" />
                                  <span>Letter</span>
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ================= TAB 2: REFERRAL TRACKING BY DMW PROGRAM ================= */}
        {activeReportTab === 'referral_tracking_by_program' && (
          <>
            {/* Filter Controls Card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-blue-800" />
                  <h3 className="font-bold text-sm text-slate-900">Referral Tracking Filter Parameters</h3>
                </div>
                <span className="text-[11px] text-slate-500">Filter by DMW program and referral date timeframe</span>
              </div>

              {refValidationError && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-950 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>Validation Notice:</strong>
                    <p className="mt-0.5 text-rose-900">{refValidationError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleGenerateReferralReport} className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
                {/* DMW Program Dropdown */}
                <div className="sm:col-span-5">
                  <label className="block font-bold text-slate-700 mb-1">
                    DMW Program <span className="text-slate-400 font-normal">(Approved Reintegration / Welfare Program)</span>
                  </label>
                  <select
                    value={selectedProgramId}
                    onChange={(e) => setSelectedProgramId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none"
                  >
                    <option value="ALL">All Programs</option>
                    {programs.map((prog) => (
                      <option key={prog.id} value={prog.id}>
                        {prog.acronym ? `${prog.acronym} — ${prog.name}` : prog.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date From (Required) */}
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-800" />
                    <span>Date From <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="date"
                    required
                    value={refDateFrom}
                    onChange={(e) => setRefDateFrom(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none text-xs"
                  />
                </div>

                {/* Date To (Required) */}
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-800" />
                    <span>Date To <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="date"
                    required
                    value={refDateTo}
                    onChange={(e) => setRefDateTo(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-800 focus:border-blue-800 outline-none text-xs"
                  />
                </div>

                {/* Submit Action */}
                <div className="sm:col-span-1 flex items-end">
                  <button
                    type="submit"
                    disabled={refLoading}
                    className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs py-2 px-3 rounded-lg shadow-2xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 h-[38px]"
                  >
                    {refLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <FileText className="w-4 h-4" />
                        <span className="hidden sm:inline">Generate</span>
                        <span className="sm:hidden">Generate Report</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Quick Date Range Presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-600">Quick Presets:</span>
                <button
                  type="button"
                  onClick={() => {
                    setRefDateFrom(todayStr);
                    setRefDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const firstDayOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
                    setRefDateFrom(firstDayOfWeek.toISOString().slice(0, 10));
                    setRefDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  This Week
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRefDateFrom(firstDayOfMonthStr);
                    setRefDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  This Month
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10);
                    setRefDateFrom(yearStart);
                    setRefDateTo(todayStr);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer font-medium"
                >
                  Year to Date
                </button>
              </div>
            </div>

            {/* Referral Summary & Results */}
            {refReportGenerated && (
              <div className="space-y-4">
                {/* 6. Dynamic Summary Metrics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3.5 shadow-2xs">
                    <span className="text-[11px] font-bold text-blue-900 uppercase tracking-wider block">Total Referrals</span>
                    <span className="text-2xl font-bold text-blue-950 mt-1 block">{refSummary.total}</span>
                    <span className="text-[10.5px] text-blue-700 mt-0.5 block font-medium">Filtered Dataset</span>
                  </div>

                  <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 shadow-2xs">
                    <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">Pending</span>
                    <span className="text-2xl font-bold text-amber-950 mt-1 block">{refSummary.pending}</span>
                    <span className="text-[10.5px] text-amber-700 mt-0.5 block font-medium">Awaiting Action</span>
                  </div>

                  <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3.5 shadow-2xs">
                    <span className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider block">Received</span>
                    <span className="text-2xl font-bold text-indigo-950 mt-1 block">{refSummary.received}</span>
                    <span className="text-[10.5px] text-indigo-700 mt-0.5 block font-medium">In Assessment</span>
                  </div>

                  <div className="bg-sky-50/80 border border-sky-200 rounded-xl p-3.5 shadow-2xs">
                    <span className="text-[11px] font-bold text-sky-900 uppercase tracking-wider block">Served</span>
                    <span className="text-2xl font-bold text-sky-950 mt-1 block">{refSummary.served}</span>
                    <span className="text-[10.5px] text-sky-700 mt-0.5 block font-medium">Action Taken</span>
                  </div>

                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 shadow-2xs col-span-2 sm:col-span-1">
                    <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider block">Closed</span>
                    <span className="text-2xl font-bold text-emerald-950 mt-1 block">{refSummary.closed}</span>
                    <span className="text-[10.5px] text-emerald-700 mt-0.5 block font-medium">Resolved Case</span>
                  </div>
                </div>

                {/* 5 & 7. Report Results Section */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden space-y-4 p-5">
                  {/* Report Summary Header & Export Action */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-base text-slate-900">Referral Tracking by DMW Program Results</h3>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-900 font-bold text-xs rounded-full border border-blue-300">
                          Total: {refReportData.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>
                          <strong>DMW Program:</strong> {getSelectedProgramLabel()}
                        </span>
                        <span>•</span>
                        <span>
                          <strong>Date Range:</strong>{' '}
                          {refDateFrom && refDateTo
                            ? `${new Date(refDateFrom).toLocaleDateString()} — ${new Date(refDateTo).toLocaleDateString()}`
                            : refDateFrom
                            ? `From ${new Date(refDateFrom).toLocaleDateString()}`
                            : refDateTo
                            ? `Up to ${new Date(refDateTo).toLocaleDateString()}`
                            : 'All Records'}
                        </span>
                        {refGeneratedAt && (
                          <>
                            <span>•</span>
                            <span className="text-slate-500">Generated: {refGeneratedAt}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action Button: ONLY Export CSV */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleExportReferralCSV}
                        className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                        title="Export filtered referral report to CSV"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                        <span>Export CSV</span>
                      </button>
                    </div>
                  </div>

                  {/* 5. Results Table (10 Columns) */}
                  {refReportData.length === 0 ? (
                    <div className="py-12 text-center bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                      <Layers className="w-10 h-10 text-slate-400 mx-auto" />
                      <p className="font-bold text-slate-700 text-sm">No referral records found for the selected criteria.</p>
                      <p className="text-xs text-slate-500">
                        Try selecting a different date range or choosing "All Programs" to view records.
                      </p>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-lg overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10.5px]">
                          <tr>
                            <th className="py-3 px-3 whitespace-nowrap">No.</th>
                            <th className="py-3 px-3 whitespace-nowrap">Referral Date</th>
                            <th className="py-3 px-3 whitespace-nowrap">Ticket Number</th>
                            <th className="py-3 px-3 whitespace-nowrap">OFW Name</th>
                            <th className="py-3 px-3 whitespace-nowrap">DMW Program</th>
                            <th className="py-3 px-3 whitespace-nowrap">Referred To</th>
                            <th className="py-3 px-3">Purpose/Concern</th>
                            <th className="py-3 px-3 whitespace-nowrap">Referral Status</th>
                            <th className="py-3 px-3 whitespace-nowrap">Date Received</th>
                            <th className="py-3 px-3 whitespace-nowrap">Date Served/Closed</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {refReportData.map((item, idx) => {
                            const dateReceivedFormatted = item.status !== 'Submitted' && item.dateUpdated
                              ? new Date(item.dateUpdated).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric'
                                })
                              : 'N/A';

                            const isClosedOrServed = item.status === 'Resolved' || item.status === 'Closed' || item.status === 'Action Taken';
                            const servedClosedDate = isClosedOrServed && (item.dateResolved || item.dateUpdated)
                              ? new Date(item.dateResolved || item.dateUpdated!).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric'
                                })
                              : 'N/A';

                            const progDisplay = item.programAcronym
                              ? (item.programName ? `${item.programAcronym} - ${item.programName}` : item.programAcronym)
                              : (item.programName || 'N/A');

                            return (
                              <tr key={item.id} className="hover:bg-blue-50/50 transition-colors">
                                <td className="py-2.5 px-3 font-semibold text-slate-500 whitespace-nowrap">
                                  {idx + 1}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap font-medium">
                                  {item.dateSubmitted
                                    ? new Date(item.dateSubmitted).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric'
                                      })
                                    : 'N/A'}
                                </td>
                                <td className="py-2.5 px-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                                  {item.referenceNumber || 'N/A'}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap font-bold text-slate-900">
                                  {item.ofwName || 'N/A'}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span className="font-bold text-blue-900 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded text-[10.5px]">
                                    {progDisplay}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                  {item.assignedDivision || item.assignedDmwPersonnelName || 'N/A'}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 max-w-xs">
                                  <div className="line-clamp-2" title={item.concern || item.concernCategory || 'N/A'}>
                                    {item.concern || item.concernCategory || 'N/A'}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span
                                    className={`inline-block font-bold text-[10px] px-2 py-0.5 rounded border uppercase tracking-wider ${
                                      item.status === 'Resolved'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                        : item.status === 'Action Taken'
                                        ? 'bg-sky-50 text-sky-900 border-sky-300'
                                        : item.status === 'Under Review' || item.status === 'Assigned' || item.status === 'For Additional Information'
                                        ? 'bg-indigo-50 text-indigo-900 border-indigo-300'
                                        : 'bg-amber-50 text-amber-900 border-amber-300'
                                    }`}
                                  >
                                    {item.status || 'N/A'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                  {dateReceivedFormatted}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                  {servedClosedDate}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ================= PRINT / PDF EXPORT LAYOUT ================= */}
      <div className="hidden print:block font-serif text-black p-4 space-y-6">
        {/* Official Header */}
        <div className="text-center border-b-2 border-black pb-4 space-y-1">
          <p className="text-xs uppercase tracking-widest font-sans text-gray-700">Republic of the Philippines</p>
          <h1 className="text-base font-bold uppercase tracking-wider text-black">Department of Migrant Workers</h1>
          <h2 className="text-sm font-semibold text-gray-900">
            {regionalOffice?.officeName || 'Regional Office XII'}
          </h2>
          <p className="text-[10px] text-gray-600 max-w-xl mx-auto font-sans">
            {regionalOffice?.address || '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato, Philippines'}
          </p>
          <p className="text-[10px] text-gray-600 font-sans">
            Telephone: {regionalOffice?.contactNumber || '(083) 228-1234'} • Email: {regionalOffice?.emailAddress || 'region12@dmw.gov.ph'}
          </p>
        </div>

        {/* Report Header Title & Filter Metadata */}
        <div className="space-y-2">
          <div className="text-center">
            <h3 className="text-lg font-bold uppercase tracking-wider underline">
              AGENCY ENDORSEMENT REPORT
            </h3>
            <p className="text-xs text-gray-600 font-sans mt-0.5">
              Official Record of External Agency Endorsements & Referrals
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs font-sans border border-gray-300 rounded p-3 bg-gray-50/50">
            <div>
              <p><strong>Target Agency:</strong> {getSelectedAgencyLabel()}</p>
              <p>
                <strong>Date Range:</strong>{' '}
                {dateFrom && dateTo
                  ? `${new Date(dateFrom).toLocaleDateString()} to ${new Date(dateTo).toLocaleDateString()}`
                  : 'All Dates'}
              </p>
              <p><strong>Total Endorsements:</strong> {reportData.length}</p>
            </div>
            <div className="text-right">
              <p><strong>Station:</strong> {currentUser.ohdoName || 'Koronadal City OHDO'}</p>
              <p><strong>Prepared By:</strong> {currentUser.fullName} ({currentUser.position || 'Desk Officer'})</p>
              <p><strong>Generated Date:</strong> {generatedAt || new Date().toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Printable Results Table */}
        <table className="w-full text-left text-xs border-collapse border border-black font-sans">
          <thead className="bg-gray-200 border-b border-black">
            <tr>
              <th className="border border-black py-2 px-2 text-[10px] uppercase font-bold">Ref. No.</th>
              <th className="border border-black py-2 px-2 text-[10px] uppercase font-bold">Date</th>
              <th className="border border-black py-2 px-2 text-[10px] uppercase font-bold">OFW Name</th>
              <th className="border border-black py-2 px-2 text-[10px] uppercase font-bold">Agency</th>
              <th className="border border-black py-2 px-2 text-[10px] uppercase font-bold">Program</th>
              <th className="border border-black py-2 px-2 text-[10px] uppercase font-bold">Service / Assistance Requested</th>
              <th className="border border-black py-2 px-2 text-[10px] uppercase font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {reportData.map((item, idx) => (
              <tr key={item.id} className={idx % 2 === 1 ? 'bg-gray-50' : 'bg-white'}>
                <td className="border border-black py-1.5 px-2 font-mono text-[10px] font-bold">{item.endorsementNumber}</td>
                <td className="border border-black py-1.5 px-2 text-[10px]">
                  {item.endorsementDate ? new Date(item.endorsementDate).toLocaleDateString() : '—'}
                </td>
                <td className="border border-black py-1.5 px-2 text-[10.5px] font-semibold">{item.ofwName}</td>
                <td className="border border-black py-1.5 px-2 text-[10px]">{item.agencyAcronym || item.agencyName}</td>
                <td className="border border-black py-1.5 px-2 text-[10px]">{item.programAcronym || item.programName || '—'}</td>
                <td className="border border-black py-1.5 px-2 text-[10px]">{item.serviceRequested || item.reasonForEndorsement}</td>
                <td className="border border-black py-1.5 px-2 text-[10px] font-bold">{item.status}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Printable Summary & Certification Footer */}
        <div className="pt-8 border-t border-gray-400 grid grid-cols-2 gap-8 text-xs font-sans">
          <div>
            <p className="text-gray-700">
              <strong>Summary:</strong> A total of <strong>{reportData.length}</strong> external agency endorsement(s) recorded for the specified criteria.
            </p>
            <p className="text-[10px] text-gray-500 mt-1 italic">
              Official document generated from the DMW Regional Office XII Inquiry & Referral Management System.
            </p>
          </div>
          <div className="text-right space-y-6">
            <p className="text-xs">Certified Correct:</p>
            <div className="inline-block border-t border-black pt-1 px-8 text-center">
              <p className="font-bold text-sm">{currentUser.fullName}</p>
              <p className="text-[11px] text-gray-700">{currentUser.position || 'OFW Help Desk Officer'}</p>
              <p className="text-[10px] text-gray-500">{currentUser.ohdoName || 'DMW Region XII OHDO Station'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
