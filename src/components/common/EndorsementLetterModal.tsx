/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Printer,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  Building2,
  Calendar,
  PenTool,
  RotateCcw,
  Clock,
  History,
  ShieldCheck,
  UserCheck,
  FileCode
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Document, Packer, Paragraph, TextRun, AlignmentType } from 'docx';
import { api } from '../../services/api';
import {
  AgencyEndorsement,
  AuthorizedSignatory,
  EndorsementLetterDocument,
  RegionalOfficeInfo,
  User
} from '../../types';

interface EndorsementLetterModalProps {
  isOpen: boolean;
  endorsement: AgencyEndorsement | null;
  currentUser: User | null;
  onClose: () => void;
  onLetterGenerated?: (updatedEndorsement: AgencyEndorsement, document: EndorsementLetterDocument) => void;
}

export const EndorsementLetterModal: React.FC<EndorsementLetterModalProps> = ({
  isOpen,
  endorsement,
  currentUser,
  onClose,
  onLetterGenerated
}) => {
  if (!isOpen || !endorsement) return null;

  const letterRef = useRef<HTMLDivElement>(null);

  const [regionalOffice, setRegionalOffice] = useState<RegionalOfficeInfo | null>(null);
  const [signatories, setSignatories] = useState<AuthorizedSignatory[]>([]);
  const [selectedSignatoryId, setSelectedSignatoryId] = useState<string>('');
  const [customLetterDate, setCustomLetterDate] = useState<string>('');
  const [customRemarks, setCustomRemarks] = useState<string>(endorsement.endorsementRemarks || '');
  const [activeEndorsement, setActiveEndorsement] = useState<AgencyEndorsement>(endorsement);

  const [activeLetterDoc, setActiveLetterDoc] = useState<EndorsementLetterDocument | null>(null);
  const [documentHistory, setDocumentHistory] = useState<EndorsementLetterDocument[]>([]);
  const [activeTab, setActiveTab] = useState<'preview' | 'history'>('preview');

  const [loading, setLoading] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  const creatorRole = activeEndorsement.creatorRole || activeEndorsement.endorsedByUserRole || currentUser?.role;
  const isOhdosCreator = creatorRole === 'OHDOS' || !!activeEndorsement.ohdoId || !!activeEndorsement.ohdoName;

  useEffect(() => {
    initLetterData();
  }, [endorsement.id]);

  const initLetterData = async () => {
    setLoading(true);
    setValidationError(null);
    try {
      const [officeData, sigList, letters, refreshedEndorsement] = await Promise.all([
        api.getRegionalOffice().catch(() => null),
        api.getSignatories({ status: 'Active' }).catch(() => [] as AuthorizedSignatory[]),
        api.getEndorsementLetters(endorsement.id).catch(() => [] as EndorsementLetterDocument[]),
        api.getEndorsement(endorsement.id).catch(() => endorsement)
      ]);

      const currentEnd = refreshedEndorsement || endorsement;
      setRegionalOffice(officeData);
      setSignatories(sigList);
      setDocumentHistory(letters);
      setActiveEndorsement(currentEnd);

      // Select default active signatory
      const defaultSig = sigList.find(s => s.isDefault) || sigList[0];
      if (defaultSig) {
        setSelectedSignatoryId(defaultSig.id);
      }

      // If a letter already exists for this endorsement, load the latest version
      if (letters && letters.length > 0) {
        const latest = letters[letters.length - 1];
        setActiveLetterDoc(latest);
        if (latest.signatoryId) setSelectedSignatoryId(latest.signatoryId);
      } else {
        setActiveLetterDoc(null);
      }

      // Default formal date
      const todayFormal = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      setCustomLetterDate(todayFormal);

      // Validation check
      validateEndorsementData(sigList, currentEnd);
    } catch (err: any) {
      console.error('Failed to initialize endorsement letter:', err);
      setValidationError('Failed to load letter configurations. Please check system settings.');
    } finally {
      setLoading(false);
    }
  };

  const validateEndorsementData = (sigList: AuthorizedSignatory[], endRecord = activeEndorsement): boolean => {
    if (!endRecord.agencyName || !endRecord.agencyName.trim()) {
      setValidationError('Agency Name is missing from the endorsement record. Please update the Agency configuration before generating the letter.');
      return false;
    }
    if (!endRecord.agencyAddress || !endRecord.agencyAddress.trim()) {
      setValidationError('Agency address is not configured. Please update the Agency information in Admin → Settings → Agencies before generating the letter.');
      return false;
    }
    if (!endRecord.ofwName || !endRecord.ofwName.trim()) {
      setValidationError('OFW Full Name is missing from the endorsement record.');
      return false;
    }
    if (!endRecord.reasonForEndorsement || !endRecord.reasonForEndorsement.trim()) {
      setValidationError('Reason for Endorsement is required to generate the official letter.');
      return false;
    }
    if (!endRecord.serviceRequested || !endRecord.serviceRequested.trim()) {
      setValidationError('Service / Assistance Requested is required to generate the official letter.');
      return false;
    }

    const recCreatorRole = endRecord.creatorRole || endRecord.endorsedByUserRole || currentUser?.role;
    if (recCreatorRole === 'OHDOS') {
      const pos = (
        endRecord.signatoryPositionSnapshot ||
        endRecord.signatoryPosition ||
        endRecord.createdByPosition ||
        endRecord.endorsedByUserPosition ||
        currentUser?.position ||
        ''
      ).trim();
      if (!pos && !endRecord.createdByName && !endRecord.endorsedByName) {
        setValidationError("Please complete the signatory's personnel profile before generating the endorsement letter.");
        return false;
      }
    } else {
      if (sigList.length === 0 && !endRecord.signatoryName) {
        setValidationError('Please configure an authorized signatory before generating the endorsement letter. (Go to Admin → Settings → Authorized Signatories)');
        return false;
      }
    }

    setValidationError(null);
    return true;
  };

  const handleGenerateOrUpdateLetter = async () => {
    if (!validateEndorsementData(signatories, activeEndorsement)) return;

    setIsGenerating(true);
    try {
      const res = await api.generateEndorsementLetter(activeEndorsement.id, {
        signatoryId: isOhdosCreator ? undefined : (selectedSignatoryId || undefined),
        letterDate: customLetterDate || undefined,
        remarks: customRemarks || undefined
      });

      setActiveLetterDoc(res.document);
      setActiveEndorsement(res.endorsement);
      const updatedLetters = [...documentHistory, res.document];
      setDocumentHistory(updatedLetters);
      setSuccessNote(`Official Endorsement Letter ${res.document.letterNumber} (Version ${res.document.version}) successfully generated.`);
      onLetterGenerated?.(res.endorsement, res.document);
      setTimeout(() => setSuccessNote(null), 4000);
    } catch (err: any) {
      setValidationError(err.message || 'Failed to generate official endorsement letter');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    if (!endorsement) return;
    setIsDownloadingPdf(true);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const activeSig = signatories.find(s => s.id === selectedSignatoryId) || signatories[0];

      const isOhdos = isOhdosCreator || !!activeEndorsement.signatoryNameSnapshot || !!activeEndorsement.signatoryName || !!activeEndorsement.ohdoId;
      const sigName = isOhdos
        ? (activeEndorsement.signatoryNameSnapshot || activeEndorsement.signatoryName || activeEndorsement.createdByName || activeEndorsement.endorsedByName || 'Authorized Signatory')
        : (activeSig?.name || activeEndorsement.signatoryName || 'Atty. Raden C. Marquez');
      const sigPos = isOhdos
        ? (activeEndorsement.signatoryPositionSnapshot || activeEndorsement.signatoryPosition || activeEndorsement.createdByPosition || activeEndorsement.endorsedByUserPosition || 'OFW Helpdesk Officer (OHDO)')
        : (activeSig?.position || activeEndorsement.signatoryPosition || 'Regional Director');
      const sigOff = isOhdos
        ? (activeEndorsement.signatoryOffice || activeEndorsement.ohdoName || (currentUser?.ohdoName ? `One-Stop Help Desk for OFWs (OHDO) - ${currentUser.ohdoName}` : 'One-Stop Help Desk for OFWs (OHDO)'))
        : (activeSig?.divisionOffice || activeEndorsement.signatoryOffice || 'Department of Migrant Workers – Regional Office XII');

      const letterNum = activeLetterDoc?.letterNumber || endorsement.currentLetterNumber || 'DMW12-EL-2026-000001';
      const formalDate = activeLetterDoc?.letterDate || customLetterDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

      // Page Margins
      const marginX = 20;
      let cursorY = 25;

      // Letter Number & Date Row
      doc.setFont('times', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`Document No.: ${letterNum}`, marginX, cursorY);
      doc.text(formalDate, 210 - marginX, cursorY, { align: 'right' });
      cursorY += 10;

      // Addressee Block
      doc.setFont('times', 'bold');
      doc.setFontSize(10.5);
      doc.text('THE REGIONAL DIRECTOR / HEAD OF OFFICE', marginX, cursorY);
      cursorY += 5;
      doc.text(endorsement.agencyName.toUpperCase(), marginX, cursorY);
      cursorY += 5;

      if (endorsement.agencyOfficeUnit) {
        doc.setFont('times', 'normal');
        doc.text(endorsement.agencyOfficeUnit, marginX, cursorY);
        cursorY += 5;
      }

      doc.setFont('times', 'normal');
      const splitAddress = doc.splitTextToSize(endorsement.agencyAddress || '', 120);
      doc.text(splitAddress, marginX, cursorY);
      cursorY += splitAddress.length * 5;

      if (endorsement.agencyContactPerson) {
        cursorY += 2;
        doc.setFont('times', 'bold');
        doc.text(`Attention: ${endorsement.agencyContactPerson}`, marginX, cursorY);
        if (endorsement.agencyContactPosition) {
          doc.setFont('times', 'italic');
          doc.text(` – ${endorsement.agencyContactPosition}`, marginX + doc.getTextWidth(`Attention: ${endorsement.agencyContactPerson}`), cursorY);
        }
        cursorY += 6;
      }

      cursorY += 5;

      // Subject Block
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      const subjectText = `SUBJECT: ENDORSEMENT OF ${endorsement.ofwName.toUpperCase()}`;
      doc.text(subjectText, marginX, cursorY);
      cursorY += 8;

      // Salutation
      doc.setFont('times', 'normal');
      doc.setFontSize(10.5);
      doc.text('Dear Sir / Madam:', marginX, cursorY);
      cursorY += 6;

      // Body Paragraph 1
      doc.text('Greetings!', marginX, cursorY);
      cursorY += 6;

      const introText = isOhdos
        ? 'The One-Stop Help Desk for OFWs (OHDO) respectfully endorses:'
        : 'The Department of Migrant Workers Regional Office XII respectfully endorses:';
      doc.text(introText, marginX, cursorY);
      cursorY += 7;

      // Highlighted OFW & Concern Info
      doc.setFont('times', 'bold');
      doc.text(`Name of Beneficiary:`, marginX + 6, cursorY);
      doc.setFont('times', 'normal');
      doc.text(endorsement.ofwName.toUpperCase(), marginX + 50, cursorY);
      cursorY += 5.5;

      doc.setFont('times', 'bold');
      doc.text(`Reason for Endorsement:`, marginX + 6, cursorY);
      doc.setFont('times', 'normal');
      const splitReason = doc.splitTextToSize(endorsement.reasonForEndorsement, 115);
      doc.text(splitReason, marginX + 50, cursorY);
      cursorY += splitReason.length * 5;

      doc.setFont('times', 'bold');
      doc.text(`Assistance Requested:`, marginX + 6, cursorY);
      doc.setFont('times', 'normal');
      const splitService = doc.splitTextToSize(endorsement.serviceRequested, 115);
      doc.text(splitService, marginX + 50, cursorY);
      cursorY += splitService.length * 5;

      // Relevant Info Table
      cursorY += 3;
      doc.setFont('times', 'bold');
      doc.text(`Original Reference No.:`, marginX + 6, cursorY);
      doc.setFont('times', 'normal');
      doc.text(`${endorsement.parentReferenceNumber} (${endorsement.parentRecordType || 'IMS Record'})`, marginX + 50, cursorY);
      cursorY += 5.5;

      if (endorsement.programName || endorsement.programAcronym) {
        doc.setFont('times', 'bold');
        doc.text(`DMW Program:`, marginX + 6, cursorY);
        doc.setFont('times', 'normal');
        doc.text(`${endorsement.programName || ''} (${endorsement.programAcronym || 'Program'})`, marginX + 50, cursorY);
        cursorY += 5.5;
      }

      doc.setFont('times', 'bold');
      doc.text(`Endorsement Date:`, marginX + 6, cursorY);
      doc.setFont('times', 'normal');
      doc.text(new Date(endorsement.endorsementDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), marginX + 50, cursorY);
      cursorY += 5.5;

      if (customRemarks) {
        doc.setFont('times', 'bold');
        doc.text(`Special Remarks / Notes:`, marginX + 6, cursorY);
        doc.setFont('times', 'normal');
        const splitRem = doc.splitTextToSize(customRemarks, 115);
        doc.text(splitRem, marginX + 50, cursorY);
        cursorY += splitRem.length * 5;
      }

      cursorY += 5;

      // Formal Closing Paragraphs
      const closingP1 = `We respectfully request your office to provide the appropriate assistance/action to the above-named beneficiary, subject to your existing policies, procedures, and requirements.`;
      const splitClose1 = doc.splitTextToSize(closingP1, 170);
      doc.text(splitClose1, marginX, cursorY);
      cursorY += splitClose1.length * 5.5;

      const closingP2 = `We would greatly appreciate any appropriate action that your office may extend. Thank you for your continued support and partnership in providing assistance to our migrant workers and their families.`;
      const splitClose2 = doc.splitTextToSize(closingP2, 170);
      doc.text(splitClose2, marginX, cursorY);
      cursorY += splitClose2.length * 5.5 + 6;

      // Signatory Block
      doc.text('Very truly yours,', marginX, cursorY);
      cursorY += 16;

      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.text(sigName.toUpperCase(), marginX, cursorY);
      cursorY += 5;

      doc.setFont('times', 'normal');
      doc.setFontSize(10);
      doc.text(sigPos, marginX, cursorY);
      cursorY += 4.5;
      doc.text(sigOff, marginX, cursorY);

      // Footnote
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`Letter Reference: ${letterNum} • Endorsement Ref: ${endorsement.endorsementNumber} • Official Document`, 105, 285, { align: 'center' });

      // Save PDF with requested filename format
      const safeFilename = `Endorsement_Letter_${endorsement.endorsementNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      doc.save(safeFilename);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Failed to generate PDF. You can also use the Download Word or Print buttons.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    if (!endorsement) return;
    setIsDownloadingWord(true);

    try {
      const activeSig = signatories.find(s => s.id === selectedSignatoryId) || signatories[0];

      const isOhdos = isOhdosCreator || !!activeEndorsement.signatoryNameSnapshot || !!activeEndorsement.signatoryName || !!activeEndorsement.ohdoId;

      const sigName = isOhdos
        ? (activeEndorsement.signatoryNameSnapshot || activeEndorsement.signatoryName || activeEndorsement.createdByName || activeEndorsement.endorsedByName || 'Authorized Signatory')
        : (activeSig?.name || activeEndorsement.signatoryName || 'Atty. Raden C. Marquez');

      const sigPos = isOhdos
        ? (activeEndorsement.signatoryPositionSnapshot || activeEndorsement.signatoryPosition || activeEndorsement.createdByPosition || activeEndorsement.endorsedByUserPosition || 'OFW Helpdesk Officer (OHDO)')
        : (activeSig?.position || activeEndorsement.signatoryPosition || 'Regional Director');

      const sigOff = isOhdos
        ? (activeEndorsement.signatoryOffice || activeEndorsement.ohdoName || (currentUser?.ohdoName ? `One-Stop Help Desk for OFWs (OHDO) - ${currentUser.ohdoName}` : 'One-Stop Help Desk for OFWs (OHDO)'))
        : (activeSig?.divisionOffice || activeEndorsement.signatoryOffice || 'Department of Migrant Workers – Regional Office XII');

      const letterNum = activeLetterDoc?.letterNumber || endorsement.currentLetterNumber || 'DMW12-EL-2026-000001';
      const formalDate = activeLetterDoc?.letterDate || customLetterDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

      const doc = new Document({
        sections: [
          {
            properties: {
              page: {
                margin: {
                  top: 1440, // 1 inch
                  right: 1440,
                  bottom: 1440,
                  left: 1440
                }
              }
            },
            children: [
              // Document No & Date Row
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 120 },
                children: [
                  new TextRun({ text: `Document No.: ${letterNum}`, bold: true, font: 'Times New Roman', size: 20 }),
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 360 },
                children: [
                  new TextRun({ text: formalDate, font: 'Times New Roman', size: 20 }),
                ]
              }),

              // Addressee Block
              new Paragraph({
                spacing: { after: 80 },
                children: [
                  new TextRun({ text: 'THE REGIONAL DIRECTOR / HEAD OF OFFICE', bold: true, font: 'Times New Roman', size: 22 })
                ]
              }),
              new Paragraph({
                spacing: { after: 80 },
                children: [
                  new TextRun({ text: (endorsement.agencyName || '').toUpperCase(), bold: true, font: 'Times New Roman', size: 22 })
                ]
              }),
              ...(endorsement.agencyOfficeUnit ? [
                new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: endorsement.agencyOfficeUnit, font: 'Times New Roman', size: 20 })
                  ]
                })
              ] : []),
              new Paragraph({
                spacing: { after: 80 },
                children: [
                  new TextRun({ text: endorsement.agencyAddress || '', font: 'Times New Roman', size: 20 })
                ]
              }),
              ...(endorsement.agencyContactPerson ? [
                new Paragraph({
                  spacing: { after: 240 },
                  children: [
                    new TextRun({ text: 'Attention: ', bold: true, font: 'Times New Roman', size: 20 }),
                    new TextRun({ text: endorsement.agencyContactPerson, bold: true, font: 'Times New Roman', size: 20 }),
                    ...(endorsement.agencyContactPosition ? [
                      new TextRun({ text: ` – ${endorsement.agencyContactPosition}`, italics: true, font: 'Times New Roman', size: 20 })
                    ] : [])
                  ]
                })
              ] : []),

              // Subject Block
              new Paragraph({
                spacing: { before: 240, after: 240 },
                children: [
                  new TextRun({
                    text: `SUBJECT: ENDORSEMENT OF ${(endorsement.ofwName || '').toUpperCase()}`,
                    bold: true,
                    font: 'Times New Roman',
                    size: 22
                  })
                ]
              }),

              // Salutation
              new Paragraph({
                spacing: { after: 200 },
                children: [
                  new TextRun({ text: 'Dear Sir / Madam:', font: 'Times New Roman', size: 21 })
                ]
              }),

              // Greetings
              new Paragraph({
                spacing: { after: 200 },
                children: [
                  new TextRun({ text: 'Greetings!', font: 'Times New Roman', size: 21 })
                ]
              }),

              // Intro body paragraph
              new Paragraph({
                spacing: { after: 200 },
                children: [
                  new TextRun({
                    text: isOhdos
                      ? 'The One-Stop Help Desk for OFWs (OHDO) respectfully endorses:'
                      : 'The Department of Migrant Workers Regional Office XII respectfully endorses:',
                    font: 'Times New Roman',
                    size: 21
                  })
                ]
              }),

              // Beneficiary Details Box / Indented Paragraphs
              new Paragraph({
                indent: { left: 400 },
                spacing: { after: 100 },
                children: [
                  new TextRun({ text: 'Name of Beneficiary: ', bold: true, font: 'Times New Roman', size: 21 }),
                  new TextRun({ text: (endorsement.ofwName || '').toUpperCase(), bold: true, font: 'Times New Roman', size: 21 })
                ]
              }),
              new Paragraph({
                indent: { left: 400 },
                spacing: { after: 100 },
                children: [
                  new TextRun({ text: 'Reason for Endorsement: ', bold: true, font: 'Times New Roman', size: 21 }),
                  new TextRun({ text: endorsement.reasonForEndorsement || '', font: 'Times New Roman', size: 21 })
                ]
              }),
              new Paragraph({
                indent: { left: 400 },
                spacing: { after: 240 },
                children: [
                  new TextRun({ text: 'Service / Assistance Requested: ', bold: true, font: 'Times New Roman', size: 21 }),
                  new TextRun({ text: endorsement.serviceRequested || '', font: 'Times New Roman', size: 21 })
                ]
              }),

              // Relevant Info
              new Paragraph({
                spacing: { after: 120 },
                children: [
                  new TextRun({ text: 'Relevant case and intake information:', font: 'Times New Roman', size: 21 })
                ]
              }),
              new Paragraph({
                indent: { left: 400 },
                spacing: { after: 80 },
                children: [
                  new TextRun({ text: '• Original Request Reference: ', bold: true, font: 'Times New Roman', size: 20 }),
                  new TextRun({ text: `${endorsement.parentReferenceNumber} (${endorsement.parentRecordType || 'Walk-in / Referral'})`, font: 'Times New Roman', size: 20 })
                ]
              }),
              ...(endorsement.programName ? [
                new Paragraph({
                  indent: { left: 400 },
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: '• DMW Program: ', bold: true, font: 'Times New Roman', size: 20 }),
                    new TextRun({ text: `${endorsement.programName} (${endorsement.programAcronym || 'Program'})`, font: 'Times New Roman', size: 20 })
                  ]
                })
              ] : []),
              new Paragraph({
                indent: { left: 400 },
                spacing: { after: 80 },
                children: [
                  new TextRun({ text: '• Endorsement Date: ', bold: true, font: 'Times New Roman', size: 20 }),
                  new TextRun({ text: new Date(endorsement.endorsementDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), font: 'Times New Roman', size: 20 })
                ]
              }),
              ...(customRemarks ? [
                new Paragraph({
                  indent: { left: 400 },
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: '• Endorsement Remarks: ', bold: true, font: 'Times New Roman', size: 20 }),
                    new TextRun({ text: customRemarks, font: 'Times New Roman', size: 20 })
                  ]
                })
              ] : []),

              // Closing Paragraphs
              new Paragraph({
                spacing: { before: 240, after: 200 },
                alignment: AlignmentType.JUSTIFIED,
                children: [
                  new TextRun({
                    text: 'We respectfully request your office to provide the appropriate assistance/action to the above-named beneficiary, subject to your existing policies, procedures, and requirements.',
                    font: 'Times New Roman',
                    size: 21
                  })
                ]
              }),
              new Paragraph({
                spacing: { after: 360 },
                alignment: AlignmentType.JUSTIFIED,
                children: [
                  new TextRun({
                    text: 'We would greatly appreciate any appropriate action that your office may extend. Thank you for your continued support and partnership in providing assistance to our migrant workers and their families.',
                    font: 'Times New Roman',
                    size: 21
                  })
                ]
              }),

              // Signatory Block
              new Paragraph({
                spacing: { after: 480 },
                children: [
                  new TextRun({ text: 'Very truly yours,', font: 'Times New Roman', size: 21 })
                ]
              }),
              new Paragraph({
                spacing: { after: 60 },
                children: [
                  new TextRun({ text: sigName.toUpperCase(), bold: true, font: 'Times New Roman', size: 22 })
                ]
              }),
              new Paragraph({
                spacing: { after: 40 },
                children: [
                  new TextRun({ text: sigPos, font: 'Times New Roman', size: 20 })
                ]
              }),
              new Paragraph({
                spacing: { after: 240 },
                children: [
                  new TextRun({ text: sigOff, font: 'Times New Roman', size: 19 })
                ]
              }),

              // Footnote
              new Paragraph({
                spacing: { before: 480 },
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `Letter Reference: ${letterNum} • Endorsement Ref: ${activeEndorsement.endorsementNumber} • Official Document`,
                    font: 'Times New Roman',
                    size: 16,
                    color: '64748B'
                  })
                ]
              })
            ]
          }
        ]
      });

      const blob = await Packer.toBlob(doc);
      const filename = `Endorsement_Letter_${activeEndorsement.endorsementNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Word generation error:', err);
      alert('Failed to generate Word document: ' + (err.message || 'Unknown error'));
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const selectedSignatory = signatories.find(s => s.id === selectedSignatoryId) || signatories[0];
  const displayedLetterNum = activeLetterDoc?.letterNumber || endorsement.currentLetterNumber || 'DMW12-EL-2026-000001 (Draft Preview)';
  const displayedDate = activeLetterDoc?.letterDate || customLetterDate;

  const isOhdosRecord = isOhdosCreator || !!activeEndorsement.signatoryNameSnapshot || !!activeEndorsement.signatoryName || !!activeEndorsement.ohdoId;
  const displayedSignatoryName = isOhdosRecord
    ? (activeEndorsement.signatoryNameSnapshot || activeEndorsement.signatoryName || activeEndorsement.createdByName || activeEndorsement.endorsedByName || 'Authorized Signatory')
    : (selectedSignatory?.name || activeEndorsement.signatoryName || 'Atty. Raden C. Marquez');
  const displayedSignatoryPosition = isOhdosRecord
    ? (activeEndorsement.signatoryPositionSnapshot || activeEndorsement.signatoryPosition || activeEndorsement.createdByPosition || activeEndorsement.endorsedByUserPosition || 'OFW Helpdesk Officer (OHDO)')
    : (selectedSignatory?.position || activeEndorsement.signatoryPosition || 'Regional Director');
  const displayedSignatoryOffice = isOhdosRecord
    ? (activeEndorsement.signatoryOffice || activeEndorsement.ohdoName || (currentUser?.ohdoName ? `One-Stop Help Desk for OFWs (OHDO) - ${currentUser.ohdoName}` : 'One-Stop Help Desk for OFWs (OHDO)'))
    : (selectedSignatory?.divisionOffice || activeEndorsement.signatoryOffice || 'Department of Migrant Workers – Regional Office XII');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/75 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto">
      {/* Print-specific style block ensuring strictly the letter is visible in printer */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-endorsement-letter, #printable-endorsement-letter * {
            visibility: visible !important;
          }
          #printable-endorsement-letter {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 20mm !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
          }
        }
      `}</style>

      <div className="bg-slate-100 rounded-xl max-w-4xl w-full border border-slate-300 shadow-2xl flex flex-col max-h-[95vh] overflow-hidden print:max-h-none print:border-none print:shadow-none print:w-full print:rounded-none">
        {/* Top Action Bar (Hidden during Print) */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-300">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">Official Endorsement Letter</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-950 text-blue-300 border border-blue-800">
                  {displayedLetterNum}
                </span>
                {activeLetterDoc && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                    Version {activeLetterDoc.version}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Endorsement Ref: <span className="font-mono text-slate-300">{endorsement.endorsementNumber}</span> • OFW: <strong className="text-white">{endorsement.ofwName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab(activeTab === 'preview' ? 'history' : 'preview')}
              className={`text-xs px-3 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5 border transition-colors ${
                activeTab === 'history'
                  ? 'bg-blue-600 text-white border-blue-500'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>History ({documentHistory.length})</span>
            </button>

            <button
              onClick={handlePrint}
              disabled={!!validationError}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-semibold text-xs px-3.5 py-1.5 rounded border border-slate-700 flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              title="Print official letter document"
            >
              <Printer className="w-3.5 h-3.5 text-blue-400" />
              <span>Print Letter</span>
            </button>

            <button
              onClick={handleDownloadWord}
              disabled={!!validationError || isDownloadingWord}
              className="bg-indigo-700 hover:bg-indigo-600 disabled:opacity-50 text-white font-semibold text-xs px-3.5 py-1.5 rounded flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              title="Download editable Microsoft Word (.docx) document"
            >
              <FileCode className="w-3.5 h-3.5 text-indigo-200" />
              <span>{isDownloadingWord ? 'Generating Word...' : 'Download Word (.docx)'}</span>
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={!!validationError || isDownloadingPdf}
              className="bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold text-xs px-3.5 py-1.5 rounded flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              title="Download official PDF copy"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 cursor-pointer transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Configuration Sub-toolbar (Hidden during Print) */}
        <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-blue-800" />
              <span className="font-bold text-slate-700">Official Signatory:</span>
              {isOhdosRecord ? (
                <span className="bg-slate-100 border border-slate-300 rounded px-2 py-1 font-semibold text-slate-900 max-w-xs truncate">
                  {displayedSignatoryName} ({displayedSignatoryPosition})
                </span>
              ) : (
                <select
                  value={selectedSignatoryId}
                  onChange={e => setSelectedSignatoryId(e.target.value)}
                  className="border border-slate-300 rounded px-2 py-1 bg-white font-semibold text-slate-800 focus:ring-1 focus:ring-blue-800 outline-none max-w-xs"
                >
                  {signatories.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.position}) {s.isDefault ? '— Default' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-800" />
              <span className="font-bold text-slate-700">Document Date:</span>
              <input
                type="text"
                value={customLetterDate}
                onChange={e => setCustomLetterDate(e.target.value)}
                placeholder="e.g. October 6, 2026"
                className="border border-slate-300 rounded px-2 py-1 text-xs w-36 focus:ring-1 focus:ring-blue-800 outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateOrUpdateLetter}
              disabled={isGenerating || !!validationError}
              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{activeLetterDoc ? 'Save & Record New Version' : 'Generate Endorsement Letter'}</span>
            </button>
          </div>
        </div>

        {/* Validation Error Message */}
        {validationError && (
          <div className="mx-5 mt-3 p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-950 flex items-start gap-2 print:hidden shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <div>
              <strong>Validation Notice (Missing Information):</strong>
              <p className="mt-0.5 text-rose-900">{validationError}</p>
            </div>
          </div>
        )}

        {/* Success Note */}
        {successNote && (
          <div className="mx-5 mt-3 p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-950 flex items-center gap-2 print:hidden shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{successNote}</span>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-slate-200/80 print:p-0 print:bg-white print:overflow-visible">
          {activeTab === 'history' ? (
            /* Document History View */
            <div className="bg-white rounded-lg border border-slate-300 shadow-sm p-6 w-full max-w-2xl text-xs space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <h4 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-800" />
                  <span>Document Version History</span>
                </h4>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Historical log of generated Endorsement Letters for {endorsement.endorsementNumber}
                </p>
              </div>

              {documentHistory.length === 0 ? (
                <div className="text-center py-8 text-slate-400 italic">
                  No previous versions recorded yet. Click <strong>Generate Endorsement Letter</strong> to create Version 1.
                </div>
              ) : (
                <div className="space-y-3">
                  {documentHistory.map((doc, idx) => (
                    <div
                      key={doc.id || idx}
                      className={`p-3.5 rounded-lg border transition-all ${
                        activeLetterDoc?.id === doc.id
                          ? 'border-blue-700 bg-blue-50/70 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-blue-950 text-sm">{doc.letterNumber}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                            Version {doc.version}
                          </span>
                        </div>
                        <span className="text-slate-500 text-[11px]">
                          {new Date(doc.generatedAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="mt-2 text-[11px] text-slate-700 space-y-0.5">
                        <div><strong>Signatory:</strong> {doc.signatoryName} ({doc.signatoryPosition})</div>
                        <div><strong>Addressee:</strong> {doc.agencyName} ({doc.agencyAddress})</div>
                        <div><strong>Generated By:</strong> {doc.generatedByName} ({doc.generatedByUserRole})</div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-100 flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setActiveLetterDoc(doc);
                            setActiveTab('preview');
                          }}
                          className="px-2.5 py-1 bg-white hover:bg-slate-50 text-blue-900 border border-slate-300 rounded font-semibold text-xs cursor-pointer shadow-2xs"
                        >
                          View This Version
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Official Paper Letter Layout (Header removed) */
            <div
              id="printable-endorsement-letter"
              ref={letterRef}
              className="bg-white w-full max-w-[210mm] min-h-[297mm] p-10 sm:p-14 shadow-lg border border-slate-300 rounded-sm text-slate-900 font-serif leading-relaxed text-[12pt] flex flex-col justify-between print:shadow-none print:border-none print:p-0 print:max-w-none print:min-h-0"
              style={{ fontFamily: '"Times New Roman", Times, serif' }}
            >
              <div>
                {/* Document Number and Date Row */}
                <div className="flex justify-between items-center text-[10.5pt]">
                  <div className="font-bold">
                    <span>Document No.: </span>
                    <span className="font-mono tracking-wider">{displayedLetterNum}</span>
                  </div>
                  <div className="font-normal">
                    {displayedDate}
                  </div>
                </div>

                {/* Addressee Block */}
                <div className="mt-6 text-[11pt] leading-snug space-y-0.5">
                  <div className="font-bold uppercase tracking-wide">
                    THE REGIONAL DIRECTOR / HEAD OF OFFICE
                  </div>
                  <div className="font-bold uppercase">
                    {endorsement.agencyName}
                  </div>
                  {endorsement.agencyOfficeUnit && (
                    <div className="font-normal text-slate-800">
                      {endorsement.agencyOfficeUnit}
                    </div>
                  )}
                  <div className="font-normal text-slate-800">
                    {endorsement.agencyAddress}
                  </div>

                  {endorsement.agencyContactPerson && (
                    <div className="pt-2 font-normal">
                      <strong>Attention: </strong>
                      <span className="font-bold">{endorsement.agencyContactPerson}</span>
                      {endorsement.agencyContactPosition && (
                        <span> — {endorsement.agencyContactPosition}</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Subject Block */}
                <div className="mt-6 pt-2 pb-2 text-[11.5pt] font-bold uppercase tracking-wide border-t border-b border-slate-300">
                  SUBJECT: ENDORSEMENT OF {endorsement.ofwName.toUpperCase()}
                </div>

                {/* Salutation */}
                <div className="mt-5 text-[11pt]">
                  Dear Sir / Madam:
                </div>

                {/* Body Paragraphs */}
                <div className="mt-3 space-y-3.5 text-[11pt] text-justify leading-relaxed">
                  <p>
                    Greetings!
                  </p>

                  <p>
                    {isOhdosRecord
                      ? 'The One-Stop Help Desk for OFWs (OHDO) respectfully endorses:'
                      : 'The Department of Migrant Workers Regional Office XII respectfully endorses:'}
                  </p>

                  <div className="bg-slate-50/60 border-l-4 border-blue-900 p-3 my-2 space-y-1.5 text-[10.5pt]">
                    <div>
                      <strong>Name of Beneficiary: </strong>
                      <span className="font-bold text-slate-950 uppercase">{endorsement.ofwName}</span>
                    </div>
                    <div>
                      <strong>Reason for Endorsement: </strong>
                      <span>{endorsement.reasonForEndorsement}</span>
                    </div>
                    <div>
                      <strong>Service / Assistance Requested: </strong>
                      <span>{endorsement.serviceRequested}</span>
                    </div>
                  </div>

                  <p>
                    Relevant case and intake information:
                  </p>

                  <div className="ml-4 space-y-1 text-[10.5pt]">
                    <div>
                      • <strong>Original Request Reference: </strong>
                      <span className="font-mono">{endorsement.parentReferenceNumber}</span> ({endorsement.parentRecordType || 'Walk-in / Referral'})
                    </div>
                    {endorsement.programName && (
                      <div>
                        • <strong>DMW Program: </strong>
                        <span>{endorsement.programName} ({endorsement.programAcronym || 'Program'})</span>
                      </div>
                    )}
                    <div>
                      • <strong>Endorsement Date: </strong>
                      <span>{new Date(endorsement.endorsementDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    </div>
                    {customRemarks && (
                      <div>
                        • <strong>Endorsement Remarks: </strong>
                        <span>{customRemarks}</span>
                      </div>
                    )}
                  </div>

                  <p>
                    We respectfully request your office to provide the appropriate assistance/action to the above-named beneficiary, subject to your existing policies, procedures, and requirements.
                  </p>

                  <p>
                    We would greatly appreciate any appropriate action that your office may extend. Thank you for your continued support and partnership in providing assistance to our migrant workers and their families.
                  </p>
                </div>

                {/* Signatory Block */}
                <div className="mt-10 text-[11pt]">
                  <div>Very truly yours,</div>
                  <div className="mt-12 font-bold uppercase tracking-wider text-[11.5pt]">
                    {displayedSignatoryName}
                  </div>
                  <div className="text-[10pt] font-normal text-slate-800">
                    {displayedSignatoryPosition}
                  </div>
                  <div className="text-[9.5pt] text-slate-600">
                    {displayedSignatoryOffice}
                  </div>
                </div>
              </div>

              {/* Bottom Institutional Stamp */}
              <div className="mt-12 pt-3 border-t border-slate-200 text-[8pt] text-slate-500 flex justify-between items-center print:text-[7pt]">
                <div>
                  Letter No.: <strong>{displayedLetterNum}</strong> | Endorsement Ref.: <strong>{endorsement.endorsementNumber}</strong>
                </div>
                <div>
                  Central Inquiry Management System (IMS)
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
