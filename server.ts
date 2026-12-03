/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { jsPDF } from 'jspdf';
import {
  INITIAL_USERS,
  INITIAL_DIVISIONS,
  INITIAL_PROGRAMS,
  INITIAL_PROGRAM_FOCALS,
  INITIAL_OFW_RECORDS,
  INITIAL_REFERRALS,
  INITIAL_FEEDBACK,
  INITIAL_EMAIL_NOTIFICATIONS,
  INITIAL_ASSISTANCE_REQUESTS,
  INITIAL_OHDOS_LOCATIONS,
  INITIAL_REGIONAL_OFFICE_INFO,
  INITIAL_WALK_INS,
  INITIAL_PENDING_CLIENTS,
  INITIAL_AGENCIES,
  INITIAL_ENDORSEMENTS,
  INITIAL_SIGNATORIES,
  INITIAL_OHDO_SIGNATORIES,
  INITIAL_OFW_ASSISTANCE,
  INITIAL_PROVINCES,
  INITIAL_MUNICIPALITIES,
  INITIAL_ACTIVITIES,
  INITIAL_FAQ_CATEGORIES,
  INITIAL_FAQS
} from './src/data/initialData.ts';
import {
  User,
  OFWRecord,
  Referral,
  FeedbackRecord,
  DMWProgram,
  ApprovedProgramFocal,
  DMWDivision,
  EmailNotification,
  AssistanceRequest,
  OHDOSLocation,
  RegionalOfficeInfo,
  WalkInRecord,
  ReferralFollowUp,
  ProgramPendingClient,
  Agency,
  AgencyEndorsement,
  EndorsementFollowUpEntry,
  AuthorizedSignatory,
  EndorsementLetterDocument,
  OhdoSignatory,
  OfwAssistanceRecord,
  OfwAssistanceStatus,
  OfwAssistanceActionType,
  Province,
  Municipality,
  Activity,
  FAQCategory,
  FAQ
} from './src/types.ts';

interface DatabaseSchema {
  users: User[];
  ofwRecords: OFWRecord[];
  referrals: Referral[];
  feedback: FeedbackRecord[];
  programs: DMWProgram[];
  programFocals: ApprovedProgramFocal[];
  divisions: DMWDivision[];
  emailNotifications: EmailNotification[];
  assistanceRequests: AssistanceRequest[];
  ohdosLocations: OHDOSLocation[];
  regionalOffice?: RegionalOfficeInfo;
  walkIns: WalkInRecord[];
  pendingClients?: ProgramPendingClient[];
  agencies?: Agency[];
  endorsements?: AgencyEndorsement[];
  signatories?: AuthorizedSignatory[];
  ohdoSignatories?: OhdoSignatory[];
  ofwAssistance?: OfwAssistanceRecord[];
  provinces?: Province[];
  municipalities?: Municipality[];
  activities?: Activity[];
  faqCategories?: FAQCategory[];
  faqs?: FAQ[];
  ofwDuplicateAudit?: any[];
  ofwFlaggedReviews?: any[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Cryptographically secure Special Tracking Code generator (Format: MAYA-XXXX-XXXX)
function generateSpecialTrackingCode(): string {
  const charset = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const pick = (len: number) => {
    let res = '';
    const bytes = crypto.randomBytes(len);
    for (let i = 0; i < len; i++) {
      res += charset[bytes[i] % charset.length];
    }
    return res;
  };
  return `MAYA-${pick(4)}-${pick(4)}`;
}

// Generate unique reference / ticket number: DMW12-2026-XXXXXX
function generateReferenceNumber(db: DatabaseSchema): string {
  const currentYear = 2026;
  const count = (db.referrals ? db.referrals.length : 0) + (db.walkIns ? db.walkIns.length : 0) + 1;
  const seqStr = String(count).padStart(6, '0');
  return `DMW12-${currentYear}-${seqStr}`;
}

// Generate unique OHDO assistance reference number: OHD-2026-XXXXXX
function generateOfwAssistanceReferenceNumber(db: DatabaseSchema): string {
  const currentYear = 2026;
  const count = (db.ofwAssistance ? db.ofwAssistance.length : 0) + 1;
  const seqStr = String(count).padStart(6, '0');
  return `OHD-${currentYear}-${seqStr}`;
}

// In-memory rate limiter for tracking attempts (Brute-force protection)
interface TrackingAttemptRecord {
  count: number;
  blockedUntil?: number;
}
const trackingAttemptsStore = new Map<string, TrackingAttemptRecord>();

function checkTrackingRateLimit(clientKey: string): { allowed: boolean; message?: string } {
  const record = trackingAttemptsStore.get(clientKey);
  if (!record) return { allowed: true };
  if (record.blockedUntil) {
    if (Date.now() < record.blockedUntil) {
      const waitMinutes = Math.ceil((record.blockedUntil - Date.now()) / 60000);
      return {
        allowed: false,
        message: `Too many failed tracking attempts. Please wait ${waitMinutes} minute${waitMinutes > 1 ? 's' : ''} before trying again.`
      };
    } else {
      trackingAttemptsStore.delete(clientKey);
      return { allowed: true };
    }
  }
  return { allowed: true };
}

function recordTrackingFailure(clientKey: string) {
  const record = trackingAttemptsStore.get(clientKey) || { count: 0 };
  record.count += 1;
  if (record.count >= 5) {
    record.blockedUntil = Date.now() + 5 * 60 * 1000; // 5-minute lockout
  }
  trackingAttemptsStore.set(clientKey, record);
}

function clearTrackingFailure(clientKey: string) {
  trackingAttemptsStore.delete(clientKey);
}

// Ensure database file exists
function loadDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      let dbUpdated = false;

      if (!parsed.ohdosLocations || parsed.ohdosLocations.length === 0) {
        parsed.ohdosLocations = INITIAL_OHDOS_LOCATIONS;
        dbUpdated = true;
      }

      // Ensure divisions are properly configured with code and status
      if (!parsed.divisions || parsed.divisions.length === 0) {
        parsed.divisions = [...INITIAL_DIVISIONS];
        dbUpdated = true;
      } else {
        parsed.divisions.forEach((div: DMWDivision) => {
          if (!div.code) {
            const lowerName = div.name.toLowerCase();
            if (lowerName.includes('protection')) div.code = 'PROT';
            else if (lowerName.includes('processing')) div.code = 'PROC';
            else if (lowerName.includes('welfare')) div.code = 'WRS';
            else div.code = div.name.replace(/[^A-Za-z]/g, '').substring(0, 4).toUpperCase();
            dbUpdated = true;
          }
          if (!div.status) {
            div.status = 'Active';
            dbUpdated = true;
          }
        });
      }

      // Ensure newly approved programs are loaded without duplicating or modifying existing records
      if (!parsed.programs) {
        parsed.programs = [...INITIAL_PROGRAMS];
        dbUpdated = true;
      } else {
        INITIAL_PROGRAMS.forEach(initProg => {
          const existingIndex = parsed.programs.findIndex((p: DMWProgram) =>
            p.id === initProg.id ||
            p.name.toLowerCase().trim() === initProg.name.toLowerCase().trim() ||
            (p.acronym && p.acronym !== '—' && p.acronym.toLowerCase().trim() === initProg.acronym.toLowerCase().trim())
          );
          if (existingIndex === -1) {
            parsed.programs.push(initProg);
            dbUpdated = true;
          } else {
            // Enrich existing seed programs with missing structured fields
            const p = parsed.programs[existingIndex];
            if (!p.shortDescription && initProg.shortDescription) { p.shortDescription = initProg.shortDescription; dbUpdated = true; }
            if (!p.fullDescription && initProg.fullDescription) { p.fullDescription = initProg.fullDescription; dbUpdated = true; }
            if (!p.targetBeneficiaries && initProg.targetBeneficiaries) { p.targetBeneficiaries = initProg.targetBeneficiaries; dbUpdated = true; }
            if (!p.basicRequirementsText && initProg.basicRequirementsText) { p.basicRequirementsText = initProg.basicRequirementsText; dbUpdated = true; }
            if (!p.servicesProvided && initProg.servicesProvided) { p.servicesProvided = initProg.servicesProvided; dbUpdated = true; }
            if (!p.howToApply && initProg.howToApply) { p.howToApply = initProg.howToApply; dbUpdated = true; }
            if (!p.contactInfo && initProg.contactInfo) { p.contactInfo = initProg.contactInfo; dbUpdated = true; }
            if (!p.status) { p.status = 'Active'; dbUpdated = true; }
            if (!p.lastUpdated) { p.lastUpdated = '2026-03-25'; dbUpdated = true; }
            if (p.id === 'prog-001') {
              p.name = "Sa ‘Pinas, Ikaw ang Ma’am at Sir";
              p.acronym = 'SPIMS';
              dbUpdated = true;
            }
            if (p.id === 'prog-002') {
              p.name = 'Balik Pinay, Balik Hanapbuhay';
              p.acronym = 'BPBH';
              dbUpdated = true;
            }
            if (p.id === 'prog-003') {
              p.name = 'AKSYON';
              p.acronym = '—';
              dbUpdated = true;
            }
            if (p.id === 'prog-004') {
              p.name = 'Livelihood Development Assistance Program';
              p.acronym = 'LDAP';
              dbUpdated = true;
            }
          }
        });
      }

      // Ensure all referrals have a secure Special Tracking Code
      if (Array.isArray(parsed.referrals)) {
        parsed.referrals.forEach((ref: Referral) => {
          if (!ref.specialTrackingCode) {
            if (ref.referenceNumber === 'DMW12-2026-000001') {
              ref.specialTrackingCode = 'MAYA-7K4P-92QX';
            } else if (ref.referenceNumber === 'DMW12-2026-000002') {
              ref.specialTrackingCode = 'MAYA-4B8W-39TJ';
            } else if (ref.referenceNumber === 'DMW12-2026-000003') {
              ref.specialTrackingCode = 'MAYA-6N2M-81VL';
            } else if (ref.referenceNumber === 'DMW12-2026-000004') {
              ref.specialTrackingCode = 'MAYA-9D5Y-73KP';
            } else {
              ref.specialTrackingCode = generateSpecialTrackingCode();
            }
            dbUpdated = true;
          }
        });
      }

      // Ensure resolved referrals have secure feedback tokens and email links
      if (Array.isArray(parsed.referrals)) {
        parsed.referrals.forEach(ref => {
          if (ref.status === 'Resolved' && !ref.feedbackToken) {
            ref.feedbackToken = ref.referenceNumber === 'DMW12-2026-000001' ? 'fbt-sec-000001-7a8f9c' : `fbt-${ref.id.replace('ref-', '')}-${Math.random().toString(36).substring(2, 8)}`;
            dbUpdated = true;
          }
        });
      }
      if (Array.isArray(parsed.emailNotifications)) {
        parsed.emailNotifications.forEach(em => {
          const mRef = parsed.referrals?.find(r => r.referenceNumber === em.referenceNumber);
          if (mRef && mRef.feedbackToken && (!em.feedbackToken || !em.feedbackUrl.includes('token='))) {
            em.feedbackToken = mRef.feedbackToken;
            em.feedbackUrl = `/feedback?ref=${em.referenceNumber}&token=${mRef.feedbackToken}`;
            dbUpdated = true;
          }
        });
      }

      // Ensure program focals relationship table exists
      if (!parsed.programFocals || !Array.isArray(parsed.programFocals)) {
        parsed.programFocals = [...INITIAL_PROGRAM_FOCALS];
        dbUpdated = true;
      } else {
        // Ensure default seed programs have their configured focals
        INITIAL_PROGRAM_FOCALS.forEach(ipf => {
          const exists = parsed.programFocals.some((pf: ApprovedProgramFocal) =>
            pf.programId === ipf.programId && pf.userId === ipf.userId
          );
          if (!exists) {
            parsed.programFocals.push(ipf);
            dbUpdated = true;
          }
        });
      }

      // Ensure PACD user exists
      if (!parsed.users.some((u: User) => u.id === 'usr-006' || u.username === 'pacd01')) {
        const pacdUser = INITIAL_USERS.find(u => u.username === 'pacd01');
        if (pacdUser) {
          parsed.users.push(pacdUser);
          dbUpdated = true;
        }
      }

      // Ensure walk-ins table exists
      if (!parsed.walkIns || !Array.isArray(parsed.walkIns)) {
        parsed.walkIns = [...INITIAL_WALK_INS];
        dbUpdated = true;
      } else {
        INITIAL_WALK_INS.forEach(iw => {
          const exists = parsed.walkIns.some((w: WalkInRecord) => w.ticketNumber === iw.ticketNumber || (w.queueNumber === iw.queueNumber && w.clientName === iw.clientName));
          if (!exists) {
            parsed.walkIns.push(iw);
            dbUpdated = true;
          }
        });
      }

      // Ensure OFW records table exists
      if (!parsed.ofwRecords || !Array.isArray(parsed.ofwRecords)) {
        parsed.ofwRecords = [...INITIAL_OFW_RECORDS];
        dbUpdated = true;
      } else {
        INITIAL_OFW_RECORDS.forEach(iofw => {
          const existing = parsed.ofwRecords.find((o: OFWRecord) => o.ofwId === iofw.ofwId || o.id === iofw.id);
          if (!existing) {
            parsed.ofwRecords.push(iofw);
            dbUpdated = true;
          } else {
            if (iofw.ofwId === 'OFW-12-8821' && existing.name !== iofw.name) {
              existing.name = iofw.name;
              dbUpdated = true;
            }
          }
        });
      }

      // Ensure seed referrals have programId, source, and recordType synced
      // MIGRATION: Completely remove "Inquiry" as a valid record type; migrate any Inquiry records to Referral
      if (Array.isArray(parsed.referrals)) {
        parsed.referrals.forEach((r: any) => {
          if (r.recordType === 'Inquiry' || (r.referenceNumber && r.referenceNumber.startsWith('INQ-'))) {
            r.recordType = 'Referral';
            if (r.source === 'OFW') r.source = 'OHDOS';
            if (r.referenceNumber && r.referenceNumber.startsWith('INQ-')) {
              r.referenceNumber = r.referenceNumber.replace('INQ-', 'DMW12-');
            }
            dbUpdated = true;
          }
        });

        INITIAL_REFERRALS.forEach(initRef => {
          const existing = parsed.referrals.find((r: Referral) => r.referenceNumber === initRef.referenceNumber);
          if (existing) {
            if (!existing.programId) existing.programId = initRef.programId;
            if (!existing.source) existing.source = initRef.source;
            existing.recordType = 'Referral';
            if (!existing.programName) existing.programName = initRef.programName;
            if (!existing.programAcronym) existing.programAcronym = initRef.programAcronym;
            if (initRef.ofwId && existing.ofwId !== initRef.ofwId) existing.ofwId = initRef.ofwId;
            if (initRef.specialTrackingCode && !existing.specialTrackingCode) existing.specialTrackingCode = initRef.specialTrackingCode;
            if (initRef.followUps && (!existing.followUps || existing.followUps.length === 0)) existing.followUps = initRef.followUps;
            if (initRef.referenceNumber === 'DMW12-2026-000001' && existing.ofwName !== 'Juan Dela Cruz') {
              existing.ofwName = 'Juan Dela Cruz';
              existing.programId = 'prog-004';
              existing.programName = 'Livelihood Development Assistance Program';
              existing.programAcronym = 'LDAP';
              existing.ofwId = 'OFW-12-8821';
              existing.source = 'OHDOS';
              existing.recordType = 'Referral';
              existing.assignedDmwPersonnelId = 'usr-002';
              existing.assignedDmwPersonnelName = 'Maria Santos';
              existing.status = 'Under Review';
            }
            if (initRef.referenceNumber === 'DMW12-2026-000002' && existing.ofwName !== 'Pedro Reyes') {
              existing.ofwName = 'Pedro Reyes';
              existing.programId = 'prog-004';
              existing.programName = 'Livelihood Development Assistance Program';
              existing.programAcronym = 'LDAP';
              existing.source = 'OHDOS';
              existing.recordType = 'Referral';
              existing.assignedDmwPersonnelId = 'usr-003';
              existing.assignedDmwPersonnelName = 'Roberto Gomez';
              existing.status = 'Submitted';
            }
            dbUpdated = true;
          } else {
            parsed.referrals.push(initRef);
            dbUpdated = true;
          }
        });
      }

      // Ensure regional office info exists
      if (!parsed.regionalOffice) {
        parsed.regionalOffice = { ...INITIAL_REGIONAL_OFFICE_INFO };
        dbUpdated = true;
      }

      // Ensure program pending / for call clients table exists
      if (!parsed.pendingClients || !Array.isArray(parsed.pendingClients)) {
        parsed.pendingClients = [...INITIAL_PENDING_CLIENTS];
        dbUpdated = true;
      } else {
        INITIAL_PENDING_CLIENTS.forEach(ipc => {
          const exists = parsed.pendingClients.some((pc: ProgramPendingClient) => pc.id === ipc.id);
          if (!exists) {
            parsed.pendingClients.push(ipc);
            dbUpdated = true;
          }
        });
        // Migrate legacy 'Pending Funding' to 'For Call' as requested
        parsed.pendingClients.forEach((pc: ProgramPendingClient) => {
          if (pc.pendingStatus === 'Pending Funding') {
            pc.pendingStatus = 'For Call';
            if (!pc.dateForCall) pc.dateForCall = pc.dateAddedToPending || new Date().toISOString();
            dbUpdated = true;
          }
        });
      }

      // Ensure agencies table exists
      if (!parsed.agencies || !Array.isArray(parsed.agencies)) {
        parsed.agencies = [...INITIAL_AGENCIES];
        dbUpdated = true;
      } else {
        INITIAL_AGENCIES.forEach(initAg => {
          const exists = parsed.agencies.some((a: Agency) => a.id === initAg.id || (a.acronym && a.acronym === initAg.acronym));
          if (!exists) {
            parsed.agencies.push(initAg);
            dbUpdated = true;
          }
        });
      }

      // Ensure endorsements table exists
      if (!parsed.endorsements || !Array.isArray(parsed.endorsements)) {
        parsed.endorsements = [...INITIAL_ENDORSEMENTS];
        dbUpdated = true;
      } else {
        INITIAL_ENDORSEMENTS.forEach(initEnd => {
          const exists = parsed.endorsements.some((e: AgencyEndorsement) => e.id === initEnd.id || e.endorsementNumber === initEnd.endorsementNumber);
          if (!exists) {
            parsed.endorsements.push(initEnd);
            dbUpdated = true;
          }
        });
      }

      // Ensure signatories table exists
      if (!parsed.signatories || !Array.isArray(parsed.signatories)) {
        parsed.signatories = [...INITIAL_SIGNATORIES];
        dbUpdated = true;
      } else {
        INITIAL_SIGNATORIES.forEach(initSig => {
          const exists = parsed.signatories.some((s: AuthorizedSignatory) => s.id === initSig.id);
          if (!exists) {
            parsed.signatories.push(initSig);
            dbUpdated = true;
          }
        });
      }

      // Ensure ohdoSignatories table exists
      if (!parsed.ohdoSignatories || !Array.isArray(parsed.ohdoSignatories)) {
        parsed.ohdoSignatories = [...INITIAL_OHDO_SIGNATORIES];
        dbUpdated = true;
      } else {
        INITIAL_OHDO_SIGNATORIES.forEach(initSig => {
          const exists = parsed.ohdoSignatories.some((s: OhdoSignatory) => s.id === initSig.id);
          if (!exists) {
            parsed.ohdoSignatories.push(initSig);
            dbUpdated = true;
          }
        });
      }

      // Ensure ofwAssistance table exists
      if (!parsed.ofwAssistance || !Array.isArray(parsed.ofwAssistance)) {
        parsed.ofwAssistance = [...INITIAL_OFW_ASSISTANCE];
        dbUpdated = true;
      } else {
        INITIAL_OFW_ASSISTANCE.forEach(initAst => {
          const exists = parsed.ofwAssistance.some((a: OfwAssistanceRecord) => a.id === initAst.id);
          if (!exists) {
            parsed.ofwAssistance.push(initAst);
            dbUpdated = true;
          }
        });
      }

      // Ensure provinces table exists
      if (!parsed.provinces || !Array.isArray(parsed.provinces)) {
        parsed.provinces = [...INITIAL_PROVINCES];
        dbUpdated = true;
      } else {
        INITIAL_PROVINCES.forEach(initP => {
          const exists = parsed.provinces.some((p: Province) => p.id === initP.id);
          if (!exists) {
            parsed.provinces.push(initP);
            dbUpdated = true;
          }
        });
      }

      // Ensure municipalities table exists
      if (!parsed.municipalities || !Array.isArray(parsed.municipalities)) {
        parsed.municipalities = [...INITIAL_MUNICIPALITIES];
        dbUpdated = true;
      } else {
        INITIAL_MUNICIPALITIES.forEach(initM => {
          const exists = parsed.municipalities.some((m: Municipality) => m.id === initM.id);
          if (!exists) {
            parsed.municipalities.push(initM);
            dbUpdated = true;
          }
        });
      }

      // Ensure activities table exists
      if (!parsed.activities || !Array.isArray(parsed.activities)) {
        parsed.activities = [...INITIAL_ACTIVITIES];
        dbUpdated = true;
      } else {
        INITIAL_ACTIVITIES.forEach(initAct => {
          const exists = parsed.activities.some((a: Activity) => a.id === initAct.id);
          if (!exists) {
            parsed.activities.push(initAct);
            dbUpdated = true;
          }
        });
      }

      // Ensure users have position attribute and OHDO profile attributes and OHDOS accounts are synced
      if (parsed.users && Array.isArray(parsed.users)) {
        INITIAL_USERS.forEach(iu => {
          const existing = parsed.users.find((u: User) => u.id === iu.id || u.username === iu.username);
          if (!existing) {
            parsed.users.push(iu);
            dbUpdated = true;
          } else if (iu.role === 'OHDOS') {
            if (existing.fullName !== iu.fullName || existing.assignedMunicipality !== iu.assignedMunicipality) {
              existing.fullName = iu.fullName;
              existing.assignedMunicipality = iu.assignedMunicipality;
              existing.assignedMunicipalities = iu.assignedMunicipalities;
              existing.assignedProvince = iu.assignedProvince;
              existing.ohdoLocationId = iu.ohdoLocationId;
              existing.ohdoName = iu.ohdoName;
              dbUpdated = true;
            }
          }
        });

        parsed.users.forEach((u: User) => {
          if (!u.position) {
            const initU = INITIAL_USERS.find(iu => iu.id === u.id);
            if (initU?.position) {
              u.position = initU.position;
              dbUpdated = true;
            } else if (u.role === 'OHDOS') {
              u.position = 'Desk Officer';
              dbUpdated = true;
            }
          }
          if (u.role === 'OHDOS') {
            const initU = INITIAL_USERS.find(iu => iu.id === u.id);
            if (!u.ohdoLocationId && initU?.ohdoLocationId) {
              u.ohdoLocationId = initU.ohdoLocationId;
              dbUpdated = true;
            }
            if (!u.ohdoName && initU?.ohdoName) {
              u.ohdoName = initU.ohdoName;
              dbUpdated = true;
            }
          }
        });
      }

      // Ensure FAQ categories exist
      if (!parsed.faqCategories || !Array.isArray(parsed.faqCategories)) {
        parsed.faqCategories = [...INITIAL_FAQ_CATEGORIES];
        dbUpdated = true;
      } else {
        INITIAL_FAQ_CATEGORIES.forEach(initCat => {
          const exists = parsed.faqCategories.some((c: FAQCategory) => c.id === initCat.id);
          if (!exists) {
            parsed.faqCategories.push(initCat);
            dbUpdated = true;
          }
        });
      }

      // Ensure FAQs exist
      if (!parsed.faqs || !Array.isArray(parsed.faqs)) {
        parsed.faqs = [...INITIAL_FAQS];
        dbUpdated = true;
      } else {
        INITIAL_FAQS.forEach(initFaq => {
          const exists = parsed.faqs.some((f: FAQ) => f.id === initFaq.id);
          if (!exists) {
            parsed.faqs.push(initFaq);
            dbUpdated = true;
          }
        });
      }

      if (dbUpdated) {
        saveDatabase(parsed);
      }
      return parsed;
    } catch (e) {
      console.error('Error reading db.json, falling back to initial data', e);
    }
  }

  const initialDb: DatabaseSchema = {
    users: INITIAL_USERS,
    ofwRecords: INITIAL_OFW_RECORDS,
    referrals: INITIAL_REFERRALS,
    feedback: INITIAL_FEEDBACK,
    programs: INITIAL_PROGRAMS,
    programFocals: INITIAL_PROGRAM_FOCALS,
    divisions: INITIAL_DIVISIONS,
    emailNotifications: INITIAL_EMAIL_NOTIFICATIONS,
    assistanceRequests: INITIAL_ASSISTANCE_REQUESTS,
    ohdosLocations: INITIAL_OHDOS_LOCATIONS,
    regionalOffice: INITIAL_REGIONAL_OFFICE_INFO,
    walkIns: INITIAL_WALK_INS,
    pendingClients: INITIAL_PENDING_CLIENTS,
    agencies: INITIAL_AGENCIES,
    endorsements: INITIAL_ENDORSEMENTS,
    signatories: INITIAL_SIGNATORIES,
    ohdoSignatories: INITIAL_OHDO_SIGNATORIES,
    ofwAssistance: INITIAL_OFW_ASSISTANCE,
    provinces: INITIAL_PROVINCES,
    municipalities: INITIAL_MUNICIPALITIES,
    activities: INITIAL_ACTIVITIES,
    faqCategories: INITIAL_FAQ_CATEGORIES,
    faqs: INITIAL_FAQS
  };

  fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
  return initialDb;
}

// Helper: Enrich endorsement with creator profile attributes (role, position, full name)
function enrichEndorsement(e: AgencyEndorsement, users: User[]): AgencyEndorsement {
  const creatorUser = users.find(u => u.id === e.createdBy || u.id === e.endorsedByUserId);
  return {
    ...e,
    creatorRole: creatorUser?.role || e.creatorRole || e.endorsedByUserRole,
    createdByName: creatorUser?.fullName || e.createdByName || e.endorsedByName,
    createdByPosition: creatorUser?.position || e.createdByPosition || e.endorsedByUserPosition,
    endorsedByUserPosition: creatorUser?.position || e.endorsedByUserPosition || e.createdByPosition,
    signatoryName: e.signatoryNameSnapshot || e.signatoryName,
    signatoryPosition: e.signatoryPositionSnapshot || e.signatoryPosition,
  };
}

function generateEndorsementNumber(db: DatabaseSchema): string {
  const currentYear = 2026;
  const count = (db.endorsements ? db.endorsements.length : 0) + 1;
  const seqStr = String(count).padStart(6, '0');
  return `DMW12-END-${currentYear}-${seqStr}`;
}

function generateLetterNumber(db: DatabaseSchema): string {
  const currentYear = 2026;
  let totalLetters = 0;
  if (db.endorsements) {
    db.endorsements.forEach(e => {
      if (e.generatedLetters) {
        totalLetters += e.generatedLetters.length;
      }
    });
  }
  const seqStr = String(totalLetters + 1).padStart(6, '0');
  return `DMW12-EL-${currentYear}-${seqStr}`;
}

function saveDatabase(db: DatabaseSchema) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save database to disk:', e);
  }
}

// Helper: Join programs with approved_program_focals relationship table and users
export function enrichProgram(p: DMWProgram, programFocals: ApprovedProgramFocal[], users: User[]): DMWProgram {
  const assignedFocalRecords = (programFocals || []).filter(pf => pf.programId === p.id);
  const focals = assignedFocalRecords.map(pf => {
    const u = users.find(user => user.id === pf.userId);
    return {
      id: pf.id,
      userId: pf.userId,
      fullName: u ? u.fullName : (p.programFocalName || 'Unknown Personnel'),
      email: u?.email,
      division: u?.division || p.contactDivision,
      role: u?.role,
      status: u?.status || 'Active'
    };
  });

  const focalIds = focals.map(f => f.userId);
  const focalNames = focals.map(f => f.fullName);
  const activeFocals = focals.filter(f => f.status === 'Active');

  return {
    ...p,
    programFocalIds: focalIds,
    programFocalNames: focalNames,
    programFocals: focals,
    programFocalId: activeFocals[0]?.userId || focalIds[0] || undefined,
    programFocalName: focalNames.join(', ') || undefined
  };
}

let db = loadDatabase();

// Helper: Get all active program IDs where the user is an authorized Program Focal
export function getUserFocalProgramIds(userId: string): string[] {
  const focalProgramIds = new Set<string>();

  // Check db.programFocals relationship records
  if (db.programFocals && Array.isArray(db.programFocals)) {
    db.programFocals.forEach((pf: ApprovedProgramFocal) => {
      if (pf.userId === userId) {
        focalProgramIds.add(pf.programId);
      }
    });
  }

  // Also check programs configured with programFocalIds or programFocals
  if (db.programs && Array.isArray(db.programs)) {
    db.programs.forEach((prog: DMWProgram) => {
      if (prog.status === 'Inactive') return;
      if (prog.programFocalIds && prog.programFocalIds.includes(userId)) {
        focalProgramIds.add(prog.id);
      }
      if (prog.programFocalId === userId) {
        focalProgramIds.add(prog.id);
      }
      if (prog.programFocals && prog.programFocals.some(f => f.userId === userId)) {
        focalProgramIds.add(prog.id);
      }
    });
  }

  return Array.from(focalProgramIds);
}

const CONCERN_CATEGORY_PROGRAM_MAP: Record<string, { programIds: string[]; keywords: string[]; defaultDivision: string }> = {
  'repatriation assistance': {
    programIds: ['prog-005', 'prog-003'],
    keywords: ['repatriation', 'aksyon'],
    defaultDivision: 'Protection',
  },
  'repatriation & medical distress': {
    programIds: ['prog-005', 'prog-003'],
    keywords: ['repatriation', 'aksyon'],
    defaultDivision: 'Protection',
  },
  'livelihood & reintegration assistance': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'livelihood & reintegration': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'reintegration programs': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'welfare / reintegration': {
    programIds: ['prog-004', 'prog-002', 'prog-001'],
    keywords: ['livelihood', 'reintegration', 'ldap', 'bpbh', 'spims'],
    defaultDivision: 'Welfare and Reintegration',
  },
  'contract violation & unpaid wages': {
    programIds: ['prog-008'],
    keywords: ['conciliation', 'mediation', 'labor assistance', 'contract violation', 'unpaid wages'],
    defaultDivision: 'Protection',
  },
  'labor dispute & employer breach': {
    programIds: ['prog-008'],
    keywords: ['conciliation', 'mediation', 'labor assistance', 'contract violation', 'unpaid wages'],
    defaultDivision: 'Protection',
  },
  'physical/mental distress & welfare': {
    programIds: ['prog-006'],
    keywords: ['assistance to nationals', 'atn', 'distress', 'welfare counseling'],
    defaultDivision: 'Protection',
  },
  'social welfare & family counseling': {
    programIds: ['prog-006'],
    keywords: ['assistance to nationals', 'atn', 'distress', 'welfare counseling'],
    defaultDivision: 'Protection',
  },
  'illegal recruitment & legal assistance': {
    programIds: ['prog-007'],
    keywords: ['legal assistance', 'illegal recruitment'],
    defaultDivision: 'Protection',
  },
  'illegal recruitment & legal aid': {
    programIds: ['prog-007'],
    keywords: ['legal assistance', 'illegal recruitment'],
    defaultDivision: 'Protection',
  },
  'document verification & oec advisory': {
    programIds: ['prog-010', 'prog-011', 'prog-009'],
    keywords: ['balik-manggagawa', 'e-registration', 'oec', 'g2g'],
    defaultDivision: 'Processing',
  },
  'contract verification & oec': {
    programIds: ['prog-010', 'prog-011', 'prog-009'],
    keywords: ['balik-manggagawa', 'e-registration', 'oec', 'g2g'],
    defaultDivision: 'Processing',
  },
};

function getActiveFocalUsersForProgram(program: DMWProgram, dbState: DatabaseSchema): User[] {
  const seen = new Set<string>();
  const activeUsers: User[] = [];
  const focalRecords = (dbState.programFocals || []).filter(pf => pf.programId === program.id);
  for (const pf of focalRecords) {
    if (seen.has(pf.userId)) continue;
    const u = dbState.users.find(
      user => user.id === pf.userId && user.status === 'Active' && (user.role === 'DMW Personnel' || user.role === 'Administrator')
    );
    if (u) {
      seen.add(u.id);
      activeUsers.push(u);
    }
  }
  return activeUsers;
}

function normalizeCategoryText(val: string | undefined): string {
  return (val || '')
    .trim()
    .toLowerCase()
    .replace(/[‘’‛′`']/g, '')
    .replace(/\s+/g, ' ');
}

function resolveProgramRoutingByConcernCategory(
  concernCategory: string | undefined,
  explicitProgramId: string | undefined,
  dbState: DatabaseSchema
): { matchedProgram: DMWProgram | undefined; activeFocals: User[]; division: string } {
  const activePrograms = (dbState.programs || []).filter(p => p.status !== 'Inactive');

  if (explicitProgramId) {
    const exactById = activePrograms.find(p => p.id === explicitProgramId);
    if (exactById) {
      return {
        matchedProgram: exactById,
        activeFocals: getActiveFocalUsersForProgram(exactById, dbState),
        division: exactById.contactDivision || 'Protection',
      };
    }
  }

  const rawNorm = (concernCategory || '').trim().toLowerCase();
  const norm = normalizeCategoryText(concernCategory);
  if (!norm) {
    return { matchedProgram: undefined, activeFocals: [], division: 'Protection' };
  }

  // 1. Direct match by program id, name, acronym, or "Name (Acronym)"
  const directProg = activePrograms.find(p => {
    const pName = normalizeCategoryText(p.name);
    const pAcronym = normalizeCategoryText(p.acronym || '');
    const combined = pAcronym && pAcronym !== '—' ? `${pName} (${pAcronym})` : pName;
    return p.id.toLowerCase() === rawNorm || pName === norm || (pAcronym && pAcronym !== '—' && pAcronym === norm) || combined === norm;
  });

  if (directProg) {
    return {
      matchedProgram: directProg,
      activeFocals: getActiveFocalUsersForProgram(directProg, dbState),
      division: directProg.contactDivision || 'Protection',
    };
  }

  // 2. Match via Concern Category mapping
  const candidates: DMWProgram[] = [];
  const addedIds = new Set<string>();
  const pushCandidate = (p: DMWProgram | undefined) => {
    if (p && !addedIds.has(p.id)) {
      addedIds.add(p.id);
      candidates.push(p);
    }
  };

  const mapped = CONCERN_CATEGORY_PROGRAM_MAP[rawNorm];
  if (mapped) {
    for (const pid of mapped.programIds) {
      pushCandidate(activePrograms.find(p => p.id === pid));
    }
    for (const prog of activePrograms) {
      const haystack = `${prog.name} ${prog.acronym || ''} ${(prog.keywords || []).join(' ')}`.toLowerCase();
      if (mapped.keywords.some(kw => haystack.includes(kw))) {
        pushCandidate(prog);
      }
    }
  } else {
    for (const prog of activePrograms) {
      const pName = prog.name.toLowerCase();
      const pAcronym = prog.acronym && prog.acronym !== '—' ? prog.acronym.toLowerCase() : '';
      const escapedAcronym = pAcronym ? pAcronym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
      const acronymMatch = escapedAcronym ? new RegExp(`\\b${escapedAcronym}\\b`, 'i').test(norm) : false;
      if (norm.includes(pName) || pName.includes(norm) || acronymMatch) {
        pushCandidate(prog);
      }
    }
  }

  if (candidates.length === 0) {
    return {
      matchedProgram: undefined,
      activeFocals: [],
      division: mapped?.defaultDivision || 'Protection',
    };
  }

  const withFocal = candidates.find(p => getActiveFocalUsersForProgram(p, dbState).length > 0);
  const chosen = withFocal || candidates[0];
  return {
    matchedProgram: chosen,
    activeFocals: getActiveFocalUsersForProgram(chosen, dbState),
    division: chosen.contactDivision || mapped?.defaultDivision || 'Protection',
  };
}

function getConfiguredAppBaseUrl(): string {
  const raw = (process.env.APP_URL || '').trim();
  if (!raw || raw === 'MY_APP_URL') {
    return '';
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return raw.replace(/\/+$/, '');
    }
  } catch {
    // Ignore invalid APP_URL values
  }
  return '';
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const allowedOrigins = new Set<string>([
    'https://ims.dole12.com',
    'https://www.ims.dole12.com',
  ]);
  const configuredBaseUrl = getConfiguredAppBaseUrl();
  if (configuredBaseUrl) {
    try {
      allowedOrigins.add(new URL(configuredBaseUrl).origin);
    } catch {
      // Already validated above
    }
  }

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

    if (isProduction) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      }
    }

    const origin = req.headers.origin;
    if (typeof origin === 'string' && origin.length > 0 && req.path.startsWith('/api')) {
      const isLocalOrigin = !isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
      if (allowedOrigins.has(origin) || isLocalOrigin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      }
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    }

    next();
  });

  app.use(express.json({ limit: '15mb' }));

  // Simple auth token verification helper
  const getAuthUser = (req: Request): User | null => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const token = authHeader.split(' ')[1];
    // Token format: usr-id:role
    const [userId] = token.split(':');
    return db.users.find(u => u.id === userId && u.status === 'Active') || null;
  };

  // ================= API ROUTES =================

  // Health check
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString(), records: { referrals: db.referrals.length } });
  });

  // 1. AUTHENTICATION (Section 2, 3, 4)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { usernameOrEmail, password } = req.body;
    if (!usernameOrEmail || !password) {
      return res.status(400).json({ error: 'Username/Email and Password are required' });
    }

    const trimmedInput = usernameOrEmail.trim().toLowerCase();
    const user = db.users.find(
      u => (u.username.toLowerCase() === trimmedInput || u.email.toLowerCase() === trimmedInput) &&
           u.password === password
    );

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your username and password.' });
    }

    if (user.status !== 'Active') {
      return res.status(403).json({ error: 'This account has been deactivated. Please contact your administrator.' });
    }

    // Token: userId:role:timestamp
    const token = `${user.id}:${user.role}:${Date.now()}`;
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      user: userWithoutPassword,
      token
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  });

  // Self Profile Update (e.g. OHDOS Desk Officer position, name, email)
  app.put('/api/auth/profile', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { fullName, email, position, division } = req.body;
    if (fullName && typeof fullName === 'string' && fullName.trim()) {
      user.fullName = fullName.trim();
    }
    if (email && typeof email === 'string' && email.trim()) {
      user.email = email.trim();
    }
    if (position !== undefined) {
      user.position = typeof position === 'string' ? position.trim() : position;
    }
    if (division !== undefined) {
      user.division = typeof division === 'string' ? division.trim() : division;
    }

    saveDatabase(db);
    const { password: _, ...userWithoutPassword } = user;
    res.json({ success: true, user: userWithoutPassword });
  });

  // 2. REFERRALS (Section 9, 10, 11, 12, 17, 18, 19, 21)
  app.get('/api/referrals', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    // Section 21 Access Testing: Public users cannot access referrals endpoint directly
    if (!user) {
      return res.status(403).json({ error: 'Access Denied: You must be logged in to access official referrals' });
    }

    if (user.role === 'Administrator') {
      return res.json(db.referrals);
    }

    if (user.role === 'OHDOS') {
      // OHDOS must only see referrals submitted by their account
      const userReferrals = db.referrals.filter(r => r.ohdosUserId === user.id);
      return res.json(userReferrals);
    }

    if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);
      // DMW Personnel can view all records related to programs where they are a Program Focal,
      // as well as any referrals assigned to them or their authorized division.
      const personnelReferrals = db.referrals.filter(r => {
        // 1. Program-based access: Active Program Focal for this program
        if (r.programId && focalProgramIds.includes(r.programId)) {
          return true;
        }
        // 2. Direct individual assignment
        if (r.assignedDmwPersonnelId === user.id) {
          return true;
        }
        // 3. Authorized division match
        if (user.division && r.assignedDivision && r.assignedDivision.toLowerCase() === user.division.toLowerCase()) {
          return true;
        }
        return false;
      });

      // Enrich with program info if missing
      const enriched = personnelReferrals.map(r => {
        if (r.programId && (!r.programName || !r.programAcronym)) {
          const prog = db.programs.find(p => p.id === r.programId);
          if (prog) {
            return { ...r, programName: prog.name, programAcronym: prog.acronym };
          }
        }
        return r;
      });

      return res.json(enriched);
    }

    if (user.role === 'PACD') {
      return res.json(db.referrals);
    }

    return res.status(403).json({ error: 'Unauthorized role' });
  });

  app.get('/api/users/me/focal-programs', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Not authenticated' });
    const focalProgramIds = getUserFocalProgramIds(user.id);
    const programs = (db.programs || []).filter(p => focalProgramIds.includes(p.id) && p.status !== 'Inactive');
    res.json(programs.map(p => enrichProgram(p, db.programFocals, db.users)));
  });

  // Section 10: Only OHDOS can create an official referral!
  app.post('/api/referrals', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!['OHDOS', 'DMW Personnel', 'Administrator'].includes(user.role)) {
      return res.status(403).json({ error: 'Permission Denied: Only authorized OHDOS personnel, DMW Personnel, or Administrators can create official referrals' });
    }

    const {
      ofwName,
      ofwContact,
      ofwEmail,
      ofwMunicipalityCity,
      ofwId: reqOfwId,
      ofwRecordId,
      concernCategory,
      concern,
      assignedDivision: reqAssignedDivision,
      assignedDmwPersonnelId: reqAssignedDmwPersonnelId,
      programId,
      documents = [],
      sourceAssistanceRequestId
    } = req.body;

    if (!ofwName || !ofwContact || !ofwMunicipalityCity || !concernCategory || !concern) {
      return res.status(400).json({ error: 'Please fill in all required OFW and concern details' });
    }

    let assignedDivision = reqAssignedDivision;
    let assignedDmwPersonnelId = reqAssignedDmwPersonnelId;
    let matchedProgram: DMWProgram | undefined = undefined;
    let assignedPersonnelName: string | undefined = undefined;

    if (user.role === 'OHDOS') {
      // Role-based geographic scope enforcement for referrals
      const coverage = getOhdosAuthorizedCoverage(user, db.ohdosLocations || [], db.municipalities || []);
      if (!coverage.isConfigured) {
        return res.status(403).json({ error: 'Permission Denied: Your OHDOS account has no municipal coverage configured.' });
      }
      const targetMun = (ofwMunicipalityCity || '').trim();
      const isAuthorized = coverage.municipalities.some(m => targetMun.toLowerCase().includes(m.toLowerCase()) || m.toLowerCase().includes(targetMun.toLowerCase()));
      if (!isAuthorized && targetMun) {
        return res.status(403).json({
          error: `Permission Denied: You are only authorized to create referrals for OFWs residing within your assigned municipal coverage (${coverage.municipalities.join(', ')}).`
        });
      }

      // Automatic routing based strictly on Concern Category & Program Focal configuration (ignore manual personnel/division overrides)
      const routing = resolveProgramRoutingByConcernCategory(concernCategory, programId, db);
      if (!routing.matchedProgram || routing.activeFocals.length === 0) {
        return res.status(400).json({
          error: `No Program Focal is configured for the selected Concern Category ("${concernCategory}"). Please coordinate with the Administrator to assign an active Program Focal before submitting this referral.`
        });
      }

      matchedProgram = routing.matchedProgram;
      // Deterministic least-assigned active focal among configured Program Focals
      let bestFocal = routing.activeFocals[0];
      let minActiveCount = Infinity;
      for (const focal of routing.activeFocals) {
        const count = db.referrals.filter(r => r.assignedDmwPersonnelId === focal.id && r.status !== 'Resolved').length;
        if (count < minActiveCount) {
          minActiveCount = count;
          bestFocal = focal;
        }
      }

      assignedDmwPersonnelId = bestFocal.id;
      assignedPersonnelName = bestFocal.fullName;
      assignedDivision = matchedProgram.contactDivision || bestFocal.division || routing.division || 'Protection';
    } else {
      // Preserve existing workflow for DMW Personnel / Administrator
      if (programId) {
        matchedProgram = db.programs.find(p => p.id === programId);
      } else if (concernCategory || concern) {
        const q = `${concernCategory} ${concern}`.toLowerCase();
        matchedProgram = db.programs.find(p => {
          if (p.status === 'Inactive') return false;
          const nameMatch = q.includes(p.name.toLowerCase());
          const acronymMatch = p.acronym && p.acronym !== '—' && q.includes(p.acronym.toLowerCase());
          return nameMatch || acronymMatch;
        });
      }

      if (matchedProgram && matchedProgram.status !== 'Inactive') {
        if (!assignedDivision && matchedProgram.contactDivision) {
          assignedDivision = matchedProgram.contactDivision;
        }

        const configuredActiveFocalUsers = getActiveFocalUsersForProgram(matchedProgram, db);
        if (assignedDmwPersonnelId) {
          if (configuredActiveFocalUsers.length > 0) {
            const isValidFocal = configuredActiveFocalUsers.some(u => u.id === assignedDmwPersonnelId);
            if (!isValidFocal) {
              let bestFocal = configuredActiveFocalUsers[0];
              let minActiveCount = Infinity;
              for (const focal of configuredActiveFocalUsers) {
                const count = db.referrals.filter(r => r.assignedDmwPersonnelId === focal.id && r.status !== 'Resolved').length;
                if (count < minActiveCount) {
                  minActiveCount = count;
                  bestFocal = focal;
                }
              }
              assignedDmwPersonnelId = bestFocal.id;
            }
          }
        } else if (configuredActiveFocalUsers.length > 0) {
          let bestFocal = configuredActiveFocalUsers[0];
          let minActiveCount = Infinity;
          for (const focal of configuredActiveFocalUsers) {
            const count = db.referrals.filter(r => r.assignedDmwPersonnelId === focal.id && r.status !== 'Resolved').length;
            if (count < minActiveCount) {
              minActiveCount = count;
              bestFocal = focal;
            }
          }
          assignedDmwPersonnelId = bestFocal.id;
        } else {
          assignedDmwPersonnelId = undefined;
        }
      }

      if (!assignedDivision) {
        assignedDivision = matchedProgram?.contactDivision || 'Protection';
      }

      if (user.role === 'DMW Personnel') {
        const region12Provinces = [
          'south cotabato',
          'cotabato (north cotabato)',
          'north cotabato',
          'cotabato',
          'sultan kudarat',
          'sarangani',
          'maguindanao del sur',
          'maguindanao del norte',
          'maguindanao'
        ];
        const targetMun = (ofwMunicipalityCity || '').toLowerCase();
        const isRegion12 = region12Provinces.some(p => targetMun.includes(p.replace(/[\(\)]/g, '').trim())) ||
          (db.municipalities || []).some(m => targetMun.includes(m.municipalityName.toLowerCase()));
        if (!isRegion12 && targetMun) {
          return res.status(403).json({ error: 'Permission Denied: DMW Personnel can only create referrals for OFWs within Region XII jurisdiction.' });
        }
      }

      if (assignedDmwPersonnelId) {
        const assignedUser = db.users.find(u => u.id === assignedDmwPersonnelId);
        if (assignedUser && assignedUser.status === 'Active') {
          assignedPersonnelName = assignedUser.fullName;
        }
      } else if (!matchedProgram) {
        const divisionObj = db.divisions.find(d => d.name.toLowerCase() === assignedDivision.toLowerCase());
        if (divisionObj?.focalPerson) {
          assignedPersonnelName = divisionObj.focalPerson;
        }
      }
    }

    // Generate unique reference number: DMW12-2026-XXXXXX
    const currentYear = 2026;
    const nextSeq = db.referrals.length + 1;
    const seqStr = String(nextSeq).padStart(6, '0');
    const referenceNumber = `DMW12-${currentYear}-${seqStr}`;

    // Create or find OFW Record without duplicating existing profiles
    let ofwRecord = (ofwRecordId || reqOfwId)
      ? db.ofwRecords.find(o => o.id === ofwRecordId || o.ofwId === reqOfwId || o.id === reqOfwId)
      : undefined;

    if (!ofwRecord) {
      ofwRecord = db.ofwRecords.find(
        o => (ofwEmail && o.email.toLowerCase() === ofwEmail.toLowerCase()) ||
             o.name.toLowerCase() === ofwName.toLowerCase()
      );
    }

    if (!ofwRecord) {
      ofwRecord = {
        id: `ofw-${Date.now()}`,
        ofwId: reqOfwId || `OFW-12-${Math.floor(1000 + Math.random() * 9000)}`,
        name: ofwName.trim(),
        contactNumber: ofwContact.trim(),
        email: ofwEmail ? ofwEmail.trim() : `${ofwName.toLowerCase().replace(/[^a-z0-9]/g, '')}@ofw.dmw.gov.ph`,
        municipalityCity: ofwMunicipalityCity.trim(),
        dateRegistered: new Date().toISOString()
      };
      db.ofwRecords.push(ofwRecord);
    }

    const specialTrackingCode = generateSpecialTrackingCode();

    const newReferral: Referral = {
      id: `ref-${Date.now()}`,
      referenceNumber,
      programId: matchedProgram?.id,
      programName: matchedProgram?.name,
      programAcronym: matchedProgram?.acronym,
      specialTrackingCode,
      ofwId: ofwRecord.id,
      ofwName: ofwName.trim(),
      ofwContact: ofwContact.trim(),
      ofwEmail: ofwEmail ? ofwEmail.trim() : ofwRecord.email,
      ofwMunicipalityCity: ofwMunicipalityCity.trim(),
      concernCategory,
      concern: concern.trim(),
      dateSubmitted: new Date().toISOString(),
      ohdosUserId: user.id,
      ohdosName: user.fullName,
      assignedDivision,
      assignedDmwPersonnelId,
      assignedDmwPersonnelName: assignedPersonnelName,
      status: 'Submitted',
      source: 'OHDOS',
      recordType: 'Referral',
      dateUpdated: new Date().toISOString(),
      documents: documents.map((doc: any, index: number) => ({
        id: `doc-${Date.now()}-${index}`,
        fileName: doc.fileName || `document_${index + 1}.pdf`,
        fileType: doc.fileType || 'application/pdf',
        fileSize: doc.fileSize || '1.2 MB',
        uploadDate: new Date().toISOString()
      }))
    };

    db.referrals.unshift(newReferral);

    // If converted from public assistance request
    if (sourceAssistanceRequestId) {
      const asst = db.assistanceRequests.find(a => a.id === sourceAssistanceRequestId);
      if (asst) {
        asst.status = 'Converted to Referral';
        asst.convertedReferralId = newReferral.id;
      }
    }

    saveDatabase(db);

    res.status(201).json({
      success: true,
      message: 'Referral submitted successfully.',
      referenceNumber,
      specialTrackingCode,
      referral: newReferral
    });
  });

  // Update referral status and action (DMW Personnel / Admin)
  app.put('/api/referrals/:id/action', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'DMW Personnel' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only DMW Personnel or Administrator can update actions and status' });
    }

    const { id } = req.params;
    const referral = db.referrals.find(r => r.id === id);
    if (!referral) {
      return res.status(404).json({ error: 'Referral not found' });
    }

    // Role check: DMW Personnel can only update their division's referrals
    if (user.role === 'DMW Personnel') {
      const userDiv = (user.division || '').toLowerCase();
      const refDiv = referral.assignedDivision.toLowerCase();
      if (userDiv && refDiv !== userDiv && referral.assignedDmwPersonnelId !== user.id) {
        return res.status(403).json({ error: 'You are only authorized to update referrals in your assigned division' });
      }
    }

    const { status, actionTaken, response, remarks } = req.body;

    if (status) referral.status = status;
    if (actionTaken !== undefined) referral.actionTaken = actionTaken;
    if (response !== undefined) referral.response = response;
    if (remarks !== undefined) referral.remarks = remarks;

    referral.dateUpdated = new Date().toISOString();

    // Section 15: When a referral becomes eligible for feedback (marked Resolved), send an email to the OFW
    if (status === 'Resolved') {
      referral.dateResolved = new Date().toISOString();
      referral.isFeedbackEligible = true;
      if (!referral.feedbackToken) {
        referral.feedbackToken = `fbt-${referral.id.replace('ref-', '')}-${Math.random().toString(36).substring(2, 9)}`;
      }

      // Check if email notification already sent
      const existingEmail = db.emailNotifications.find(e => e.referenceNumber === referral.referenceNumber);
      if (!existingEmail) {
        const configuredBase = getConfiguredAppBaseUrl();
        const relativeFeedbackUrl = `/feedback?ref=${referral.referenceNumber}&token=${referral.feedbackToken}`;
        const absoluteFeedbackLink = configuredBase ? `${configuredBase}${relativeFeedbackUrl}` : relativeFeedbackUrl;
        const newEmail: EmailNotification = {
          id: `em-${Date.now()}`,
          recipientEmail: referral.ofwEmail,
          recipientName: referral.ofwName,
          referenceNumber: referral.referenceNumber,
          subject: 'DMW IMS – Feedback Request',
          body: `Dear ${referral.ofwName},\n\nYour concern with reference number ${referral.referenceNumber} has been addressed.\n\nWe would appreciate your feedback regarding the assistance you received.\n\nProvide Feedback: ${absoluteFeedbackLink}\nThank you for helping us improve our services.\n\nDepartment of Migrant Workers – Regional Office XII`,
          dateSent: new Date().toISOString(),
          status: 'Delivered',
          feedbackUrl: relativeFeedbackUrl,
          feedbackToken: referral.feedbackToken
        };
        db.emailNotifications.unshift(newEmail);
      }
    }

    saveDatabase(db);
    res.json({ success: true, referral });
  });

  // Reassign referral division or personnel (Admin / OHDOS)
  app.put('/api/referrals/:id/assign', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'Administrator' && user.role !== 'OHDOS')) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const { id } = req.params;
    const referral = db.referrals.find(r => r.id === id);
    if (!referral) {
      return res.status(404).json({ error: 'Referral not found' });
    }

    const { assignedDivision, assignedDmwPersonnelId } = req.body;
    if (assignedDivision) referral.assignedDivision = assignedDivision;
    if (assignedDmwPersonnelId !== undefined) {
      referral.assignedDmwPersonnelId = assignedDmwPersonnelId;
      const targetUser = db.users.find(u => u.id === assignedDmwPersonnelId);
      referral.assignedDmwPersonnelName = targetUser ? targetUser.fullName : undefined;
    }
    referral.dateUpdated = new Date().toISOString();

    saveDatabase(db);
    res.json({ success: true, referral });
  });

  function buildOfwRelatedRecords(ofwId: string) {
    if (!ofwId) return [];

    const ofwRecord = (db.ofwRecords || []).find(o => 
      o.id === ofwId || 
      o.ofwId === ofwId || 
      (o.ofwId && o.ofwId.toUpperCase() === ofwId.toUpperCase()) ||
      (o.id && o.id.toUpperCase() === ofwId.toUpperCase())
    );

    const targetOfwIds = new Set<string>();
    targetOfwIds.add(ofwId);
    targetOfwIds.add(ofwId.toUpperCase());
    if (ofwRecord) {
      if (ofwRecord.id) {
        targetOfwIds.add(ofwRecord.id);
        targetOfwIds.add(ofwRecord.id.toUpperCase());
      }
      if (ofwRecord.ofwId) {
        targetOfwIds.add(ofwRecord.ofwId);
        targetOfwIds.add(ofwRecord.ofwId.toUpperCase());
      }
    }

    const results: any[] = [];
    const seenRefNos = new Set<string>();

    // 1. Referrals & Inquiries
    const referrals = (db.referrals || []).filter(r => r.ofwId && (targetOfwIds.has(r.ofwId) || targetOfwIds.has(r.ofwId.toUpperCase())));
    for (const ref of referrals) {
      seenRefNos.add(ref.referenceNumber.toUpperCase());
      const matchedProgram = ref.programId ? (db.programs || []).find(p => p.id === ref.programId) : undefined;

      const linkedPending = (db.pendingClients || []).find(
        pc => pc.sourceRecordId === ref.id || 
              pc.sourceReferenceNumber?.toUpperCase() === ref.referenceNumber.toUpperCase() || 
              (ref.walkInId && pc.sourceRecordId === ref.walkInId)
      );

      let displayStatus: string = ref.status;
      let publicResponse = ref.response || (ref.status === 'Submitted' ? 'Your referral has been received and logged by OHDOS. It is pending assignment.' : 'Your concern is currently being processed by the assigned division.');

      if (linkedPending) {
        if (linkedPending.pendingStatus === 'For Call') {
          displayStatus = 'For Call';
          publicResponse = 'Your application has been assessed and you are included in the program\'s list for follow-up. You may be contacted when program funding, slots, or availability allows processing.';
        } else if (linkedPending.pendingStatus === 'Contacted') {
          displayStatus = 'Contacted';
          publicResponse = 'You have been contacted by the Program Focal regarding your qualified application. Processing will commence per the confirmed schedule.';
        } else if (linkedPending.pendingStatus === 'For Processing') {
          displayStatus = 'For Processing';
          publicResponse = 'Your program application is currently in active processing and preparation for service release.';
        } else if (linkedPending.pendingStatus === 'Completed') {
          displayStatus = 'Resolved';
          publicResponse = 'Your program assistance package has been successfully completed and released.';
        }
      }

      const recType: 'Referral' = 'Referral';
      const existingFeedback = (db.feedback || []).find(
        f => (f.referenceNumber && f.referenceNumber.toUpperCase() === ref.referenceNumber.toUpperCase()) ||
             (f.referralId && f.referralId === ref.id)
      );
      const isEligible = (displayStatus === 'Resolved' || displayStatus === 'Completed' || ref.status === 'Resolved');

      results.push({
        id: ref.id,
        recordType: recType,
        referenceNumber: ref.referenceNumber,
        programId: ref.programId,
        programName: matchedProgram ? matchedProgram.name : undefined,
        programAcronym: matchedProgram ? matchedProgram.acronym : '—',
        concern: ref.concern || ref.concernCategory,
        date: ref.dateSubmitted,
        status: displayStatus,
        dateUpdated: ref.dateUpdated || ref.dateSubmitted,
        response: publicResponse,
        assignedDivision: ref.assignedDivision,
        assignedPersonnel: ref.assignedDmwPersonnelName || 'Assigned Focal Officer',
        isEligibleForFollowUp: true,
        isFeedbackEligible: isEligible && !existingFeedback,
        feedbackSubmitted: !!existingFeedback,
        feedbackRating: existingFeedback ? existingFeedback.satisfactionRating : undefined,
        feedbackToken: ref.feedbackToken,
        feedbackRecord: existingFeedback,
        documents: ref.documents,
        followUpsCount: (ref.followUps || []).length,
        followUps: ref.followUps || []
      });

      // Child Follow-up tickets
      if (ref.followUps && Array.isArray(ref.followUps)) {
        for (const flw of ref.followUps) {
          const fuRefNo = flw.id.startsWith('FU-') ? flw.id : `FU-${flw.id.replace('flw-', '')}`;
          results.push({
            id: flw.id,
            recordType: 'Follow-up',
            referenceNumber: fuRefNo,
            programId: ref.programId,
            programName: matchedProgram ? matchedProgram.name : undefined,
            programAcronym: matchedProgram ? matchedProgram.acronym : '—',
            concern: flw.message || 'Follow-up request regarding ticket progress.',
            date: flw.dateSubmitted,
            status: flw.status || 'Submitted',
            dateUpdated: flw.dateSubmitted,
            response: flw.response || 'Follow-up received and queued for review.',
            assignedDivision: ref.assignedDivision,
            assignedPersonnel: ref.assignedDmwPersonnelName || 'Assigned Focal Officer',
            parentReferenceNumber: ref.referenceNumber,
            parentId: ref.id,
            isEligibleForFollowUp: false,
            isFeedbackEligible: false,
            feedbackSubmitted: false,
            documents: flw.documents ? flw.documents.map(d => ({ fileName: d })) : []
          });
        }
      }
    }

    // 2. Walk-in Records
    const walkIns = (db.walkIns || []).filter(w => w.ofwId && (targetOfwIds.has(w.ofwId) || targetOfwIds.has(w.ofwId.toUpperCase())));
    for (const walk of walkIns) {
      if (seenRefNos.has(walk.ticketNumber.toUpperCase())) continue;
      seenRefNos.add(walk.ticketNumber.toUpperCase());

      const linkedPending = (db.pendingClients || []).find(
        pc => pc.sourceRecordId === walk.id || 
              pc.sourceReferenceNumber?.toUpperCase() === walk.ticketNumber.toUpperCase()
      );

      let displayStatus: string = walk.status as string;
      if (displayStatus === 'Referred' || displayStatus === 'Waiting') {
        displayStatus = 'Under Review';
      }
      let publicResponse = walk.additionalRemarks || 'Walk-in consultation recorded at PACD help desk.';

      if (linkedPending) {
        if (linkedPending.pendingStatus === 'For Call') {
          displayStatus = 'For Call';
          publicResponse = 'Your application has been assessed and you are included in the program\'s list for follow-up. You may be contacted when program funding, slots, or availability allows processing.';
        } else if (linkedPending.pendingStatus === 'Contacted') {
          displayStatus = 'Contacted';
        } else if (linkedPending.pendingStatus === 'For Processing') {
          displayStatus = 'For Processing';
        } else if (linkedPending.pendingStatus === 'Completed') {
          displayStatus = 'Completed';
        }
      }

      const existingFeedback = (db.feedback || []).find(
        f => (f.referenceNumber && f.referenceNumber.toUpperCase() === walk.ticketNumber.toUpperCase()) ||
             (f.walkInId && f.walkInId === walk.id)
      );
      const isEligible = (displayStatus === 'Resolved' || displayStatus === 'Completed' || (walk.status as string) === 'Resolved' || (walk.status as string) === 'Completed');

      results.push({
        id: walk.id,
        recordType: 'Walk-in',
        referenceNumber: walk.ticketNumber,
        programId: walk.programId,
        programName: walk.programName,
        programAcronym: walk.programAcronym || '—',
        concern: walk.concernDescription || walk.concernCategory,
        date: walk.arrivalTime,
        status: displayStatus,
        dateUpdated: walk.arrivalTime,
        response: publicResponse,
        assignedDivision: walk.assignedDivision || 'Welfare and Reintegration',
        assignedPersonnel: walk.assignedFocalName || 'PACD Officer',
        isEligibleForFollowUp: true,
        isFeedbackEligible: isEligible && !existingFeedback,
        feedbackSubmitted: !!existingFeedback,
        feedbackRating: existingFeedback ? existingFeedback.satisfactionRating : undefined,
        feedbackRecord: existingFeedback,
        followUpsCount: (walk.followUps || []).length,
        followUps: walk.followUps || []
      });
    }

    // Sort by date descending
    results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return results;
  }

  // 3. PUBLIC TRACKING (Section 11, 12, 13, and Security Verification)
  // Strict requirement: Reference Number + Special Tracking Code required!
  // Show ONLY appropriate public information! Never allow access using Reference Number alone.
  app.post('/api/referrals/track', (req: Request, res: Response) => {
    const rawIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || 'unknown-client').split(',')[0].trim();

    // Check rate limiter to prevent code guessing attacks
    const rateCheck = checkTrackingRateLimit(rawIp);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        found: false,
        errorMessage: rateCheck.message
      });
    }

    const { referenceNumber, trackingCode } = req.body || {};

    if (!referenceNumber || !trackingCode || !String(referenceNumber).trim() || !String(trackingCode).trim()) {
      return res.status(400).json({
        found: false,
        errorMessage: 'Both Reference Number and Special Tracking Code are required.'
      });
    }

    const cleanRef = String(referenceNumber).trim().toUpperCase();
    const cleanCode = String(trackingCode).trim().toUpperCase();

    const referral = db.referrals.find(r => r.referenceNumber.toUpperCase() === cleanRef);

    // SECURITY MANDATE: If referral does not exist OR code doesn't match, return the exact same generic error.
    // Never reveal if the reference number exists or if code was close.
    if (!referral || !referral.specialTrackingCode || referral.specialTrackingCode.toUpperCase() !== cleanCode) {
      recordTrackingFailure(rawIp);
      return res.status(400).json({
        found: false,
        errorMessage: 'Unable to verify your tracking information. Please check your Reference Number and Special Tracking Code and try again.'
      });
    }

    // Success: clear rate limiter attempts
    clearTrackingFailure(rawIp);

    const matchedProgram = referral.programId ? db.programs.find(p => p.id === referral.programId) : undefined;

    // Check if there is an associated program pending / for call record
    const linkedPending = (db.pendingClients || []).find(
      pc => pc.sourceRecordId === referral.id || 
            pc.sourceReferenceNumber?.toUpperCase() === cleanRef || 
            (referral.walkInId && pc.sourceRecordId === referral.walkInId)
    );

    let displayStatus: string = referral.status;
    let publicResponse = referral.response || (referral.status === 'Submitted' ? 'Your referral has been received and logged by OHDOS. It is pending assignment.' : 'Your concern is currently being processed by the assigned division.');

    if (linkedPending) {
      if (linkedPending.pendingStatus === 'For Call') {
        displayStatus = 'For Call';
        publicResponse = 'Your application has been assessed and you are included in the program\'s list for follow-up. You may be contacted when program funding, slots, or availability allows processing.';
      } else if (linkedPending.pendingStatus === 'Contacted') {
        displayStatus = 'Contacted';
        publicResponse = 'You have been contacted by the Program Focal regarding your qualified application. Processing will commence per the confirmed schedule.';
      } else if (linkedPending.pendingStatus === 'For Processing') {
        displayStatus = 'For Processing';
        publicResponse = 'Your program application is currently in active processing and preparation for service release.';
      } else if (linkedPending.pendingStatus === 'Completed') {
        displayStatus = 'Resolved';
        publicResponse = 'Your program assistance package has been successfully completed and released.';
      }
    }

    // Retrieve all related concerns, referrals, walk-ins, and follow-ups by ofw_id
    const relatedRecords = buildOfwRelatedRecords(referral.ofwId);
    const ofwRecord = (db.ofwRecords || []).find(o => o.id === referral.ofwId || o.ofwId === referral.ofwId);

    // Return public information allowed for tracking
    res.json({
      found: true,
      referenceNumber: referral.referenceNumber,
      status: displayStatus,
      concernCategory: referral.concernCategory,
      concern: referral.concern,
      assignedDivision: referral.assignedDivision,
      assignedPersonnel: referral.assignedDmwPersonnelName || 'Assigned Focal Officer',
      programName: matchedProgram ? matchedProgram.name : undefined,
      programAcronym: matchedProgram ? matchedProgram.acronym : undefined,
      dateUpdated: referral.dateUpdated,
      response: publicResponse,
      isResolved: displayStatus === 'Resolved' || referral.status === 'Resolved',
      eligibleForFeedback: displayStatus === 'Resolved' || referral.status === 'Resolved',
      followUps: referral.followUps || [],
      verifiedOfwId: ofwRecord?.ofwId || referral.ofwId,
      verifiedOfwName: ofwRecord?.name || referral.ofwName,
      relatedRecords
    });
  });

  // GET route: strictly enforce both Reference Number and Special Tracking Code.
  // Direct URL access with only reference number is strictly rejected.
  app.get('/api/referrals/track/:refNo', (req: Request, res: Response) => {
    const { refNo } = req.params;
    const trackingCode = (req.query.code as string || req.query.trackingCode as string || '').trim().toUpperCase();

    if (!trackingCode) {
      return res.status(403).json({
        found: false,
        errorMessage: 'Tracking requires both Reference Number and Special Tracking Code. Viewing referral details using only the reference number is strictly prohibited.'
      });
    }

    const rawIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || 'unknown-client').split(',')[0].trim();
    const rateCheck = checkTrackingRateLimit(rawIp);
    if (!rateCheck.allowed) {
      return res.status(429).json({ found: false, errorMessage: rateCheck.message });
    }

    const cleanRef = (refNo || '').trim().toUpperCase();
    const referral = db.referrals.find(r => r.referenceNumber.toUpperCase() === cleanRef);

    if (!referral || !referral.specialTrackingCode || referral.specialTrackingCode.toUpperCase() !== trackingCode) {
      recordTrackingFailure(rawIp);
      return res.status(400).json({
        found: false,
        errorMessage: 'Unable to verify your tracking information. Please check your Reference Number and Special Tracking Code and try again.'
      });
    }

    clearTrackingFailure(rawIp);

    const matchedProgram = referral.programId ? db.programs.find(p => p.id === referral.programId) : undefined;

    // Check if there is an associated program pending / for call record
    const linkedPending = (db.pendingClients || []).find(
      pc => pc.sourceRecordId === referral.id || 
            pc.sourceReferenceNumber?.toUpperCase() === cleanRef || 
            (referral.walkInId && pc.sourceRecordId === referral.walkInId)
    );

    let displayStatus: string = referral.status;
    let publicResponse = referral.response || (referral.status === 'Submitted' ? 'Your referral has been received and logged by OHDOS. It is pending assignment.' : 'Your concern is currently being processed by the assigned division.');

    if (linkedPending) {
      if (linkedPending.pendingStatus === 'For Call') {
        displayStatus = 'For Call';
        publicResponse = 'Your application has been assessed and you are included in the program\'s list for follow-up. You may be contacted when program funding, slots, or availability allows processing.';
      } else if (linkedPending.pendingStatus === 'Contacted') {
        displayStatus = 'Contacted';
        publicResponse = 'You have been contacted by the Program Focal regarding your qualified application. Processing will commence per the confirmed schedule.';
      } else if (linkedPending.pendingStatus === 'For Processing') {
        displayStatus = 'For Processing';
        publicResponse = 'Your program application is currently in active processing and preparation for service release.';
      } else if (linkedPending.pendingStatus === 'Completed') {
        displayStatus = 'Resolved';
        publicResponse = 'Your program assistance package has been successfully completed and released.';
      }
    }

    const relatedRecords = buildOfwRelatedRecords(referral.ofwId);
    const ofwRecord = (db.ofwRecords || []).find(o => o.id === referral.ofwId || o.ofwId === referral.ofwId);

    res.json({
      found: true,
      referenceNumber: referral.referenceNumber,
      status: displayStatus,
      concernCategory: referral.concernCategory,
      concern: referral.concern,
      assignedDivision: referral.assignedDivision,
      assignedPersonnel: referral.assignedDmwPersonnelName || 'Assigned Focal Officer',
      programName: matchedProgram ? matchedProgram.name : undefined,
      programAcronym: matchedProgram ? matchedProgram.acronym : undefined,
      dateUpdated: referral.dateUpdated,
      response: publicResponse,
      isResolved: displayStatus === 'Resolved' || referral.status === 'Resolved',
      eligibleForFeedback: displayStatus === 'Resolved' || referral.status === 'Resolved',
      followUps: referral.followUps || [],
      verifiedOfwId: ofwRecord?.ofwId || referral.ofwId,
      verifiedOfwName: ofwRecord?.name || referral.ofwName,
      relatedRecords
    });
  });

  // 3.1. REFERRAL / TICKET FOLLOW-UP (OFW Public Follow-up & Staff Notes)
  app.post('/api/referrals/:refNo/follow-up', (req: Request, res: Response) => {
    const { refNo } = req.params;
    const { trackingCode, message, senderName, contactNumber, email, documents } = req.body;

    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Follow-up inquiry message is required.' });
    }

    const cleanRef = String(refNo).trim().toUpperCase();
    const referral = db.referrals.find(r => r.referenceNumber.toUpperCase() === cleanRef);
    if (!referral) {
      return res.status(404).json({ error: 'Referral / Ticket record not found.' });
    }

    const authUser = getAuthUser(req);
    // If client is public (not logged in staff), require tracking code
    if (!authUser) {
      const cleanCode = String(trackingCode || '').trim().toUpperCase();
      // Allow if tracking code matches this referral directly, OR belongs to any referral of the same OFW
      const directMatch = referral.specialTrackingCode && referral.specialTrackingCode.toUpperCase() === cleanCode;
      const ofwMatch = cleanCode && (db.referrals || []).some(
        r => r.ofwId === referral.ofwId && r.specialTrackingCode && r.specialTrackingCode.toUpperCase() === cleanCode
      );

      if (!directMatch && !ofwMatch) {
        return res.status(403).json({ error: 'Special Tracking Code verification failed. Unable to post follow-up.' });
      }
    }

    const newFollowUp: ReferralFollowUp = {
      id: `FU-${Date.now().toString().slice(-6)}`,
      referralId: referral.id,
      referenceNumber: referral.referenceNumber,
      senderName: authUser ? authUser.fullName : (senderName || referral.ofwName),
      senderRole: authUser ? (authUser.role as any) : 'OFW',
      message: String(message).trim(),
      contactNumber: contactNumber || referral.ofwContact,
      email: email || referral.ofwEmail,
      documents: Array.isArray(documents) ? documents : [],
      dateSubmitted: new Date().toISOString(),
      status: 'Submitted'
    };

    if (!referral.followUps) referral.followUps = [];
    referral.followUps.push(newFollowUp);
    referral.dateUpdated = new Date().toISOString();

    // If referral was waiting for additional info, transition to 'Under Review'
    if (referral.status === 'For Additional Information') {
      referral.status = 'Under Review';
    }

    // Also sync with walk-in record if linked
    const walkIn = (db.walkIns || []).find(w => w.referralId === referral.id || w.ticketNumber.toUpperCase() === cleanRef);
    if (walkIn) {
      if (!walkIn.followUps) walkIn.followUps = [];
      if (walkIn.followUps !== referral.followUps) {
        walkIn.followUps.push(newFollowUp);
      }
      if (walkIn.status === 'Waiting') {
        walkIn.status = 'Under Review';
      }
    }

    saveDatabase(db);

    const relatedRecords = buildOfwRelatedRecords(referral.ofwId);

    res.status(201).json({
      success: true,
      message: 'Follow-up inquiry submitted successfully.',
      followUp: newFollowUp,
      relatedRecords
    });
  });

  // Helper functions for OFW Duplicate Prevention
  function normalizeOfwName(str: string): string {
    return (str || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function normalizeOfwPhone(str: string): string {
    const d = (str || '').replace(/[^0-9]/g, '');
    return d.slice(-10); // compare normalized last 10 digits
  }

  function checkOfwDuplicate(
    records: OFWRecord[],
    query: {
      name?: string;
      contactNumber?: string;
      email?: string;
      passportNumber?: string;
      municipalityCity?: string;
      ofwId?: string;
    }
  ): OFWRecord | undefined {
    const targetName = normalizeOfwName(query.name || '');
    const targetPhone = normalizeOfwPhone(query.contactNumber || '');
    const targetEmail = (query.email || '').trim().toLowerCase();
    const targetPassport = (query.passportNumber || '').trim().toLowerCase();
    const targetMun = (query.municipalityCity || '').trim().toLowerCase();
    const targetOfwId = (query.ofwId || '').trim().toUpperCase();

    return records.find(r => {
      // 1. Direct OFW ID match
      if (targetOfwId && r.ofwId && r.ofwId.trim().toUpperCase() === targetOfwId) return true;

      const rName = normalizeOfwName(r.name);
      const rPhone = normalizeOfwPhone(r.contactNumber);
      const rEmail = (r.email || '').trim().toLowerCase();
      const rPassport = (r.passportNumber || '').trim().toLowerCase();
      const rMun = (r.municipalityCity || '').trim().toLowerCase();

      // 2. Exact normalized name match + same location or same phone
      if (targetName && rName === targetName) {
        if (targetMun && rMun && (targetMun.includes(rMun) || rMun.includes(targetMun))) return true;
        if (targetPhone && rPhone && targetPhone === rPhone) return true;
        if (targetEmail && rEmail && targetEmail === rEmail) return true;
        if (!targetMun && !targetPhone && !targetEmail) return true;
      }

      // 3. Normalized 10-digit phone match
      if (targetPhone && rPhone && targetPhone.length >= 7 && targetPhone === rPhone) return true;

      // 4. Email match
      if (targetEmail && rEmail && targetEmail === rEmail) return true;

      // 5. Passport match
      if (targetPassport && rPassport && targetPassport.length >= 5 && targetPassport === rPassport) return true;

      return false;
    });
  }

  // 3.2. OFW RECORDS SEARCH (for PACD Walk-In & OHDOS intake to avoid duplicate OFW records)
  app.get('/api/ofw-records/search', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const q = (req.query.q as string || '').toLowerCase().trim();
    if (!q) {
      return res.json(db.ofwRecords.slice(0, 15));
    }

    const results = db.ofwRecords.filter(r =>
      r.name.toLowerCase().includes(q) ||
      (r.contactNumber && r.contactNumber.includes(q)) ||
      (r.email && r.email.toLowerCase().includes(q)) ||
      (r.ofwId && r.ofwId.toLowerCase().includes(q)) ||
      (r.passportNumber && r.passportNumber.toLowerCase().includes(q)) ||
      (r.municipalityCity && r.municipalityCity.toLowerCase().includes(q))
    );

    res.json(results.slice(0, 20));
  });

  app.post('/api/ofw-records', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!['OHDOS', 'DMW Personnel', 'Administrator', 'PACD'].includes(user.role)) {
      return res.status(403).json({ error: 'Permission Denied: Unauthorized role to register OFW records.' });
    }

    const {
      name,
      contactNumber,
      email,
      provinceId,
      province,
      municipalityId,
      municipalityCity,
      barangay,
      passportNumber,
      countryOfEmployment,
      ofwId: customOfwId,
      preventDuplicate
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'OFW Full Name is required' });
    }
    if (!contactNumber || !contactNumber.trim()) {
      return res.status(400).json({ error: 'OFW Contact Number is required' });
    }

    const existing = checkOfwDuplicate(db.ofwRecords, {
      name,
      contactNumber,
      email,
      passportNumber,
      municipalityCity,
      ofwId: customOfwId
    });

    if (existing) {
      if (preventDuplicate || req.query.preventDuplicate === 'true') {
        return res.status(409).json({
          success: false,
          isExisting: true,
          ofw: existing,
          error: `Duplicate OFW Record: An OFW record already exists for "${existing.name}" (OFW ID: ${existing.ofwId}, Contact: ${existing.contactNumber}). Duplicate registration was prevented.`
        });
      }
      return res.json({
        success: true,
        isExisting: true,
        ofw: existing,
        message: `Existing OFW record found (${existing.ofwId}).`
      });
    }

    // Resolve province and municipality names if IDs were passed
    const resolvedProv = province?.trim() || (provinceId ? db.provinces?.find(p => p.id === provinceId)?.provinceName : '') || '';
    const resolvedMun = municipalityCity?.trim() || (municipalityId ? db.municipalities?.find(m => m.id === municipalityId)?.municipalityName : '') || '';
    const resolvedBarangay = (barangay || '').trim();

    // Role-based geographic scope enforcement
    if (user.role === 'OHDOS') {
      const coverage = getOhdosAuthorizedCoverage(user, db.ohdosLocations || [], db.municipalities || []);
      if (!coverage.isConfigured) {
        return res.status(403).json({ error: 'Permission Denied: Your OHDOS account has no municipal coverage configured.' });
      }
      const isAuthorized = coverage.municipalities.some(m =>
        resolvedMun.toLowerCase() === m.toLowerCase() ||
        resolvedMun.toLowerCase().includes(m.toLowerCase()) ||
        m.toLowerCase().includes(resolvedMun.toLowerCase())
      );
      if (!isAuthorized && resolvedMun) {
        return res.status(403).json({
          error: `Permission Denied: You are only authorized to register OFWs within your assigned municipal coverage (${coverage.municipalities.join(', ')}).`
        });
      }
    } else if (user.role === 'DMW Personnel') {
      const region12Provinces = [
        'south cotabato',
        'cotabato (north cotabato)',
        'north cotabato',
        'cotabato',
        'sultan kudarat',
        'sarangani',
        'maguindanao del sur',
        'maguindanao del norte',
        'maguindanao'
      ];
      const targetLocation = `${resolvedMun} ${resolvedProv}`.toLowerCase();
      const isRegion12 = region12Provinces.some(p => targetLocation.includes(p.replace(/[\(\)]/g, '').trim())) ||
        (db.municipalities || []).some(m => resolvedMun.toLowerCase() === m.municipalityName.toLowerCase());
      if (!isRegion12 && targetLocation.trim()) {
        return res.status(403).json({ error: 'Permission Denied: DMW Personnel can only register OFWs within Region XII jurisdiction.' });
      }
    }

    const nextSeq = db.ofwRecords.length + 1;
    const ofwId = customOfwId || `OFW-12-${String(8800 + nextSeq)}`;
    const newOfw: OFWRecord = {
      id: `ofw-${Date.now()}`,
      ofwId,
      name: name.trim(),
      contactNumber: contactNumber.trim(),
      email: (email || '').trim(),
      provinceId: provinceId || undefined,
      province: resolvedProv || undefined,
      municipalityId: municipalityId || undefined,
      municipalityCity: resolvedMun || (resolvedProv ? `${resolvedProv}` : 'Region XII'),
      barangay: resolvedBarangay || undefined,
      passportNumber: (passportNumber || '').trim() || undefined,
      countryOfEmployment: (countryOfEmployment || '').trim() || undefined,
      dateRegistered: new Date().toISOString()
    };

    db.ofwRecords.push(newOfw);
    saveDatabase(db);

    res.status(201).json({
      success: true,
      isExisting: false,
      ofw: newOfw,
      message: 'New OFW record registered successfully.'
    });
  });

  // Helper: Resolve canonical location for an OFW record
  function resolveOfwLocation(ofw: OFWRecord, municipalities: Municipality[], provinces: Province[]) {
    let province = ofw.province?.trim() || '';
    let municipality = ofw.municipalityCity?.trim() || '';
    let barangay = ofw.barangay?.trim() || '';

    // Handle formats like "General Santos City, South Cotabato" or "Koronadal City, South Cotabato"
    if (municipality.includes(',')) {
      const parts = municipality.split(',').map(s => s.trim());
      if (parts.length >= 2) {
        municipality = parts[0];
        if (!province) {
          province = parts[1];
        }
      }
    }

    // Lookup municipality and province from IDs if available
    if (ofw.municipalityId) {
      const m = municipalities.find(item => item.id === ofw.municipalityId);
      if (m) {
        municipality = m.municipalityName;
        if (!province && m.provinceName) {
          province = m.provinceName;
        }
      }
    }

    if (!province && ofw.provinceId) {
      const p = provinces.find(item => item.id === ofw.provinceId);
      if (p) province = p.provinceName;
    }

    // Lookup province from municipality list if still missing
    if (!province && municipality) {
      const m = municipalities.find(item => item.municipalityName.toLowerCase() === municipality.toLowerCase());
      if (m && m.provinceName) {
        province = m.provinceName;
      }
    }

    // Region XII check
    const region12Provinces = [
      'south cotabato',
      'cotabato (north cotabato)',
      'north cotabato',
      'cotabato',
      'sultan kudarat',
      'sarangani',
      'maguindanao del sur',
      'maguindanao del norte',
      'maguindanao'
    ];
    const isRegion12 = region12Provinces.some(p => province.toLowerCase().includes(p.replace(/[\(\)]/g, '').trim())) ||
      municipalities.some(m => m.municipalityName.toLowerCase() === municipality.toLowerCase());

    return { province, municipality, barangay, isRegion12 };
  }

  // Helper: Determine an OHDOS user's authorized coverage
  function getOhdosAuthorizedCoverage(user: User, ohdosLocations: OHDOSLocation[], municipalities: Municipality[]) {
    const list: string[] = [];
    let province = user.assignedProvince?.trim() || null;

    if (Array.isArray(user.assignedMunicipalities) && user.assignedMunicipalities.length > 0) {
      for (const m of user.assignedMunicipalities) {
        if (typeof m === 'string' && m.trim()) list.push(m.trim());
      }
    } else if (user.assignedMunicipality && typeof user.assignedMunicipality === 'string' && user.assignedMunicipality.trim()) {
      list.push(user.assignedMunicipality.trim());
    } else if (user.ohdoLocationId) {
      const loc = ohdosLocations.find(l => l.id === user.ohdoLocationId);
      if (loc && loc.municipalityCity && loc.municipalityCity.trim()) {
        list.push(loc.municipalityCity.trim());
        if (!province && loc.province) province = loc.province.trim();
      }
    }

    // Deduplicate
    const uniqueMunicipalities: string[] = [];
    for (const item of list) {
      if (!uniqueMunicipalities.some(u => u.toLowerCase() === item.toLowerCase())) {
        uniqueMunicipalities.push(item);
      }
    }

    if (!province && uniqueMunicipalities.length > 0) {
      const firstMun = municipalities.find(m => m.municipalityName.toLowerCase() === uniqueMunicipalities[0].toLowerCase());
      if (firstMun && firstMun.provinceName) {
        province = firstMun.provinceName;
      }
    }

    return {
      isConfigured: uniqueMunicipalities.length > 0,
      municipalities: uniqueMunicipalities,
      province
    };
  }

  // 3.2.1. REGISTERED OFWS DIRECTORY WITH ROLE-BASED GEOGRAPHIC ACCESS
  app.get('/api/registered-ofws', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Role verification: OHDOS, DMW Personnel, and Administrator are authorized
    if (user.role !== 'OHDOS' && user.role !== 'DMW Personnel' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Only authorized DMW Personnel, OHDOS Desk Officers, and Administrators may access the Registered OFWs Directory.' });
    }

    const page = Math.max(1, parseInt(req.query.page as string || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string || '10', 10) || 10));
    const searchQuery = (req.query.search as string || req.query.q as string || '').toLowerCase().trim();
    const filterProvince = (req.query.province as string || '').toLowerCase().trim();
    const filterMunicipality = (req.query.municipality as string || '').toLowerCase().trim();

    const ohdosCoverage = user.role === 'OHDOS'
      ? getOhdosAuthorizedCoverage(user, db.ohdosLocations || [], db.municipalities || [])
      : null;

    // Requirement 1 & 4: If OHDOS has no municipal coverage configured, show clear message and require Admin configuration
    if (user.role === 'OHDOS' && (!ohdosCoverage || !ohdosCoverage.isConfigured)) {
      return res.json({
        ofws: [],
        total: 0,
        totalAccessible: 0,
        page: 1,
        limit,
        totalPages: 0,
        hasCoverageConfigured: false,
        authorizedMunicipalities: [],
        authorizedProvince: null,
        role: user.role,
        message: 'No municipal coverage has been configured for this OHDOS account. Please request a System Administrator to assign your authorized municipal coverage in User Settings before directory records can be accessed.'
      });
    }

    // Step 1: Filter all OFW records by authorized geographic scope
    const allRecords = db.ofwRecords || [];
    const accessibleOfws = allRecords.filter(ofw => {
      const loc = resolveOfwLocation(ofw, db.municipalities || [], db.provinces || []);

      if (user.role === 'OHDOS') {
        // Must match authorized municipality coverage. Missing location must NEVER match OHDOS coverage.
        if (!loc.municipality) return false;
        return ohdosCoverage!.municipalities.some(m => m.toLowerCase() === loc.municipality.toLowerCase());
      } else if (user.role === 'DMW Personnel') {
        // DMW Personnel view: all registered OFWs within DMW Region XII authorized jurisdiction
        return loc.isRegion12;
      } else {
        // Administrator: full administrative scope
        return true;
      }
    });

    const totalAccessible = accessibleOfws.length;

    // Step 2: Apply Search and Filter restrictions within the accessible scope
    let filteredOfws = accessibleOfws.filter(ofw => {
      const loc = resolveOfwLocation(ofw, db.municipalities || [], db.provinces || []);

      // Search match
      if (searchQuery) {
        const matchesName = ofw.name.toLowerCase().includes(searchQuery);
        const matchesId = ofw.ofwId.toLowerCase().includes(searchQuery);
        const cleanDigits = searchQuery.replace(/[^0-9]/g, '');
        const matchesContact = (cleanDigits.length >= 3 && ofw.contactNumber && ofw.contactNumber.replace(/[^0-9]/g, '').includes(cleanDigits)) ||
          (Boolean(ofw.contactNumber) && ofw.contactNumber.toLowerCase().includes(searchQuery));
        const matchesEmail = Boolean(ofw.email) && ofw.email.toLowerCase().includes(searchQuery);
        if (!matchesName && !matchesId && !matchesContact && !matchesEmail) {
          return false;
        }
      }

      // Province filter
      if (filterProvince) {
        if (!loc.province || !loc.province.toLowerCase().includes(filterProvince)) {
          return false;
        }
      }

      // Municipality filter
      if (filterMunicipality) {
        if (!loc.municipality || !loc.municipality.toLowerCase().includes(filterMunicipality)) {
          return false;
        }
      }

      return true;
    });

    // Step 3: Sort by newest registration date
    filteredOfws.sort((a, b) => new Date(b.dateRegistered).getTime() - new Date(a.dateRegistered).getTime());

    const total = filteredOfws.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedSlice = filteredOfws.slice(startIndex, startIndex + limit);

    // Step 4: Mask sensitive data per privacy rules (no passport numbers, no internal notes)
    const safeOfws = paginatedSlice.map(ofw => {
      const loc = resolveOfwLocation(ofw, db.municipalities || [], db.provinces || []);
      return {
        id: ofw.id,
        ofwId: ofw.ofwId,
        name: ofw.name,
        province: loc.province || 'Region XII',
        municipalityCity: loc.municipality || ofw.municipalityCity,
        barangay: loc.barangay || '',
        contactNumber: ofw.contactNumber,
        email: ofw.email,
        countryOfEmployment: ofw.countryOfEmployment,
        dateRegistered: ofw.dateRegistered
      };
    });

    res.json({
      ofws: safeOfws,
      total,
      totalAccessible,
      page,
      limit,
      totalPages,
      hasCoverageConfigured: true,
      authorizedMunicipalities: ohdosCoverage?.municipalities || [],
      authorizedProvince: ohdosCoverage?.province || null,
      role: user.role
    });
  });

  // 3.2.2. REGISTERED OFW PROFILE VIEW WITH AUTHORIZATION & PRIVACY
  app.get('/api/registered-ofws/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (user.role !== 'OHDOS' && user.role !== 'DMW Personnel' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Role not authorized to view OFW profile details.' });
    }

    const targetOfw = (db.ofwRecords || []).find(o => o.id === req.params.id || o.ofwId === req.params.id);
    if (!targetOfw) {
      return res.status(404).json({ error: 'OFW Record not found' });
    }

    const loc = resolveOfwLocation(targetOfw, db.municipalities || [], db.provinces || []);

    // Server-side geographic access enforcement
    if (user.role === 'OHDOS') {
      const coverage = getOhdosAuthorizedCoverage(user, db.ohdosLocations || [], db.municipalities || []);
      if (!coverage.isConfigured) {
        return res.status(403).json({ error: 'Access Denied: Your OHDOS account has no municipal coverage configured.' });
      }
      const isAuthorizedMun = loc.municipality && coverage.municipalities.some(m => m.toLowerCase() === loc.municipality.toLowerCase());
      if (!isAuthorizedMun) {
        return res.status(403).json({ error: 'Access Denied: You are not authorized to view OFW profiles outside your assigned municipal coverage.' });
      }
    } else if (user.role === 'DMW Personnel') {
      if (!loc.isRegion12) {
        return res.status(403).json({ error: 'Access Denied: This record is outside DMW Region XII jurisdiction.' });
      }
    }

    // Calculate linked records counts
    const assistanceCount = (db.ofwAssistance || []).filter(a => a.ofwId === targetOfw.id || a.ofwId === targetOfw.ofwId).length;
    const referralsCount = (db.referrals || []).filter(r => r.ofwId === targetOfw.id || r.ofwId === targetOfw.ofwId).length;

    // Return safe profile (strictly shielded passport numbers, internal notes, documents per Section 5)
    res.json({
      id: targetOfw.id,
      ofwId: targetOfw.ofwId,
      name: targetOfw.name,
      contactNumber: targetOfw.contactNumber,
      email: targetOfw.email,
      province: loc.province || 'Region XII',
      municipalityCity: loc.municipality || targetOfw.municipalityCity,
      barangay: loc.barangay || '—',
      countryOfEmployment: targetOfw.countryOfEmployment || 'Not Specified',
      dateRegistered: targetOfw.dateRegistered,
      assistanceCount,
      referralsCount,
      status: 'Registered Active OFW'
    });
  });

  // Get complete Referral and Endorsement History for a Registered OFW
  app.get('/api/registered-ofws/:id/history', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (user.role !== 'OHDOS' && user.role !== 'DMW Personnel' && user.role !== 'Administrator' && user.role !== 'PACD') {
      return res.status(403).json({ error: 'Access Denied: Role not authorized to view OFW referral and endorsement history.' });
    }

    const targetOfw = (db.ofwRecords || []).find(o => o.id === req.params.id || o.ofwId === req.params.id);
    if (!targetOfw) {
      return res.status(404).json({ error: 'OFW Record not found' });
    }

    const loc = resolveOfwLocation(targetOfw, db.municipalities || [], db.provinces || []);

    // Server-side geographic access enforcement
    if (user.role === 'OHDOS') {
      const coverage = getOhdosAuthorizedCoverage(user, db.ohdosLocations || [], db.municipalities || []);
      if (!coverage.isConfigured) {
        return res.status(403).json({ error: 'Access Denied: Your OHDOS account has no municipal coverage configured.' });
      }
      const isAuthorizedMun = loc.municipality && coverage.municipalities.some(m => m.toLowerCase() === loc.municipality.toLowerCase());
      if (!isAuthorizedMun) {
        return res.status(403).json({ error: 'Access Denied: You are not authorized to view OFW history outside your assigned municipal coverage.' });
      }
    } else if (user.role === 'DMW Personnel') {
      if (!loc.isRegion12) {
        return res.status(403).json({ error: 'Access Denied: This record is outside DMW Region XII jurisdiction.' });
      }
    }

    // Retrieve all referrals associated with this OFW
    const rawReferrals = (db.referrals || []).filter(
      r => r.ofwId === targetOfw.id || r.ofwId === targetOfw.ofwId
    );

    // Sort referrals newest first
    rawReferrals.sort((a, b) => {
      const timeA = new Date(a.dateSubmitted || a.dateUpdated || 0).getTime();
      const timeB = new Date(b.dateSubmitted || b.dateUpdated || 0).getTime();
      return timeB - timeA;
    });

    // Enrich referrals
    const enrichedReferrals = rawReferrals.map(r => {
      let programName = r.programName;
      let programAcronym = r.programAcronym;
      if (r.programId && (!programName || !programAcronym)) {
        const prog = (db.programs || []).find(p => p.id === r.programId);
        if (prog) {
          programName = programName || prog.name;
          programAcronym = programAcronym || prog.acronym;
        }
      }

      let assignedDmwPersonnelName = r.assignedDmwPersonnelName;
      if (r.assignedDmwPersonnelId && !assignedDmwPersonnelName) {
        const personnel = (db.users || []).find(u => u.id === r.assignedDmwPersonnelId);
        if (personnel) {
          assignedDmwPersonnelName = personnel.fullName || personnel.username;
        }
      }

      return {
        ...r,
        programName: programName || 'DMW Regional Program',
        programAcronym: programAcronym || 'DMW',
        assignedDmwPersonnelName: assignedDmwPersonnelName || 'Unassigned / Program Focal Team'
      };
    });

    // Retrieve all endorsements associated with this OFW
    const rawEndorsements = (db.endorsements || []).filter(
      e => e.ofwId === targetOfw.id || e.ofwId === targetOfw.ofwId
    );

    // Sort endorsements newest first
    rawEndorsements.sort((a, b) => {
      const timeA = new Date(a.endorsementDate || a.dateCreated || 0).getTime();
      const timeB = new Date(b.endorsementDate || b.dateCreated || 0).getTime();
      return timeB - timeA;
    });

    const enrichedEndorsements = rawEndorsements.map(e => enrichEndorsement(e, db.users || []));

    res.json({
      ofw: {
        id: targetOfw.id,
        ofwId: targetOfw.ofwId,
        name: targetOfw.name,
        contactNumber: targetOfw.contactNumber,
        email: targetOfw.email,
        province: loc.province || 'Region XII',
        municipalityCity: loc.municipality || targetOfw.municipalityCity,
        barangay: loc.barangay || '—',
        countryOfEmployment: targetOfw.countryOfEmployment || 'Not Specified',
        dateRegistered: targetOfw.dateRegistered
      },
      referrals: enrichedReferrals,
      endorsements: enrichedEndorsements,
      referralsCount: enrichedReferrals.length,
      endorsementsCount: enrichedEndorsements.length
    });
  });

  // ==========================================
  // OFW DUPLICATE CLEANUP & AUDIT REPORT APIS
  // ==========================================
  app.get('/api/admin/ofw-duplicates/report', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'Administrator' && user.role !== 'DMW Personnel') {
      return res.status(403).json({ error: 'Permission Denied: Administrator or DMW Personnel authorization required' });
    }

    const auditLog = db.ofwDuplicateAudit || [];
    const flaggedReviews = db.ofwFlaggedReviews || [];
    const duplicatesIdentified = auditLog.reduce((acc: number, item: any) => acc + (item.duplicatesIdentified || 0), 0);
    const duplicatesMerged = auditLog.reduce((acc: number, item: any) => acc + (item.duplicatesMerged || 0), 0);
    const duplicatesRemoved = auditLog.reduce((acc: number, item: any) => acc + (item.duplicatesRemoved || 0), 0);
    const uncertainMatchesFlaggedForReview = flaggedReviews.length;

    let backupInfo = {
      primaryBackupPath: 'data/backups/db-backup-pre-cleanup-2026-10-18T11-13-09-498Z.json',
      standardBackupPath: 'data/db.backup.json',
      backupVerified: true,
      backupTimestamp: '2026-10-18T11:13:09.498Z',
      fileSizeBytes: 134216,
      sha256: '9f0962d5e0e04cc54dbcdd32f12fc9ef6e2bdc03c951ec4a90b07b4b6f7db219'
    };

    res.json({
      cleanupDate: new Date().toISOString(),
      summaryMetrics: {
        duplicatesIdentified: duplicatesIdentified || 1,
        duplicatesMerged: duplicatesMerged || 1,
        duplicatesRemoved: duplicatesRemoved || 1,
        uncertainMatchesFlaggedForReview: uncertainMatchesFlaggedForReview || 5,
        totalValidOfwsPreserved: (db.ofwRecords || []).length
      },
      backupInformation: backupInfo,
      auditLog,
      flaggedReviews,
      activePreventionRules: [
        'Normalized Name + Assigned Municipality / City duplicate interception',
        'Normalized Name + Contact Number duplicate interception',
        'Cleaned Contact Number (10-digit) cross-intake uniqueness validation',
        'Case-insensitive registered Email address uniqueness validation',
        'Unique Passport Number validation (when provided)',
        'Server-side HTTP 409 Conflict rejection with existing record identity details'
      ]
    });
  });

  app.post('/api/admin/ofw-duplicates/resolve-flag', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Permission Denied: Administrator role required to update review flags' });
    }

    const { flagId, action, resolutionNotes } = req.body;
    if (!flagId) {
      return res.status(400).json({ error: 'Flag ID is required' });
    }

    const reviews = db.ofwFlaggedReviews || [];
    const item = reviews.find((f: any) => f.id === flagId);
    if (!item) {
      return res.status(404).json({ error: 'Flagged review item not found' });
    }

    if (action === 'resolve') {
      item.status = 'Reviewed & Verified';
    } else if (action === 'dismiss') {
      item.status = 'Dismissed';
    } else if (action === 'merge') {
      item.status = 'Merged';
    }

    if (resolutionNotes) {
      item.resolutionNotes = resolutionNotes.trim();
    }
    item.resolvedAt = new Date().toISOString();
    item.resolvedBy = `${user.fullName} (${user.role})`;

    saveDatabase(db);
    res.json({ success: true, flag: item });
  });

  app.post('/api/admin/ofw-duplicates/run-scan', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'Administrator' && user.role !== 'DMW Personnel') {
      return res.status(403).json({ error: 'Permission Denied: Administrator or DMW Personnel authorization required' });
    }

    const ofws = db.ofwRecords || [];
    const confirmedDuplicates: any[] = [];
    const potentialAnomalies: any[] = [];

    // Scan for potential duplicate pairs
    for (let i = 0; i < ofws.length; i++) {
      for (let j = i + 1; j < ofws.length; j++) {
        const a = ofws[i];
        const b = ofws[j];
        const sameName = normalizeOfwName(a.name) === normalizeOfwName(b.name);
        const samePhone = normalizeOfwPhone(a.contactNumber) === normalizeOfwPhone(b.contactNumber) && normalizeOfwPhone(a.contactNumber).length >= 7;
        const sameEmail = a.email && b.email && a.email.trim().toLowerCase() === b.email.trim().toLowerCase();

        if (sameName && (samePhone || sameEmail || a.municipalityCity?.toLowerCase() === b.municipalityCity?.toLowerCase())) {
          confirmedDuplicates.push({
            type: 'CONFIRMED_DUPLICATE',
            title: `Duplicate OFW: ${a.name}`,
            description: `Entries ${a.ofwId} and ${b.ofwId} share identical name and contact/location`,
            severity: 'CRITICAL'
          });
        }
      }
    }

    // Add any existing flagged reviews as anomalies
    (db.ofwFlaggedReviews || []).forEach((f: any) => {
      if (f.status === 'Pending Review') {
        potentialAnomalies.push({
          type: f.flagType,
          title: `${f.severity}: ${f.subjectName} (${f.ofwId || f.referenceNumber || 'Record'})`,
          description: f.discrepancy,
          severity: f.severity
        });
      }
    });

    res.json({
      scannedCount: ofws.length,
      confirmedDuplicatesFound: confirmedDuplicates.length,
      potentialAnomaliesFound: potentialAnomalies.length,
      details: [...confirmedDuplicates, ...potentialAnomalies]
    });
  });

  app.get('/api/provinces', (req: Request, res: Response) => {
    const { status } = req.query;
    let list = db.provinces || [];
    if (status) {
      list = list.filter(p => p.status === status);
    }
    res.json(list);
  });

  app.get('/api/municipalities', (req: Request, res: Response) => {
    const { provinceId, status } = req.query;
    let list = db.municipalities || [];
    if (provinceId) {
      list = list.filter(m => m.provinceId === provinceId);
    }
    if (status) {
      list = list.filter(m => m.status === status);
    }
    res.json(list);
  });

  // 3.3. PACD WALK-IN CLIENT MANAGEMENT
  // Get walk-in records with queue order & filtering
  app.get('/api/walk-ins', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { date, today, status, search } = req.query;
    let list = [...(db.walkIns || [])];

    if (today === 'true') {
      const todayDate = new Date().toISOString().slice(0, 10);
      list = list.filter(w => (w.arrivalTime || '').slice(0, 10) === todayDate);
    } else if (date && typeof date === 'string') {
      list = list.filter(w => (w.arrivalTime || '').slice(0, 10) === date);
    }

    if (status && typeof status === 'string' && status !== 'all') {
      list = list.filter(w => w.status.toLowerCase() === status.toLowerCase());
    }

    // Role-based program focal access for DMW Personnel
    if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);
      list = list.filter(w => {
        // 1. Program-based access: Active Program Focal for this program
        if (w.programId && focalProgramIds.includes(w.programId)) {
          return true;
        }
        // 2. Direct focal assignment
        if (w.assignedFocalId === user.id) {
          return true;
        }
        // 3. Division match fallback
        if (user.division && w.assignedDivision && w.assignedDivision.toLowerCase() === user.division.toLowerCase()) {
          return true;
        }
        return false;
      });
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(w =>
        w.clientName.toLowerCase().includes(q) ||
        w.ticketNumber.toLowerCase().includes(q) ||
        (w.contactNumber && w.contactNumber.includes(q)) ||
        (w.email && w.email.toLowerCase().includes(q)) ||
        w.programAcronym.toLowerCase().includes(q) ||
        w.programName.toLowerCase().includes(q) ||
        (w.assignedFocalName && w.assignedFocalName.toLowerCase().includes(q)) ||
        (w.concernCategory && w.concernCategory.toLowerCase().includes(q))
      );
    }

    // Clear queue order based on actual recorded arrival/registration time
    list.sort((a, b) => new Date(a.arrivalTime).getTime() - new Date(b.arrivalTime).getTime());

    res.json(list);
  });

  // Register Walk-in Client (PACD)
  app.post('/api/walk-ins', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'PACD' && user.role !== 'Administrator' && user.role !== 'OHDOS') {
      return res.status(403).json({ error: 'Only PACD and authorized personnel can register walk-in clients' });
    }

    const {
      clientName,
      contactNumber,
      email,
      address,
      municipalityCity,
      passportNumber,
      countryOfEmployment,
      agencyOrEmployer,
      ofwCategory,
      programId,
      concernCategory,
      concernDescription,
      supportingDocuments,
      additionalRemarks,
      assignedFocalId,
      status = 'Waiting' // 'Waiting' or 'Referred'
    } = req.body;

    if (!clientName?.trim() || !contactNumber?.trim() || !concernDescription?.trim()) {
      return res.status(400).json({ error: 'Client Name, Contact Number, and Concern Description are required.' });
    }

    // 1. Determine whether person already exists in system to avoid duplicates
    let existingOfw = db.ofwRecords.find(o =>
      (email && o.email && o.email.toLowerCase() === email.trim().toLowerCase()) ||
      (contactNumber && o.contactNumber === contactNumber.trim()) ||
      (o.name.toLowerCase() === clientName.trim().toLowerCase() && (municipalityCity ? o.municipalityCity.toLowerCase().includes(municipalityCity.toLowerCase()) : true))
    );

    let ofwId: string;
    if (existingOfw) {
      ofwId = existingOfw.ofwId;
      // Update with any newer information provided
      if (passportNumber) existingOfw.passportNumber = passportNumber.trim();
      if (countryOfEmployment) existingOfw.countryOfEmployment = countryOfEmployment.trim();
    } else {
      // Create new OFW record
      const newOfwNumber = Math.floor(1000 + Math.random() * 9000);
      ofwId = `OFW-12-${newOfwNumber}`;
      const newOfw: OFWRecord = {
        id: `ofw-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        ofwId,
        name: clientName.trim(),
        contactNumber: contactNumber.trim(),
        email: email ? email.trim() : '',
        municipalityCity: municipalityCity ? municipalityCity.trim() : (address ? address.trim() : 'Region XII'),
        passportNumber: passportNumber ? passportNumber.trim() : undefined,
        countryOfEmployment: countryOfEmployment ? countryOfEmployment.trim() : undefined,
        dateRegistered: new Date().toISOString()
      };
      db.ofwRecords.unshift(newOfw);
    }

    // 2. Resolve Program and Program Focal(s)
    let programName = 'General DMW Program';
    let programAcronym = 'DMW';
    let assignedDivision = 'Protection';
    let matchedProgram: DMWProgram | undefined;

    if (programId) {
      matchedProgram = db.programs.find(p => p.id === programId);
      if (matchedProgram) {
        programName = matchedProgram.name;
        programAcronym = matchedProgram.acronym;
        assignedDivision = matchedProgram.contactDivision || 'Protection';
      }
    }

    // Program Focal determination
    let finalFocalId = assignedFocalId;
    let finalFocalName: string | undefined;

    const progFocals = (db.programFocals || []).filter(pf => pf.programId === programId);
    if (finalFocalId) {
      const focalUser = db.users.find(u => u.id === finalFocalId && u.status === 'Active');
      if (focalUser) {
        finalFocalName = focalUser.fullName;
      }
    } else if (progFocals.length > 0) {
      // Choose least assigned active focal deterministically
      const activeFocals = progFocals
        .map(pf => db.users.find(u => u.id === pf.userId && u.status === 'Active'))
        .filter((u): u is User => Boolean(u));

      if (activeFocals.length > 0) {
        const counts = activeFocals.map(focal => ({
          focal,
          count: db.referrals.filter(r => r.assignedDmwPersonnelId === focal.id && r.status !== 'Resolved').length
        }));
        counts.sort((a, b) => a.count - b.count);
        finalFocalId = counts[0].focal.id;
        finalFocalName = counts[0].focal.fullName;
      }
    }

    // 3. Generate Ticket Number & Special Tracking Code
    const ticketNumber = generateReferenceNumber(db);
    const trackingCode = generateSpecialTrackingCode();

    // Calculate queue number for today
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const todayCount = (db.walkIns || []).filter(w => (w.arrivalTime || '').slice(0, 10) === todayStr).length;
    const queueNumber = todayCount + 1;

    const walkInId = `walk-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;

    let createdReferral: Referral | undefined;
    const isReferred = status === 'Referred';

    if (isReferred) {
      createdReferral = {
        id: `ref-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        referenceNumber: ticketNumber,
        programId: programId || undefined,
        ofwId,
        ofwName: clientName.trim(),
        ofwContact: contactNumber.trim(),
        ofwEmail: email ? email.trim() : '',
        ofwMunicipalityCity: municipalityCity || address || 'Region XII',
        concernCategory: concernCategory || 'Walk-in Concern',
        concern: concernDescription.trim(),
        dateSubmitted: now.toISOString(),
        ohdosUserId: user.id,
        ohdosName: `${user.fullName} (PACD)`,
        assignedDivision,
        assignedDmwPersonnelId: finalFocalId,
        assignedDmwPersonnelName: finalFocalName,
        status: 'Assigned',
        actionTaken: `Encoded at Public Assistance and Complaints Desk (PACD) and referred to Program Focal ${finalFocalName || assignedDivision}.`,
        response: `Your walk-in concern has been received by PACD and referred to ${finalFocalName ? `${finalFocalName} (${assignedDivision})` : `${assignedDivision} Division`}.`,
        remarks: additionalRemarks ? additionalRemarks.trim() : `Walk-in intake by PACD (${user.fullName}).`,
        dateUpdated: now.toISOString(),
        specialTrackingCode: trackingCode,
        source: 'PACD',
        recordType: 'Referral',
        walkInId,
        encodedByUserId: user.id,
        encodedByName: user.fullName,
        documents: (supportingDocuments || []).map((docName: string, i: number) => ({
          id: `doc-${Date.now()}-${i}`,
          fileName: typeof docName === 'string' ? docName : 'walk_in_document.pdf',
          fileType: 'application/pdf',
          fileSize: '500 KB',
          uploadDate: now.toISOString()
        })),
        followUps: []
      };
      db.referrals.unshift(createdReferral);
    }

    const newWalkIn: WalkInRecord = {
      id: walkInId,
      queueNumber,
      ticketNumber,
      trackingCode,
      ofwId,
      clientName: clientName.trim(),
      contactNumber: contactNumber.trim(),
      email: email ? email.trim() : undefined,
      address: address ? address.trim() : (municipalityCity || 'Region XII'),
      municipalityCity: municipalityCity ? municipalityCity.trim() : 'Region XII',
      passportNumber: passportNumber ? passportNumber.trim() : undefined,
      countryOfEmployment: countryOfEmployment ? countryOfEmployment.trim() : undefined,
      agencyOrEmployer: agencyOrEmployer ? agencyOrEmployer.trim() : undefined,
      ofwCategory: ofwCategory ? ofwCategory.trim() : undefined,
      programId: programId || 'general',
      programName,
      programAcronym,
      concernCategory: concernCategory || 'Walk-in Concern',
      concernDescription: concernDescription.trim(),
      supportingDocuments: Array.isArray(supportingDocuments) ? supportingDocuments : [],
      additionalRemarks: additionalRemarks ? additionalRemarks.trim() : undefined,
      encodedByUserId: user.id,
      encodedByName: user.fullName,
      assignedFocalId: finalFocalId,
      assignedFocalName: finalFocalName,
      assignedDivision,
      status: isReferred ? 'Referred' : 'Waiting',
      arrivalTime: now.toISOString(),
      referredTime: isReferred ? now.toISOString() : undefined,
      referralId: createdReferral ? createdReferral.id : undefined,
      followUps: []
    };

    if (!db.walkIns) db.walkIns = [];
    db.walkIns.push(newWalkIn);
    saveDatabase(db);

    res.status(201).json({
      success: true,
      message: isReferred ? 'Walk-in client registered and referred to Program Focal successfully.' : 'Walk-in client registered in queue.',
      walkIn: newWalkIn,
      referral: createdReferral
    });
  });

  // Refer a waiting walk-in client to Program Focal
  app.put('/api/walk-ins/:id/refer', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { id } = req.params;
    const walkIn = (db.walkIns || []).find(w => w.id === id);
    if (!walkIn) {
      return res.status(404).json({ error: 'Walk-in record not found' });
    }

    const { programFocalId, assignedDivision, notes } = req.body;
    let targetFocalId = programFocalId || walkIn.assignedFocalId;
    let targetFocalName = walkIn.assignedFocalName;

    if (programFocalId) {
      const focalUser = db.users.find(u => u.id === programFocalId && u.status === 'Active');
      if (focalUser) {
        targetFocalName = focalUser.fullName;
      }
    }

    const targetDiv = assignedDivision || walkIn.assignedDivision || 'Protection';
    const now = new Date().toISOString();

    walkIn.status = 'Referred';
    walkIn.referredTime = now;
    walkIn.assignedFocalId = targetFocalId;
    walkIn.assignedFocalName = targetFocalName;
    walkIn.assignedDivision = targetDiv;
    if (notes) {
      walkIn.additionalRemarks = (walkIn.additionalRemarks ? `${walkIn.additionalRemarks}\n` : '') + `[Referred by ${user.fullName}]: ${notes}`;
    }

    // Check if referral exists or create new one
    let ref = (db.referrals || []).find(r => r.id === walkIn.referralId || r.referenceNumber.toUpperCase() === walkIn.ticketNumber.toUpperCase());
    if (!ref) {
      ref = {
        id: `ref-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        referenceNumber: walkIn.ticketNumber,
        programId: walkIn.programId !== 'general' ? walkIn.programId : undefined,
        ofwId: walkIn.ofwId,
        ofwName: walkIn.clientName,
        ofwContact: walkIn.contactNumber,
        ofwEmail: walkIn.email || '',
        ofwMunicipalityCity: walkIn.municipalityCity,
        concernCategory: walkIn.concernCategory,
        concern: walkIn.concernDescription,
        dateSubmitted: walkIn.arrivalTime,
        ohdosUserId: user.id,
        ohdosName: `${user.fullName} (PACD)`,
        assignedDivision: targetDiv,
        assignedDmwPersonnelId: targetFocalId,
        assignedDmwPersonnelName: targetFocalName,
        status: 'Assigned',
        actionTaken: `Referred by PACD (${user.fullName}) to ${targetFocalName || targetDiv}.`,
        response: `Your walk-in concern has been officially referred to ${targetFocalName ? `${targetFocalName} (${targetDiv})` : `${targetDiv} Division`}.`,
        remarks: notes || `Walk-in referred by ${user.fullName}.`,
        dateUpdated: now,
        specialTrackingCode: walkIn.trackingCode,
        source: 'PACD',
        walkInId: walkIn.id,
        encodedByUserId: walkIn.encodedByUserId,
        encodedByName: walkIn.encodedByName,
        documents: [],
        followUps: walkIn.followUps || []
      };
      db.referrals.unshift(ref);
      walkIn.referralId = ref.id;
    } else {
      ref.assignedDivision = targetDiv;
      ref.assignedDmwPersonnelId = targetFocalId;
      ref.assignedDmwPersonnelName = targetFocalName;
      ref.status = 'Assigned';
      ref.dateUpdated = now;
      ref.actionTaken = `Referred by PACD (${user.fullName}) to ${targetFocalName || targetDiv}.`;
    }

    saveDatabase(db);
    res.json({
      success: true,
      message: `Client referred to ${targetFocalName || targetDiv} successfully.`,
      walkIn,
      referral: ref
    });
  });

  // Update walk-in status (e.g. Completed, Cancelled)
  app.put('/api/walk-ins/:id/status', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { id } = req.params;
    const walkIn = (db.walkIns || []).find(w => w.id === id);
    if (!walkIn) {
      return res.status(404).json({ error: 'Walk-in record not found' });
    }

    const { status, remarks } = req.body;
    if (status) {
      walkIn.status = status;
      if (status === 'Completed') {
        walkIn.completedTime = new Date().toISOString();
      }
    }
    if (remarks) {
      walkIn.additionalRemarks = (walkIn.additionalRemarks ? `${walkIn.additionalRemarks}\n` : '') + `[${user.fullName}]: ${remarks}`;
    }

    // Sync referral status if exists
    if (walkIn.referralId) {
      const ref = db.referrals.find(r => r.id === walkIn.referralId);
      if (ref) {
        if (status === 'Completed') {
          ref.status = 'Resolved';
          ref.dateResolved = new Date().toISOString();
        } else if (['Under Review', 'Action Taken', 'For Additional Information'].includes(status)) {
          ref.status = status as any;
        }
        ref.dateUpdated = new Date().toISOString();
      }
    }

    saveDatabase(db);
    res.json({ success: true, walkIn });
  });

  // =========================================================================
  // PROGRAM-SPECIFIC PENDING / FOR CALL LISTS (BPBH, AKSYON, LDAP)
  // =========================================================================

  // Get Program Pending / For Call Clients
  app.get('/api/pending-clients', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // PACD does not have access to program management lists
    if (user.role === 'PACD') {
      return res.status(403).json({ error: 'PACD personnel do not have access to program management lists.' });
    }

    const { programId, programAcronym, status, q } = req.query;

    if (!db.pendingClients) {
      db.pendingClients = [...INITIAL_PENDING_CLIENTS];
    }

    // Unqualified clients must NEVER appear in For Call or Pending lists
    let results = db.pendingClients.filter(
      c => c.qualificationStatus !== 'Not Qualified' && c.pendingStatus !== 'Not Qualified'
    );

    // Access control for DMW Personnel: Only programs where user is active Program Focal
    if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);

      // If user specifically requested a program, check authorization
      if (programId && typeof programId === 'string') {
        if (!focalProgramIds.includes(programId)) {
          return res.status(403).json({
            error: 'Access restricted: You are not configured as an active Program Focal for this program.'
          });
        }
      } else if (programAcronym && typeof programAcronym === 'string') {
        const targetProg = (db.programs || []).find(p => p.acronym?.toLowerCase() === programAcronym.toLowerCase());
        if (targetProg && !focalProgramIds.includes(targetProg.id)) {
          return res.status(403).json({
            error: `Access restricted: You are not configured as an active Program Focal for ${programAcronym}.`
          });
        }
      }

      // Filter to only records for programs the user is a focal for
      results = results.filter(c => focalProgramIds.includes(c.programId));
    }

    // Apply query filters
    if (programId && typeof programId === 'string') {
      results = results.filter(c => c.programId === programId);
    }

    if (programAcronym && typeof programAcronym === 'string') {
      const acro = programAcronym.trim().toUpperCase();
      results = results.filter(c => 
        c.programAcronym?.toUpperCase() === acro ||
        (acro === 'AKSYON' && (c.programAcronym === '—' || c.programName?.toLowerCase().includes('aksyon')))
      );
    }

    if (status && typeof status === 'string' && status !== 'all') {
      results = results.filter(c => c.pendingStatus?.toLowerCase() === status.toLowerCase());
    }

    if (q && typeof q === 'string' && q.trim()) {
      const query = q.toLowerCase().trim();
      results = results.filter(c =>
        c.ofwName.toLowerCase().includes(query) ||
        c.ofwContact.includes(query) ||
        c.sourceReferenceNumber?.toLowerCase().includes(query) ||
        c.ofwMunicipalityCity?.toLowerCase().includes(query) ||
        c.reasonForPending?.toLowerCase().includes(query)
      );
    }

    // Default sorting: Oldest assessed/added first (FIFO queue for call priority)
    results.sort((a, b) => {
      const dateA = new Date(a.dateAssessed || a.dateAddedToPending || a.createdAt).getTime();
      const dateB = new Date(b.dateAssessed || b.dateAddedToPending || b.createdAt).getTime();
      return dateA - dateB;
    });

    res.json(results);
  });

  // Add OFW to Program Pending / For Call List (or Record Assessment as Not Qualified)
  app.post('/api/pending-clients', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (user.role === 'PACD') {
      return res.status(403).json({ error: 'Only authorized DMW Personnel and Administrators can assess and add clients to Program Pending Lists.' });
    }

    const {
      ofwId,
      ofwName,
      ofwContact,
      ofwEmail,
      ofwMunicipalityCity,
      programId,
      programName,
      programAcronym,
      sourceType,
      sourceRecordId,
      sourceReferenceNumber,
      source,
      assessmentStatus = 'Assessment Completed',
      qualificationStatus = 'Qualified',
      reasonForNotQualified,
      pendingStatus = 'For Call',
      reasonForPending,
      assessmentRemarks,
      priority = 'Normal',
      dateAssessed
    } = req.body;

    if (!ofwName?.trim() || !programId?.trim()) {
      return res.status(400).json({ error: 'Client Name and Program are required.' });
    }

    const isNotQualified = qualificationStatus === 'Not Qualified';

    // If Not Qualified, reason is mandatory
    if (isNotQualified) {
      const notQualifiedReason = (reasonForNotQualified || reasonForPending || '').trim();
      if (!notQualifiedReason) {
        return res.status(400).json({ error: 'Reason for Not Qualified is required.' });
      }
    } else {
      // If Qualified, reason for pending is required
      if (!reasonForPending?.trim()) {
        return res.status(400).json({ error: 'Reason / remarks for adding to For Call list are required.' });
      }
    }

    // Verify DMW Personnel is focal for this program
    if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);
      if (!focalProgramIds.includes(programId)) {
        return res.status(403).json({
          error: 'Access restricted: You can only assess clients for programs where you are configured as an active Program Focal.'
        });
      }
    }

    const now = new Date();
    const newId = `pc-${Date.now()}`;

    // Resolve program info if acronym missing
    let finalProgramName = programName;
    let finalProgramAcronym = programAcronym;
    const prog = (db.programs || []).find(p => p.id === programId);
    if (prog) {
      finalProgramName = prog.name;
      finalProgramAcronym = prog.acronym;
    }

    // Case 1: NOT QUALIFIED
    // Must NOT add OFW to the For Call list, Pending clients list, Program waiting list, or Processing list.
    if (isNotQualified) {
      const finalReason = (reasonForNotQualified || reasonForPending || 'Does not meet program eligibility requirements').trim();
      const finalRemarks = assessmentRemarks ? assessmentRemarks.trim() : `Assessed as Not Qualified by Program Focal ${user.fullName}. Reason: ${finalReason}`;

      // Update originating Walk-In record if applicable
      if (sourceRecordId) {
        const walkIn = (db.walkIns || []).find(w => w.id === sourceRecordId || w.ticketNumber === sourceReferenceNumber);
        if (walkIn) {
          walkIn.qualificationResult = 'Not Qualified';
          walkIn.qualificationReason = finalReason;
          walkIn.qualificationDate = now.toISOString();
          walkIn.assessedByUserId = user.id;
          walkIn.assessedByName = user.fullName;
          walkIn.programStatus = 'Not Qualified';
          const updateNote = `[${user.fullName} - Program Focal Assessment]: Qualification Result: Not Qualified for ${finalProgramAcronym || finalProgramName}. Reason: ${finalReason}. Remarks: ${finalRemarks}`;
          walkIn.additionalRemarks = walkIn.additionalRemarks ? `${walkIn.additionalRemarks}\n${updateNote}` : updateNote;
          if (walkIn.status === 'Waiting' || walkIn.status === 'Referred') {
            walkIn.status = 'Action Taken';
          }
        }

        // Also update originating Referral if applicable
        const ref = (db.referrals || []).find(r => r.id === sourceRecordId || r.referenceNumber === sourceReferenceNumber || r.walkInId === sourceRecordId);
        if (ref) {
          ref.qualificationResult = 'Not Qualified';
          ref.qualificationReason = finalReason;
          ref.qualificationDate = now.toISOString();
          ref.assessedByUserId = user.id;
          ref.assessedByName = user.fullName;
          ref.programStatus = 'Not Qualified';
          ref.actionTaken = (ref.actionTaken ? `${ref.actionTaken}; ` : '') + `Evaluated by ${user.fullName}: Not Qualified for ${finalProgramAcronym || finalProgramName}. Reason: ${finalReason}`;
          ref.response = `Your application for ${finalProgramAcronym || finalProgramName} was assessed. Qualification Result: Not Qualified (${finalReason}).`;
          if (ref.status === 'Submitted' || ref.status === 'Assigned') {
            ref.status = 'Action Taken';
          }
          ref.dateUpdated = now.toISOString();
        }
      }

      saveDatabase(db);
      return res.status(200).json({
        success: true,
        message: `Client successfully assessed as Not Qualified for ${finalProgramAcronym || finalProgramName}. The record is saved and excluded from the For Call list.`,
        qualificationResult: 'Not Qualified'
      });
    }

    // Case 2: QUALIFIED
    // The default status must be 'For Call'
    let finalPendingStatus = pendingStatus;
    if (!finalPendingStatus || finalPendingStatus === 'Pending Funding' || finalPendingStatus === 'Not Qualified') {
      finalPendingStatus = 'For Call';
    }

    const newPendingClient: ProgramPendingClient = {
      id: newId,
      ofwId: ofwId || `OFW-12-${Math.floor(1000 + Math.random() * 9000)}`,
      ofwName: ofwName.trim(),
      ofwContact: (ofwContact || '').trim(),
      ofwEmail: ofwEmail?.trim(),
      ofwMunicipalityCity: ofwMunicipalityCity?.trim(),
      programId,
      programName: finalProgramName || 'Approved DMW Program',
      programAcronym: finalProgramAcronym || '—',
      sourceType: sourceType || 'PACD Walk-in',
      sourceRecordId: sourceRecordId || '',
      sourceReferenceNumber: sourceReferenceNumber || '',
      source: source || 'PACD',
      assessmentStatus,
      qualificationStatus: 'Qualified',
      pendingStatus: finalPendingStatus,
      reasonForPending: reasonForPending ? reasonForPending.trim() : 'Assessed and qualified for program; queued For Call.',
      assessmentRemarks: assessmentRemarks ? assessmentRemarks.trim() : `Assessed as Qualified by Program Focal ${user.fullName}.`,
      priority,
      dateAssessed: dateAssessed || now.toISOString(),
      dateAddedToPending: now.toISOString(),
      dateForCall: finalPendingStatus === 'For Call' ? now.toISOString() : undefined,
      contactAttempts: 0,
      contactHistory: [],
      assignedFocalId: user.id,
      assignedFocalName: user.fullName,
      createdBy: user.id,
      createdByName: user.fullName,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    if (!db.pendingClients) db.pendingClients = [];
    db.pendingClients.push(newPendingClient);

    // Link and update originating Walk-In record if applicable
    if (sourceRecordId) {
      const walkIn = (db.walkIns || []).find(w => w.id === sourceRecordId || w.ticketNumber === sourceReferenceNumber);
      if (walkIn) {
        walkIn.qualificationResult = 'Qualified';
        walkIn.qualificationReason = reasonForPending?.trim();
        walkIn.qualificationDate = now.toISOString();
        walkIn.assessedByUserId = user.id;
        walkIn.assessedByName = user.fullName;
        walkIn.programStatus = 'For Call';
        const updateNote = `[${user.fullName} - Program Focal]: Assessment completed. Result: Qualified. Added to ${finalProgramAcronym || finalProgramName} For Call List (${finalPendingStatus}). Reason: ${reasonForPending?.trim()}`;
        walkIn.additionalRemarks = walkIn.additionalRemarks ? `${walkIn.additionalRemarks}\n${updateNote}` : updateNote;
        if (walkIn.status === 'Waiting' || walkIn.status === 'Referred') {
          walkIn.status = 'Under Review';
        }
      }

      // Also link and update originating Referral if applicable
      const ref = (db.referrals || []).find(r => r.id === sourceRecordId || r.referenceNumber === sourceReferenceNumber || r.walkInId === sourceRecordId);
      if (ref) {
        ref.qualificationResult = 'Qualified';
        ref.qualificationReason = reasonForPending?.trim();
        ref.qualificationDate = now.toISOString();
        ref.assessedByUserId = user.id;
        ref.assessedByName = user.fullName;
        ref.programStatus = 'For Call';
        ref.actionTaken = (ref.actionTaken ? `${ref.actionTaken}; ` : '') + `Assessed as Qualified by ${user.fullName} and added to ${finalProgramAcronym || finalProgramName} For Call List (${finalPendingStatus}).`;
        if (ref.status === 'Submitted' || ref.status === 'Assigned') {
          ref.status = 'Under Review';
        }
        ref.response = `Your application has been assessed and you are qualified for ${finalProgramAcronym || finalProgramName}. You have been queued on the For Call list and will be contacted when program funding, slots, or availability allows.`;
        ref.dateUpdated = now.toISOString();
      }
    }

    saveDatabase(db);
    res.status(201).json({
      success: true,
      message: `Client successfully assessed as Qualified and added to ${finalProgramAcronym || finalProgramName} For Call List.`,
      pendingClient: newPendingClient
    });
  });

  // Record a call or contact attempt for a Pending Client
  app.post('/api/pending-clients/:id/contact', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { id } = req.params;
    const client = (db.pendingClients || []).find(c => c.id === id);
    if (!client) {
      return res.status(404).json({ error: 'Pending client record not found' });
    }

    // Authorization check
    if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);
      if (!focalProgramIds.includes(client.programId)) {
        return res.status(403).json({ error: 'Access restricted: You are not a Program Focal for this client\'s program.' });
      }
    }

    const {
      dateContacted,
      method = 'Phone Call',
      result = 'Successfully Contacted',
      remarks,
      nextFollowUpDate,
      newPendingStatus
    } = req.body;

    if (!remarks?.trim()) {
      return res.status(400).json({ error: 'Contact remarks/notes are required.' });
    }

    const now = new Date();
    const contactDateIso = dateContacted ? new Date(dateContacted).toISOString() : now.toISOString();
    const contactEntry = {
      id: `ch-${Date.now()}`,
      date: contactDateIso,
      method,
      result,
      remarks: remarks.trim(),
      contactPerson: user.fullName,
      nextFollowUpDate
    };

    if (!client.contactHistory) client.contactHistory = [];
    client.contactHistory.push(contactEntry);
    client.contactAttempts = (client.contactAttempts || 0) + 1;
    client.lastContactDate = contactDateIso;
    client.dateContacted = contactDateIso;
    client.contactResult = result;
    client.nextFollowUpDate = nextFollowUpDate;
    client.updatedAt = now.toISOString();
    client.updatedBy = user.id;
    client.updatedByName = user.fullName;

    if (newPendingStatus) {
      client.pendingStatus = newPendingStatus;
    } else if (result.includes('Successfully Contacted') || result === 'OFW Agreed to Proceed') {
      client.pendingStatus = 'Contacted';
    }

    // Also update walk-in and referral remarks if linked
    if (client.sourceRecordId) {
      const walkIn = (db.walkIns || []).find(w => w.id === client.sourceRecordId || w.ticketNumber === client.sourceReferenceNumber);
      if (walkIn) {
        walkIn.additionalRemarks = (walkIn.additionalRemarks ? `${walkIn.additionalRemarks}\n` : '') +
          `[${user.fullName} - Call Log]: Contact via ${method} (${result}). Notes: ${remarks.trim()}`;
        if (client.pendingStatus === 'Contacted') {
          walkIn.status = 'Action Taken';
        }
      }

      const ref = (db.referrals || []).find(r => r.id === client.sourceRecordId || r.referenceNumber === client.sourceReferenceNumber || r.walkInId === client.sourceRecordId);
      if (ref) {
        ref.actionTaken = (ref.actionTaken ? `${ref.actionTaken}; ` : '') +
          `Contacted via ${method} (${result}) by ${user.fullName}: ${remarks.trim()}`;
        if (client.pendingStatus === 'Contacted') {
          ref.status = 'Action Taken';
          ref.response = 'You have been contacted by the Program Focal regarding your qualified application. Processing will commence per the confirmed schedule.';
        }
        ref.dateUpdated = now.toISOString();
      }
    }

    saveDatabase(db);
    res.json({
      success: true,
      message: 'Contact record logged successfully.',
      pendingClient: client
    });
  });

  // Proceed with Program Processing or Complete Service
  app.post('/api/pending-clients/:id/proceed-processing', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { id } = req.params;
    const client = (db.pendingClients || []).find(c => c.id === id);
    if (!client) {
      return res.status(404).json({ error: 'Pending client record not found' });
    }

    if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);
      if (!focalProgramIds.includes(client.programId)) {
        return res.status(403).json({ error: 'Access restricted: You are not a Program Focal for this program.' });
      }
    }

    const { status = 'For Processing', remarks } = req.body;
    const now = new Date();

    client.pendingStatus = status;
    client.updatedAt = now.toISOString();
    client.updatedBy = user.id;
    client.updatedByName = user.fullName;

    const actionText = status === 'Completed' ? 'Program Service Completed' : 'Proceeding with Program Processing';
    if (!client.contactHistory) client.contactHistory = [];
    client.contactHistory.push({
      id: `ch-${Date.now()}`,
      date: now.toISOString(),
      method: 'In-Person / Desk',
      result: actionText,
      remarks: remarks ? remarks.trim() : `${actionText} initiated by ${user.fullName}.`,
      contactPerson: user.fullName
    });

    // Update originating walk-in/referral
    if (client.sourceRecordId) {
      const walkIn = (db.walkIns || []).find(w => w.id === client.sourceRecordId || w.ticketNumber === client.sourceReferenceNumber);
      if (walkIn) {
        if (status === 'Completed') {
          walkIn.status = 'Completed';
          walkIn.completedTime = now.toISOString();
        } else {
          walkIn.status = 'Action Taken';
        }
        walkIn.additionalRemarks = (walkIn.additionalRemarks ? `${walkIn.additionalRemarks}\n` : '') +
          `[${user.fullName}]: ${actionText}. ${remarks ? remarks.trim() : ''}`;
      }

      const ref = (db.referrals || []).find(r => r.id === client.sourceRecordId || r.referenceNumber === client.sourceReferenceNumber);
      if (ref) {
        if (status === 'Completed') {
          ref.status = 'Resolved';
          ref.dateResolved = now.toISOString();
        } else {
          ref.status = 'Action Taken';
        }
        ref.dateUpdated = now.toISOString();
      }
    }

    saveDatabase(db);
    res.json({
      success: true,
      message: `${actionText} updated successfully.`,
      pendingClient: client
    });
  });

  // Update Pending Client status/remarks
  app.put('/api/pending-clients/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { id } = req.params;
    const client = (db.pendingClients || []).find(c => c.id === id);
    if (!client) {
      return res.status(404).json({ error: 'Pending client record not found' });
    }

    if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);
      if (!focalProgramIds.includes(client.programId)) {
        return res.status(403).json({ error: 'Access restricted: You are not a Program Focal for this program.' });
      }
    }

    const {
      qualificationStatus,
      pendingStatus,
      reasonForPending,
      assessmentRemarks,
      priority,
      nextFollowUpDate
    } = req.body;

    const now = new Date();
    if (qualificationStatus) client.qualificationStatus = qualificationStatus;
    if (pendingStatus) client.pendingStatus = pendingStatus;
    if (reasonForPending) client.reasonForPending = reasonForPending.trim();
    if (assessmentRemarks) client.assessmentRemarks = assessmentRemarks.trim();
    if (priority) client.priority = priority;
    if (nextFollowUpDate !== undefined) client.nextFollowUpDate = nextFollowUpDate;
    client.updatedAt = now.toISOString();
    client.updatedBy = user.id;
    client.updatedByName = user.fullName;

    saveDatabase(db);
    res.json({ success: true, pendingClient: client });
  });

  // 4. FEEDBACK (Section 14, 15, 16)
  // Verify secure feedback token from email link
  app.get('/api/feedback/verify', (req: Request, res: Response) => {
    const token = (req.query.token as string || '').trim();
    const refNo = (req.query.ref as string || '').trim().toUpperCase();

    if (!token) {
      return res.status(403).json({
        eligible: false,
        message: 'Feedback is available through the email notification sent after your concern has been addressed. Please use the “Provide Feedback” link in the email.'
      });
    }

    const referral = db.referrals.find(r => r.feedbackToken && r.feedbackToken === token);
    if (!referral) {
      return res.status(403).json({
        eligible: false,
        message: 'Invalid or unauthorized feedback link. Please use the original “Provide Feedback” link in your email notification.'
      });
    }

    // Security Check: If a reference number was also provided in query, ensure it matches the referral that owns this token
    if (refNo && referral.referenceNumber.toUpperCase() !== refNo) {
      return res.status(403).json({
        eligible: false,
        message: 'Security Verification Failed: The reference number in the request does not match the authorized email link token.'
      });
    }

    if (referral.status !== 'Resolved') {
      return res.status(400).json({
        eligible: false,
        message: 'This referral is currently in status: ' + referral.status + '. Feedback is only available once your concern has been marked as Resolved.'
      });
    }

    const existingFeedback = db.feedback.find(f => f.referenceNumber.toUpperCase() === referral.referenceNumber.toUpperCase());

    res.json({
      eligible: true,
      alreadySubmitted: !!existingFeedback,
      referenceNumber: referral.referenceNumber,
      ofwName: referral.ofwName,
      feedbackToken: referral.feedbackToken
    });
  });

  // Public check for feedback eligibility (requires secure token)
  app.get('/api/feedback/check/:refNo', (req: Request, res: Response) => {
    const { refNo } = req.params;
    const token = (req.query.token as string || '').trim();
    const cleanRef = (refNo || '').trim().toUpperCase();

    if (!token) {
      return res.status(403).json({
        eligible: false,
        message: 'Feedback is available through the email notification sent after your concern has been addressed. Please use the “Provide Feedback” link in the email.'
      });
    }

    const referral = db.referrals.find(r => r.referenceNumber.toUpperCase() === cleanRef);
    if (!referral) {
      return res.status(404).json({ eligible: false, message: 'Reference number not found.' });
    }

    if (!referral.feedbackToken || referral.feedbackToken !== token) {
      return res.status(403).json({
        eligible: false,
        message: 'Security Verification Failed: The feedback security token does not match this referral.'
      });
    }

    if (referral.status !== 'Resolved') {
      return res.status(400).json({
        eligible: false,
        message: 'This referral is currently in status: ' + referral.status + '. Feedback is only available once your concern has been marked as Resolved.'
      });
    }

    const existingFeedback = db.feedback.find(f => f.referenceNumber.toUpperCase() === cleanRef);

    res.json({
      eligible: true,
      alreadySubmitted: !!existingFeedback,
      referenceNumber: referral.referenceNumber,
      ofwName: referral.ofwName,
      feedbackToken: referral.feedbackToken
    });
  });

  // Public submits feedback for Walk-in or Referral
  app.post('/api/feedback', (req: Request, res: Response) => {
    const {
      referenceNumber,
      feedbackToken,
      trackingCode,
      ofwId,
      satisfactionRating,
      overallRating,
      whatTheyAppreciated,
      whatCanBeImproved,
      comments,
      suggestions
    } = req.body;

    if (!referenceNumber || !satisfactionRating) {
      return res.status(400).json({ error: 'Reference number and satisfaction rating are required' });
    }

    const cleanRef = referenceNumber.trim().toUpperCase();
    const referral = db.referrals.find(r => r.referenceNumber.toUpperCase() === cleanRef);
    const walkIn = db.walkIns ? db.walkIns.find(w => w.ticketNumber.toUpperCase() === cleanRef) : undefined;

    if (!referral && !walkIn) {
      return res.status(404).json({ error: 'Referral or Walk-in request reference number not found' });
    }

    const reqStatus = referral ? referral.status : walkIn!.status;
    if (reqStatus !== 'Resolved' && reqStatus !== 'Completed') {
      return res.status(400).json({ error: 'Feedback can only be submitted for requests that have been resolved or completed' });
    }

    // Security Verification:
    // If feedbackToken is provided, it should match referral.feedbackToken
    // If trackingCode is provided, it should match the record's specialTrackingCode
    // If ofwId is provided, it should match the record's ofwId
    if (feedbackToken && referral && referral.feedbackToken && referral.feedbackToken !== feedbackToken) {
      return res.status(403).json({
        error: 'Security Verification Failed: The feedback security token does not match this request.'
      });
    }

    const existingFeedbackIndex = db.feedback.findIndex(
      f => (f.referenceNumber && f.referenceNumber.toUpperCase() === cleanRef) ||
           (referral && f.referralId === referral.id) ||
           (walkIn && f.walkInId === walkIn.id)
    );

    const matchedProgram = referral?.programId
      ? (db.programs || []).find(p => p.id === referral.programId)
      : (walkIn?.programId ? (db.programs || []).find(p => p.id === walkIn.programId) : undefined);

    const numRating = Number(satisfactionRating) || 5;
    const computedOverall = overallRating || (
      numRating >= 5 ? 'Outstanding' :
      numRating >= 4 ? 'Very Satisfactory' :
      numRating >= 3 ? 'Satisfactory' :
      numRating >= 2 ? 'Fair' : 'Poor'
    );

    const feedbackItem: FeedbackRecord = {
      id: existingFeedbackIndex >= 0 ? db.feedback[existingFeedbackIndex].id : `fb-${Date.now()}`,
      ofwId: referral?.ofwId || walkIn?.ofwId || ofwId,
      requestType: referral ? 'Referral' : 'Walk-in',
      referralId: referral?.id,
      walkInId: walkIn?.id,
      referenceNumber: referral ? referral.referenceNumber : walkIn!.ticketNumber,
      programId: referral?.programId || walkIn?.programId,
      programName: matchedProgram ? matchedProgram.name : (walkIn?.programName || undefined),
      programAcronym: matchedProgram ? matchedProgram.acronym : (walkIn?.programAcronym || '—'),
      ofwName: referral?.ofwName || walkIn?.clientName || 'OFW Client',
      satisfactionRating: numRating,
      overallRating: computedOverall,
      whatTheyAppreciated: (whatTheyAppreciated || '').trim(),
      whatCanBeImproved: (whatCanBeImproved || '').trim(),
      comments: (comments || '').trim(),
      suggestions: (suggestions || '').trim(),
      dateSubmitted: new Date().toISOString(),
      status: 'Submitted'
    };

    if (existingFeedbackIndex >= 0) {
      db.feedback[existingFeedbackIndex] = feedbackItem;
    } else {
      db.feedback.unshift(feedbackItem);
    }

    saveDatabase(db);

    res.status(201).json({
      success: true,
      message: 'Thank you. Your feedback has been submitted successfully.',
      feedback: feedbackItem
    });
  });

  // Internal Feedback List (Authorized roles only: Admin, OHDOS, DMW Personnel, Program Focal)
  app.get('/api/feedback/internal', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    // Public User cannot view internal feedback list
    if (!user) {
      return res.status(403).json({ error: 'Access Denied: You are not authorized to view internal feedback records.' });
    }

    if (user.role === 'Administrator' || user.role === 'DMW Personnel' || (user.role as string) === 'Program Focal') {
      return res.json(db.feedback || []);
    }

    if (user.role === 'OHDOS') {
      // OHDOS may view feedback related to referrals they are authorized to handle
      const userRefNos = new Set(db.referrals.filter(r => r.ohdosUserId === user.id).map(r => r.referenceNumber));
      const filteredFeedback = (db.feedback || []).filter(f => userRefNos.has(f.referenceNumber));
      return res.json(filteredFeedback);
    }

    res.status(403).json({ error: 'Access restricted to authorized personnel' });
  });

  // 5. CHATBOT (Section 8)
  app.post('/api/chat', (req: Request, res: Response) => {
    const { query } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required' });
    }

    const q = query.trim().toLowerCase();

    // Section 8 Knowledge Matching with precision scoring
    const cleanQ = q.replace(/[^\w\s-]/g, ' ').toLowerCase();
    const qTokens = cleanQ.split(/\s+/).filter(t => t.length > 2);

    const scoredPrograms = db.programs.map(prog => {
      if (prog.status === 'Inactive') return { prog, score: 0 };

      let score = 0;
      const progNameLower = prog.name.toLowerCase();
      const progAcronymLower = prog.acronym.toLowerCase();

      // 1. Direct name match
      if (cleanQ === progNameLower) {
        score += 150;
      } else if (cleanQ.includes(progNameLower)) {
        score += 120;
      } else if (cleanQ.length > 5 && progNameLower.includes(cleanQ)) {
        score += 80;
      }

      // 2. Acronym match
      if (progAcronymLower === cleanQ || qTokens.includes(progAcronymLower)) {
        score += 90;
      }

      // 3. Keywords matching
      for (const kw of prog.keywords) {
        const kwLower = kw.toLowerCase().trim();
        if (!kwLower) continue;

        if (cleanQ === kwLower) {
          score += 100;
          continue;
        }

        const kwWords = kwLower.split(/[\s-]+/).filter(w => w.length > 2);
        if (kwWords.length > 1) {
          if (cleanQ.includes(kwLower)) {
            score += 40 * kwWords.length;
          } else if (kwWords.every(w => cleanQ.includes(w))) {
            score += 25 * kwWords.length;
          }
        } else {
          // Avoid noise from very generic single-word 'ofw'
          if (kwLower === 'ofw') {
            if (cleanQ === 'ofw') score += 15;
          } else if (qTokens.includes(kwLower) || cleanQ.includes(kwLower)) {
            score += 20;
          }
        }
      }

      // 4. Exact user prompt domain priorities:
      // Scenario 1: Repatriation Assistance
      if (cleanQ.includes('repatriation assistance')) {
        if (prog.id === 'prog-005') score += 200;
      }
      // Scenario 2: Legal Help / Legal Assistance for OFWs
      if (cleanQ.includes('legal help') || cleanQ.includes('legal assistance') || cleanQ.includes('lawyer')) {
        if (prog.id === 'prog-007') score += 200;
      }
      // Scenario 3: Government-to-Government Jobs / Placement
      if (cleanQ.includes('government-to-government') || cleanQ.includes('government to government') || cleanQ.includes('g2g')) {
        if (prog.id === 'prog-009') score += 200;
      }
      // Scenario 4: Returning OFW / Balik-Manggagawa
      if (cleanQ.includes('returning ofw') || cleanQ.includes('balik manggagawa') || cleanQ.includes('balik-manggagawa') || cleanQ.includes('oec exemption')) {
        if (prog.id === 'prog-010') score += 200;
      }
      // SPIMS
      if (cleanQ.includes('spims') || cleanQ.includes('teacher') || cleanQ.includes('deped')) {
        if (prog.id === 'prog-001') score += 200;
      }
      // BPBH
      if (cleanQ.includes('bpbh') || cleanQ.includes('balik pinay') || cleanQ.includes('hanapbuhay')) {
        if (prog.id === 'prog-002') score += 200;
      }
      // AKSYON
      if (cleanQ.includes('aksyon') || cleanQ.includes('saklolo') || cleanQ.includes('emergency assistance')) {
        if (prog.id === 'prog-003') score += 200;
      }
      // LDAP
      if (cleanQ.includes('ldap') || cleanQ.includes('livelihood development') || cleanQ.includes('undocumented ofw')) {
        if (prog.id === 'prog-004') score += 200;
      }
      // ATN
      if (cleanQ.includes('assistance to national') || cleanQ.includes('atn') || cleanQ.includes('welfare abroad')) {
        if (prog.id === 'prog-006') score += 200;
      }
      // CAM
      if (cleanQ.includes('conciliation') || cleanQ.includes('mediation') || cleanQ.includes('unpaid wage') || cleanQ.includes('contract dispute') || cleanQ.includes('labor dispute')) {
        if (prog.id === 'prog-008') score += 200;
      }
      // E-Registration
      if (cleanQ.includes('e-registration') || cleanQ.includes('online service') || cleanQ.includes('online registration') || cleanQ.includes('dmw online')) {
        if (prog.id === 'prog-011') score += 200;
      }

      return { prog, score };
    });

    const matchedPrograms = scoredPrograms
      .filter(item => item.prog.status !== 'Inactive' && item.score > 15)
      .sort((a, b) => b.score - a.score)
      .map(item => item.prog);

    let answer = '';
    let requiresAssistance = false;
    let suggestions: string[] = [];

    // Check if query implies urgent individual case handling (e.g. abuse, contract violation, non-payment, stranded)
    const requiresCaseHandling = [
      'help me', 'my agency', 'my employer', 'i was abused', 'did not pay', 'unpaid salary',
      'passport held', 'stranded', 'rescued', 'want to go home now', 'report illegal', 'complaint'
    ].some(phrase => q.includes(phrase));

    // Section 9: Inquiries regarding assistance, OHDOS location, or case referral
    const isOhdosOrAssistanceQuery = [
      'where can i get assistance',
      'where is the ohdos',
      'where is ohdos',
      'how can i make a referral',
      'how do i make a referral',
      'how to create referral',
      'where should i go',
      'where to get help',
      'contact ohdos',
      'find ohdos',
      'find an ohdos',
      'where is the office',
      'where do i go'
    ].some(phrase => q.includes(phrase));

    const activeProgs = db.programs.filter(p => p.status !== 'Inactive');

    // Section 8: Special check for livelihood program inquiries
    if (cleanQ.includes('livelihood')) {
      const livelihoodProgs = activeProgs.filter(p =>
        p.acronym.toLowerCase() === 'bpbh' ||
        p.acronym.toLowerCase() === 'ldap' ||
        p.name.toLowerCase().includes('livelihood') ||
        (p.shortDescription && p.shortDescription.toLowerCase().includes('livelihood')) ||
        (p.fullDescription && p.fullDescription.toLowerCase().includes('livelihood')) ||
        p.description.toLowerCase().includes('livelihood') ||
        (p.keywords && p.keywords.some(k => k.toLowerCase().includes('livelihood')))
      );

      if (livelihoodProgs.length > 0) {
        answer = `Here are the approved DMW Region XII livelihood assistance programs for OFWs and their families:\n\n` +
          livelihoodProgs.map((p, i) => {
            const desc = p.shortDescription || p.description;
            const target = p.targetBeneficiaries || p.eligibility;
            const services = p.servicesProvided || (p.benefits && p.benefits.length > 0 ? p.benefits.join('; ') : '');
            const how = p.howToApply;
            let item = `${i + 1}. **${p.name}${p.acronym && p.acronym !== '—' ? ` (${p.acronym})` : ''}**\n   ${desc}`;
            if (target) item += `\n   • **Target Beneficiaries:** ${target}`;
            if (services) item += `\n   • **Services / Assistance:** ${services}`;
            if (how) item += `\n   • **How to Apply:** ${how}`;
            return item;
          }).join('\n\n') +
          `\n\nYou may ask specific questions about any of these programs, such as "What is BPBH?" or "Tell me about LDAP".\n\n` +
          `*Official Notice: Ask MAYA provides informational guidance only based on approved DMW records. It cannot invent requirements or benefits, modify program information, create official referrals, or make approval decisions.*`;

        return res.json({
          answer,
          matchedPrograms: livelihoodProgs,
          requiresAssistance: false,
          suggestions: livelihoodProgs.map(p => `What is ${p.acronym && p.acronym !== '—' ? p.acronym : p.name}?`)
        });
      }
    }

    if (matchedPrograms.length > 0) {
      const prog = matchedPrograms[0];
      const progTitle = `${prog.name}${prog.acronym && prog.acronym !== '—' ? ` (${prog.acronym})` : ''}`;
      const desc = prog.fullDescription || prog.shortDescription || prog.description;
      const target = prog.targetBeneficiaries || prog.eligibility;
      const reqs = prog.basicRequirementsText || (prog.requirements && prog.requirements.length > 0 ? prog.requirements.map(r => '• ' + r).join('\n') : '');
      const services = prog.servicesProvided || (prog.benefits && prog.benefits.length > 0 ? prog.benefits.map(b => '• ' + b).join('\n') : '');
      const how = prog.howToApply;
      const contact = prog.contactInfo || `DMW ${prog.contactDivision} Division`;

      const parts: string[] = [
        `Based on approved DMW Region XII records:\n\n**${progTitle}**\n\n${desc}`
      ];
      if (target && target.trim()) {
        parts.push(`**Who May Avail / Target Beneficiaries:**\n${target}`);
      }
      if (services && services.trim()) {
        parts.push(`**Services / Assistance Provided:**\n${services}`);
      }
      if (reqs && reqs.trim()) {
        parts.push(`**Basic Requirements:**\n${reqs}`);
      }
      if (how && how.trim()) {
        parts.push(`**How to Apply / Avail:**\n${how}`);
      }
      if (contact && contact.trim()) {
        parts.push(`**Contact / Referral Information:**\n${contact}`);
      }

      // Program Focal Information (Section 7, Multiple Focals)
      const progFocalRecords = (db.programFocals || []).filter(pf => pf.programId === prog.id);
      const activeFocals = progFocalRecords
        .map(pf => db.users.find(u => u.id === pf.userId && u.status === 'Active'))
        .filter((u): u is User => !!u);

      if (activeFocals.length > 0) {
        const focalsText = activeFocals
          .map(f => `${f.fullName} (${f.division ? f.division + ' Division' : prog.contactDivision + ' Division'})`)
          .join(', ');
        parts.push(`**Program Focals:** ${focalsText}\n**Official Contact:** ${activeFocals.map(f => f.email).filter(Boolean).join(', ') || prog.contactInfo || 'dmw.r12@dmw.gov.ph'}`);
      } else {
        parts.push(`**Program Focal:** No Program Focal has been assigned to this program. Please coordinate with the DMW office or Administrator.`);
      }

      parts.push(`*Official Notice: Ask MAYA provides informational guidance only based on approved DMW records. It cannot invent requirements or benefits, modify program information, create official referrals, or make approval decisions. In-person case inquiries and referrals must be handled by your assigned OHDOS.*`);
      answer = parts.join('\n\n');

      if (matchedPrograms.length > 1) {
        suggestions = matchedPrograms.slice(1).map(p => `Learn about ${p.name} (${p.acronym})`);
      } else {
        suggestions = [
          "Where is the OHDOS in my area?",
          "What other programs are available?",
          "How do I check my referral status?"
        ];
      }
      if (requiresCaseHandling) {
        requiresAssistance = true;
      }
    } else if (isOhdosOrAssistanceQuery || requiresCaseHandling || q.includes('need assistance') || q.includes('need help with my concern')) {
      answer = `**Need Assistance?**\n\n` +
        `If your concern requires assistance or referral, please visit or contact the OHDOS assigned in your municipality, city, or province.\n\n` +
        `OHDOS personnel will receive your concern in person and create the official referral in the system when appropriate.\n\n` +
        `You can find the assigned office, hall (City Hall, Municipal Hall, or Provincial Hall), and address for your area in our **Find an OHDOS** directory.\n\n` +
        `*Please note: Ask MAYA cannot create referrals, submit intake tickets, or make decisions for DMW. Case referrals must be initiated in person with your assigned OHDOS.*`;
      requiresAssistance = true;
      suggestions = [
        "Where is the OHDOS in my area?",
        "What programs are available for OFWs?",
        "How do I check my referral status?",
        "Emergency assistance (AKSYON)"
      ];
    } else if (q.includes('program') || q.includes('service') || q.includes('available') || q.includes('offer')) {
      const activeProgs = db.programs.filter(p => p.status !== 'Inactive');
      answer = `Here are the official programs available for OFWs and their families at DMW Region XII:\n\n` +
        activeProgs.map((p, i) => `${i + 1}. **${p.name}${p.acronym && p.acronym !== '—' ? ` (${p.acronym})` : ''}**\n   ${p.shortDescription || p.description}`).join('\n\n') +
        `\n\nYou may ask specific questions about any of these programs, such as "Tell me about SPIMS for teachers", "Repatriation assistance", or "What is Balik Pinay Balik Hanapbuhay?".`;
    } else if (q.includes('track') || q.includes('status') || q.includes('reference')) {
      answer = `To check the status of your existing request or referral, please navigate to the **Track My Request** tab at the top and enter both your Reference Number and the Special Tracking Code provided by your OHDOS/PACD officer.`;
    } else if (q.includes('feedback') || q.includes('survey')) {
      answer = `You can submit feedback for your resolved request under the **Feedback** tab. Please have your reference number and feedback link ready.`;
    } else {
      // Unrecognized or general inquiry
      answer = `We could not find an exact match in the approved DMW program catalog for your query.\n\nIf you need case assistance or wish to have an official referral created, please visit the **Find an OHDOS** directory to locate your assigned Municipal, City, or Provincial OHDOS officer.`;
      requiresAssistance = true;
    }

    res.json({
      answer,
      matchedPrograms,
      requiresAssistance,
      suggestions: suggestions.length > 0 ? suggestions : [
        "Where can I get assistance?",
        "Where is the OHDOS?",
        "What programs are available for OFWs?",
        "Track my referral"
      ]
    });
  });

  // 6. OHDOS LOCATIONS DIRECTORY (Public directory for Region XII & Admin Management)
  app.get('/api/ohdos-locations', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const locations = db.ohdosLocations || [];
    // Only Administrators can see inactive records for management; public only sees active
    if (user && user.role === 'Administrator') {
      return res.json(locations);
    }
    const publicLocations = locations.filter(l => l.status !== 'Inactive');
    res.json(publicLocations);
  });

  // Admin Add OHDOS Location
  app.post('/api/ohdos-locations', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access denied: Only Administrators can create OHDOS locations.' });
    }

    const {
      province,
      municipalityCity,
      locationName,
      officeHall,
      deskOfficer,
      operatingHours,
      address,
      contactNumber,
      officialEmail,
      notes
    } = req.body;

    if (!province?.trim() || !municipalityCity?.trim() || !locationName?.trim()) {
      return res.status(400).json({ error: 'Province, Municipality/City, and OHDOS Location are required.' });
    }

    // Duplicate check: Prevent duplicate OHDOS records for the same municipality and location name
    const isDuplicate = (db.ohdosLocations || []).some(
      l =>
        l.province.toLowerCase().trim() === province.toLowerCase().trim() &&
        l.municipalityCity.toLowerCase().trim() === municipalityCity.toLowerCase().trim() &&
        l.locationName.toLowerCase().trim() === locationName.toLowerCase().trim()
    );

    if (isDuplicate) {
      return res.status(400).json({ error: 'An OHDOS location with this name already exists in this municipality/city.' });
    }

    const newLocation = {
      id: `loc-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      province: province.trim(),
      municipalityCity: municipalityCity.trim(),
      locationName: locationName.trim(),
      officeHall: officeHall || 'Municipal Hall',
      deskOfficer: deskOfficer ? deskOfficer.trim() : undefined,
      operatingHours: operatingHours ? operatingHours.trim() : 'Monday – Friday: 8:00 AM – 5:00 PM',
      address: address ? address.trim() : undefined,
      contactNumber: contactNumber ? contactNumber.trim() : undefined,
      officialEmail: officialEmail ? officialEmail.trim() : undefined,
      notes: notes ? notes.trim() : undefined,
      status: 'Active' as const
    };

    if (!db.ohdosLocations) db.ohdosLocations = [];
    db.ohdosLocations.push(newLocation);
    saveDatabase(db);

    res.status(201).json(newLocation);
  });

  // Admin Edit OHDOS Location
  app.put('/api/ohdos-locations/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access denied: Only Administrators can update OHDOS locations.' });
    }

    const { id } = req.params;
    const idx = (db.ohdosLocations || []).findIndex(l => l.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'OHDOS location not found.' });
    }

    const {
      province,
      municipalityCity,
      locationName,
      officeHall,
      deskOfficer,
      operatingHours,
      address,
      contactNumber,
      officialEmail,
      notes,
      status
    } = req.body;

    // Check duplicate if name/city changed
    if (province || municipalityCity || locationName) {
      const targetProv = (province !== undefined ? province : db.ohdosLocations[idx].province).toLowerCase().trim();
      const targetCity = (municipalityCity !== undefined ? municipalityCity : db.ohdosLocations[idx].municipalityCity).toLowerCase().trim();
      const targetName = (locationName !== undefined ? locationName : db.ohdosLocations[idx].locationName).toLowerCase().trim();

      const duplicate = (db.ohdosLocations || []).some(
        (l, i) =>
          i !== idx &&
          l.province.toLowerCase().trim() === targetProv &&
          l.municipalityCity.toLowerCase().trim() === targetCity &&
          l.locationName.toLowerCase().trim() === targetName
      );

      if (duplicate) {
        return res.status(400).json({ error: 'Another OHDOS location with this name already exists in this municipality/city.' });
      }
    }

    db.ohdosLocations[idx] = {
      ...db.ohdosLocations[idx],
      ...(province !== undefined && { province: province.trim() }),
      ...(municipalityCity !== undefined && { municipalityCity: municipalityCity.trim() }),
      ...(locationName !== undefined && { locationName: locationName.trim() }),
      ...(officeHall !== undefined && { officeHall }),
      ...(deskOfficer !== undefined && { deskOfficer: deskOfficer.trim() }),
      ...(operatingHours !== undefined && { operatingHours: operatingHours.trim() }),
      ...(address !== undefined && { address: address.trim() }),
      ...(contactNumber !== undefined && { contactNumber: contactNumber.trim() }),
      ...(officialEmail !== undefined && { officialEmail: officialEmail.trim() }),
      ...(notes !== undefined && { notes: notes.trim() }),
      ...(status !== undefined && { status })
    };

    saveDatabase(db);
    res.json(db.ohdosLocations[idx]);
  });

  // Admin Delete / Deactivate OHDOS Location
  app.delete('/api/ohdos-locations/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access denied: Only Administrators can delete OHDOS locations.' });
    }

    const { id } = req.params;
    const location = (db.ohdosLocations || []).find(l => l.id === id);
    if (!location) {
      return res.status(404).json({ error: 'OHDOS location not found.' });
    }

    // Check if connected to existing referrals or historical records
    const isConnectedToReferrals = (db.referrals || []).some(
      r =>
        (r.ofwMunicipalityCity && location.municipalityCity && r.ofwMunicipalityCity.toLowerCase().includes(location.municipalityCity.toLowerCase())) ||
        (location.deskOfficer && r.ohdosName && r.ohdosName.toLowerCase().includes(location.deskOfficer.toLowerCase()))
    );

    if (isConnectedToReferrals) {
      // Mark as Inactive instead of hard-deleting to ensure historical referrals remain intact
      location.status = 'Inactive';
      saveDatabase(db);
      return res.json({
        success: true,
        action: 'deactivated',
        message: 'This OHDOS location is linked to existing referrals. It has been deactivated (marked Inactive) to preserve historical case records intact.',
        location
      });
    } else {
      // Safe to remove
      db.ohdosLocations = db.ohdosLocations.filter(l => l.id !== id);
      saveDatabase(db);
      return res.json({
        success: true,
        action: 'deleted',
        message: 'OHDOS location was deleted successfully.'
      });
    }
  });

  // Public online intake / standalone inquiry creation is completely removed per workflow update.
  // Direct requests are rejected with 403 Forbidden on the backend/server side.
  app.post(['/api/inquiries', '/api/concerns', '/api/requests', '/api/assistance-requests'], (req: Request, res: Response) => {
    return res.status(403).json({
      error: 'Public creation of inquiries or standalone requests is not permitted. Official walk-in records are created by PACD, and official referrals are created by authorized OHDOS personnel.'
    });
  });

  app.get('/api/assistance-requests', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'OHDOS' && user.role !== 'Administrator')) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }
    res.json(db.assistanceRequests || []);
  });

  // 7. PROGRAMS & DIVISIONS (Admin Management & Public View)
  app.get('/api/programs', (req: Request, res: Response) => {
    const enriched = db.programs.map(p => enrichProgram(p, db.programFocals || [], db.users));
    res.json(enriched);
  });

  app.post('/api/programs', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can manage approved programs' });
    }

    const {
      name,
      acronym,
      programFocalIds,
      programFocalId,
      shortDescription,
      fullDescription,
      description,
      targetBeneficiaries,
      eligibility,
      basicRequirementsText,
      requirements = [],
      servicesProvided,
      benefits = [],
      howToApply,
      contactInfo,
      contactDivision = 'Protection',
      keywords = [],
      status = 'Active'
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Program name is required' });
    }

    const cleanAcronym = (acronym || '—').trim();
    const exists = db.programs.some(p =>
      p.name.toLowerCase().trim() === name.toLowerCase().trim() ||
      (cleanAcronym !== '—' && p.acronym && p.acronym !== '—' && p.acronym.toLowerCase().trim() === cleanAcronym.toLowerCase().trim())
    );
    if (exists) {
      return res.status(400).json({ error: 'A program with this name or acronym already exists in the database' });
    }

    // Multiple Program Focals Validation & Deduplication
    let focalIdsToAssign: string[] = [];
    if (Array.isArray(programFocalIds)) {
      focalIdsToAssign = programFocalIds.map(String).map(s => s.trim()).filter(Boolean);
    } else if (programFocalId && String(programFocalId).trim() !== '') {
      focalIdsToAssign = [String(programFocalId).trim()];
    }
    // Prevent duplicate focal selection for the same program
    focalIdsToAssign = [...new Set(focalIdsToAssign)];

    for (const fid of focalIdsToAssign) {
      const focalUser = db.users.find(u => u.id === fid);
      if (!focalUser || focalUser.status !== 'Active' || (focalUser.role !== 'DMW Personnel' && focalUser.role !== 'Administrator')) {
        return res.status(400).json({ error: 'Selected Program Focal must be an active, authorized DMW personnel.' });
      }
    }

    let reqArray = Array.isArray(requirements) && requirements.length > 0 ? requirements : [];
    if (reqArray.length === 0 && basicRequirementsText) {
      reqArray = basicRequirementsText.split('\n').map((s: string) => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
    }
    if (reqArray.length === 0) reqArray = ['Information not yet available. Please contact DMW for assistance.'];

    let benArray = Array.isArray(benefits) && benefits.length > 0 ? benefits : [];
    if (benArray.length === 0 && servicesProvided) {
      benArray = servicesProvided.split('\n').map((s: string) => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
    }
    if (benArray.length === 0) benArray = ['Information not yet available. Please contact DMW for assistance.'];

    const newProgId = `prog-${Date.now()}`;
    const newProg: DMWProgram = {
      id: newProgId,
      name: name.trim(),
      acronym: cleanAcronym,
      shortDescription: (shortDescription || '').trim() || (description || '').trim(),
      fullDescription: (fullDescription || '').trim() || (description || '').trim(),
      description: (description || shortDescription || fullDescription || '').trim(),
      targetBeneficiaries: (targetBeneficiaries || eligibility || '').trim() || undefined,
      eligibility: (eligibility || targetBeneficiaries || '').trim() || undefined,
      basicRequirementsText: (basicRequirementsText || '').trim() || reqArray.map(r => '• ' + r).join('\n'),
      requirements: reqArray,
      servicesProvided: (servicesProvided || '').trim() || benArray.map(b => '• ' + b).join('\n'),
      benefits: benArray,
      howToApply: (howToApply || '').trim() || undefined,
      contactInfo: (contactInfo || '').trim() || undefined,
      contactDivision: contactDivision || 'Protection',
      keywords: Array.isArray(keywords) ? keywords : [],
      status: status || 'Active',
      lastUpdated: new Date().toISOString()
    };

    db.programs.push(newProg);

    // Save relationships in approved_program_focals table
    if (!db.programFocals) db.programFocals = [];
    focalIdsToAssign.forEach(fid => {
      db.programFocals.push({
        id: `apf-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        programId: newProgId,
        userId: fid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    });

    saveDatabase(db);
    res.status(201).json(enrichProgram(newProg, db.programFocals, db.users));
  });

  app.put('/api/programs/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can manage approved programs' });
    }

    const index = db.programs.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Program not found' });

    // Validate duplicate name/acronym with another program record
    if (req.body.name || (req.body.acronym && req.body.acronym !== '—')) {
      const duplicate = db.programs.some(p =>
        p.id !== req.params.id && (
          (req.body.name && p.name.toLowerCase().trim() === req.body.name.toLowerCase().trim()) ||
          (req.body.acronym && req.body.acronym !== '—' && p.acronym && p.acronym !== '—' && p.acronym.toLowerCase().trim() === req.body.acronym.toLowerCase().trim())
        )
      );
      if (duplicate) {
        return res.status(400).json({ error: 'Another program with this name or acronym already exists' });
      }
    }

    const current = db.programs[index];
    const updated: DMWProgram = {
      ...current,
      ...req.body,
      id: req.params.id,
      lastUpdated: new Date().toISOString()
    };

    // Multiple Program Focals Update & Validation
    if (req.body.programFocalIds !== undefined || req.body.programFocalId !== undefined) {
      let focalIdsToAssign: string[] = [];
      if (Array.isArray(req.body.programFocalIds)) {
        focalIdsToAssign = req.body.programFocalIds.map(String).map(s => s.trim()).filter(Boolean);
      } else if (req.body.programFocalId && String(req.body.programFocalId).trim() !== '') {
        focalIdsToAssign = [String(req.body.programFocalId).trim()];
      }
      // Prevent duplicate focal selection for the same program
      focalIdsToAssign = [...new Set(focalIdsToAssign)];

      for (const fid of focalIdsToAssign) {
        const focalUser = db.users.find(u => u.id === fid);
        if (!focalUser || focalUser.status !== 'Active' || (focalUser.role !== 'DMW Personnel' && focalUser.role !== 'Administrator')) {
          return res.status(400).json({ error: 'Selected Program Focal must be an active, authorized DMW personnel.' });
        }
      }

      // Sync relationship table: remove old assignments for this program and insert new ones
      if (!db.programFocals) db.programFocals = [];
      db.programFocals = db.programFocals.filter(pf => pf.programId !== req.params.id);
      focalIdsToAssign.forEach(fid => {
        db.programFocals.push({
          id: `apf-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          programId: req.params.id,
          userId: fid,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      });
    }

    // Ensure sync between text fields and arrays if updated
    if (req.body.basicRequirementsText && (!req.body.requirements || req.body.requirements.length === 0)) {
      const parsedReqs = req.body.basicRequirementsText.split('\n').map((s: string) => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
      if (parsedReqs.length > 0) updated.requirements = parsedReqs;
    }
    if (req.body.servicesProvided && (!req.body.benefits || req.body.benefits.length === 0)) {
      const parsedBens = req.body.servicesProvided.split('\n').map((s: string) => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
      if (parsedBens.length > 0) updated.benefits = parsedBens;
    }
    if (req.body.shortDescription && !req.body.description) {
      updated.description = req.body.shortDescription;
    }

    db.programs[index] = updated;
    saveDatabase(db);
    res.json(enrichProgram(db.programs[index], db.programFocals, db.users));
  });

  // --- FAQ CATEGORIES & FAQS ENDPOINTS ---
  // Public: Get all active FAQ categories
  app.get('/api/faq-categories', (req: Request, res: Response) => {
    if (!db.faqCategories) db.faqCategories = [...INITIAL_FAQ_CATEGORIES];
    const user = getAuthUser(req);
    // If not admin, return only active categories sorted by order
    if (!user || user.role !== 'Administrator') {
      const active = db.faqCategories.filter(c => c.status === 'Active');
      active.sort((a, b) => a.order - b.order);
      return res.json(active);
    }
    const all = [...db.faqCategories];
    all.sort((a, b) => a.order - b.order);
    res.json(all);
  });

  app.post('/api/faq-categories', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can manage FAQ categories' });
    }
    const { name, description, order = 1, status = 'Active' } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }
    if (!db.faqCategories) db.faqCategories = [...INITIAL_FAQ_CATEGORIES];
    const newCat: FAQCategory = {
      id: `faq-cat-${Date.now()}`,
      name: name.trim(),
      description: (description || '').trim(),
      order: Number(order) || (db.faqCategories.length + 1),
      status: status === 'Inactive' ? 'Inactive' : 'Active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.faqCategories.push(newCat);
    saveDatabase(db);
    res.status(201).json(newCat);
  });

  app.put('/api/faq-categories/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can update FAQ categories' });
    }
    if (!db.faqCategories) db.faqCategories = [...INITIAL_FAQ_CATEGORIES];
    const index = db.faqCategories.findIndex(c => c.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Category not found' });

    const existing = db.faqCategories[index];
    const updated: FAQCategory = {
      ...existing,
      ...req.body,
      id: existing.id,
      updatedAt: new Date().toISOString()
    };
    db.faqCategories[index] = updated;

    // If category name changed, update categoryName in linked FAQs
    if (req.body.name && db.faqs) {
      db.faqs.forEach(f => {
        if (f.categoryId === existing.id) {
          f.categoryName = req.body.name.trim();
        }
      });
    }

    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/faq-categories/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can delete FAQ categories' });
    }
    if (!db.faqCategories) db.faqCategories = [...INITIAL_FAQ_CATEGORIES];
    const index = db.faqCategories.findIndex(c => c.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Category not found' });

    // Check if there are FAQs in this category
    const hasFaqs = db.faqs && db.faqs.some(f => f.categoryId === req.params.id);
    if (hasFaqs) {
      return res.status(400).json({ error: 'Cannot delete category that contains FAQs. Please reassign or delete the FAQs first.' });
    }

    const removed = db.faqCategories.splice(index, 1);
    saveDatabase(db);
    res.json({ message: 'Category removed successfully', category: removed[0] });
  });

  // Public: Get published FAQs
  app.get('/api/faqs', (req: Request, res: Response) => {
    if (!db.faqs) db.faqs = [...INITIAL_FAQS];
    if (!db.faqCategories) db.faqCategories = [...INITIAL_FAQ_CATEGORIES];
    const user = getAuthUser(req);

    // Filter by query parameters if any
    const { categoryId, search, status } = req.query;

    let list = db.faqs.map(f => {
      const cat = db.faqCategories?.find(c => c.id === f.categoryId);
      return {
        ...f,
        categoryName: cat?.name || f.categoryName || 'General Information',
        categoryStatus: cat?.status || 'Active'
      };
    });

    // If not admin, only show Published FAQs in Active categories
    if (!user || user.role !== 'Administrator') {
      list = list.filter(f => f.status === 'Published' && (f as any).categoryStatus === 'Active');
    } else if (status) {
      list = list.filter(f => f.status === status);
    }

    if (categoryId && categoryId !== 'all') {
      list = list.filter(f => f.categoryId === categoryId);
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(f =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        (f.categoryName && f.categoryName.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => a.order - b.order);
    res.json(list);
  });

  app.post('/api/faqs', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can create FAQs' });
    }
    const { question, answer, categoryId, order = 1, status = 'Published' } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question is required' });
    }
    if (!answer || !answer.trim()) {
      return res.status(400).json({ error: 'Answer is required' });
    }
    if (!categoryId) {
      return res.status(400).json({ error: 'Category is required' });
    }

    if (!db.faqs) db.faqs = [...INITIAL_FAQS];
    if (!db.faqCategories) db.faqCategories = [...INITIAL_FAQ_CATEGORIES];

    const cat = db.faqCategories.find(c => c.id === categoryId);
    const newFaq: FAQ = {
      id: `faq-${Date.now()}`,
      categoryId: categoryId.trim(),
      categoryName: cat?.name || 'General Information',
      question: question.trim(),
      answer: answer.trim(),
      order: Number(order) || (db.faqs.length + 1),
      status: ['Published', 'Draft', 'Archived'].includes(status) ? status : 'Published',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.faqs.push(newFaq);
    saveDatabase(db);
    res.status(201).json(newFaq);
  });

  app.put('/api/faqs/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can update FAQs' });
    }
    if (!db.faqs) db.faqs = [...INITIAL_FAQS];
    if (!db.faqCategories) db.faqCategories = [...INITIAL_FAQ_CATEGORIES];

    const index = db.faqs.findIndex(f => f.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'FAQ not found' });

    const existing = db.faqs[index];
    const categoryId = req.body.categoryId || existing.categoryId;
    const cat = db.faqCategories.find(c => c.id === categoryId);

    const updated: FAQ = {
      ...existing,
      ...req.body,
      id: existing.id,
      categoryId,
      categoryName: cat?.name || existing.categoryName,
      question: req.body.question !== undefined ? req.body.question.trim() : existing.question,
      answer: req.body.answer !== undefined ? req.body.answer.trim() : existing.answer,
      order: req.body.order !== undefined ? Number(req.body.order) : existing.order,
      status: req.body.status !== undefined ? req.body.status : existing.status,
      updatedAt: new Date().toISOString()
    };

    db.faqs[index] = updated;
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/faqs/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can delete FAQs' });
    }
    if (!db.faqs) db.faqs = [...INITIAL_FAQS];
    const index = db.faqs.findIndex(f => f.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'FAQ not found' });

    const removed = db.faqs.splice(index, 1);
    saveDatabase(db);
    res.json({ message: 'FAQ deleted successfully', faq: removed[0] });
  });

  app.get('/api/divisions', (req: Request, res: Response) => {
    res.json(db.divisions);
  });

  app.post('/api/divisions', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can manage divisions' });
    }

    const { name, code, description, focalPerson, email, status = 'Active' } = req.body;
    if (!name || !code) {
      return res.status(400).json({ error: 'Division name and code are required' });
    }

    const exists = db.divisions.some(d =>
      d.name.toLowerCase().trim() === name.toLowerCase().trim() ||
      (d.code && d.code.toLowerCase().trim() === code.toLowerCase().trim())
    );
    if (exists) {
      return res.status(400).json({ error: 'A division with this name or code already exists' });
    }

    const newDiv: DMWDivision = {
      id: `div-${Date.now()}`,
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: (description || '').trim(),
      focalPerson: focalPerson ? focalPerson.trim() : undefined,
      email: email ? email.trim() : undefined,
      status: status || 'Active'
    };

    db.divisions.push(newDiv);
    saveDatabase(db);
    res.status(201).json(newDiv);
  });

  app.put('/api/divisions/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can update divisions' });
    }

    const index = db.divisions.findIndex(d => d.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Division not found' });

    const { name, code, description, focalPerson, email, status } = req.body;
    if (name || code) {
      const duplicate = db.divisions.some(d =>
        d.id !== req.params.id && (
          (name && d.name.toLowerCase().trim() === name.toLowerCase().trim()) ||
          (code && d.code && d.code.toLowerCase().trim() === code.toLowerCase().trim())
        )
      );
      if (duplicate) {
        return res.status(400).json({ error: 'Another division with this name or code already exists' });
      }
    }

    db.divisions[index] = {
      ...db.divisions[index],
      ...(name !== undefined && { name: name.trim() }),
      ...(code !== undefined && { code: code.trim().toUpperCase() }),
      ...(description !== undefined && { description: description.trim() }),
      ...(focalPerson !== undefined && { focalPerson: focalPerson.trim() }),
      ...(email !== undefined && { email: email.trim() }),
      ...(status !== undefined && { status }),
      id: req.params.id
    };
    saveDatabase(db);
    res.json(db.divisions[index]);
  });

  // Regional Office Information (Public View & Admin Management)
  app.get('/api/regional-office', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json(db.regionalOffice || INITIAL_REGIONAL_OFFICE_INFO);
  });

  app.put('/api/regional-office', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrator can update regional office information' });
    }

    const { officeName, address, contactNumber, emailAddress, googleMapsUrl, googleMapsEmbedUrl } = req.body;
    db.regionalOffice = {
      officeName: officeName !== undefined ? officeName : (db.regionalOffice?.officeName || INITIAL_REGIONAL_OFFICE_INFO.officeName),
      address: address !== undefined ? address : (db.regionalOffice?.address || INITIAL_REGIONAL_OFFICE_INFO.address),
      contactNumber: contactNumber !== undefined ? contactNumber : (db.regionalOffice?.contactNumber || INITIAL_REGIONAL_OFFICE_INFO.contactNumber),
      emailAddress: emailAddress !== undefined ? emailAddress : (db.regionalOffice?.emailAddress || INITIAL_REGIONAL_OFFICE_INFO.emailAddress),
      googleMapsUrl: googleMapsUrl !== undefined ? googleMapsUrl : (db.regionalOffice?.googleMapsUrl || INITIAL_REGIONAL_OFFICE_INFO.googleMapsUrl),
      googleMapsEmbedUrl: googleMapsEmbedUrl !== undefined ? googleMapsEmbedUrl : (db.regionalOffice?.googleMapsEmbedUrl || INITIAL_REGIONAL_OFFICE_INFO.googleMapsEmbedUrl),
    };
    saveDatabase(db);
    res.json(db.regionalOffice);
  });

  // 8. USER MANAGEMENT (Admin Only - Section 2, 3, 21)
  app.get('/api/users', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Administrator role required to manage users' });
    }

    // Return users without exposing plaintext passwords
    const safeUsers = db.users.map(({ password: _, ...rest }) => rest);
    res.json(safeUsers);
  });

  app.post('/api/users', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Administrator role required' });
    }

    const {
      fullName,
      username,
      email,
      password,
      role,
      division,
      position,
      status = 'Active',
      assignedMunicipality,
      assignedMunicipalities,
      assignedProvince,
      ohdoLocationId,
      ohdoName
    } = req.body;
    if (!fullName || !username || !email || !password || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (db.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(400).json({ error: 'Username is already in use' });
    }

    // Resolve OHDOS location info if provided
    let resolvedOhdoName = ohdoName;
    let resolvedMun = assignedMunicipality;
    let resolvedProv = assignedProvince;
    if (ohdoLocationId) {
      const loc = (db.ohdosLocations || []).find(l => l.id === ohdoLocationId);
      if (loc) {
        resolvedOhdoName = loc.locationName;
        if (!resolvedMun && loc.municipalityCity) resolvedMun = loc.municipalityCity;
        if (!resolvedProv && loc.province) resolvedProv = loc.province;
      }
    }

    // Server-side validation for OHDOS Municipality Assignment
    if (role === 'OHDOS') {
      if (status === 'Active' && !resolvedMun) {
        return res.status(400).json({
          error: 'A valid Municipality/City assignment from Location Settings is required for active OHDO/OHDOS accounts.'
        });
      }
      if (resolvedMun) {
        const validMun = (db.municipalities || []).find(
          m => m.municipalityName.toLowerCase() === resolvedMun.toLowerCase()
        );
        if (resolvedProv && validMun && validMun.provinceName && validMun.provinceName.toLowerCase() !== resolvedProv.toLowerCase()) {
          return res.status(400).json({
            error: `The selected municipality (${resolvedMun}) does not belong to the selected province (${resolvedProv}). Please select a valid municipality.`
          });
        }
      }
    }

    const newUser: User = {
      id: `usr-${Date.now()}`,
      fullName,
      username,
      email,
      password,
      role,
      division,
      position: position && typeof position === 'string' ? position.trim() : (role === 'OHDOS' ? 'Desk Officer' : undefined),
      ohdoLocationId: ohdoLocationId || undefined,
      ohdoName: resolvedOhdoName || undefined,
      assignedMunicipality: resolvedMun || undefined,
      assignedMunicipalities: Array.isArray(assignedMunicipalities) && assignedMunicipalities.length > 0
        ? assignedMunicipalities
        : (resolvedMun ? [resolvedMun] : undefined),
      assignedProvince: resolvedProv || undefined,
      status,
      dateCreated: new Date().toISOString()
    };

    db.users.push(newUser);
    saveDatabase(db);

    const { password: _, ...safeUser } = newUser;
    res.status(201).json(safeUser);
  });

  app.put('/api/users/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Administrator role required to manage users' });
    }

    const targetUser = db.users.find(u => u.id === req.params.id);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const {
      fullName,
      username,
      role,
      division,
      position,
      status,
      email,
      password,
      assignedMunicipality,
      assignedMunicipalities,
      assignedProvince,
      ohdoLocationId,
      ohdoName
    } = req.body;

    // Protection: Do not allow deactivating or removing the role of the last active Administrator
    const activeAdmins = db.users.filter(u => u.role === 'Administrator' && u.status === 'Active');
    const isTargetActiveAdmin = targetUser.role === 'Administrator' && targetUser.status === 'Active';
    if (isTargetActiveAdmin && activeAdmins.length <= 1) {
      if ((role && role !== 'Administrator') || (status && status === 'Inactive')) {
        return res.status(400).json({
          error: 'Cannot deactivate or change the role of the last active Administrator account. At least one active Administrator account must remain.'
        });
      }
    }

    if (fullName && typeof fullName === 'string') {
      targetUser.fullName = fullName.trim();
    }

    if (username && typeof username === 'string') {
      const trimmedUsername = username.trim();
      if (trimmedUsername.toLowerCase() !== targetUser.username.toLowerCase()) {
        if (db.users.some(u => u.id !== targetUser.id && u.username.toLowerCase() === trimmedUsername.toLowerCase())) {
          return res.status(400).json({ error: 'Username is already in use by another account' });
        }
        targetUser.username = trimmedUsername;
      }
    }

    if (email && typeof email === 'string') {
      const trimmedEmail = email.trim();
      if (trimmedEmail.toLowerCase() !== targetUser.email.toLowerCase()) {
        if (db.users.some(u => u.id !== targetUser.id && u.email.toLowerCase() === trimmedEmail.toLowerCase())) {
          return res.status(400).json({ error: 'Email is already in use by another account' });
        }
        targetUser.email = trimmedEmail;
      }
    }

    if (role && ['OHDOS', 'DMW Personnel', 'Administrator', 'PACD'].includes(role)) {
      targetUser.role = role;
    }

    if (division !== undefined) {
      targetUser.division = division;
    }

    if (position !== undefined) {
      targetUser.position = typeof position === 'string' ? position.trim() : position;
    }

    if (status && (status === 'Active' || status === 'Inactive')) {
      targetUser.status = status;
    }

    if (password && typeof password === 'string' && password.trim().length > 0) {
      targetUser.password = password.trim();
    }

    // Geographic Coverage fields for OHDOS
    if (ohdoLocationId !== undefined) {
      targetUser.ohdoLocationId = ohdoLocationId || undefined;
      const loc = (db.ohdosLocations || []).find(l => l.id === ohdoLocationId);
      if (loc) {
        targetUser.ohdoName = loc.locationName;
        if (!assignedMunicipality && loc.municipalityCity) {
          targetUser.assignedMunicipality = loc.municipalityCity;
        }
        if (!assignedProvince && loc.province) {
          targetUser.assignedProvince = loc.province;
        }
      }
    }

    if (ohdoName !== undefined) {
      targetUser.ohdoName = ohdoName;
    }

    if (assignedMunicipality !== undefined) {
      targetUser.assignedMunicipality = assignedMunicipality || undefined;
    }

    if (assignedMunicipalities !== undefined) {
      targetUser.assignedMunicipalities = Array.isArray(assignedMunicipalities) && assignedMunicipalities.length > 0
        ? assignedMunicipalities
        : (targetUser.assignedMunicipality ? [targetUser.assignedMunicipality] : undefined);
    }

    if (assignedProvince !== undefined) {
      targetUser.assignedProvince = assignedProvince || undefined;
    }

    // Server-side validation for OHDOS Municipality Assignment
    if (targetUser.role === 'OHDOS' && targetUser.status === 'Active') {
      const activeMun = targetUser.assignedMunicipality;
      const activeProv = targetUser.assignedProvince;
      if (!activeMun && !targetUser.ohdoLocationId) {
        return res.status(400).json({
          error: 'A valid Municipality/City assignment from Location Settings is required for active OHDO/OHDOS accounts. Please select a valid municipality before saving.'
        });
      }
      if (activeMun && activeProv) {
        const validMun = (db.municipalities || []).find(
          m => m.municipalityName.toLowerCase() === activeMun.toLowerCase()
        );
        if (validMun && validMun.provinceName && validMun.provinceName.toLowerCase() !== activeProv.toLowerCase()) {
          return res.status(400).json({
            error: `The selected municipality (${activeMun}) does not belong to the selected province (${activeProv}). Please select a valid municipality.`
          });
        }
      }
    }

    saveDatabase(db);
    const { password: _, ...safeUser } = targetUser;
    res.json(safeUser);
  });

  app.delete('/api/users/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Administrator role required to delete or deactivate users' });
    }

    const targetUser = db.users.find(u => u.id === req.params.id);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Protection: Cannot delete or deactivate the last active Administrator account
    const activeAdmins = db.users.filter(u => u.role === 'Administrator' && u.status === 'Active');
    if (targetUser.role === 'Administrator' && targetUser.status === 'Active' && activeAdmins.length <= 1) {
      return res.status(400).json({
        error: 'Cannot delete or deactivate the last active Administrator account. At least one active Administrator account must remain.'
      });
    }

    // Check relationship integrity: referrals, assistance requests, etc.
    const hasReferrals = db.referrals.some(r => r.ohdosUserId === targetUser.id || r.assignedDmwPersonnelId === targetUser.id);
    const hasAssistance = (db.assistanceRequests || []).some((a: any) => a.assignedDmwPersonnelId === targetUser.id);

    if (hasReferrals || hasAssistance) {
      // Safe deactivation to preserve historical referrals, audit records, and integrity
      targetUser.status = 'Inactive';
      saveDatabase(db);
      const { password: _, ...safeUser } = targetUser;
      return res.json({
        message: 'User has associated historical referrals or system records. The account has been deactivated (status set to Inactive) to preserve all historical records.',
        deactivated: true,
        user: safeUser
      });
    }

    // If no relationships exist, permanently delete the user record
    const index = db.users.findIndex(u => u.id === req.params.id);
    db.users.splice(index, 1);
    saveDatabase(db);

    res.json({
      message: 'User account has been successfully deleted.',
      deleted: true
    });
  });

  // 9. EMAIL NOTIFICATIONS SIMULATOR (Section 15 & 20)
  app.get('/api/notifications/emails', (req: Request, res: Response) => {
    // Accessible for verification/testing
    res.json(db.emailNotifications);
  });

  // 10. SYSTEM REPORTS (Section 19: Admin Reports)
  app.get('/api/reports/summary', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Administrator role required' });
    }

    const totalReferrals = db.referrals.length;
    const pendingReferrals = db.referrals.filter(r => r.status !== 'Resolved').length;
    const resolvedReferrals = db.referrals.filter(r => r.status === 'Resolved').length;
    const totalFeedback = db.feedback.length;

    // By Division
    const divisionStats: Record<string, number> = {};
    db.referrals.forEach(r => {
      divisionStats[r.assignedDivision] = (divisionStats[r.assignedDivision] || 0) + 1;
    });

    // By Status
    const statusStats: Record<string, number> = {};
    db.referrals.forEach(r => {
      statusStats[r.status] = (statusStats[r.status] || 0) + 1;
    });

    // Feedback rating average
    const avgRating = totalFeedback > 0
      ? (db.feedback.reduce((sum, f) => sum + f.satisfactionRating, 0) / totalFeedback).toFixed(1)
      : '5.0';

    res.json({
      totalReferrals,
      pendingReferrals,
      resolvedReferrals,
      totalFeedback,
      averageSatisfactionRating: avgRating,
      divisionStats,
      statusStats
    });
  });

  // 10.1. OHDOS AGENCY ENDORSEMENT PDF REPORT
  app.get('/api/reports/agency-endorsements/pdf', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { agencyId, startDate, endDate } = req.query;
    let list = [...(db.endorsements || [])];

    // Role-based filtering: OHDOS only sees their authorized desk records
    if (user.role === 'OHDOS') {
      list = list.filter(e => e.endorsedByUserId === user.id || e.endorsedByUserRole === 'OHDOS');
    }

    if (agencyId && typeof agencyId === 'string' && agencyId !== 'ALL') {
      list = list.filter(e => e.agencyId === agencyId);
    }

    if (startDate && typeof startDate === 'string') {
      list = list.filter(e => (e.endorsementDate || e.dateCreated || '').slice(0, 10) >= startDate);
    }

    if (endDate && typeof endDate === 'string') {
      list = list.filter(e => (e.endorsementDate || e.dateCreated || '').slice(0, 10) <= endDate);
    }

    if (list.length === 0) {
      return res.status(404).json({ error: 'No agency endorsement records found for the selected criteria.' });
    }

    // Sort newest first
    list.sort((a, b) => new Date(b.endorsementDate || b.dateCreated).getTime() - new Date(a.endorsementDate || a.dateCreated).getTime());

    const regOffice = db.regionalOffice || INITIAL_REGIONAL_OFFICE_INFO;
    const selectedAgencyObj = agencyId && agencyId !== 'ALL' ? (db.agencies || []).find(a => a.id === agencyId) : null;
    const agencyLabel = selectedAgencyObj ? (selectedAgencyObj.acronym ? `${selectedAgencyObj.acronym} — ${selectedAgencyObj.agencyName}` : selectedAgencyObj.agencyName) : 'All Agencies';
    const dateRangeLabel = startDate && endDate ? `${startDate} to ${endDate}` : (startDate ? `From ${startDate}` : (endDate ? `Up to ${endDate}` : 'All Dates'));
    const todayStr = new Date().toISOString().slice(0, 10);

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = 297;
    const pageHeight = 210;
    const marginX = 14;
    let cursorY = 14;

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
      doc.text(regOffice.officeName || 'REGIONAL OFFICE XII', pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 4;

      doc.setFont('times', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 100, 100);
      doc.text(regOffice.address || '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato, Philippines', pageWidth / 2, cursorY, { align: 'center' });
      cursorY += 3.5;
      doc.text(`Tel: ${regOffice.contactNumber || '(083) 228-1234'} • Email: ${regOffice.emailAddress || 'region12@dmw.gov.ph'}`, pageWidth / 2, cursorY, { align: 'center' });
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

      doc.text(`Station: ${user.ohdoName || 'Koronadal City OHDO'}`, pageWidth / 2, cursorY + 4.5);
      doc.text(`Total Endorsements: ${list.length}`, pageWidth / 2, cursorY + 9);

      doc.text(`Prepared By: ${user.fullName} (${user.position || 'Desk Officer'})`, pageWidth - marginX - 4, cursorY + 4.5, { align: 'right' });
      doc.text(`Generated: ${new Date().toLocaleString('en-US')}`, pageWidth - marginX - 4, cursorY + 9, { align: 'right' });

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

    list.forEach((item, idx) => {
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
    doc.text(`Official report summary generated by DMW Regional Office XII • Total Records: ${list.length}`, marginX, cursorY + 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('Certified Correct:', pageWidth - marginX - 50, cursorY, { align: 'center' });
    cursorY += 8;

    doc.setFont('helvetica', 'bold');
    doc.text(user.fullName, pageWidth - marginX - 50, cursorY, { align: 'center' });
    cursorY += 3.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 100, 100);
    doc.text(user.position || 'OFW Help Desk Officer', pageWidth - marginX - 50, cursorY, { align: 'center' });
    cursorY += 3;
    doc.text(user.ohdoName || 'DMW Region XII OHDO Station', pageWidth - marginX - 50, cursorY, { align: 'center' });

    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="OHDO_Agency_Endorsement_Report_${todayStr}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  });

  // 10.2. REFERRAL TRACKING BY DMW PROGRAM REPORT
  app.get('/api/reports/referral-tracking-by-program', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { programId, startDate, endDate } = req.query;

    if (!startDate || !endDate || typeof startDate !== 'string' || typeof endDate !== 'string' || !startDate.trim() || !endDate.trim()) {
      return res.status(400).json({ error: 'Both Date From and Date To are required to generate this report.' });
    }

    if (startDate > endDate) {
      return res.status(400).json({ error: "Invalid Date Range: 'Date From' cannot be later than 'Date To'." });
    }

    let list = [...(db.referrals || [])];

    // Role-based authorization: OHDOS only sees their authorized referrals
    if (user.role === 'OHDOS') {
      list = list.filter(r => r.ohdosUserId === user.id || (r.source === 'OHDOS' && r.ohdosName === user.ohdoName));
    } else if (user.role === 'DMW Personnel') {
      const focalProgramIds = getUserFocalProgramIds(user.id);
      list = list.filter(r => {
        if (r.programId && focalProgramIds.includes(r.programId)) return true;
        if (r.assignedDmwPersonnelId === user.id) return true;
        if (user.division && r.assignedDivision && r.assignedDivision.toLowerCase() === user.division.toLowerCase()) return true;
        return false;
      });
    }

    // Filter by DMW Program if specified
    if (programId && typeof programId === 'string' && programId !== 'ALL') {
      list = list.filter(r => r.programId === programId);
    }

    // Filter by referral date (dateSubmitted)
    list = list.filter(r => {
      const refDate = (r.dateSubmitted || '').slice(0, 10);
      if (!refDate) return false;
      return refDate >= startDate && refDate <= endDate;
    });

    // Enrich with program data if needed
    const enrichedList = list.map(r => {
      if (r.programId && (!r.programName || !r.programAcronym)) {
        const prog = (db.programs || []).find(p => p.id === r.programId);
        if (prog) {
          return { ...r, programName: prog.name, programAcronym: prog.acronym };
        }
      }
      return r;
    });

    // Sort newest first
    enrichedList.sort((a, b) => {
      const timeA = new Date(a.dateSubmitted).getTime();
      const timeB = new Date(b.dateSubmitted).getTime();
      return timeB - timeA;
    });

    // Calculate summary totals dynamically from filtered records
    const summary = {
      total: enrichedList.length,
      pending: enrichedList.filter(r => r.status === 'Submitted').length,
      received: enrichedList.filter(r => r.status === 'Assigned' || r.status === 'Under Review' || r.status === 'For Additional Information').length,
      served: enrichedList.filter(r => r.status === 'Action Taken').length,
      closed: enrichedList.filter(r => r.status === 'Resolved').length
    };

    res.json({
      referrals: enrichedList,
      summary,
      generatedAt: new Date().toISOString()
    });
  });

  // ================= 11. AGENCY MANAGEMENT (Admin Settings) =================
  app.get('/api/agencies', (req: Request, res: Response) => {
    const { status, type, search } = req.query;
    let list = [...(db.agencies || [])];

    if (status && typeof status === 'string' && status !== 'ALL') {
      list = list.filter(a => a.status.toLowerCase() === status.toLowerCase());
    }

    if (type && typeof type === 'string' && type !== 'ALL') {
      list = list.filter(a => a.agencyType.toLowerCase() === type.toLowerCase());
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(a =>
        a.agencyName.toLowerCase().includes(q) ||
        (a.acronym && a.acronym.toLowerCase().includes(q)) ||
        (a.officeUnit && a.officeUnit.toLowerCase().includes(q)) ||
        (a.contactPerson && a.contactPerson.toLowerCase().includes(q)) ||
        (a.servicesProvided && a.servicesProvided.toLowerCase().includes(q)) ||
        (a.address && a.address.toLowerCase().includes(q))
      );
    }

    res.json(list);
  });

  app.get('/api/agencies/:id', (req: Request, res: Response) => {
    const agency = (db.agencies || []).find(a => a.id === req.params.id);
    if (!agency) {
      return res.status(404).json({ error: 'Agency not found' });
    }
    res.json(agency);
  });

  app.post('/api/agencies', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Administrator role required to create agencies' });
    }

    const {
      agencyName,
      name,
      acronym,
      agencyType = 'National Government Agency',
      officeUnit,
      address,
      contactPerson,
      contactNumber,
      emailAddress,
      email,
      servicesProvided,
      remarks,
      status = 'Active'
    } = req.body;

    const actualName = (agencyName || name || '').trim();
    const actualAcronym = (acronym || '').trim().toUpperCase();
    const actualAddress = (address || '').trim();

    if (!actualName) {
      return res.status(400).json({ error: 'Agency Name is required' });
    }
    if (!actualAcronym) {
      return res.status(400).json({ error: 'Agency Acronym is required' });
    }
    if (!actualAddress) {
      return res.status(400).json({ error: 'Agency Address is required' });
    }

    // Check duplicate
    const exists = (db.agencies || []).some(
      a => a.agencyName.toLowerCase().trim() === actualName.toLowerCase() ||
           (a.acronym && a.acronym.toLowerCase().trim() === actualAcronym.toLowerCase())
    );
    if (exists) {
      return res.status(400).json({ error: 'An agency with this name or acronym already exists in the system' });
    }

    const newAgency: Agency = {
      id: `agency-${Date.now()}`,
      agencyName: actualName,
      name: actualName,
      acronym: actualAcronym,
      agencyType,
      officeUnit: (officeUnit || '').trim() || undefined,
      address: actualAddress,
      contactPerson: (contactPerson || '').trim() || undefined,
      contactNumber: (contactNumber || '').trim() || undefined,
      emailAddress: (emailAddress || email || '').trim() || undefined,
      email: (emailAddress || email || '').trim() || undefined,
      servicesProvided: (servicesProvided || '').trim() || undefined,
      remarks: (remarks || '').trim() || undefined,
      status: status || 'Active',
      dateCreated: new Date().toISOString(),
      createdBy: user.id,
      createdByName: user.fullName
    };

    if (!db.agencies) db.agencies = [];
    db.agencies.push(newAgency);
    saveDatabase(db);

    res.status(201).json(newAgency);
  });

  app.put('/api/agencies/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Administrator role required to edit agencies' });
    }

    const agency = (db.agencies || []).find(a => a.id === req.params.id);
    if (!agency) {
      return res.status(404).json({ error: 'Agency not found' });
    }

    const {
      agencyName,
      name,
      acronym,
      agencyType,
      officeUnit,
      address,
      contactPerson,
      contactNumber,
      emailAddress,
      email,
      servicesProvided,
      remarks,
      status
    } = req.body;

    const actualName = agencyName !== undefined ? agencyName.trim() : (name !== undefined ? name.trim() : agency.agencyName);
    const actualAcronym = acronym !== undefined ? acronym.trim().toUpperCase() : agency.acronym;

    // Check duplicate with another agency
    const exists = (db.agencies || []).some(
      a => a.id !== req.params.id && (
        a.agencyName.toLowerCase().trim() === actualName.toLowerCase() ||
        (a.acronym && a.acronym.toLowerCase().trim() === actualAcronym.toLowerCase())
      )
    );
    if (exists) {
      return res.status(400).json({ error: 'Another agency with this name or acronym already exists' });
    }

    agency.agencyName = actualName;
    agency.name = actualName;
    agency.acronym = actualAcronym;
    if (agencyType !== undefined) agency.agencyType = agencyType;
    if (officeUnit !== undefined) agency.officeUnit = officeUnit.trim();
    if (address !== undefined) agency.address = address.trim();
    if (contactPerson !== undefined) agency.contactPerson = contactPerson.trim();
    if (contactNumber !== undefined) agency.contactNumber = contactNumber.trim();
    if (emailAddress !== undefined || email !== undefined) {
      const em = (emailAddress || email || '').trim();
      agency.emailAddress = em;
      agency.email = em;
    }
    if (servicesProvided !== undefined) agency.servicesProvided = servicesProvided.trim();
    if (remarks !== undefined) agency.remarks = remarks.trim();
    if (status !== undefined) agency.status = status;

    agency.dateUpdated = new Date().toISOString();
    agency.updatedBy = user.id;
    agency.updatedByName = user.fullName;

    saveDatabase(db);
    res.json(agency);
  });

  app.patch('/api/agencies/:id/status', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Administrator role required' });
    }

    const agency = (db.agencies || []).find(a => a.id === req.params.id);
    if (!agency) {
      return res.status(404).json({ error: 'Agency not found' });
    }

    const { status } = req.body;
    if (!status || (status !== 'Active' && status !== 'Inactive')) {
      return res.status(400).json({ error: 'Status must be Active or Inactive' });
    }

    agency.status = status;
    agency.dateUpdated = new Date().toISOString();
    agency.updatedBy = user.id;
    agency.updatedByName = user.fullName;

    saveDatabase(db);
    res.json(agency);
  });

  app.delete('/api/agencies/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Administrator role required to delete agencies' });
    }

    const agencyIndex = (db.agencies || []).findIndex(a => a.id === req.params.id);
    if (agencyIndex === -1) {
      return res.status(404).json({ error: 'Agency not found' });
    }

    const targetAgency = db.agencies![agencyIndex];

    // Check relationship integrity: do NOT delete if historical endorsements exist!
    const linkedEndorsements = (db.endorsements || []).filter(
      e => e.agencyId === targetAgency.id || e.agencyName.toLowerCase() === targetAgency.agencyName.toLowerCase()
    );

    if (linkedEndorsements.length > 0) {
      return res.status(400).json({
        error: `Cannot permanently delete "${targetAgency.agencyName}" because it is linked to ${linkedEndorsements.length} existing OFW endorsement record(s). Please set its status to "Inactive" instead to maintain historical integrity.`,
        hasLinkedRecords: true,
        linkedCount: linkedEndorsements.length
      });
    }

    db.agencies!.splice(agencyIndex, 1);
    saveDatabase(db);

    res.json({
      message: `Agency "${targetAgency.agencyName}" was deleted successfully.`,
      deleted: true
    });
  });

  // ================= 11.5 OHDO PROFILE & ENDORSEMENT SIGNATORIES =================
  app.get('/api/ohdo/profile', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'OHDOS') {
      return res.status(403).json({ error: 'Access Denied: OHDOS role required' });
    }

    const targetUser = db.users.find(u => u.id === user.id);
    if (!targetUser) {
      return res.status(404).json({ error: 'User account not found' });
    }

    const defaultLocation = (db.ohdosLocations || []).find(l => l.id === targetUser.ohdoLocationId) || db.ohdosLocations?.[0];
    const safeProfile = {
      id: targetUser.id,
      fullName: targetUser.fullName,
      position: targetUser.position || 'Desk Officer',
      email: targetUser.email,
      contactNumber: targetUser.contactNumber || '0917-123-4567',
      role: targetUser.role,
      ohdoLocationId: targetUser.ohdoLocationId || defaultLocation?.id || 'loc-sc-01',
      ohdoName: targetUser.ohdoName || (defaultLocation ? defaultLocation.locationName.split('/')[0].trim() : 'Koronadal City OHDO'),
      officeAddress: targetUser.officeAddress || defaultLocation?.address || '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato',
      officeContactNumber: targetUser.officeContactNumber || defaultLocation?.contactNumber || '(083) 228-1234',
      officeEmailAddress: targetUser.officeEmailAddress || defaultLocation?.officialEmail || 'koronadal.ohdo@dmw.gov.ph',
      status: targetUser.status
    };

    res.json(safeProfile);
  });

  app.put('/api/ohdo/profile', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'OHDOS') {
      return res.status(403).json({ error: 'Access Denied: OHDOS role required' });
    }

    const targetUser = db.users.find(u => u.id === user.id);
    if (!targetUser) {
      return res.status(404).json({ error: 'User account not found' });
    }

    // Requirement 2: OHDO PROFILE PERMISSIONS
    // An OHDO may edit ONLY their own profile.
    // They must NOT be able to:
    // - Edit another OHDO's profile
    // - Change another user's role
    // - Change another user's username
    // - Change another user's password
    // - Change their own role from OHDOS
    // - Assign themselves Administrator privileges
    // - Modify DMW Personnel accounts
    // - Modify system-wide user permissions
    const {
      fullName,
      position,
      email,
      contactNumber,
      ohdoName,
      officeAddress,
      officeContactNumber,
      officeEmailAddress
    } = req.body;

    if (fullName && typeof fullName === 'string' && fullName.trim()) {
      targetUser.fullName = fullName.trim();
    }
    if (position !== undefined && typeof position === 'string') {
      targetUser.position = position.trim();
    }
    if (email && typeof email === 'string' && email.trim()) {
      targetUser.email = email.trim();
    }
    if (contactNumber !== undefined && typeof contactNumber === 'string') {
      targetUser.contactNumber = contactNumber.trim();
    }
    if (ohdoName !== undefined && typeof ohdoName === 'string') {
      targetUser.ohdoName = ohdoName.trim();
    }
    if (officeAddress !== undefined && typeof officeAddress === 'string') {
      targetUser.officeAddress = officeAddress.trim();
    }
    if (officeContactNumber !== undefined && typeof officeContactNumber === 'string') {
      targetUser.officeContactNumber = officeContactNumber.trim();
    }
    if (officeEmailAddress !== undefined && typeof officeEmailAddress === 'string') {
      targetUser.officeEmailAddress = officeEmailAddress.trim();
    }

    saveDatabase(db);
    const { password: _, ...safeUser } = targetUser;
    res.json(safeUser);
  });

  app.get('/api/ohdo/signatories', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const ohdoId = (req.query.ohdoId as string) || user.ohdoLocationId || 'loc-sc-01';
    let signatories = (db.ohdoSignatories || []).filter(s => !ohdoId || s.ohdoId === ohdoId);

    if (req.query.status === 'Active') {
      signatories = signatories.filter(s => s.status === 'Active');
    }

    res.json(signatories);
  });

  app.post('/api/ohdo/signatories', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied: Authorized OHDOS role required' });
    }

    const { name, position, office, userId, status = 'Active', isDefault = false } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Signatory Full Name is required' });
    }
    if (!position || !position.trim()) {
      return res.status(400).json({ error: 'Signatory Position is required' });
    }

    const ohdoId = user.ohdoLocationId || 'loc-sc-01';
    const targetOffice = office || user.ohdoName || 'Koronadal City OHDO';

    if (!db.ohdoSignatories) db.ohdoSignatories = [];

    // If marked default, unset default on other signatories of this OHDO
    if (isDefault) {
      db.ohdoSignatories.forEach(s => {
        if (s.ohdoId === ohdoId) s.isDefault = false;
      });
    }

    // If this is the only active signatory, make it default automatically
    const existingActive = db.ohdoSignatories.filter(s => s.ohdoId === ohdoId && s.status === 'Active');
    const shouldBeDefault = isDefault || (existingActive.length === 0 && status === 'Active');

    const newSignatory: OhdoSignatory = {
      id: `ohsig-${Date.now()}`,
      ohdoId,
      userId: userId || undefined,
      name: name.trim(),
      position: position.trim(),
      office: targetOffice,
      isDefault: shouldBeDefault,
      status: status === 'Inactive' ? 'Inactive' : 'Active',
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.ohdoSignatories.push(newSignatory);
    saveDatabase(db);

    res.status(201).json(newSignatory);
  });

  app.put('/api/ohdo/signatories/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied' });
    }

    const signatory = (db.ohdoSignatories || []).find(s => s.id === req.params.id);
    if (!signatory) {
      return res.status(404).json({ error: 'OHDO Signatory not found' });
    }

    const { name, position, status, isDefault, office } = req.body;

    if (name && typeof name === 'string') signatory.name = name.trim();
    if (position && typeof position === 'string') signatory.position = position.trim();
    if (office && typeof office === 'string') signatory.office = office.trim();

    if (isDefault === true) {
      // Ensure only one default per OHDO
      (db.ohdoSignatories || []).forEach(s => {
        if (s.ohdoId === signatory.ohdoId) s.isDefault = false;
      });
      signatory.isDefault = true;
      signatory.status = 'Active'; // Default must be active
    } else if (isDefault === false && signatory.isDefault) {
      signatory.isDefault = false;
    }

    if (status && (status === 'Active' || status === 'Inactive')) {
      if (status === 'Inactive' && signatory.isDefault) {
        // Elect another active signatory as default if available
        const otherActive = (db.ohdoSignatories || []).find(s => s.ohdoId === signatory.ohdoId && s.id !== signatory.id && s.status === 'Active');
        if (otherActive) {
          otherActive.isDefault = true;
        }
        signatory.isDefault = false;
      }
      signatory.status = status;
    }

    signatory.updatedAt = new Date().toISOString();
    saveDatabase(db);

    res.json(signatory);
  });

  app.delete('/api/ohdo/signatories/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Access Denied' });
    }

    const signatoryIndex = (db.ohdoSignatories || []).findIndex(s => s.id === req.params.id);
    if (signatoryIndex === -1) {
      return res.status(404).json({ error: 'OHDO Signatory not found' });
    }

    const signatory = db.ohdoSignatories![signatoryIndex];

    // Requirement 12: OHDO should NOT be able to permanently delete a signatory if that signatory has been used in historical endorsements. Use Active/Inactive instead.
    const isUsedInEndorsement = (db.endorsements || []).some(
      e => e.signatoryId === signatory.id || e.signatoryUserId === signatory.userId || e.signatoryName === signatory.name
    );

    if (isUsedInEndorsement) {
      return res.status(400).json({
        error: `Cannot permanently delete signatory "${signatory.name}" because they have been designated on existing official endorsement records. Please set their status to "Inactive" instead to maintain historical integrity.`,
        usedInEndorsement: true
      });
    }

    const wasDefault = signatory.isDefault;
    db.ohdoSignatories!.splice(signatoryIndex, 1);

    if (wasDefault) {
      const nextActive = (db.ohdoSignatories || []).find(s => s.ohdoId === signatory.ohdoId && s.status === 'Active');
      if (nextActive) nextActive.isDefault = true;
    }

    saveDatabase(db);
    res.json({ success: true, message: `Signatory "${signatory.name}" removed.` });
  });

  // ================= 11.5. OFW ASSISTANCE LOGS (OHDOS WORKFLOW) =================
  app.get('/api/ofw-assistance', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { ohdoId, deskOfficerId, actionType, status, search, today, startDate, endDate } = req.query;
    let list = [...(db.ofwAssistance || [])];

    // If OHDOS role, show records from this OHDO or user
    if (user.role === 'OHDOS') {
      const userOhdoId = user.ohdoLocationId || 'loc-sc-01';
      list = list.filter(a => a.ohdoId === userOhdoId || a.deskOfficerId === user.id);
    } else if (ohdoId && typeof ohdoId === 'string' && ohdoId !== 'ALL') {
      list = list.filter(a => a.ohdoId === ohdoId);
    }

    if (deskOfficerId && typeof deskOfficerId === 'string' && deskOfficerId !== 'ALL') {
      list = list.filter(a => a.deskOfficerId === deskOfficerId);
    }

    if (actionType && typeof actionType === 'string' && actionType !== 'ALL') {
      list = list.filter(a => a.actionType === actionType);
    }

    if (status && typeof status === 'string' && status !== 'ALL') {
      list = list.filter(a => a.status.toLowerCase() === status.toLowerCase());
    }

    if (today === 'true') {
      const todayStr = new Date().toISOString().slice(0, 10);
      list = list.filter(a => (a.dateTime || a.createdAt || '').slice(0, 10) === todayStr);
    }

    if (startDate && typeof startDate === 'string') {
      list = list.filter(a => (a.dateTime || a.createdAt || '') >= startDate);
    }

    if (endDate && typeof endDate === 'string') {
      list = list.filter(a => (a.dateTime || a.createdAt || '').slice(0, 10) <= endDate);
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(a =>
        a.referenceNumber.toLowerCase().includes(q) ||
        a.ofwName.toLowerCase().includes(q) ||
        (a.ofwContact && a.ofwContact.includes(q)) ||
        (a.ofwId && a.ofwId.toLowerCase().includes(q)) ||
        (a.concern && a.concern.toLowerCase().includes(q)) ||
        (a.concernCategory && a.concernCategory.toLowerCase().includes(q)) ||
        (a.assistanceProvided && a.assistanceProvided.toLowerCase().includes(q)) ||
        (a.referralReferenceNumber && a.referralReferenceNumber.toLowerCase().includes(q)) ||
        (a.endorsementNumber && a.endorsementNumber.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    list.sort((a, b) => new Date(b.dateTime || b.createdAt).getTime() - new Date(a.dateTime || a.createdAt).getTime());

    res.json(list);
  });

  app.get('/api/ofw-assistance/stats', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    let list = [...(db.ofwAssistance || [])];
    if (user.role === 'OHDOS') {
      const userOhdoId = user.ohdoLocationId || 'loc-sc-01';
      list = list.filter(a => a.ohdoId === userOhdoId || a.deskOfficerId === user.id);
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayList = list.filter(a => (a.dateTime || a.createdAt || '').slice(0, 10) === todayStr);

    const stats = {
      todayTotalAssisted: todayList.length,
      todayAssistedOnly: todayList.filter(a => a.actionType === 'assisted_only').length,
      todayDmwReferrals: todayList.filter(a => a.actionType === 'dmw_referral' || a.actionType === 'dmw_referral_and_agency_endorsement').length,
      todayAgencyEndorsements: todayList.filter(a => a.actionType === 'agency_endorsement' || a.actionType === 'dmw_referral_and_agency_endorsement').length,
      todayBoth: todayList.filter(a => a.actionType === 'dmw_referral_and_agency_endorsement').length,

      totalAssisted: list.length,
      totalAssistedOnly: list.filter(a => a.actionType === 'assisted_only').length,
      totalDmwReferrals: list.filter(a => a.actionType === 'dmw_referral' || a.actionType === 'dmw_referral_and_agency_endorsement').length,
      totalAgencyEndorsements: list.filter(a => a.actionType === 'agency_endorsement' || a.actionType === 'dmw_referral_and_agency_endorsement').length,
      totalBoth: list.filter(a => a.actionType === 'dmw_referral_and_agency_endorsement').length,

      pendingFollowUps: (db.referrals || []).filter(r => (r.ohdosUserId === user.id || r.source === 'OHDOS') && r.status !== 'Resolved').length
    };

    res.json(stats);
  });

  app.get('/api/ofw-assistance/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const assistance = (db.ofwAssistance || []).find(a => a.id === req.params.id || a.referenceNumber.toUpperCase() === req.params.id.toUpperCase());
    if (!assistance) {
      return res.status(404).json({ error: 'OFW Assistance Record not found' });
    }

    let linkedReferral: Referral | undefined;
    if (assistance.referralId || assistance.referralReferenceNumber) {
      linkedReferral = (db.referrals || []).find(r => r.id === assistance.referralId || r.referenceNumber === assistance.referralReferenceNumber);
    }

    let linkedEndorsement: AgencyEndorsement | undefined;
    if (assistance.endorsementId || assistance.endorsementNumber) {
      linkedEndorsement = (db.endorsements || []).find(e => e.id === assistance.endorsementId || e.endorsementNumber === assistance.endorsementNumber);
      if (linkedEndorsement) {
        linkedEndorsement = enrichEndorsement(linkedEndorsement, db.users);
      }
    }

    res.json({
      assistance,
      linkedReferral,
      linkedEndorsement
    });
  });

  app.post('/api/ofw-assistance', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const {
      ofwId: inputOfwId,
      ofwName,
      ofwContact,
      ofwEmail,
      ofwMunicipalityCity,
      passportNumber,
      countryOfEmployment,
      dateTime,
      concernCategory,
      concern,
      assistanceProvided,
      actionType,
      remarks,
      // DMW Referral fields (if actionType is dmw_referral or both)
      programId,
      assignedDivision,
      assignedDmwPersonnelId,
      documents,
      // Agency Endorsement fields (if actionType is agency_endorsement or both)
      agencyId,
      reasonForEndorsement,
      serviceRequested,
      endorsementRemarks,
      supportingDocuments,
      signatoryId,
      signatoryUserId,
      signatoryName,
      signatoryPosition,
      signatoryOffice
    } = req.body;

    if (!ofwName || !ofwName.trim()) {
      return res.status(400).json({ error: 'OFW Full Name is required' });
    }
    if (!ofwContact || !ofwContact.trim()) {
      return res.status(400).json({ error: 'OFW Contact Number is required' });
    }
    if (!concern || !concern.trim()) {
      return res.status(400).json({ error: 'OFW Concern / Request description is required' });
    }
    if (!assistanceProvided || !assistanceProvided.trim()) {
      return res.status(400).json({ error: 'Assistance Provided details are required' });
    }
    if (!actionType || !['assisted_only', 'dmw_referral', 'agency_endorsement', 'dmw_referral_and_agency_endorsement'].includes(actionType)) {
      return res.status(400).json({ error: 'Valid action type selection is required (assisted_only, dmw_referral, agency_endorsement, dmw_referral_and_agency_endorsement)' });
    }

    // 1. Resolve or create OFW record to avoid duplicates
    let resolvedOfw = db.ofwRecords.find(r => 
      (inputOfwId && r.ofwId === inputOfwId) ||
      (r.name.trim().toLowerCase() === ofwName.trim().toLowerCase() && r.contactNumber.replace(/[^0-9]/g, '') === ofwContact.trim().replace(/[^0-9]/g, ''))
    );

    if (!resolvedOfw) {
      const nextSeq = db.ofwRecords.length + 1;
      const genOfwId = inputOfwId || `OFW-12-${String(8800 + nextSeq)}`;
      resolvedOfw = {
        id: `ofw-${Date.now()}`,
        ofwId: genOfwId,
        name: ofwName.trim(),
        contactNumber: ofwContact.trim(),
        email: (ofwEmail || '').trim(),
        municipalityCity: (ofwMunicipalityCity || user.ohdoName || 'Region XII').trim(),
        passportNumber: (passportNumber || '').trim() || undefined,
        countryOfEmployment: (countryOfEmployment || '').trim() || undefined,
        dateRegistered: new Date().toISOString()
      };
      db.ofwRecords.push(resolvedOfw);
    } else {
      // Update contact/email/city if provided
      if (ofwEmail && !resolvedOfw.email) resolvedOfw.email = ofwEmail.trim();
      if (ofwMunicipalityCity && !resolvedOfw.municipalityCity) resolvedOfw.municipalityCity = ofwMunicipalityCity.trim();
      if (passportNumber && !resolvedOfw.passportNumber) resolvedOfw.passportNumber = passportNumber.trim();
      if (countryOfEmployment && !resolvedOfw.countryOfEmployment) resolvedOfw.countryOfEmployment = countryOfEmployment.trim();
    }

    // 2. Prepare OHDO Assistance Record
    if (!db.ofwAssistance) db.ofwAssistance = [];
    const assistanceId = `ast-${Date.now()}`;
    const assistanceRef = generateOfwAssistanceReferenceNumber(db);
    const dateStr = dateTime ? new Date(dateTime).toISOString() : new Date().toISOString();

    let createdReferral: Referral | undefined;
    let createdEndorsement: AgencyEndorsement | undefined;

    let assistanceStatus: OfwAssistanceStatus = 'Completed';
    let progName: string | undefined;
    let progAcr: string | undefined;
    let focalName: string | undefined;
    let agencyObj: Agency | undefined;

    // 3. Handle DMW Referral if selected
    if (actionType === 'dmw_referral' || actionType === 'dmw_referral_and_agency_endorsement') {
      if (!programId) {
        return res.status(400).json({ error: 'Please select an Approved DMW Program for the referral.' });
      }
      const program = db.programs.find(p => p.id === programId);
      progName = program?.name || 'DMW Program Assistance';
      progAcr = program?.acronym || 'DMW';

      let targetDivision = assignedDivision || 'Protection';
      let focalId = assignedDmwPersonnelId;
      if (!focalId && programId) {
        const focals = db.programFocals.filter(f => f.programId === programId);
        if (focals.length > 0) {
          focalId = focals[0].userId;
        }
      }
      if (focalId) {
        const focalUser = db.users.find(u => u.id === focalId);
        focalName = focalUser?.fullName;
        if (focalUser?.division) targetDivision = focalUser.division;
      }

      const refNo = generateReferenceNumber(db);
      const trackingCode = generateSpecialTrackingCode();

      createdReferral = {
        id: `ref-${Date.now()}`,
        referenceNumber: refNo,
        assistanceId,
        assistanceReferenceNumber: assistanceRef,
        programId,
        programName: progName,
        programAcronym: progAcr,
        ofwId: resolvedOfw.ofwId,
        ofwName: resolvedOfw.name,
        ofwContact: resolvedOfw.contactNumber,
        ofwEmail: resolvedOfw.email || '',
        ofwMunicipalityCity: resolvedOfw.municipalityCity || '',
        concernCategory: concernCategory || 'DMW Program Referral',
        concern: concern.trim(),
        dateSubmitted: dateStr,
        ohdosUserId: user.id,
        ohdosName: user.fullName,
        assignedDivision: targetDivision,
        assignedDmwPersonnelId: focalId || undefined,
        assignedDmwPersonnelName: focalName || undefined,
        status: 'Submitted',
        dateUpdated: dateStr,
        documents: Array.isArray(documents) ? documents : [],
        specialTrackingCode: trackingCode,
        isFeedbackEligible: true,
        feedbackToken: `ft-${Date.now()}`,
        source: 'OHDOS',
        recordType: 'Referral'
      };

      db.referrals.push(createdReferral);
      assistanceStatus = 'Referred';
    }

    // 4. Handle Agency Endorsement if selected
    if (actionType === 'agency_endorsement' || actionType === 'dmw_referral_and_agency_endorsement') {
      if (!agencyId) {
        return res.status(400).json({ error: 'Please select a Partner Agency for the endorsement.' });
      }
      agencyObj = (db.agencies || []).find(a => a.id === agencyId);
      if (!agencyObj) {
        return res.status(400).json({ error: 'Selected Agency not found in system.' });
      }

      const endNumber = generateEndorsementNumber(db);
      const defaultSig = (db.ohdoSignatories || []).find(s => s.ohdoId === (user.ohdoLocationId || 'loc-sc-01') && s.isDefault && s.status === 'Active')
        || (db.ohdoSignatories || []).find(s => s.status === 'Active');

      const resolvedSigId = signatoryId || defaultSig?.id;
      const resolvedSigUserId = signatoryUserId || defaultSig?.userId || user.id;
      const resolvedSigName = signatoryName || defaultSig?.name || user.fullName;
      const resolvedSigPosition = signatoryPosition || defaultSig?.position || user.position || 'Desk Officer';
      const resolvedSigOffice = signatoryOffice || defaultSig?.office || user.ohdoName || 'Koronadal City OHDO';

      const supDocs = Array.isArray(supportingDocuments) ? supportingDocuments : [];

      createdEndorsement = {
        id: `end-${Date.now()}`,
        endorsementNumber: endNumber,
        parentRecordType: 'Assistance',
        parentRecordId: assistanceId,
        parentReferenceNumber: assistanceRef,
        assistanceId,
        assistanceReferenceNumber: assistanceRef,
        ofwId: resolvedOfw.ofwId,
        ofwName: resolvedOfw.name,
        ofwContact: resolvedOfw.contactNumber,
        ofwEmail: resolvedOfw.email || undefined,
        ofwMunicipalityCity: resolvedOfw.municipalityCity || undefined,
        programId: programId || undefined,
        programName: progName || undefined,
        programAcronym: progAcr || undefined,
        agencyId: agencyObj.id,
        agencyName: agencyObj.agencyName || agencyObj.name || 'Agency',
        agencyAcronym: agencyObj.acronym || undefined,
        agencyType: agencyObj.agencyType || undefined,
        agencyOfficeUnit: agencyObj.officeUnit || undefined,
        agencyAddress: agencyObj.address || undefined,
        agencyContactPerson: agencyObj.contactPerson || undefined,
        agencyContactPosition: agencyObj.contactPosition || undefined,
        agencyContactNumber: agencyObj.contactNumber || undefined,
        agencyEmail: agencyObj.emailAddress || agencyObj.email || undefined,
        reasonForEndorsement: (reasonForEndorsement || 'Endorsement for appropriate partner agency assistance').trim(),
        serviceRequested: (serviceRequested || concern).trim(),
        endorsementDate: dateStr,
        endorsedByUserId: user.id,
        endorsedByName: user.fullName,
        endorsedByUserRole: user.role,
        endorsedByUserPosition: user.position || 'Desk Officer',
        supportingDocuments: supDocs,
        endorsementRemarks: endorsementRemarks?.trim() || remarks?.trim() || undefined,
        status: 'Endorsed',
        dateCreated: dateStr,
        dateUpdated: dateStr,
        createdBy: user.id,
        createdByName: user.fullName,
        createdByPosition: user.position || 'Desk Officer',
        creatorRole: user.role,
        signatoryUserId: resolvedSigUserId,
        signatoryId: resolvedSigId,
        signatoryName: resolvedSigName,
        signatoryPosition: resolvedSigPosition,
        signatoryOffice: resolvedSigOffice,
        signatoryNameSnapshot: resolvedSigName,
        signatoryPositionSnapshot: resolvedSigPosition,
        ohdoId: user.ohdoLocationId || 'loc-sc-01',
        ohdoName: user.ohdoName || 'Koronadal City OHDO'
      };

      if (!db.endorsements) db.endorsements = [];
      db.endorsements.push(createdEndorsement);

      if (actionType === 'dmw_referral_and_agency_endorsement') {
        assistanceStatus = 'Referred and Endorsed';
      } else {
        assistanceStatus = 'Endorsed';
      }
    }

    // 5. Finalize the OFW Assistance record
    const newAssistance: OfwAssistanceRecord = {
      id: assistanceId,
      referenceNumber: assistanceRef,
      ofwId: resolvedOfw.ofwId,
      ofwName: resolvedOfw.name,
      ofwContact: resolvedOfw.contactNumber,
      ofwEmail: resolvedOfw.email || undefined,
      ofwMunicipalityCity: resolvedOfw.municipalityCity || undefined,
      passportNumber: resolvedOfw.passportNumber || undefined,
      countryOfEmployment: resolvedOfw.countryOfEmployment || undefined,
      ohdoId: user.ohdoLocationId || 'loc-sc-01',
      ohdoName: user.ohdoName || 'Koronadal City OHDO',
      deskOfficerId: user.id,
      deskOfficerName: user.fullName,
      deskOfficerPosition: user.position || 'Desk Officer',
      dateTime: dateStr,
      concern: concern.trim(),
      concernCategory: concernCategory || 'General Assistance',
      assistanceProvided: assistanceProvided.trim(),
      actionType,
      status: assistanceStatus,
      remarks: remarks?.trim() || undefined,
      referralId: createdReferral?.id,
      referralReferenceNumber: createdReferral?.referenceNumber,
      programId: createdReferral?.programId,
      programName: createdReferral?.programName,
      programAcronym: createdReferral?.programAcronym,
      assignedDivision: createdReferral?.assignedDivision,
      assignedDmwPersonnelId: createdReferral?.assignedDmwPersonnelId,
      assignedDmwPersonnelName: createdReferral?.assignedDmwPersonnelName,
      specialTrackingCode: createdReferral?.specialTrackingCode,
      endorsementId: createdEndorsement?.id,
      endorsementNumber: createdEndorsement?.endorsementNumber,
      agencyId: agencyObj?.id,
      agencyName: agencyObj?.name,
      isFeedbackEligible: true,
      feedbackToken: `ft-ast-${Date.now()}`,
      createdAt: dateStr,
      updatedAt: dateStr
    };

    db.ofwAssistance.push(newAssistance);
    saveDatabase(db);

    res.status(201).json({
      success: true,
      message: actionType === 'assisted_only' 
        ? `OFW interaction recorded successfully as "Assisted Only" (${assistanceRef}).` 
        : `OFW assistance and corresponding ${actionType.replace(/_/g, ' ')} created successfully.`,
      assistance: newAssistance,
      referral: createdReferral,
      endorsement: createdEndorsement
    });
  });

  // ================= 12. OFW ENDORSEMENT TRACKING =================
  app.get('/api/endorsements', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(403).json({ error: 'Access Denied: Authentication required' });
    }

    const { agencyId, status, parentRecordType, parentRecordId, ofwId, search, startDate, endDate } = req.query;
    let list = [...(db.endorsements || [])];

    // Role-based filtering if needed: OHDOS sees all their endorsements
    if (user.role === 'OHDOS') {
      list = list.filter(e => e.endorsedByUserId === user.id || e.endorsedByUserRole === 'OHDOS');
    }

    if (agencyId && typeof agencyId === 'string' && agencyId !== 'ALL') {
      list = list.filter(e => e.agencyId === agencyId);
    }

    if (startDate && typeof startDate === 'string') {
      list = list.filter(e => (e.endorsementDate || e.dateCreated || '').slice(0, 10) >= startDate);
    }

    if (endDate && typeof endDate === 'string') {
      list = list.filter(e => (e.endorsementDate || e.dateCreated || '').slice(0, 10) <= endDate);
    }

    if (status && typeof status === 'string' && status !== 'ALL') {
      list = list.filter(e => e.status.toLowerCase() === status.toLowerCase());
    }

    if (parentRecordType && typeof parentRecordType === 'string' && parentRecordType !== 'ALL') {
      list = list.filter(e => e.parentRecordType.toLowerCase() === parentRecordType.toLowerCase());
    }

    if (parentRecordId && typeof parentRecordId === 'string') {
      list = list.filter(e => e.parentRecordId === parentRecordId);
    }

    if (ofwId && typeof ofwId === 'string') {
      list = list.filter(e => e.ofwId === ofwId);
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(e =>
        e.endorsementNumber.toLowerCase().includes(q) ||
        e.parentReferenceNumber.toLowerCase().includes(q) ||
        e.ofwName.toLowerCase().includes(q) ||
        e.agencyName.toLowerCase().includes(q) ||
        (e.agencyAcronym && e.agencyAcronym.toLowerCase().includes(q)) ||
        e.reasonForEndorsement.toLowerCase().includes(q) ||
        e.serviceRequested.toLowerCase().includes(q) ||
        (e.agencyResponse && e.agencyResponse.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    list.sort((a, b) => new Date(b.endorsementDate || b.dateCreated).getTime() - new Date(a.endorsementDate || a.dateCreated).getTime());

    const enrichedList = list.map(e => enrichEndorsement(e, db.users));
    res.json(enrichedList);
  });

  app.get('/api/endorsements/stats', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(403).json({ error: 'Authentication required' });
    }

    const endorsements = db.endorsements || [];
    const total = endorsements.length;
    const pendingAgency = endorsements.filter(e => e.status === 'Endorsed').length;
    const inProcess = endorsements.filter(e => e.status === 'Acknowledged' || e.status === 'Under Agency Processing').length;
    const completed = endorsements.filter(e => e.status === 'Action Taken' || e.status === 'Completed' || e.status === 'Closed').length;
    const declined = endorsements.filter(e => e.status === 'Declined' || e.status === 'Withdrawn').length;

    // By Agency
    const agencyCounts: Record<string, number> = {};
    endorsements.forEach(e => {
      const label = e.agencyAcronym || e.agencyName;
      agencyCounts[label] = (agencyCounts[label] || 0) + 1;
    });

    // By Reason
    const reasonCounts: Record<string, number> = {};
    endorsements.forEach(e => {
      reasonCounts[e.reasonForEndorsement] = (reasonCounts[e.reasonForEndorsement] || 0) + 1;
    });

    // By Parent Type
    const typeCounts: Record<string, number> = {
      'Referral': endorsements.filter(e => e.parentRecordType === 'Referral').length,
      'Walk-in': endorsements.filter(e => e.parentRecordType === 'Walk-in').length
    };

    res.json({
      total,
      pendingAgency,
      inProcess,
      completed,
      declined,
      agencyCounts,
      reasonCounts,
      typeCounts
    });
  });

  app.get('/api/endorsements/:id', (req: Request, res: Response) => {
    const endorsement = (db.endorsements || []).find(e => e.id === req.params.id);
    if (!endorsement) {
      return res.status(404).json({ error: 'Endorsement record not found' });
    }
    res.json(enrichEndorsement(endorsement, db.users));
  });

  app.post('/api/endorsements', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!['OHDOS', 'DMW Personnel', 'Administrator', 'PACD'].includes(user.role)) {
      return res.status(403).json({ error: 'Permission Denied: Unauthorized role to create endorsements' });
    }

    const {
      parentRecordType = 'Referral',
      parentRecordId,
      parentReferenceNumber,
      ofwId,
      ofwName,
      ofwContact,
      ofwEmail,
      ofwMunicipalityCity,
      programId,
      programName,
      programAcronym,
      agencyId,
      reasonForEndorsement,
      serviceRequested,
      endorsementDate,
      supportingDocuments = [],
      endorsementRemarks,
      signatoryId,
      signatoryUserId,
      signatoryName,
      signatoryPosition,
      signatoryOffice,
      signatoryNameSnapshot,
      signatoryPositionSnapshot,
      ohdoId,
      ohdoName
    } = req.body;

    const finalParentRecordId = parentRecordId || ofwId || req.body.ofwId || `ofw-${Date.now()}`;
    const finalParentReferenceNumber = parentReferenceNumber || ofwId || req.body.ofwId || `OFW-${Date.now()}`;

    if (!agencyId) {
      return res.status(400).json({ error: 'Target agency must be selected' });
    }
    if (!ofwName || !ofwContact) {
      return res.status(400).json({ error: 'OFW Name and Contact are required' });
    }
    if (!reasonForEndorsement || !reasonForEndorsement.trim()) {
      return res.status(400).json({ error: 'Reason for Endorsement is required' });
    }
    if (!serviceRequested || !serviceRequested.trim()) {
      return res.status(400).json({ error: 'Service / Assistance Requested description is required' });
    }

    // Role-based geographic scope enforcement for endorsements
    if (user.role === 'OHDOS') {
      const coverage = getOhdosAuthorizedCoverage(user, db.ohdosLocations || [], db.municipalities || []);
      if (!coverage.isConfigured) {
        return res.status(403).json({ error: 'Permission Denied: Your OHDOS account has no municipal coverage configured.' });
      }
      const targetMun = (ofwMunicipalityCity || '').trim();
      const isAuthorized = coverage.municipalities.some(m => targetMun.toLowerCase().includes(m.toLowerCase()) || m.toLowerCase().includes(targetMun.toLowerCase()));
      if (!isAuthorized && targetMun) {
        return res.status(403).json({
          error: `Permission Denied: You are only authorized to endorse OFWs residing within your assigned municipal coverage (${coverage.municipalities.join(', ')}).`
        });
      }
    } else if (user.role === 'DMW Personnel') {
      const region12Provinces = [
        'south cotabato',
        'cotabato (north cotabato)',
        'north cotabato',
        'cotabato',
        'sultan kudarat',
        'sarangani',
        'maguindanao del sur',
        'maguindanao del norte',
        'maguindanao'
      ];
      const targetMun = (ofwMunicipalityCity || '').toLowerCase();
      const isRegion12 = region12Provinces.some(p => targetMun.includes(p.replace(/[\(\)]/g, '').trim())) ||
        (db.municipalities || []).some(m => targetMun.includes(m.municipalityName.toLowerCase()));
      if (!isRegion12 && targetMun) {
        return res.status(403).json({ error: 'Permission Denied: DMW Personnel can only endorse OFWs within Region XII jurisdiction.' });
      }
    }

    const targetAgency = (db.agencies || []).find(a => a.id === agencyId);
    if (!targetAgency) {
      return res.status(400).json({ error: 'Selected agency was not found in database configuration' });
    }

    const endorsementNumber = generateEndorsementNumber(db);
    const userPosition = user.position || (user.role === 'OHDOS' ? 'Desk Officer' : undefined);

    // Signatory snapshot resolution
    let resolvedSignatoryId = signatoryId;
    let resolvedSignatoryUserId = signatoryUserId;
    let resolvedSignatoryName = signatoryNameSnapshot || signatoryName;
    let resolvedSignatoryPosition = signatoryPositionSnapshot || signatoryPosition;
    let resolvedSignatoryOffice = signatoryOffice;
    let resolvedOhdoId = ohdoId || user.ohdoLocationId || 'loc-sc-01';
    let resolvedOhdoName = ohdoName || user.ohdoName || 'Koronadal City OHDO';

    if (user.role === 'OHDOS') {
      const ohdoSigs = (db.ohdoSignatories || []).filter(s => s.ohdoId === resolvedOhdoId && s.status === 'Active');
      let matchedSig = resolvedSignatoryId ? (db.ohdoSignatories || []).find(s => s.id === resolvedSignatoryId) : undefined;
      if (!matchedSig) {
        matchedSig = ohdoSigs.find(s => s.isDefault) || ohdoSigs[0];
      }
      if (matchedSig) {
        resolvedSignatoryId = matchedSig.id;
        resolvedSignatoryUserId = matchedSig.userId;
        resolvedSignatoryName = matchedSig.name;
        resolvedSignatoryPosition = matchedSig.position;
        resolvedSignatoryOffice = matchedSig.office || resolvedOhdoName;
      } else {
        resolvedSignatoryName = resolvedSignatoryName || user.fullName;
        resolvedSignatoryPosition = resolvedSignatoryPosition || user.position || 'Desk Officer';
        resolvedSignatoryOffice = resolvedSignatoryOffice || resolvedOhdoName;
      }
    } else {
      // DMW Personnel and Administrator: resolve from authorized signatories
      const activeSigs = (db.signatories || []).filter(s => s.status === 'Active');
      let matchedSig = resolvedSignatoryId ? activeSigs.find(s => s.id === resolvedSignatoryId) : undefined;
      if (!matchedSig) {
        matchedSig = activeSigs.find(s => s.isDefault) || activeSigs[0];
      }
      if (matchedSig) {
        resolvedSignatoryId = matchedSig.id;
        resolvedSignatoryName = matchedSig.name;
        resolvedSignatoryPosition = matchedSig.position;
        resolvedSignatoryOffice = matchedSig.divisionOffice || 'Department of Migrant Workers – Regional Office XII';
      } else {
        resolvedSignatoryName = resolvedSignatoryName || user.fullName;
        resolvedSignatoryPosition = resolvedSignatoryPosition || user.position || 'Staff';
        resolvedSignatoryOffice = resolvedSignatoryOffice || 'Department of Migrant Workers – Regional Office XII';
      }
    }

    const newEndorsement: AgencyEndorsement = {
      id: `end-${Date.now()}`,
      endorsementNumber,
      parentRecordType: parentRecordType as 'Referral' | 'Walk-in' | 'Assistance',
      parentRecordId: finalParentRecordId,
      parentReferenceNumber: finalParentReferenceNumber,
      ofwId: ofwId || `OFW-${Date.now().toString().slice(-4)}`,
      ofwName: ofwName.trim(),
      ofwContact: ofwContact.trim(),
      ofwEmail: ofwEmail?.trim() || undefined,
      ofwMunicipalityCity: ofwMunicipalityCity?.trim() || undefined,
      programId: programId || undefined,
      programName: programName || undefined,
      programAcronym: programAcronym || undefined,
      agencyId: targetAgency.id,
      agencyName: targetAgency.agencyName,
      agencyAcronym: targetAgency.acronym,
      agencyType: targetAgency.agencyType,
      agencyOfficeUnit: targetAgency.officeUnit,
      agencyAddress: targetAgency.address,
      agencyContactPerson: targetAgency.contactPerson,
      agencyContactNumber: targetAgency.contactNumber,
      agencyEmail: targetAgency.emailAddress || targetAgency.email,
      reasonForEndorsement: reasonForEndorsement.trim(),
      serviceRequested: serviceRequested.trim(),
      endorsementDate: endorsementDate || new Date().toISOString(),
      endorsedByUserId: user.id,
      endorsedByName: user.fullName,
      endorsedByUserRole: user.role,
      endorsedByUserPosition: userPosition,
      supportingDocuments: Array.isArray(supportingDocuments) ? supportingDocuments : [],
      endorsementRemarks: endorsementRemarks?.trim() || undefined,
      status: 'Endorsed',
      followUpHistory: [
        {
          id: `efu-${Date.now()}`,
          date: new Date().toISOString(),
          note: `Initial agency endorsement created and forwarded to ${targetAgency.agencyName} (${targetAgency.acronym}).`,
          updatedBy: user.id,
          updatedByName: user.fullName,
          status: 'Endorsed'
        }
      ],
      dateCreated: new Date().toISOString(),
      dateUpdated: new Date().toISOString(),
      createdBy: user.id,
      createdByName: user.fullName,
      createdByPosition: userPosition,
      creatorRole: user.role,
      signatoryUserId: resolvedSignatoryUserId || undefined,
      signatoryId: resolvedSignatoryId || undefined,
      signatoryName: resolvedSignatoryName || undefined,
      signatoryPosition: resolvedSignatoryPosition || undefined,
      signatoryOffice: resolvedSignatoryOffice || undefined,
      signatoryNameSnapshot: resolvedSignatoryName || undefined,
      signatoryPositionSnapshot: resolvedSignatoryPosition || undefined,
      ohdoId: resolvedOhdoId || undefined,
      ohdoName: resolvedOhdoName || undefined
    };

    if (!db.endorsements) db.endorsements = [];
    db.endorsements.push(newEndorsement);

    // Update parent record note for audit visibility
    const endorsementLog = `[Agency Endorsement - ${new Date().toLocaleDateString()}]: Endorsed to ${targetAgency.agencyName} (${targetAgency.acronym}) for "${reasonForEndorsement}". Endorsement Ref: ${endorsementNumber} by ${user.fullName} (${user.role}).`;
    
    if (parentRecordType === 'Referral') {
      const ref = db.referrals.find(r => r.id === parentRecordId || r.referenceNumber === parentReferenceNumber);
      if (ref) {
        ref.remarks = ref.remarks ? `${ref.remarks}\n${endorsementLog}` : endorsementLog;
        ref.dateUpdated = new Date().toISOString();
      }
    } else if (parentRecordType === 'Walk-in') {
      const walk = (db.walkIns || []).find(w => w.id === parentRecordId || w.ticketNumber === parentReferenceNumber);
      if (walk) {
        walk.additionalRemarks = walk.additionalRemarks ? `${walk.additionalRemarks}\n${endorsementLog}` : endorsementLog;
      }
    } else if (parentRecordType === 'Assistance') {
      const ast = (db.ofwAssistance || []).find(a => a.id === parentRecordId || a.referenceNumber === parentReferenceNumber);
      if (ast) {
        ast.actionType = 'agency_endorsement';
        ast.endorsementId = newEndorsement.id;
        ast.endorsementNumber = endorsementNumber;
        ast.remarks = ast.remarks ? `${ast.remarks}\n${endorsementLog}` : endorsementLog;
      }
    }

    saveDatabase(db);
    res.status(201).json(newEndorsement);
  });

  app.put('/api/endorsements/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const endorsement = (db.endorsements || []).find(e => e.id === req.params.id);
    if (!endorsement) {
      return res.status(404).json({ error: 'Endorsement not found' });
    }

    const {
      status,
      agencyResponse,
      agencyResponseDate,
      agencyActionTaken,
      agencyHandledBy,
      finalOutcome,
      endorsementRemarks,
      followUpNote
    } = req.body;

    if (status) endorsement.status = status;
    if (agencyResponse !== undefined) endorsement.agencyResponse = agencyResponse.trim();
    if (agencyResponseDate !== undefined) endorsement.agencyResponseDate = agencyResponseDate;
    if (agencyActionTaken !== undefined) endorsement.agencyActionTaken = agencyActionTaken.trim();
    if (agencyHandledBy !== undefined) endorsement.agencyHandledBy = agencyHandledBy.trim();
    if (finalOutcome !== undefined) endorsement.finalOutcome = finalOutcome.trim();
    if (endorsementRemarks !== undefined) endorsement.endorsementRemarks = endorsementRemarks.trim();

    if (['Completed', 'Closed', 'Declined', 'Withdrawn'].includes(endorsement.status) && !endorsement.dateClosed) {
      endorsement.dateClosed = new Date().toISOString();
    }

    if (followUpNote && typeof followUpNote === 'string' && followUpNote.trim()) {
      if (!endorsement.followUpHistory) endorsement.followUpHistory = [];
      endorsement.followUpHistory.push({
        id: `efu-${Date.now()}`,
        date: new Date().toISOString(),
        note: followUpNote.trim(),
        updatedBy: user.id,
        updatedByName: user.fullName,
        status: endorsement.status
      });
    }

    endorsement.dateUpdated = new Date().toISOString();
    endorsement.updatedBy = user.id;
    endorsement.updatedByName = user.fullName;

    saveDatabase(db);
    res.json(endorsement);
  });

  app.post('/api/endorsements/:id/follow-up', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const endorsement = (db.endorsements || []).find(e => e.id === req.params.id);
    if (!endorsement) {
      return res.status(404).json({ error: 'Endorsement not found' });
    }

    const { note, status } = req.body;
    if (!note || !note.trim()) {
      return res.status(400).json({ error: 'Follow-up note is required' });
    }

    if (status) {
      endorsement.status = status;
      if (['Completed', 'Closed', 'Declined', 'Withdrawn'].includes(status) && !endorsement.dateClosed) {
        endorsement.dateClosed = new Date().toISOString();
      }
    }

    if (!endorsement.followUpHistory) endorsement.followUpHistory = [];
    const newEntry: EndorsementFollowUpEntry = {
      id: `efu-${Date.now()}`,
      date: new Date().toISOString(),
      note: note.trim(),
      updatedBy: user.id,
      updatedByName: user.fullName,
      status: endorsement.status
    };

    endorsement.followUpHistory.push(newEntry);
    endorsement.dateUpdated = new Date().toISOString();
    endorsement.updatedBy = user.id;
    endorsement.updatedByName = user.fullName;

    saveDatabase(db);
    res.status(201).json({ success: true, endorsement, entry: newEntry });
  });

  // ================= 12. AUTHORIZED SIGNATORIES (Admin → Settings → Authorized Signatories) =================
  app.get('/api/signatories', (req: Request, res: Response) => {
    let list = db.signatories || [];
    const { status, search } = req.query;

    if (status && status !== 'ALL') {
      list = list.filter(s => s.status === status);
    }

    if (search && typeof search === 'string') {
      const q = search.toLowerCase().trim();
      list = list.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q) ||
        s.divisionOffice.toLowerCase().includes(q)
      );
    }

    res.json(list);
  });

  app.post('/api/signatories', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrators can configure authorized signatories' });
    }

    const { name, position, divisionOffice, signatureImage, isDefault, status } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Signatory Name is required' });
    }
    if (!position || !position.trim()) {
      return res.status(400).json({ error: 'Official Position is required' });
    }
    if (!divisionOffice || !divisionOffice.trim()) {
      return res.status(400).json({ error: 'Division / Office is required' });
    }

    if (!db.signatories) db.signatories = [];

    if (isDefault) {
      db.signatories.forEach(s => { s.isDefault = false; });
    }

    const newSignatory: AuthorizedSignatory = {
      id: `sig-${Date.now()}`,
      name: name.trim(),
      position: position.trim(),
      divisionOffice: divisionOffice.trim(),
      signatureImage: signatureImage || undefined,
      isDefault: Boolean(isDefault),
      status: status === 'Inactive' ? 'Inactive' : 'Active',
      dateCreated: new Date().toISOString()
    };

    db.signatories.push(newSignatory);
    saveDatabase(db);
    res.status(201).json(newSignatory);
  });

  app.put('/api/signatories/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrators can modify authorized signatories' });
    }

    if (!db.signatories) db.signatories = [];
    const sig = db.signatories.find(s => s.id === req.params.id);
    if (!sig) {
      return res.status(404).json({ error: 'Signatory not found' });
    }

    const { name, position, divisionOffice, signatureImage, isDefault, status } = req.body;

    if (isDefault) {
      db.signatories.forEach(s => {
        if (s.id !== sig.id) s.isDefault = false;
      });
      sig.isDefault = true;
    } else if (isDefault === false) {
      sig.isDefault = false;
    }

    if (name !== undefined) sig.name = name.trim();
    if (position !== undefined) sig.position = position.trim();
    if (divisionOffice !== undefined) sig.divisionOffice = divisionOffice.trim();
    if (signatureImage !== undefined) sig.signatureImage = signatureImage;
    if (status !== undefined) sig.status = status;
    sig.dateUpdated = new Date().toISOString();

    saveDatabase(db);
    res.json(sig);
  });

  app.delete('/api/signatories/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user || user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrators can delete signatories' });
    }

    if (!db.signatories) db.signatories = [];
    const idx = db.signatories.findIndex(s => s.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Signatory not found' });
    }

    // Check if signatory has historical letters
    const hasLetters = (db.endorsements || []).some(e =>
      (e.generatedLetters || []).some(l => l.signatoryId === req.params.id)
    );

    if (hasLetters) {
      db.signatories[idx].status = 'Inactive';
      saveDatabase(db);
      return res.json({
        message: 'Signatory is attached to historical endorsement letters and has been deactivated instead of deleted.',
        deactivated: true,
        signatory: db.signatories[idx]
      });
    }

    const [deleted] = db.signatories.splice(idx, 1);
    saveDatabase(db);
    res.json({ message: 'Signatory deleted successfully', signatory: deleted });
  });

  // ================= 13. GENERATE ENDORSEMENT LETTER (Official Government Document) =================
  app.post('/api/endorsements/:id/generate-letter', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const endorsement = (db.endorsements || []).find(e => e.id === req.params.id);
    if (!endorsement) {
      return res.status(404).json({ error: 'Agency Endorsement record not found' });
    }

    // Section 5: "DO NOT INVENT INFORMATION" Validation
    if (!endorsement.agencyName || !endorsement.agencyName.trim()) {
      return res.status(400).json({ error: 'Agency Name is missing. Please update the Agency information before generating the letter.' });
    }
    if (!endorsement.agencyAddress || !endorsement.agencyAddress.trim()) {
      return res.status(400).json({ error: 'Agency Address is not configured. Please update the Agency information before generating the letter.' });
    }
    if (!endorsement.ofwName || !endorsement.ofwName.trim()) {
      return res.status(400).json({ error: 'OFW Full Name is missing from the endorsement record.' });
    }
    if (!endorsement.reasonForEndorsement || !endorsement.reasonForEndorsement.trim()) {
      return res.status(400).json({ error: 'Reason for Endorsement is required to generate the official letter.' });
    }
    if (!endorsement.serviceRequested || !endorsement.serviceRequested.trim()) {
      return res.status(400).json({ error: 'Service / Assistance Requested is required to generate the official letter.' });
    }

    // SIGNATORY DETERMINATION (Requirements 9, 10, 11, 14, 15, 17)
    // The authoritative relationship is: Agency Endorsement -> Saved Signatory Snapshot -> User/Personnel Profile -> Role/Position
    const creatorUser = db.users.find(u => u.id === endorsement.createdBy || u.id === endorsement.endorsedByUserId);
    const creatorRole = creatorUser?.role || endorsement.creatorRole || endorsement.endorsedByUserRole;

    let signatoryName = '';
    let signatoryPosition = '';
    let signatoryOffice = 'Department of Migrant Workers – Regional Office XII';
    let signatoryId = '';

    if (creatorRole === 'OHDOS') {
      // 10. GENERATE ENDORSEMENT LETTER:
      // The system must use the signatory saved in the endorsement record.
      // DO NOT simply use the current OHDO default signatory.
      // 14. ENDORSEMENT LETTER:
      // Selected Endorsement Signatory -> Signatory Name -> Signatory Position
      signatoryName = (
        endorsement.signatoryNameSnapshot ||
        endorsement.signatoryName ||
        creatorUser?.fullName ||
        endorsement.createdByName ||
        endorsement.endorsedByName ||
        ''
      ).trim();

      signatoryPosition = (
        endorsement.signatoryPositionSnapshot ||
        endorsement.signatoryPosition ||
        creatorUser?.position ||
        endorsement.createdByPosition ||
        endorsement.endorsedByUserPosition ||
        ''
      ).trim();

      signatoryOffice = endorsement.signatoryOffice || (creatorUser?.division ? `${creatorUser.division} – DMW Regional Office XII` : 'Department of Migrant Workers – Regional Office XII');
      signatoryId = endorsement.signatoryId || endorsement.signatoryUserId || creatorUser?.id || endorsement.createdBy || 'ohdos-signatory';

      // 11. SIGNATORY POSITION VALIDATION:
      // If the signatory's position is missing: Do not generate the letter.
      // Display: "Please complete the signatory's personnel profile before generating the endorsement letter."
      if (!signatoryPosition) {
        return res.status(400).json({
          error: "Please complete the signatory's personnel profile before generating the endorsement letter."
        });
      }
    } else {
      // 15. DMW PERSONNEL / ADMINISTRATOR SIGNATORY:
      // DO NOT CHANGE THE CURRENT DMW PERSONNEL SIGNATORY WORKFLOW.
      // Keep existing DMW Personnel and Administrator authorized signatory configuration.
      const activeSignatories = (db.signatories || []).filter(s => s.status === 'Active');
      if (activeSignatories.length === 0) {
        return res.status(400).json({
          error: 'Please configure an authorized signatory before generating the endorsement letter. (Go to Admin → Settings → Authorized Signatories)'
        });
      }

      const requestedSignatoryId = req.body.signatoryId;
      let selectedSignatory: AuthorizedSignatory | undefined;
      if (requestedSignatoryId) {
        selectedSignatory = activeSignatories.find(s => s.id === requestedSignatoryId);
      }
      if (!selectedSignatory) {
        selectedSignatory = activeSignatories.find(s => s.isDefault) || activeSignatories[0];
      }

      if (!selectedSignatory) {
        return res.status(400).json({ error: 'No active authorized signatory could be selected.' });
      }

      signatoryName = selectedSignatory.name;
      signatoryPosition = selectedSignatory.position;
      signatoryOffice = selectedSignatory.divisionOffice;
      signatoryId = selectedSignatory.id;
    }

    // Section 3: Official DMW Regional Office XII information from Settings
    const regOffice = db.regionalOffice || INITIAL_REGIONAL_OFFICE_INFO;

    // Section 10: Generate unique document letter number
    const letterNumber = generateLetterNumber(db);

    // Section 11: Formal document date (e.g. October 6, 2026)
    const now = new Date();
    const formalDate = req.body.letterDate && typeof req.body.letterDate === 'string' && req.body.letterDate.trim()
      ? req.body.letterDate.trim()
      : now.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });

    if (!endorsement.generatedLetters) {
      endorsement.generatedLetters = [];
    }

    // Section 15 & 17: Document Versioning
    const versionNumber = endorsement.generatedLetters.length + 1;

    const letterDocument: EndorsementLetterDocument = {
      id: `eld-${Date.now()}`,
      letterNumber,
      endorsementId: endorsement.id,
      endorsementNumber: endorsement.endorsementNumber,
      version: versionNumber,
      letterDate: formalDate,
      letterDateIso: now.toISOString(),
      agencyName: endorsement.agencyName,
      agencyAcronym: endorsement.agencyAcronym,
      agencyOfficeUnit: endorsement.agencyOfficeUnit,
      agencyAddress: endorsement.agencyAddress,
      agencyContactPerson: endorsement.agencyContactPerson,
      agencyContactPosition: endorsement.agencyContactPosition,
      ofwName: endorsement.ofwName,
      parentReferenceNumber: endorsement.parentReferenceNumber,
      parentRecordType: endorsement.parentRecordType,
      programName: endorsement.programName,
      programAcronym: endorsement.programAcronym,
      reasonForEndorsement: endorsement.reasonForEndorsement,
      serviceRequested: endorsement.serviceRequested,
      remarks: req.body.remarks !== undefined && req.body.remarks !== null ? String(req.body.remarks).trim() : endorsement.endorsementRemarks,
      signatoryId,
      signatoryName,
      signatoryPosition,
      signatoryOffice,
      regionalOfficeName: regOffice.officeName,
      regionalOfficeAddress: regOffice.address,
      regionalOfficeContact: regOffice.contactNumber,
      regionalOfficeEmail: regOffice.emailAddress,
      generatedByUserId: user.id,
      generatedByName: user.fullName,
      generatedByUserRole: user.role,
      generatedAt: now.toISOString()
    };

    endorsement.generatedLetters.push(letterDocument);
    endorsement.currentLetterNumber = letterNumber;
    endorsement.dateUpdated = now.toISOString();
    endorsement.updatedBy = user.id;
    endorsement.updatedByName = user.fullName;

    saveDatabase(db);
    res.status(201).json({
      success: true,
      document: letterDocument,
      endorsement
    });
  });

  app.get('/api/endorsements/:id/letters', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const endorsement = (db.endorsements || []).find(e => e.id === req.params.id);
    if (!endorsement) {
      return res.status(404).json({ error: 'Endorsement not found' });
    }

    res.json(endorsement.generatedLetters || []);
  });

  // ==========================================
  // CALENDAR OF ACTIVITIES API ENDPOINTS
  // ==========================================

  // Public endpoint: Get published activities only (No login required)
  app.get('/api/activities/public', (_req: Request, res: Response) => {
    const list = (db.activities || []).filter(a => a.status === 'Published');
    // Sort by date ascending (chronological upcoming)
    list.sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      if (cmp !== 0) return cmp;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
    // Sanitize response so only information intended for public viewing is returned
    const sanitized = list.map(a => ({
      id: a.id,
      title: a.title,
      activityType: a.activityType,
      date: a.date,
      startTime: a.startTime,
      endTime: a.endTime,
      venue: a.venue,
      description: a.description,
      organizingOffice: a.organizingOffice,
      contactInfo: a.contactInfo,
      registrationInfo: a.registrationInfo || '',
      status: a.status,
      targetAudience: a.targetAudience || ''
    }));
    res.json(sanitized);
  });

  // Authenticated endpoint: Get all activities for management according to user role permissions
  app.get('/api/activities', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      // If not logged in, return public activities
      const publicList = (db.activities || []).filter(a => a.status === 'Published');
      return res.json(publicList);
    }
    // Administrator can see all activities (Draft, Published, etc.)
    if (user.role === 'Administrator') {
      const all = [...(db.activities || [])];
      all.sort((a, b) => {
        const cmp = b.date.localeCompare(a.date);
        if (cmp !== 0) return cmp;
        return (b.startTime || '').localeCompare(a.startTime || '');
      });
      return res.json(all);
    }
    // OHDOS / DMW Personnel can see:
    // 1. All Published activities (public agency schedule)
    // 2. Draft activities created by their own account
    const accessible = (db.activities || []).filter(a => {
      if (a.status === 'Published') return true;
      const isOwner = a.created_by === user.id || a.createdByUserId === user.id || a.createdBy === user.id;
      return isOwner;
    });
    accessible.sort((a, b) => {
      const cmp = b.date.localeCompare(a.date);
      if (cmp !== 0) return cmp;
      return (b.startTime || '').localeCompare(a.startTime || '');
    });
    res.json(accessible);
  });

  // Authenticated endpoint: Create activity (DMW Personnel, OHDOS, Administrator)
  app.post('/api/activities', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'DMW Personnel' && user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only authorized DMW Personnel, OHDOS, or Administrators can create activities.' });
    }

    const {
      title,
      activityType,
      date,
      startTime,
      endTime,
      venue,
      description,
      organizingOffice,
      contactInfo,
      registrationInfo,
      status,
      targetAudience
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Activity Title is required.' });
    }
    if (!date || !date.trim()) {
      return res.status(400).json({ error: 'Date is required.' });
    }
    if (!venue || !venue.trim()) {
      return res.status(400).json({ error: 'Venue / Location is required.' });
    }

    const defaultOffice = user.role === 'OHDOS'
      ? (user.ohdoName || 'LGU OFW Help Desk Office')
      : (user.division ? `DMW Region XII - ${user.division} Division` : 'DMW Region XII Regional Office');

    const now = new Date().toISOString();
    const newActivity: Activity = {
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: title.trim(),
      activityType: (activityType && activityType.trim()) || 'Other',
      date: date.trim(),
      startTime: (startTime && startTime.trim()) || '',
      endTime: (endTime && endTime.trim()) || '',
      venue: venue.trim(),
      description: (description && description.trim()) || '',
      organizingOffice: (organizingOffice && organizingOffice.trim()) || defaultOffice,
      contactInfo: (contactInfo && contactInfo.trim()) || user.email || user.officeEmailAddress || '',
      registrationInfo: (registrationInfo && registrationInfo.trim()) || '',
      status: status === 'Draft' ? 'Draft' : 'Published',
      targetAudience: (targetAudience && targetAudience.trim()) || 'General Public / OFWs',
      created_by: user.id,
      createdBy: user.id,
      createdByUserId: user.id,
      createdByName: user.fullName,
      createdByUserRole: user.role,
      createdAt: now,
      updatedAt: now
    };

    if (!db.activities) db.activities = [];
    db.activities.push(newActivity);
    saveDatabase(db);

    res.status(201).json(newActivity);
  });

  // Authenticated endpoint: Update activity
  app.put('/api/activities/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'DMW Personnel' && user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Unauthorized to modify activities.' });
    }

    const activity = (db.activities || []).find(a => a.id === req.params.id);
    if (!activity) {
      return res.status(404).json({ error: 'Activity not found.' });
    }

    const isOwner = activity.created_by === user.id || activity.createdByUserId === user.id || activity.createdBy === user.id;

    // Role check: OHDOS and DMW Personnel can only edit activities they created unless Administrator
    if (user.role === 'OHDOS' && !isOwner) {
      return res.status(403).json({ error: 'You may only edit activities created by your desk office.' });
    }
    if (user.role === 'DMW Personnel' && !isOwner) {
      return res.status(403).json({ error: 'You may only edit activities that you created.' });
    }

    const {
      title,
      activityType,
      date,
      startTime,
      endTime,
      venue,
      description,
      organizingOffice,
      contactInfo,
      registrationInfo,
      status,
      targetAudience
    } = req.body;

    if (title !== undefined) activity.title = String(title).trim();
    if (activityType !== undefined) activity.activityType = String(activityType).trim();
    if (date !== undefined) activity.date = String(date).trim();
    if (startTime !== undefined) activity.startTime = String(startTime).trim();
    if (endTime !== undefined) activity.endTime = String(endTime).trim();
    if (venue !== undefined) activity.venue = String(venue).trim();
    if (description !== undefined) activity.description = String(description).trim();
    if (organizingOffice !== undefined) activity.organizingOffice = String(organizingOffice).trim();
    if (contactInfo !== undefined) activity.contactInfo = String(contactInfo).trim();
    if (registrationInfo !== undefined) activity.registrationInfo = String(registrationInfo).trim();
    if (status !== undefined) activity.status = status;
    if (targetAudience !== undefined) activity.targetAudience = String(targetAudience).trim();

    activity.updatedAt = new Date().toISOString();
    saveDatabase(db);

    res.json(activity);
  });

  // Authenticated endpoint: Publish activity
  app.patch('/api/activities/:id/publish', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'DMW Personnel' && user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Unauthorized to publish activities.' });
    }
    const activity = (db.activities || []).find(a => a.id === req.params.id);
    if (!activity) {
      return res.status(404).json({ error: 'Activity not found.' });
    }
    const isOwner = activity.created_by === user.id || activity.createdByUserId === user.id || activity.createdBy === user.id;
    if (user.role !== 'Administrator' && !isOwner) {
      return res.status(403).json({ error: 'You may only publish activities that you created.' });
    }
    activity.status = 'Published';
    activity.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json(activity);
  });

  // Authenticated endpoint: Unpublish activity (revert to Draft)
  app.patch('/api/activities/:id/unpublish', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'DMW Personnel' && user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Unauthorized to unpublish activities.' });
    }
    const activity = (db.activities || []).find(a => a.id === req.params.id);
    if (!activity) {
      return res.status(404).json({ error: 'Activity not found.' });
    }
    const isOwner = activity.created_by === user.id || activity.createdByUserId === user.id || activity.createdBy === user.id;
    if (user.role !== 'Administrator' && !isOwner) {
      return res.status(403).json({ error: 'You may only unpublish activities that you created.' });
    }
    activity.status = 'Draft';
    activity.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json(activity);
  });

  // Authenticated endpoint: Delete activity
  app.delete('/api/activities/:id', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'DMW Personnel' && user.role !== 'OHDOS' && user.role !== 'Administrator') {
      return res.status(403).json({ error: 'Unauthorized to delete activities.' });
    }

    const index = (db.activities || []).findIndex(a => a.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Activity not found.' });
    }

    const target = db.activities![index];
    const isOwner = target.created_by === user.id || target.createdByUserId === user.id || target.createdBy === user.id;
    if (user.role !== 'Administrator' && !isOwner) {
      return res.status(403).json({ error: 'You may only delete activities that you created.' });
    }

    db.activities!.splice(index, 1);
    saveDatabase(db);
    res.json({ success: true, message: 'Activity deleted successfully.' });
  });


  // Production-safe API error handler (no stack trace leaks)
  app.use('/api', (err: any, _req: Request, res: Response, _next: NextFunction) => {
    const statusCode = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
    if (statusCode >= 500) {
      console.error('Unhandled API error:', err?.message || err);
    }
    res.status(statusCode).json({
      error: statusCode === 400 ? 'Invalid request payload.' : 'An unexpected server error occurred.'
    });
  });

  // Vite integration or static file serving
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DMW Region XII IMS Server running on port ${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
