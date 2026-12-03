/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle2, Building, Search, HelpCircle, ArrowRight, Phone, Info, Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { api } from '../../services/api';
import { DMWProgram, DMWDivision, RegionalOfficeInfo } from '../../types';

interface ServicesViewProps {
  onSelectProgramForChat?: (programName: string) => void;
  onSelectProgramForChatbot?: (programName: string) => void;
  onNavigateToFindOhdos?: () => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({
  onSelectProgramForChat,
  onSelectProgramForChatbot,
  onNavigateToFindOhdos
}) => {
  const handleSelectProgram = (acronym: string) => {
    if (onSelectProgramForChat) onSelectProgramForChat(acronym);
    if (onSelectProgramForChatbot) onSelectProgramForChatbot(acronym);
  };
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [divisions, setDivisions] = useState<DMWDivision[]>([]);
  const [regionalOffice, setRegionalOffice] = useState<RegionalOfficeInfo | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [progData, divData, officeData] = await Promise.all([
        api.getPrograms(),
        api.getDivisions().catch(() => []),
        api.getRegionalOffice().catch(() => null)
      ]);
      setPrograms(progData);
      setDivisions(divData);
      if (officeData) setRegionalOffice(officeData);
    } catch (err) {
      console.error('Failed to load programs or divisions', err);
    } finally {
      setLoading(false);
    }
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
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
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
      doc.setFontSize(11);
      doc.setTextColor(30, 58, 138);
      doc.text('OFFICIAL DMW PROGRAM & SERVICES INFORMATION GUIDE', 105, cursorY, { align: 'center' });
      cursorY += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text(`${program.name} (${program.acronym})`, 15, cursorY);
      cursorY += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      const updatedDate = (program as any).updatedAt ? new Date((program as any).updatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      doc.text(`Managing Division: ${program.contactDivision || 'Welfare and Reintegration Division'} | Last Updated: ${updatedDate}`, 15, cursorY);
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

      // Section 2: Eligibility & Target Beneficiaries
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

      // Section 3: Services / Assistance Provided
      if (program.servicesProvided || (program.benefits && program.benefits.length > 0)) {
        if (cursorY > 240) {
          doc.addPage();
          cursorY = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(30, 58, 138);
        doc.text('III. SERVICES & ASSISTANCE PROVIDED', 15, cursorY);
        cursorY += 5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        const servText = program.servicesProvided || (program.benefits ? program.benefits.join('\n• ') : '');
        const servLines = doc.splitTextToSize(servText, 180);
        doc.text(servLines, 15, cursorY);
        cursorY += servLines.length * 4.5 + 6;
      }

      // Section 4: Mandatory Documentary Requirements
      if (cursorY > 230) {
        doc.addPage();
        cursorY = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('IV. MANDATORY DOCUMENTARY REQUIREMENTS', 15, cursorY);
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

      // Section 5: Application Procedure
      if (cursorY > 240) {
        doc.addPage();
        cursorY = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('V. APPLICATION & REFERRAL PROCEDURE', 15, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const procLines = doc.splitTextToSize(program.howToApply || 'Submit requirements through your municipal OFW Helpdesk Officer (OHDO) or directly at DMW Region XII Regional Office.', 180);
      doc.text(procLines, 15, cursorY);
      cursorY += procLines.length * 4.5 + 6;

      // Section 6: Contact Info
      if (cursorY > 250) {
        doc.addPage();
        cursorY = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 138);
      doc.text('VI. INQUIRY & CONTACT DETAILS', 15, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const contactText = program.contactInfo
        ? `${program.contactInfo} | DMW Region XII Helpline: ${officeContact}`
        : `DMW Region XII ${program.contactDivision || 'Welfare Division'} | Helpline: ${officeContact} | Email: ${officeEmail}`;
      const contactLines = doc.splitTextToSize(contactText, 180);
      doc.text(contactLines, 15, cursorY);

      const safeAcronym = program.acronym && program.acronym !== '—' ? program.acronym.replace(/[^a-zA-Z0-9]/g, '_') : 'Program';
      doc.save(`DMW_Service_${safeAcronym}.pdf`);
    } catch (err: any) {
      console.error('Failed to generate PDF', err);
      alert('Failed to generate PDF document. Please try again.');
    }
  };

  const filteredPrograms = programs.filter(prog => {
    // Only active/approved program information should be displayed publicly
    if (prog.status === 'Inactive') return false;

    const matchesSearch =
      prog.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prog.acronym.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prog.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (prog.shortDescription && prog.shortDescription.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (prog.fullDescription && prog.fullDescription.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (prog.targetBeneficiaries && prog.targetBeneficiaries.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (prog.keywords && prog.keywords.some(k => k.toLowerCase().includes(searchTerm.toLowerCase())));

    const matchesDivision = selectedDivision === 'All' || prog.contactDivision === selectedDivision;
    return matchesSearch && matchesDivision;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Title */}
      <div className="mb-8 bg-gradient-to-r from-blue-900 to-slate-900 text-white p-6 sm:p-8 rounded-2xl shadow-sm border border-blue-800/60 relative overflow-hidden">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-semibold mb-3 border border-amber-400/30">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
          <span>DMW Region XII Program Directory</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Approved DMW Programs & Services
        </h2>
        <p className="text-sm text-blue-100 mt-2 max-w-3xl leading-relaxed">
          Mga opisyal na programa sa reintegration, kabuhayan (livelihood), emergency protection, legal assistance, at trabaho para sa mga Overseas Filipino Workers (OFWs) at kanilang pamilya sa Region XII.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search programs by name, acronym, keyword (e.g. teacher, livelihood)..."
            className="w-full pl-10 pr-3 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-800 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">Division:</span>
          <select
            value={selectedDivision}
            onChange={(e) => setSelectedDivision(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-800 w-full sm:w-auto font-medium"
          >
            <option value="All">All Divisions</option>
            {divisions.filter(d => d.status !== 'Inactive').map(d => (
              <option key={d.id} value={d.name}>{d.name} Division</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm bg-white rounded-2xl border border-slate-200">
          <div className="w-8 h-8 border-2 border-blue-800 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading approved DMW program catalog...
        </div>
      ) : filteredPrograms.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-600 shadow-sm">
          <p className="font-semibold text-slate-800">Walang nahanap na programa para sa "{searchTerm}".</p>
          <p className="text-xs text-slate-500 mt-1">Try searching for keywords like "teacher", "livelihood", or "emergency".</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPrograms.map((prog) => (
            <div
              key={prog.id}
              className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col justify-between hover:border-blue-300 hover:shadow-md transition-all duration-200"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="px-3 py-1 text-xs font-extrabold bg-blue-100 text-blue-900 rounded-lg">
                    {prog.acronym}
                  </span>
                  <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    {prog.contactDivision} Division
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {prog.name}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {prog.shortDescription || prog.description}
                </p>

                {/* Target Beneficiaries / Eligibility */}
                {(prog.targetBeneficiaries || prog.eligibility) && (
                  <div className="mb-3.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                    <div className="text-xs font-bold text-slate-800 mb-1">Target Beneficiaries & Eligibility:</div>
                    <div className="text-xs text-slate-700 leading-relaxed">{prog.targetBeneficiaries || prog.eligibility}</div>
                  </div>
                )}

                {/* Services / Assistance / Benefits */}
                <div className="mb-3.5">
                  <div className="text-xs font-bold text-slate-800 mb-1.5">Services / Assistance Provided:</div>
                  {prog.servicesProvided ? (
                    <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-blue-50/50 p-3 rounded-xl border border-blue-100 mb-2">
                      {prog.servicesProvided}
                    </div>
                  ) : prog.benefits && prog.benefits.length > 0 ? (
                    <ul className="space-y-1.5">
                      {prog.benefits.map((b, i) => (
                        <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500 italic">Information not yet available. Please contact DMW for assistance.</p>
                  )}
                </div>

                {/* Basic Requirements */}
                <div className="mb-3.5">
                  <div className="text-xs font-bold text-slate-800 mb-1.5">Basic Requirements:</div>
                  {prog.basicRequirementsText ? (
                    <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-3 rounded-xl border border-slate-200">
                      {prog.basicRequirementsText}
                    </div>
                  ) : prog.requirements && prog.requirements.length > 0 ? (
                    <ul className="space-y-1.5">
                      {prog.requirements.map((req, i) => (
                        <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 mt-1.5"></span>
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500 italic">Information not yet available. Please contact DMW for assistance.</p>
                  )}
                </div>

                {/* How to Apply */}
                {prog.howToApply && (
                  <div className="mb-3.5">
                    <div className="text-xs font-bold text-slate-800 mb-1">How to Apply / Avail:</div>
                    <p className="text-xs text-slate-600 leading-relaxed bg-amber-50/60 p-3 rounded-xl border border-amber-200/70">
                      {prog.howToApply}
                    </p>
                  </div>
                )}

                {/* Contact Information */}
                {prog.contactInfo && (
                  <div className="mb-3.5 text-[11px] text-slate-600 flex items-start gap-1.5 bg-slate-100/80 p-2.5 rounded-xl">
                    <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span><strong>Contact:</strong> {prog.contactInfo}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => handleSelectProgram(prog.acronym !== '—' ? prog.acronym : prog.name)}
                  className="text-xs text-blue-800 hover:text-blue-900 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                >
                  Ask MAYA about this <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadPDF(prog)}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-2xs flex items-center gap-1.5"
                    title="Download program requirements and details as PDF"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-300" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    onClick={() => onNavigateToFindOhdos?.()}
                    className="bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-2xs"
                  >
                    Find an OHDOS Desk
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
