/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'OHDOS' | 'DMW Personnel' | 'Administrator' | 'OFW/Public' | 'PACD';

export type ReferralStatus = 
  | 'Submitted' 
  | 'Assigned' 
  | 'Under Review' 
  | 'Action Taken' 
  | 'For Additional Information' 
  | 'Resolved';

export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  password?: string;
  role: 'OHDOS' | 'DMW Personnel' | 'Administrator' | 'PACD';
  division?: string;
  position?: string; // OHDOS Desk Officer / Staff Position
  contactNumber?: string;
  ohdoLocationId?: string;
  ohdoName?: string;
  assignedMunicipality?: string;
  assignedMunicipalities?: string[];
  assignedProvince?: string;
  officeAddress?: string;
  officeContactNumber?: string;
  officeEmailAddress?: string;
  status: 'Active' | 'Inactive';
  dateCreated: string;
}

export interface OhdoSignatory {
  id: string;
  ohdoId: string;
  userId?: string;
  name: string;
  position: string;
  office?: string;
  isDefault: boolean;
  status: 'Active' | 'Inactive';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Province {
  id: string;
  provinceName: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
  updatedAt: string;
}

export interface Municipality {
  id: string;
  provinceId: string;
  provinceName?: string;
  municipalityName: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
  updatedAt: string;
}

export interface OFWRecord {
  id: string;
  ofwId: string;
  name: string;
  contactNumber: string;
  email: string;
  provinceId?: string;
  province?: string;
  municipalityId?: string;
  municipalityCity: string;
  barangay?: string;
  passportNumber?: string;
  countryOfEmployment?: string;
  dateRegistered: string;
}

export interface DocumentRecord {
  id: string;
  referralId?: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  uploadDate: string;
  fileUrl?: string;
}

export interface Referral {
  id: string;
  referenceNumber: string; // e.g. DMW12-2026-000001
  assistanceId?: string;
  assistanceReferenceNumber?: string;
  programId?: string; // Associated approved DMW program if applicable
  programName?: string;
  programAcronym?: string;
  ofwId: string;
  ofwName: string;
  ofwContact: string;
  ofwEmail: string;
  ofwMunicipalityCity: string;
  concernCategory: string;
  concern: string;
  dateSubmitted: string;
  ohdosUserId: string;
  ohdosName: string;
  assignedDivision: string; // 'Protection' | 'Processing' | 'Welfare and Reintegration'
  assignedDmwPersonnelId?: string;
  assignedDmwPersonnelName?: string;
  status: ReferralStatus;
  actionTaken?: string;
  response?: string; // Public response / remarks displayed to OFW
  remarks?: string; // Internal operational remarks
  dateUpdated: string;
  dateResolved?: string;
  documents: DocumentRecord[];
  specialTrackingCode: string;
  isFeedbackEligible?: boolean;
  feedbackToken?: string;
  qualificationResult?: 'Qualified' | 'Not Qualified' | string;
  qualificationReason?: string;
  qualificationDate?: string;
  assessedByUserId?: string;
  assessedByName?: string;
  programStatus?: string;
  source?: 'OHDOS' | 'PACD' | 'Walk-In' | 'OFW' | string;
  recordType?: 'Referral' | 'Walk-in' | 'Follow-up' | string;
  walkInId?: string;
  encodedByUserId?: string;
  encodedByName?: string;
  followUps?: ReferralFollowUp[];
}

export interface ReferralFollowUp {
  id: string;
  referralId: string;
  referenceNumber: string;
  senderName: string;
  senderRole: 'OFW' | 'PACD' | 'DMW Personnel' | 'OHDOS';
  message: string;
  contactNumber?: string;
  email?: string;
  documents?: string[];
  dateSubmitted: string;
  status?: 'Pending' | 'Acknowledged' | 'Action Taken' | 'Submitted' | 'Received' | 'Resolved' | string;
  response?: string;
  dateResponded?: string;
  respondedBy?: string;
}

export interface WalkInRecord {
  id: string;
  queueNumber: number;
  ticketNumber: string;
  trackingCode: string;
  ofwId: string;
  clientName: string;
  contactNumber: string;
  email?: string;
  address: string;
  municipalityCity: string;
  passportNumber?: string;
  countryOfEmployment?: string;
  agencyOrEmployer?: string;
  ofwCategory?: string;
  programId: string;
  programName: string;
  programAcronym: string;
  concernCategory: string;
  concernDescription: string;
  supportingDocuments?: string[];
  additionalRemarks?: string;
  encodedByUserId: string;
  encodedByName: string;
  assignedFocalId?: string;
  assignedFocalName?: string;
  assignedDivision?: string;
  status: 'Waiting' | 'Referred' | 'Under Review' | 'Action Taken' | 'Completed' | 'Cancelled';
  qualificationResult?: 'Qualified' | 'Not Qualified' | string;
  qualificationReason?: string;
  qualificationDate?: string;
  assessedByUserId?: string;
  assessedByName?: string;
  programStatus?: string;
  arrivalTime: string;
  referredTime?: string;
  completedTime?: string;
  referralId?: string;
  followUps?: ReferralFollowUp[];
  source?: 'PACD' | string;
  recordType?: 'Walk-in';
}

export type QualificationStatus = 'Qualified' | 'Not Qualified' | 'For Assessment' | 'Assessment Completed' | 'Conditional';

export type PendingClientStatus = 
  | 'For Call'
  | 'Contacted'
  | 'For Processing'
  | 'Pending Funding'
  | 'Pending Slot'
  | 'Unable to Contact'
  | 'Declined'
  | 'Completed'
  | 'Withdrawn'
  | 'Not Qualified';

export interface ContactHistoryEntry {
  id: string;
  date: string;
  method: 'Phone Call' | 'SMS' | 'Email' | 'In-Person / Desk' | string;
  result: 'Successfully Contacted' | 'No Answer' | 'Number Unreachable' | 'Wrong Number' | 'OFW Requested Callback' | 'OFW Agreed to Proceed' | 'OFW Declined' | string;
  remarks: string;
  contactPerson: string;
  nextFollowUpDate?: string;
}

export interface ProgramPendingClient {
  id: string;
  ofwId: string;
  ofwName: string;
  ofwContact: string;
  ofwEmail?: string;
  ofwMunicipalityCity?: string;
  programId: string;
  programName: string;
  programAcronym: string;
  sourceType: 'PACD Walk-in' | 'OHDOS Referral' | 'OFW Follow-up' | string;
  sourceRecordId: string;
  sourceReferenceNumber: string;
  source: 'PACD' | 'OHDOS' | 'OFW' | string;
  assessmentStatus: 'For Assessment' | 'Assessment Completed';
  qualificationStatus: QualificationStatus;
  reasonForNotQualified?: string;
  pendingStatus: PendingClientStatus;
  reasonForPending: string;
  assessmentRemarks: string;
  priority: 'Normal' | 'High' | 'Urgent';
  dateAssessed: string;
  dateAddedToPending: string;
  dateForCall?: string;
  dateContacted?: string;
  contactAttempts: number;
  lastContactDate?: string;
  contactResult?: string;
  nextFollowUpDate?: string;
  contactHistory: ContactHistoryEntry[];
  assignedFocalId?: string;
  assignedFocalName?: string;
  createdBy: string;
  createdByName: string;
  updatedBy?: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackRecord {
  id: string;
  ofwId?: string;
  requestType?: 'Walk-in' | 'Referral';
  walkInId?: string;
  referralId?: string;
  referenceNumber: string;
  programId?: string;
  programName?: string;
  programAcronym?: string;
  ofwName: string;
  satisfactionRating: number; // 1 - 5
  overallRating?: 'Outstanding' | 'Very Satisfactory' | 'Satisfactory' | 'Fair' | 'Poor' | string;
  whatTheyAppreciated?: string;
  whatCanBeImproved?: string;
  comments?: string;
  suggestions?: string;
  dateSubmitted: string;
  status?: string;
}

export interface ApprovedProgramFocal {
  id: string;
  programId: string;
  userId: string;
  userFullName?: string;
  userEmail?: string;
  userDivision?: string;
  userRole?: string;
  userStatus?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DMWProgram {
  id: string;
  name: string;
  acronym: string;
  programFocalIds?: string[];
  programFocalNames?: string[];
  programFocals?: Array<{
    id?: string;
    userId: string;
    fullName: string;
    email?: string;
    division?: string;
    role?: string;
    status?: string;
  }>;
  programFocalId?: string;
  programFocalName?: string;
  shortDescription?: string;
  fullDescription?: string;
  description: string;
  targetBeneficiaries?: string;
  eligibility?: string;
  basicRequirementsText?: string;
  requirements: string[];
  servicesProvided?: string;
  benefits: string[];
  howToApply?: string;
  contactInfo?: string;
  contactDivision: string;
  keywords: string[];
  status?: 'Active' | 'Inactive';
  lastUpdated?: string;
}

export interface DMWDivision {
  id: string;
  name: string;
  code?: string;
  description: string;
  focalPerson?: string;
  email?: string;
  status?: 'Active' | 'Inactive';
}

export interface RegionalOfficeInfo {
  officeName: string;
  address: string;
  contactNumber: string;
  emailAddress: string;
  googleMapsUrl?: string;
  googleMapsEmbedUrl?: string;
}

export interface EmailNotification {
  id: string;
  recipientEmail: string;
  recipientName: string;
  referenceNumber: string;
  subject: string;
  body: string;
  dateSent: string;
  status: 'Delivered' | 'Pending';
  feedbackUrl: string;
  feedbackToken?: string;
}

export interface OHDOSLocation {
  id: string;
  province: string;
  municipalityCity: string;
  locationName: string;
  officeHall: 'City Hall' | 'Municipal Hall' | 'Provincial Hall' | 'Provincial Capitol';
  deskOfficer?: string;
  operatingHours?: string;
  address?: string;
  contactNumber?: string;
  officialEmail?: string;
  notes?: string;
  status?: 'Active' | 'Inactive';
}

export interface AssistanceRequest {
  id: string;
  name: string;
  contactNumber: string;
  email: string;
  municipalityCity: string;
  preferredOffice: string;
  inquirySummary: string;
  dateSubmitted: string;
  status: 'Pending Review' | 'Converted to Referral' | 'Contacted';
  convertedReferralId?: string;
}

export type OFWRecordType = 'Referral' | 'Walk-in' | 'Follow-up';

export interface OFWConcernItem {
  id: string;
  recordType: OFWRecordType;
  referenceNumber: string;
  programId?: string;
  programName?: string;
  programAcronym?: string;
  concern: string;
  date: string;
  status: string;
  dateUpdated: string;
  response?: string;
  assignedDivision?: string;
  assignedPersonnel?: string;
  isEligibleForFollowUp: boolean;
  qualificationResult?: string;
  qualificationReason?: string;
  parentReferenceNumber?: string;
  parentId?: string;
  isFeedbackEligible?: boolean;
  feedbackSubmitted?: boolean;
  feedbackRating?: number;
  feedbackToken?: string;
  feedbackRecord?: FeedbackRecord;
  documents?: { id?: string; fileName: string; fileSize?: string; fileUrl?: string }[];
  followUpsCount?: number;
  followUps?: ReferralFollowUp[];
}

export interface PublicTrackingResult {
  found: boolean;
  referenceNumber: string;
  status: ReferralStatus | string;
  concernCategory: string;
  concern?: string;
  assignedDivision: string;
  assignedPersonnel?: string;
  programName?: string;
  programAcronym?: string;
  dateUpdated: string;
  response?: string;
  isResolved: boolean;
  eligibleForFeedback: boolean;
  errorMessage?: string;
  followUps?: ReferralFollowUp[];
  // Multi-concern OFW tracking support
  verifiedOfwId?: string;
  verifiedOfwName?: string;
  trackingSessionToken?: string;
  relatedRecords?: OFWConcernItem[];
}

export type AgencyType =
  | 'National Government Agency'
  | 'Local Government Unit'
  | 'Government-Owned and Controlled Corporation'
  | 'Partner Organization'
  | 'Non-Government Organization'
  | 'Other';

export interface Agency {
  id: string;
  agencyName: string;
  name?: string; // alias for compatibility
  acronym: string;
  agencyType: AgencyType | string;
  officeUnit?: string;
  address: string;
  contactPerson?: string;
  contactPosition?: string;
  contactNumber?: string;
  emailAddress?: string;
  email?: string; // alias for compatibility
  servicesProvided?: string;
  remarks?: string;
  status: 'Active' | 'Inactive';
  dateCreated: string;
  createdBy?: string;
  createdByName?: string;
  dateUpdated?: string;
  updatedBy?: string;
  updatedByName?: string;
}

export type EndorsementStatus =
  | 'Endorsed'
  | 'Acknowledged'
  | 'Under Agency Processing'
  | 'Action Taken'
  | 'Completed'
  | 'Declined'
  | 'Withdrawn'
  | 'Closed';

export interface EndorsementFollowUpEntry {
  id: string;
  date: string;
  note: string;
  updatedBy: string;
  updatedByName: string;
  status: EndorsementStatus | string;
}

export interface AuthorizedSignatory {
  id: string;
  name: string;
  position: string;
  divisionOffice: string;
  signatureImage?: string;
  isDefault?: boolean;
  status: 'Active' | 'Inactive';
  dateCreated: string;
  dateUpdated?: string;
}

export interface EndorsementLetterDocument {
  id: string;
  letterNumber: string; // e.g. DMW12-EL-2026-000001
  endorsementId: string;
  endorsementNumber: string;
  version: number;
  letterDate: string; // formal formatted date string (e.g. October 6, 2026)
  letterDateIso?: string;
  agencyName: string;
  agencyAcronym?: string;
  agencyOfficeUnit?: string;
  agencyAddress: string;
  agencyContactPerson?: string;
  agencyContactPosition?: string;
  ofwName: string;
  parentReferenceNumber: string;
  parentRecordType?: 'Referral' | 'Walk-in' | 'Assistance';
  programName?: string;
  programAcronym?: string;
  reasonForEndorsement: string;
  serviceRequested: string;
  remarks?: string;
  signatoryId: string;
  signatoryName: string;
  signatoryPosition: string;
  signatoryOffice?: string;
  regionalOfficeName: string;
  regionalOfficeAddress: string;
  regionalOfficeContact: string;
  regionalOfficeEmail: string;
  generatedByUserId: string;
  generatedByName: string;
  generatedByUserRole: string;
  generatedAt: string;
}

export type OfwAssistanceActionType = 
  | 'assisted_only' 
  | 'dmw_referral' 
  | 'agency_endorsement' 
  | 'dmw_referral_and_agency_endorsement';

export type OfwAssistanceStatus = 
  | 'Completed' 
  | 'Referred' 
  | 'Endorsed' 
  | 'Referred and Endorsed';

export interface OfwAssistanceRecord {
  id: string;
  referenceNumber: string; // e.g. OHD-2026-000001
  ofwId: string;
  ofwName: string;
  ofwContact: string;
  ofwEmail?: string;
  ofwMunicipalityCity?: string;
  passportNumber?: string;
  countryOfEmployment?: string;
  ohdoId: string;
  ohdoName: string;
  deskOfficerId: string;
  deskOfficerName: string;
  deskOfficerPosition?: string;
  dateTime: string; // ISO
  concern: string;
  concernCategory: string;
  assistanceProvided: string;
  actionType: OfwAssistanceActionType;
  status: OfwAssistanceStatus;
  remarks?: string;
  // Linkages to resulting entities if action involved referral/endorsement
  referralId?: string;
  referralReferenceNumber?: string;
  programId?: string;
  programName?: string;
  programAcronym?: string;
  assignedDivision?: string;
  assignedDmwPersonnelId?: string;
  assignedDmwPersonnelName?: string;
  specialTrackingCode?: string;
  endorsementId?: string;
  endorsementNumber?: string;
  agencyId?: string;
  agencyName?: string;
  isFeedbackEligible?: boolean;
  feedbackToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyEndorsement {
  id: string;
  endorsementNumber: string; // e.g. DMW12-END-2026-000001
  parentRecordType: 'Referral' | 'Walk-in' | 'Assistance';
  parentRecordId: string;
  parentReferenceNumber: string;
  assistanceId?: string;
  assistanceReferenceNumber?: string;
  ofwId: string;
  ofwName: string;
  ofwContact: string;
  ofwEmail?: string;
  ofwMunicipalityCity?: string;
  programId?: string;
  programName?: string;
  programAcronym?: string;
  agencyId: string;
  agencyName: string;
  agencyAcronym?: string;
  agencyType?: AgencyType | string;
  agencyOfficeUnit?: string;
  agencyAddress?: string;
  agencyContactPerson?: string;
  agencyContactPosition?: string;
  agencyContactNumber?: string;
  agencyEmail?: string;
  reasonForEndorsement: string;
  serviceRequested: string;
  endorsementDate: string;
  endorsedByUserId: string;
  endorsedByName: string;
  endorsedByUserRole: 'OHDOS' | 'DMW Personnel' | 'Administrator' | 'PACD' | string;
  endorsedByUserPosition?: string;
  supportingDocuments?: string[];
  endorsementRemarks?: string;
  status: EndorsementStatus;
  agencyResponse?: string;
  agencyResponseDate?: string;
  agencyActionTaken?: string;
  agencyHandledBy?: string;
  followUpHistory?: EndorsementFollowUpEntry[];
  finalOutcome?: string;
  dateClosed?: string;
  dateCreated: string;
  dateUpdated: string;
  createdBy: string;
  createdByName: string;
  createdByPosition?: string;
  creatorRole?: string;
  signatoryUserId?: string;
  signatoryId?: string;
  signatoryName?: string;
  signatoryPosition?: string;
  signatoryOffice?: string;
  signatoryNameSnapshot?: string;
  signatoryPositionSnapshot?: string;
  ohdoId?: string;
  ohdoName?: string;
  updatedBy?: string;
  updatedByName?: string;
  currentLetterNumber?: string;
  generatedLetters?: EndorsementLetterDocument[];
}

export type ActivityType =
  | 'Job Fair'
  | 'Pre-Employment Orientation Seminar (PEOS)'
  | 'Pre-Departure Orientation Seminar (PDOS)'
  | 'Reintegration / Livelihood Forum'
  | 'Anti-Illegal Recruitment Campaign'
  | 'Community Outreach / Consultation'
  | 'Financial Literacy / Workshop'
  | 'Other';

export type ActivityStatus = 'Published' | 'Draft' | 'Cancelled';

export interface Activity {
  id: string;
  title: string;
  activityType: ActivityType | string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm format e.g. "09:00"
  endTime: string; // HH:mm format e.g. "12:00"
  venue: string;
  description: string;
  organizingOffice: string; // e.g. "DMW Region XII - Welfare and Reintegration Division" or "Koronadal City OHDO"
  contactInfo: string;
  registrationInfo?: string;
  status: ActivityStatus;
  targetAudience?: string;
  created_by?: string;
  createdBy?: string;
  createdByUserId: string;
  createdByName: string;
  createdByUserRole: 'OHDOS' | 'DMW Personnel' | 'Administrator';
  createdAt: string;
  updatedAt: string;
}

export interface RegisteredOfwItem {
  id: string;
  ofwId: string;
  name: string;
  province: string;
  municipalityCity: string;
  barangay?: string;
  contactNumber: string;
  email: string;
  countryOfEmployment?: string;
  dateRegistered: string;
}

export interface RegisteredOfwsDirectoryResponse {
  ofws: RegisteredOfwItem[];
  total: number;
  totalAccessible: number;
  page: number;
  limit: number;
  totalPages: number;
  hasCoverageConfigured: boolean;
  authorizedMunicipalities: string[];
  authorizedProvince?: string | null;
  role: string;
  message?: string;
}

export interface OfwHistoryResponse {
  ofw: {
    id: string;
    ofwId: string;
    name: string;
    contactNumber: string;
    email?: string;
    province: string;
    municipalityCity: string;
    barangay?: string;
    countryOfEmployment?: string;
    dateRegistered?: string;
  };
  referrals: Referral[];
  endorsements: AgencyEndorsement[];
  referralsCount: number;
  endorsementsCount: number;
}

export interface OfwDuplicateAuditEntry {
  id: string;
  action: string;
  timestamp: string;
  duplicatesIdentified: number;
  duplicatesMerged: number;
  duplicatesRemoved: number;
  survivorRecord: Partial<OFWRecord>;
  removedRecord: Partial<OFWRecord>;
  preservedRelationships: {
    referralsPreserved: number;
    assistancePreserved: number;
    endorsementsPreserved: number;
    walkInsPreserved: number;
  };
  notes: string;
}

export interface OfwFlaggedReview {
  id: string;
  flagType: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  subjectName: string;
  ofwId?: string;
  recordId?: string;
  referenceNumber?: string;
  discrepancy: string;
  recommendation: string;
  status: 'Pending Review' | 'Reviewed & Verified' | 'Merged' | 'Dismissed';
  dateFlagged: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface OfwDuplicateReportResponse {
  cleanupDate: string;
  summaryMetrics: {
    duplicatesIdentified: number;
    duplicatesMerged: number;
    duplicatesRemoved: number;
    uncertainMatchesFlaggedForReview: number;
    totalValidOfwsPreserved: number;
  };
  backupInformation: {
    primaryBackupPath: string;
    standardBackupPath: string;
    backupVerified: boolean;
    backupTimestamp?: string;
    fileSizeBytes?: number;
    sha256?: string;
  };
  auditLog: OfwDuplicateAuditEntry[];
  flaggedReviews: OfwFlaggedReview[];
  activePreventionRules: string[];
}

export interface FAQCategory {
  id: string;
  name: string;
  description?: string;
  order: number;
  status: 'Active' | 'Inactive';
  createdAt?: string;
  updatedAt?: string;
}

export interface FAQ {
  id: string;
  categoryId: string;
  categoryName?: string;
  question: string;
  answer: string;
  order: number;
  status: 'Published' | 'Draft' | 'Archived';
  createdAt?: string;
  updatedAt?: string;
}


