/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Printer,
  Download,
  Search,
  FileText,
  Building2,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Eye,
  BookOpen,
  Phone,
  Mail,
  MapPin,
  HelpCircle,
  Sparkles,
  Info,
  ShieldCheck,
  RefreshCw,
  X
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { api } from '../../services/api';
import { DMWProgram, RegionalOfficeInfo, User } from '../../types';

interface PrintRequirementsViewProps {
  currentUser: User;
  onNavigateBack?: () => void;
}

export const PrintRequirementsView: React.FC<PrintRequirementsViewProps> = ({
  currentUser,
  onNavigateBack
}) => {
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [regionalOffice, setRegionalOffice] = useState<RegionalOfficeInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Active state
  const [selectedProgram, setSelectedProgram] = useState<DMWProgram | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'detail' | 'print_preview'>('grid');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [progList, office] = await Promise.all([
        api.getPrograms().catch(() => [] as DMWProgram[]),
        api.getRegionalOffice().catch(() => null)
      ]);
      setPrograms(progList.filter((p) => p.status !== 'Inactive'));
      if (office) setRegionalOffice(office);
    } catch (err: any) {
      setError(err.message || 'Failed to load program requirements database');
    } finally {
      setLoading(false);
    }
  };

  const filteredPrograms = programs.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      p.name.toLowerCase().includes(q) ||
      p.acronym.toLowerCase().includes(q) ||
      (p.contactDivision && p.contactDivision.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q)) ||
      (p.keywords && p.keywords.some((k) => k.toLowerCase().includes(q)))
    );
  });

  const handleOpenPrintPreview = (program: DMWProgram) => {
    setSelectedProgram(program);
    setViewMode('print_preview');
  };

  const handleOpenDetail = (program: DMWProgram) => {
    setSelectedProgram(program);
    setViewMode('detail');
  };

  const handleTriggerPrint = () => {
    window.print();
  };

  const handleDownloadPDF = (program: DMWProgram) => {
    try {
      const doc = new jsPDF({
        unit: 'mm',
        format: 'a4'
      });

      const officeName = regionalOffice?.officeName || 'DEPARTMENT OF MIGRANT WORKERS - REGION XII';
      const officeAddress = regionalOffice?.address || 'Koronadal City, South Cotabato, Philippines';
      const officeContact = regionalOffice?.contactNumber || '(083) 228-1234';
      const officeEmail = regionalOffice?.email || 'region12@dmw.gov.ph';

      let cursorY = 20;

      // Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text(officeName.toUpperCase(), 105, cursorY, { align: 'center' });
      cursorY += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(`${officeAddress} | Tel: ${officeContact} | Email: ${officeEmail}`, 105, cursorY, { align: 'center' });
      cursorY += 8;

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.line(15, cursorY, 195, cursorY);
      cursorY += 10;

      // Document Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(30, 58, 138); // blue-900
      doc.text('OFFICIAL DMW PROGRAM REQUIREMENTS & APPLICATION GUIDE', 105, cursorY, { align: 'center' });
      cursorY += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text(`${program.name} (${program.acronym})`, 15, cursorY);
      cursorY += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(`Managing Division: ${program.contactDivision || 'Welfare and Reintegration Division'} | Date Issued: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 15, cursorY);
      cursorY += 10;

      // Section 1: Overview
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('I. PROGRAM OVERVIEW & DESCRIPTION', 15, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const descLines = doc.splitTextToSize(program.fullDescription || program.description || 'No description configured.', 180);
      doc.text(descLines, 15, cursorY);
      cursorY += descLines.length * 4.5 + 6;

      // Section 2: Eligibility Criteria
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('II. ELIGIBILITY CRITERIA & TARGET BENEFICIARIES', 15, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const eligLines = doc.splitTextToSize(program.eligibility || program.targetBeneficiaries || 'All qualified OFWs and beneficiaries subject to official evaluation.', 180);
      doc.text(eligLines, 15, cursorY);
      cursorY += eligLines.length * 4.5 + 6;

      // Section 3: Documentary Requirements
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('III. MANDATORY DOCUMENTARY REQUIREMENTS', 15, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);

      const reqsList = program.requirements && program.requirements.length > 0
        ? program.requirements
        : (program.basicRequirementsText ? program.basicRequirementsText.split('\n').filter(Boolean) : []);

      if (reqsList.length === 0) {
        doc.text('• Requirements to be confirmed upon intake assessment.', 15, cursorY);
        cursorY += 6;
      } else {
        reqsList.forEach((reqItem) => {
          const cleanReq = reqItem.replace(/^•\s*/, '').trim();
          const reqLines = doc.splitTextToSize(`[  ] ${cleanReq}`, 175);
          if (cursorY + reqLines.length * 4.5 > 270) {
            doc.addPage();
            cursorY = 20;
          }
          doc.text(reqLines, 15, cursorY);
          cursorY += reqLines.length * 4.5 + 2;
        });
      }
      cursorY += 4;

      // Section 4: Application Procedure
      if (cursorY > 240) {
        doc.addPage();
        cursorY = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('IV. APPLICATION & REFERRAL PROCEDURE', 15, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const procLines = doc.splitTextToSize(program.howToApply || 'Submit requirements through your municipal OFW Helpdesk Officer (OHDO) or directly at DMW Region XII Regional Office.', 180);
      doc.text(procLines, 15, cursorY);
      cursorY += procLines.length * 4.5 + 6;

      // Section 5: Contact Info
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('V. INQUIRY & CONTACT DETAILS', 15, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const contactText = program.contactInfo
        ? `${program.contactInfo} | DMW Region XII Helpline: ${officeContact}`
        : `DMW Region XII ${program.contactDivision || 'Welfare Division'} | Helpline: ${officeContact} | Email: ${officeEmail}`;
      const contactLines = doc.splitTextToSize(contactText, 180);
      doc.text(contactLines, 15, cursorY);

      doc.save(`DMW12_Requirements_${program.acronym}_2026.pdf`);
    } catch (err: any) {
      alert('Failed to generate PDF: ' + err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Printable CSS style sheet for clean ink-friendly printing */}
      <style>{`
        @media print {
          /* Hide non-printable navigation, buttons, and app controls */
          nav, header, footer, button, .no-print, [role="navigation"] {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
            font-size: 11pt !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .print-area {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .print-break-inside-avoid {
            page-break-inside: avoid !important;
          }
          @page {
            size: A4;
            margin: 15mm;
          }
        }
      `}</style>

      {/* VIEW MODE 1: PRINT PREVIEW PAGE */}
      {viewMode === 'print_preview' && selectedProgram ? (
        <div className="space-y-6">
          {/* Top Non-Printable Action Header */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded border border-slate-300 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to All Programs</span>
              </button>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Print Requirements Sheet: {selectedProgram.acronym}
                </h3>
                <p className="text-xs text-slate-500">
                  Formatted for standard A4/Letter paper printing
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadPDF(selectedProgram)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-900 hover:bg-purple-800 text-white font-semibold text-xs rounded shadow-2xs transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={handleTriggerPrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded shadow-2xs transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Requirements Sheet</span>
              </button>
            </div>
          </div>

          {/* PRINTABLE DOCUMENT SHEET */}
          <div className="print-area bg-white border border-slate-300 rounded-xl shadow-lg p-8 max-w-4xl mx-auto space-y-6 text-slate-900">
            {/* Letterhead Header */}
            <div className="border-b-2 border-slate-800 pb-4 text-center space-y-1">
              <div className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                Republic of the Philippines
              </div>
              <h1 className="text-lg font-extrabold text-blue-950 uppercase tracking-tight">
                {regionalOffice?.officeName || 'Department of Migrant Workers - Region XII'}
              </h1>
              <p className="text-xs text-slate-600">
                {regionalOffice?.address || 'SOCCSKSARGEN Regional Office, Koronadal City'}
              </p>
              <div className="text-[11px] text-slate-500 flex items-center justify-center gap-4 pt-1">
                <span>Tel / Helpline: {regionalOffice?.contactNumber || '(083) 228-1234'}</span>
                <span>•</span>
                <span>Email: {regionalOffice?.email || 'region12@dmw.gov.ph'}</span>
              </div>
            </div>

            {/* Document Sub-Header */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider block">
                  Official DMW Program Reference
                </span>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {selectedProgram.name} ({selectedProgram.acronym})
                </h2>
              </div>
              <div className="text-right text-xs text-slate-600">
                <div>Managing Division: <span className="font-bold text-slate-900">{selectedProgram.contactDivision || 'Welfare & Reintegration'}</span></div>
                <div>Date Issued: <span className="font-semibold text-slate-800">{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span></div>
              </div>
            </div>

            {/* Section I: Program Overview */}
            <div className="space-y-2 print-break-inside-avoid">
              <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider border-b border-slate-200 pb-1 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-900 no-print" />
                <span>I. Program Overview &amp; Objectives</span>
              </h3>
              <p className="text-xs text-slate-800 leading-relaxed">
                {selectedProgram.fullDescription || selectedProgram.description || 'No detailed program description configured.'}
              </p>
            </div>

            {/* Section II: Eligibility Criteria */}
            <div className="space-y-2 print-break-inside-avoid">
              <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider border-b border-slate-200 pb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-900 no-print" />
                <span>II. Target Beneficiaries &amp; Eligibility Criteria</span>
              </h3>
              <p className="text-xs text-slate-800 leading-relaxed">
                {selectedProgram.eligibility || selectedProgram.targetBeneficiaries || 'Eligibility criteria to be confirmed upon official intake assessment.'}
              </p>
            </div>

            {/* Section III: Mandatory Documentary Requirements */}
            <div className="space-y-2.5 print-break-inside-avoid">
              <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider border-b border-slate-200 pb-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-900 no-print" />
                <span>III. Mandatory Documentary Requirements</span>
              </h3>

              {selectedProgram.requirements && selectedProgram.requirements.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 pt-1">
                  {selectedProgram.requirements.map((req, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded flex items-start gap-2.5 text-xs text-slate-900 font-medium"
                    >
                      <div className="w-4 h-4 border-2 border-slate-400 rounded shrink-0 mt-0.5 bg-white"></div>
                      <span>{req.replace(/^•\s*/, '')}</span>
                    </div>
                  ))}
                </div>
              ) : selectedProgram.basicRequirementsText ? (
                <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs text-slate-800 whitespace-pre-line leading-relaxed font-mono">
                  {selectedProgram.basicRequirementsText}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic p-2 border border-slate-200 rounded">
                  Documentary requirements pending administrative configuration in Admin Settings.
                </p>
              )}
            </div>

            {/* Section IV: Application & Referral Procedure */}
            <div className="space-y-2 print-break-inside-avoid">
              <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider border-b border-slate-200 pb-1 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-900 no-print" />
                <span>IV. Application &amp; Referral Procedure</span>
              </h3>
              <p className="text-xs text-slate-800 leading-relaxed">
                {selectedProgram.howToApply || 'Submit completed requirements through your designated municipal OFW Helpdesk Officer (OHDO) or directly at DMW Region XII Regional Office for program referral and intake.'}
              </p>
            </div>

            {/* Section V: Inquiry & Contact Information */}
            <div className="space-y-2 print-break-inside-avoid">
              <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider border-b border-slate-200 pb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-900 no-print" />
                <span>V. Official Contact &amp; Inquiry Information</span>
              </h3>
              <div className="text-xs text-slate-800 space-y-1 bg-slate-50 p-3 rounded border border-slate-200">
                <div><strong>Managing Division:</strong> {selectedProgram.contactDivision || 'Welfare and Reintegration Division'}</div>
                <div><strong>Official Contact:</strong> {selectedProgram.contactInfo || `${regionalOffice?.email || 'region12@dmw.gov.ph'} | DMW Helpline: ${regionalOffice?.contactNumber || '(083) 228-1234'}`}</div>
                <div><strong>OHDOS Desk Instruction:</strong> OFW Helpdesk Officers may issue this requirement guide to OFWs prior to referral submission.</div>
              </div>
            </div>

            {/* Footer Footnote */}
            <div className="border-t border-slate-200 pt-4 text-center text-[10px] text-slate-500 space-y-0.5">
              <p className="font-bold text-slate-700 uppercase">
                Official DMW Region XII Program Information Reference
              </p>
              <p>
                This document is issued for guidance and reference. Program requirements and guidelines are maintained by DMW Region XII.
              </p>
            </div>
          </div>
        </div>
      ) : viewMode === 'detail' && selectedProgram ? (
        /* VIEW MODE 2: FULL PROGRAM DETAIL MODAL / VIEW */
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded bg-slate-100 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Program Information &amp; Requirements
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  {selectedProgram.name} ({selectedProgram.acronym})
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadPDF(selectedProgram)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-900 font-semibold text-xs rounded border border-purple-200 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenPrintPreview(selectedProgram)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs rounded shadow-2xs transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Requirements</span>
              </button>
            </div>
          </div>

          {/* Program Overview */}
          <div className="space-y-4 text-xs">
            <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 space-y-2">
              <div className="font-bold text-blue-950 uppercase tracking-wider text-[11px]">
                Program Overview
              </div>
              <p className="text-slate-800 leading-relaxed text-xs">
                {selectedProgram.fullDescription || selectedProgram.description}
              </p>
            </div>

            {/* Target Beneficiaries & Eligibility */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Target Beneficiaries
                </div>
                <p className="text-slate-700">
                  {selectedProgram.targetBeneficiaries || 'Filipino OFWs and their direct dependent family members.'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Eligibility Criteria
                </div>
                <p className="text-slate-700">
                  {selectedProgram.eligibility || 'Subject to evaluation by DMW Program Focal.'}
                </p>
              </div>
            </div>

            {/* Documentary Requirements */}
            <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white">
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider border-b border-slate-100 pb-2">
                Mandatory Documentary Requirements
              </div>

              {selectedProgram.requirements && selectedProgram.requirements.length > 0 ? (
                <ul className="space-y-2">
                  {selectedProgram.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{req.replace(/^•\s*/, '')}</span>
                    </li>
                  ))}
                </ul>
              ) : selectedProgram.basicRequirementsText ? (
                <p className="whitespace-pre-line text-slate-700 font-mono">
                  {selectedProgram.basicRequirementsText}
                </p>
              ) : (
                <p className="text-slate-500 italic">No documentary requirements listed yet.</p>
              )}
            </div>

            {/* Application Procedure & Contact */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Application Procedure
                </div>
                <p className="text-slate-700">
                  {selectedProgram.howToApply || 'Coordinate with your assigned OHDO or submit directly at DMW Region XII.'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Contact &amp; Managing Division
                </div>
                <p className="text-slate-700">
                  {selectedProgram.contactDivision || 'Welfare Division'} ({selectedProgram.contactInfo || 'region12@dmw.gov.ph'})
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* VIEW MODE 3: PROGRAM GRID LIST VIEW */
        <div className="space-y-6">
          {/* Header Title & Subtitle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 text-blue-900 rounded-lg border border-blue-200">
                  <Printer className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  DMW Program Requirements Directory
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                Official approved guidelines, documentary requirement checklists, and printable guide sheets for DMW Region XII programs.
              </p>
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Programs</span>
            </button>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by program name, acronym, or keywords (e.g. SPIMS, BPBH, AKSYON)..."
                className="w-full text-xs pl-9 pr-8 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600 bg-slate-50/50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs text-slate-500 font-medium whitespace-nowrap">
              Showing <span className="font-bold text-slate-900">{filteredPrograms.length}</span> of {programs.length} Approved Programs
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-xs text-rose-800 flex items-center gap-2">
              <Info className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Loading Indicator */}
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-500 space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-700" />
              <p>Loading DMW program database...</p>
            </div>
          ) : filteredPrograms.length === 0 ? (
            /* Empty State */
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-500 space-y-2">
              <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="font-bold text-slate-800 text-sm">No DMW Programs Found</div>
              <p className="max-w-md mx-auto">
                {searchQuery
                  ? `No programs matched "${searchQuery}". Please try a different search query.`
                  : 'There are currently no active programs configured.'}
              </p>
            </div>
          ) : (
            /* Program Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredPrograms.map((program) => (
                <div
                  key={program.id}
                  className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {program.acronym}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            Division: {program.contactDivision || 'Welfare'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-1.5">
                          {program.name}
                        </h3>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
                      {program.shortDescription || program.description}
                    </p>

                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-700 uppercase tracking-wider">
                          Documentary Requirements:
                        </span>
                        <span className="font-semibold text-blue-900 bg-blue-100 px-1.5 py-0.5 rounded text-[10px]">
                          {program.requirements?.length || 1} Item(s)
                        </span>
                      </div>
                      <p className="text-slate-600 line-clamp-2 italic">
                        {program.requirements && program.requirements.length > 0
                          ? program.requirements.slice(0, 2).map((r) => r.replace(/^•\s*/, '')).join('; ') + (program.requirements.length > 2 ? '...' : '')
                          : program.basicRequirementsText || 'Requirement list configured in database.'}
                      </p>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(program)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded border border-slate-300 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-600" />
                      <span>View Details</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadPDF(program)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-900 font-semibold text-xs rounded border border-purple-200 transition-colors cursor-pointer"
                        title="Download requirements PDF guide"
                      >
                        <Download className="w-3.5 h-3.5 text-purple-700" />
                        <span>PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenPrintPreview(program)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs rounded shadow-2xs transition-colors cursor-pointer"
                        title="Prepare printable requirements sheet"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Sheet</span>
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
  );
};
