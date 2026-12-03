/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  User,
  OFWRecord,
  Referral,
  FeedbackRecord,
  DMWProgram,
  DMWDivision,
  EmailNotification,
  AssistanceRequest,
  PublicTrackingResult,
  OHDOSLocation,
  RegionalOfficeInfo,
  WalkInRecord,
  ReferralFollowUp,
  ProgramPendingClient,
  Agency,
  AgencyEndorsement,
  AuthorizedSignatory,
  EndorsementLetterDocument,
  OhdoSignatory,
  OfwAssistanceRecord,
  Province,
  Municipality,
  Activity,
  RegisteredOfwsDirectoryResponse,
  OfwHistoryResponse,
  OfwDuplicateReportResponse,
  OfwFlaggedReview,
  OfwDuplicateAuditEntry,
  FAQCategory,
  FAQ
} from '../types';

const TOKEN_KEY = 'dmw_ims_token';
const USER_KEY = 'dmw_ims_user';

export const authStorage = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  getUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setAuth(user: User, token: string) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
};

const getHeaders = () => {
  const token = authStorage.getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  // Authentication
  async login(usernameOrEmail: string, password: string): Promise<{ user: User; token: string }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernameOrEmail, password })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Login failed');
    }
    authStorage.setAuth(data.user, data.token);
    return data;
  },

  logout() {
    authStorage.clear();
  },

  async getCurrentUser(): Promise<User | null> {
    const token = authStorage.getToken();
    if (!token) return null;
    try {
      const res = await fetch('/api/auth/me', { headers: getHeaders() });
      if (!res.ok) {
        authStorage.clear();
        return null;
      }
      const data = await res.json();
      return data.user;
    } catch {
      return authStorage.getUser();
    }
  },

  // Referrals
  async getReferrals(): Promise<Referral[]> {
    const res = await fetch('/api/referrals', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch referrals');
    return data;
  },

  async createReferral(payload: {
    ofwName: string;
    ofwContact: string;
    ofwEmail: string;
    ofwMunicipalityCity: string;
    concernCategory: string;
    concern: string;
    assignedDivision?: string;
    assignedDmwPersonnelId?: string;
    programId?: string;
    documents?: any[];
    sourceAssistanceRequestId?: string;
    ofwId?: string;
    ofwRecordId?: string;
  }): Promise<{ success: boolean; referenceNumber: string; specialTrackingCode?: string; referral: Referral }> {
    const res = await fetch('/api/referrals', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create referral');
    return data;
  },

  async updateReferralAction(id: string, payload: {
    status?: string;
    actionTaken?: string;
    response?: string;
    remarks?: string;
  }): Promise<{ success: boolean; referral: Referral }> {
    const res = await fetch(`/api/referrals/${id}/action`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update referral');
    return data;
  },

  async reassignReferral(id: string, payload: {
    assignedDivision?: string;
    assignedDmwPersonnelId?: string;
  }): Promise<{ success: boolean; referral: Referral }> {
    const res = await fetch(`/api/referrals/${id}/assign`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to reassign referral');
    return data;
  },

  // Public Tracking
  async trackReferral(referenceNumber: string, trackingCode: string): Promise<PublicTrackingResult> {
    try {
      const res = await fetch('/api/referrals/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          referenceNumber: referenceNumber.trim(),
          trackingCode: trackingCode.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          found: false,
          referenceNumber: '',
          status: 'Submitted',
          concernCategory: '',
          assignedDivision: '',
          dateUpdated: '',
          isResolved: false,
          eligibleForFeedback: false,
          errorMessage: data.errorMessage || 'Unable to verify your tracking information. Please check your Reference Number and Special Tracking Code and try again.'
        };
      }
      return data;
    } catch {
      return {
        found: false,
        referenceNumber: '',
        status: 'Submitted',
        concernCategory: '',
        assignedDivision: '',
        dateUpdated: '',
        isResolved: false,
        eligibleForFeedback: false,
        errorMessage: 'Unable to connect to the tracking server. Please check your internet connection and try again.'
      };
    }
  },

  // Feedback
  async verifyFeedbackToken(token: string, refNo?: string): Promise<{
    eligible: boolean;
    alreadySubmitted?: boolean;
    referenceNumber?: string;
    ofwName?: string;
    feedbackToken?: string;
    message?: string;
  }> {
    const params = new URLSearchParams({ token });
    if (refNo) params.set('ref', refNo);
    const res = await fetch(`/api/feedback/verify?${params.toString()}`);
    return await res.json();
  },

  async checkFeedbackEligibility(referenceNumber: string, token?: string): Promise<{
    eligible: boolean;
    alreadySubmitted?: boolean;
    referenceNumber?: string;
    ofwName?: string;
    feedbackToken?: string;
    message?: string;
  }> {
    const url = token
      ? `/api/feedback/check/${encodeURIComponent(referenceNumber.trim())}?token=${encodeURIComponent(token.trim())}`
      : `/api/feedback/check/${encodeURIComponent(referenceNumber.trim())}`;
    const res = await fetch(url);
    return await res.json();
  },

  async submitFeedback(payload: {
    referenceNumber: string;
    feedbackToken?: string;
    trackingCode?: string;
    ofwId?: string;
    requestType?: 'Walk-in' | 'Referral';
    programId?: string;
    programAcronym?: string;
    ofwName?: string;
    satisfactionRating: number;
    overallRating?: string;
    whatTheyAppreciated?: string;
    whatCanBeImproved?: string;
    comments?: string;
    suggestions?: string;
  }): Promise<{ success: boolean; message: string; feedback: FeedbackRecord }> {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to submit feedback');
    return data;
  },

  async getInternalFeedbackList(): Promise<FeedbackRecord[]> {
    const res = await fetch('/api/feedback/internal', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load feedback list');
    return data;
  },

  // Chatbot
  async queryChatbot(query: string): Promise<{
    answer: string;
    matchedPrograms: DMWProgram[];
    requiresAssistance: boolean;
    suggestions: string[];
  }> {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Chat query failed');
    return data;
  },

  // Region XII OHDOS Locations Directory
  async getOhdosLocations(): Promise<OHDOSLocation[]> {
    const res = await fetch('/api/ohdos-locations', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load OHDOS locations');
    return data;
  },

  async createOhdosLocation(location: Omit<OHDOSLocation, 'id'>): Promise<OHDOSLocation> {
    const res = await fetch('/api/ohdos-locations', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(location)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create OHDOS location');
    return data;
  },

  async updateOhdosLocation(id: string, updates: Partial<OHDOSLocation>): Promise<OHDOSLocation> {
    const res = await fetch(`/api/ohdos-locations/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update OHDOS location');
    return data;
  },

  async deleteOhdosLocation(id: string): Promise<{ success: boolean; action: string; message: string; location?: OHDOSLocation }> {
    const res = await fetch(`/api/ohdos-locations/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete OHDOS location');
    return data;
  },

  async getAssistanceRequests(): Promise<AssistanceRequest[]> {
    const res = await fetch('/api/assistance-requests', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load requests');
    return data;
  },

  // Programs & Divisions
  async getPrograms(): Promise<DMWProgram[]> {
    const res = await fetch('/api/programs');
    return await res.json();
  },

  async createProgram(program: Partial<DMWProgram>): Promise<DMWProgram> {
    const res = await fetch('/api/programs', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(program)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create program');
    return data;
  },

  async updateProgram(id: string, program: Partial<DMWProgram>): Promise<DMWProgram> {
    const res = await fetch(`/api/programs/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(program)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update program');
    return data;
  },

  async getDivisions(): Promise<DMWDivision[]> {
    const res = await fetch('/api/divisions');
    return await res.json();
  },

  async createDivision(div: Partial<DMWDivision>): Promise<DMWDivision> {
    const res = await fetch('/api/divisions', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(div)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create division');
    return data;
  },

  async updateDivision(id: string, div: Partial<DMWDivision>): Promise<DMWDivision> {
    const res = await fetch(`/api/divisions/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(div)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update division');
    return data;
  },

  // Regional Office Info
  async getRegionalOffice(): Promise<RegionalOfficeInfo> {
    const res = await fetch(`/api/regional-office?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch regional office info');
    return data;
  },

  async getRegionalOfficeInfo(): Promise<RegionalOfficeInfo> {
    return this.getRegionalOffice();
  },

  async updateRegionalOffice(info: Partial<RegionalOfficeInfo>): Promise<RegionalOfficeInfo> {
    const res = await fetch('/api/regional-office', {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(info)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update regional office info');
    return data;
  },

  // Users (Admin)
  async getUsers(): Promise<User[]> {
    const res = await fetch('/api/users', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load users');
    return data;
  },

  async createUser(user: Partial<User>): Promise<User> {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(user)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create user');
    return data;
  },

  async updateUser(id: string, user: Partial<User>): Promise<User> {
    const res = await fetch(`/api/users/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(user)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update user');
    return data;
  },

  async deleteUser(id: string): Promise<{ message: string; deleted?: boolean; deactivated?: boolean; user?: User }> {
    const res = await fetch(`/api/users/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete user');
    return data;
  },

  // Notifications / Emails
  async getSentEmails(): Promise<EmailNotification[]> {
    const res = await fetch('/api/notifications/emails');
    return await res.json();
  },

  // Reports
  async getReportsSummary(): Promise<{
    totalReferrals: number;
    pendingReferrals: number;
    resolvedReferrals: number;
    totalFeedback: number;
    averageSatisfactionRating: string;
    divisionStats: Record<string, number>;
    statusStats: Record<string, number>;
  }> {
    const res = await fetch('/api/reports/summary', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load reports');
    return data;
  },

  // PACD Walk-In Management
  async getWalkIns(params?: { date?: string; today?: boolean; status?: string; search?: string }): Promise<WalkInRecord[]> {
    const query = new URLSearchParams();
    if (params?.date) query.set('date', params.date);
    if (params?.today) query.set('today', 'true');
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/walk-ins${qs}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load walk-in records');
    return data;
  },

  async createWalkIn(payload: {
    clientName: string;
    contactNumber: string;
    email?: string;
    address: string;
    municipalityCity: string;
    passportNumber?: string;
    countryOfEmployment?: string;
    agencyOrEmployer?: string;
    ofwCategory?: string;
    programId?: string;
    concernCategory: string;
    concernDescription: string;
    supportingDocuments?: string[];
    additionalRemarks?: string;
    assignedFocalId?: string;
    status?: 'Waiting' | 'Referred';
  }): Promise<{ success: boolean; message?: string; walkIn: WalkInRecord; referral?: Referral }> {
    const res = await fetch('/api/walk-ins', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to register walk-in client');
    return data;
  },

  async referWalkIn(id: string, payload?: {
    programFocalId?: string;
    assignedDivision?: string;
    notes?: string;
  }): Promise<{ success: boolean; message?: string; walkIn: WalkInRecord; referral: Referral }> {
    const res = await fetch(`/api/walk-ins/${id}/refer`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload || {})
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to refer walk-in client');
    return data;
  },

  async updateWalkInStatus(id: string, payload: {
    status?: string;
    remarks?: string;
  }): Promise<{ success: boolean; walkIn: WalkInRecord }> {
    const res = await fetch(`/api/walk-ins/${id}/status`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update walk-in status');
    return data;
  },

  async searchOfwRecords(q?: string): Promise<OFWRecord[]> {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    const res = await fetch(`/api/ofw-records/search${qs}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to search OFW records');
    return data;
  },

  async submitFollowUp(referenceNumber: string, payload: {
    trackingCode?: string;
    trackingSessionToken?: string;
    message: string;
    senderName?: string;
    contactNumber?: string;
    email?: string;
    documents?: string[];
  }): Promise<{ success: boolean; followUp: ReferralFollowUp; message?: string; relatedRecords?: any[] }> {
    const res = await fetch(`/api/referrals/${encodeURIComponent(referenceNumber)}/follow-up`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to submit follow-up');
    return data;
  },

  async getMyFocalPrograms(): Promise<DMWProgram[]> {
    const res = await fetch('/api/users/me/focal-programs', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load focal programs');
    return data;
  },

  // Program Pending / For Call Clients
  async getPendingClients(params?: {
    programId?: string;
    programAcronym?: string;
    status?: string;
    q?: string;
  }): Promise<ProgramPendingClient[]> {
    const query = new URLSearchParams();
    if (params?.programId) query.set('programId', params.programId);
    if (params?.programAcronym) query.set('programAcronym', params.programAcronym);
    if (params?.status) query.set('status', params.status);
    if (params?.q) query.set('q', params.q);

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/pending-clients${qs}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load program pending / for call list');
    return data;
  },

  async createPendingClient(payload: {
    ofwId?: string;
    ofwName: string;
    ofwContact: string;
    ofwEmail?: string;
    ofwMunicipalityCity?: string;
    programId: string;
    programName?: string;
    programAcronym?: string;
    sourceType?: string;
    sourceRecordId?: string;
    sourceReferenceNumber?: string;
    source?: string;
    assessmentStatus?: 'For Assessment' | 'Assessment Completed';
    qualificationStatus?: string;
    reasonForNotQualified?: string;
    pendingStatus?: string;
    reasonForPending?: string;
    assessmentRemarks?: string;
    priority?: 'Normal' | 'High' | 'Urgent';
    dateAssessed?: string;
  }): Promise<{ success: boolean; message: string; pendingClient?: ProgramPendingClient; qualificationResult?: string }> {
    const res = await fetch('/api/pending-clients', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to process program qualification assessment');
    return data;
  },

  async recordPendingClientContact(id: string, payload: {
    dateContacted?: string;
    method?: string;
    result: string;
    remarks: string;
    nextFollowUpDate?: string;
    newPendingStatus?: string;
  }): Promise<{ success: boolean; message: string; pendingClient: ProgramPendingClient }> {
    const res = await fetch(`/api/pending-clients/${id}/contact`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to record contact attempt');
    return data;
  },

  async proceedPendingClientProcessing(id: string, payload: {
    status?: 'For Processing' | 'Completed';
    remarks?: string;
  }): Promise<{ success: boolean; message: string; pendingClient: ProgramPendingClient }> {
    const res = await fetch(`/api/pending-clients/${id}/proceed-processing`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update processing status');
    return data;
  },

  async updatePendingClient(id: string, payload: Partial<ProgramPendingClient>): Promise<{
    success: boolean;
    pendingClient: ProgramPendingClient;
  }> {
    const res = await fetch(`/api/pending-clients/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update pending client record');
    return data;
  },

  // ================= AGENCY MANAGEMENT =================
  async getAgencies(status?: string, type?: string, search?: string): Promise<Agency[]> {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (type) params.append('type', type);
    if (search) params.append('search', search);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/agencies${qs}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch agencies');
    return data;
  },

  async getAgency(id: string): Promise<Agency> {
    const res = await fetch(`/api/agencies/${id}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch agency');
    return data;
  },

  async createAgency(payload: Partial<Agency>): Promise<Agency> {
    const res = await fetch('/api/agencies', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create agency');
    return data;
  },

  async updateAgency(id: string, payload: Partial<Agency>): Promise<Agency> {
    const res = await fetch(`/api/agencies/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update agency');
    return data;
  },

  async toggleAgencyStatus(id: string, status: 'Active' | 'Inactive'): Promise<Agency> {
    const res = await fetch(`/api/agencies/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update agency status');
    return data;
  },

  async deleteAgency(id: string): Promise<{ message: string; deleted?: boolean; hasLinkedRecords?: boolean }> {
    const res = await fetch(`/api/agencies/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete agency');
    return data;
  },

  // ================= OFW ENDORSEMENT TRACKING =================
  async getEndorsements(params?: {
    agencyId?: string;
    status?: string;
    parentRecordType?: string;
    parentRecordId?: string;
    ofwId?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<AgencyEndorsement[]> {
    const urlParams = new URLSearchParams();
    if (params?.agencyId) urlParams.append('agencyId', params.agencyId);
    if (params?.status) urlParams.append('status', params.status);
    if (params?.parentRecordType) urlParams.append('parentRecordType', params.parentRecordType);
    if (params?.parentRecordId) urlParams.append('parentRecordId', params.parentRecordId);
    if (params?.ofwId) urlParams.append('ofwId', params.ofwId);
    if (params?.search) urlParams.append('search', params.search);
    if (params?.startDate) urlParams.append('startDate', params.startDate);
    if (params?.endDate) urlParams.append('endDate', params.endDate);

    const qs = urlParams.toString() ? `?${urlParams.toString()}` : '';
    const res = await fetch(`/api/endorsements${qs}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch endorsements');
    return data;
  },

  async getEndorsement(id: string): Promise<AgencyEndorsement> {
    const res = await fetch(`/api/endorsements/${id}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch endorsement');
    return data;
  },

  async getEndorsementStats(): Promise<{
    total: number;
    pendingAgency: number;
    inProcess: number;
    completed: number;
    declined: number;
    agencyCounts: Record<string, number>;
    reasonCounts: Record<string, number>;
    typeCounts: Record<string, number>;
  }> {
    const res = await fetch('/api/endorsements/stats', { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch endorsement statistics');
    return data;
  },

  async downloadAgencyEndorsementReportPdf(params?: {
    agencyId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Blob> {
    const query = new URLSearchParams();
    if (params?.agencyId && params.agencyId !== 'ALL') query.append('agencyId', params.agencyId);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/reports/agency-endorsements/pdf${qs}`, {
      headers: getHeaders()
    });

    if (!res.ok) {
      let errorMsg = 'Failed to generate PDF report';
      try {
        const json = await res.json();
        if (json.error) errorMsg = json.error;
      } catch {}
      throw new Error(errorMsg);
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/pdf')) {
      throw new Error('Server did not return a valid PDF response');
    }

    const blob = await res.blob();
    if (blob.size === 0) {
      throw new Error('Generated PDF is empty');
    }

    return blob;
  },

  async getReferralTrackingByProgramReport(params: {
    programId?: string;
    startDate: string;
    endDate: string;
  }): Promise<{
    referrals: Referral[];
    summary: {
      total: number;
      pending: number;
      received: number;
      served: number;
      closed: number;
    };
    generatedAt: string;
  }> {
    const query = new URLSearchParams();
    if (params.programId && params.programId !== 'ALL') query.append('programId', params.programId);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/reports/referral-tracking-by-program${qs}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to generate referral tracking report');
    return data;
  },

  async createEndorsement(payload: {
    parentRecordType: 'Referral' | 'Walk-in' | 'Assistance';
    parentRecordId: string;
    parentReferenceNumber: string;
    ofwId?: string;
    ofwName: string;
    ofwContact: string;
    ofwEmail?: string;
    ofwMunicipalityCity?: string;
    programId?: string;
    programName?: string;
    programAcronym?: string;
    agencyId: string;
    reasonForEndorsement: string;
    serviceRequested: string;
    endorsementDate?: string;
    supportingDocuments?: string[];
    endorsementRemarks?: string;
    signatoryUserId?: string;
    signatoryId?: string;
    signatoryName?: string;
    signatoryPosition?: string;
    signatoryOffice?: string;
    signatoryNameSnapshot?: string;
    signatoryPositionSnapshot?: string;
    ohdoId?: string;
    ohdoName?: string;
  }): Promise<AgencyEndorsement> {
    const res = await fetch('/api/endorsements', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create agency endorsement');
    return data;
  },

  async updateEndorsement(id: string, payload: {
    status?: string;
    agencyResponse?: string;
    agencyResponseDate?: string;
    agencyActionTaken?: string;
    agencyHandledBy?: string;
    finalOutcome?: string;
    endorsementRemarks?: string;
    followUpNote?: string;
  }): Promise<AgencyEndorsement> {
    const res = await fetch(`/api/endorsements/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update endorsement');
    return data;
  },

  async addEndorsementFollowUp(id: string, payload: {
    note: string;
    status?: string;
  }): Promise<{ success: boolean; endorsement: AgencyEndorsement; entry: any }> {
    const res = await fetch(`/api/endorsements/${id}/follow-up`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to add endorsement follow-up note');
    return data;
  },

  // Authorized Signatories API
  async getSignatories(params?: { status?: string; search?: string }): Promise<AuthorizedSignatory[]> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);

    const res = await fetch(`/api/signatories?${query.toString()}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch authorized signatories');
    return data;
  },

  async createSignatory(data: Partial<AuthorizedSignatory>): Promise<AuthorizedSignatory> {
    const res = await fetch('/api/signatories', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to create signatory');
    return result;
  },

  async updateSignatory(id: string, data: Partial<AuthorizedSignatory>): Promise<AuthorizedSignatory> {
    const res = await fetch(`/api/signatories/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to update signatory');
    return result;
  },

  async deleteSignatory(id: string): Promise<{ message: string; deactivated?: boolean; signatory?: AuthorizedSignatory }> {
    const res = await fetch(`/api/signatories/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to delete signatory');
    return result;
  },

  // Official Endorsement Letter Generation API
  async generateEndorsementLetter(endorsementId: string, payload?: {
    signatoryId?: string;
    letterDate?: string;
    remarks?: string;
  }): Promise<{
    success: boolean;
    document: EndorsementLetterDocument;
    endorsement: AgencyEndorsement;
  }> {
    const res = await fetch(`/api/endorsements/${endorsementId}/generate-letter`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload || {})
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to generate endorsement letter');
    return data;
  },

  async getEndorsementLetters(endorsementId: string): Promise<EndorsementLetterDocument[]> {
    const res = await fetch(`/api/endorsements/${endorsementId}/letters`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch endorsement letters');
    return data;
  },

  // OHDO Profile & Signatories
  async getOhdoProfile(): Promise<User> {
    const res = await fetch('/api/ohdo/profile', {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load OHDO profile');
    return data;
  },

  async updateOhdoProfile(payload: {
    fullName?: string;
    position?: string;
    email?: string;
    contactNumber?: string;
    ohdoName?: string;
    officeAddress?: string;
    officeContactNumber?: string;
    officeEmailAddress?: string;
  }): Promise<User> {
    const res = await fetch('/api/ohdo/profile', {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update OHDO profile');
    return data;
  },

  async getOhdoSignatories(params?: { ohdoId?: string; status?: 'Active' | 'Inactive' }): Promise<OhdoSignatory[]> {
    const query = new URLSearchParams();
    if (params?.ohdoId) query.append('ohdoId', params.ohdoId);
    if (params?.status) query.append('status', params.status);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/ohdo/signatories${qs}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load OHDO signatories');
    return data;
  },

  async createOhdoSignatory(payload: {
    name: string;
    position: string;
    office?: string;
    userId?: string;
    status?: 'Active' | 'Inactive';
    isDefault?: boolean;
  }): Promise<OhdoSignatory> {
    const res = await fetch('/api/ohdo/signatories', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create OHDO signatory');
    return data;
  },

  async updateOhdoSignatory(id: string, payload: Partial<OhdoSignatory>): Promise<OhdoSignatory> {
    const res = await fetch(`/api/ohdo/signatories/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update OHDO signatory');
    return data;
  },

  async getProvinces(status?: 'Active' | 'Inactive'): Promise<Province[]> {
    const query = new URLSearchParams();
    if (status) query.append('status', status);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/provinces${qs}`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch provinces');
    return res.json();
  },

  async getMunicipalities(params?: { provinceId?: string; status?: 'Active' | 'Inactive' }): Promise<Municipality[]> {
    const query = new URLSearchParams();
    if (params?.provinceId) query.append('provinceId', params.provinceId);
    if (params?.status) query.append('status', params.status);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/municipalities${qs}`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch municipalities');
    return res.json();
  },

  async createOfwRecord(payload: {
    name: string;
    contactNumber: string;
    email?: string;
    provinceId?: string;
    province?: string;
    municipalityId?: string;
    municipalityCity: string;
    barangay?: string;
    passportNumber?: string;
    countryOfEmployment?: string;
    ofwId?: string;
    preventDuplicate?: boolean;
  }): Promise<{ success: boolean; isExisting: boolean; ofw: OFWRecord; message?: string }> {
    const res = await fetch('/api/ofw-records', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to register OFW record');
    return data;
  },

  async getOfwAssistance(params?: {
    ohdoId?: string;
    deskOfficerId?: string;
    actionType?: string;
    status?: string;
    search?: string;
    today?: boolean;
    startDate?: string;
    endDate?: string;
  }): Promise<OfwAssistanceRecord[]> {
    const query = new URLSearchParams();
    if (params?.ohdoId) query.append('ohdoId', params.ohdoId);
    if (params?.deskOfficerId) query.append('deskOfficerId', params.deskOfficerId);
    if (params?.actionType) query.append('actionType', params.actionType);
    if (params?.status) query.append('status', params.status);
    if (params?.search) query.append('search', params.search);
    if (params?.today) query.append('today', 'true');
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`/api/ofw-assistance${qs}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load OFW assistance records');
    return data;
  },

  async getOfwAssistanceById(id: string): Promise<{
    assistance: OfwAssistanceRecord;
    linkedReferral?: Referral;
    linkedEndorsement?: AgencyEndorsement;
  }> {
    const res = await fetch(`/api/ofw-assistance/${encodeURIComponent(id)}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load OFW assistance details');
    return data;
  },

  async getOfwAssistanceStats(): Promise<{
    todayTotalAssisted: number;
    todayAssistedOnly: number;
    todayDmwReferrals: number;
    todayAgencyEndorsements: number;
    todayBoth: number;
    totalAssisted: number;
    totalAssistedOnly: number;
    totalDmwReferrals: number;
    totalAgencyEndorsements: number;
    totalBoth: number;
    pendingFollowUps: number;
  }> {
    const res = await fetch('/api/ofw-assistance/stats', {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load assistance statistics');
    return data;
  },

  async logOfwAssistance(payload: {
    ofwId?: string;
    ofwName: string;
    ofwContact: string;
    ofwEmail?: string;
    ofwMunicipalityCity?: string;
    passportNumber?: string;
    countryOfEmployment?: string;
    dateTime?: string;
    concernCategory: string;
    concern: string;
    assistanceProvided: string;
    actionType: 'assisted_only' | 'dmw_referral' | 'agency_endorsement' | 'dmw_referral_and_agency_endorsement';
    remarks?: string;
    // DMW Program referral fields
    programId?: string;
    assignedDivision?: string;
    assignedDmwPersonnelId?: string;
    documents?: Array<{ fileName: string; fileType: string; fileSize: string }>;
    // Agency Endorsement fields
    agencyId?: string;
    reasonForEndorsement?: string;
    serviceRequested?: string;
    endorsementRemarks?: string;
    supportingDocuments?: string[];
    signatoryId?: string;
    signatoryUserId?: string;
    signatoryName?: string;
    signatoryPosition?: string;
    signatoryOffice?: string;
  }): Promise<{
    success: boolean;
    message: string;
    assistance: OfwAssistanceRecord;
    referral?: Referral;
    endorsement?: AgencyEndorsement;
  }> {
    const res = await fetch('/api/ofw-assistance', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to log OFW assistance');
    return data;
  },

  async deleteOhdoSignatory(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/ohdo/signatories/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete OHDO signatory');
    return data;
  },

  // Calendar of Activities
  async getPublicActivities(): Promise<Activity[]> {
    const res = await fetch('/api/activities/public');
    if (!res.ok) {
      throw new Error('Failed to load published activities');
    }
    return res.json();
  },

  async getAllActivities(): Promise<Activity[]> {
    const res = await fetch('/api/activities', {
      headers: getHeaders()
    });
    if (!res.ok) {
      throw new Error('Failed to load activities');
    }
    return res.json();
  },

  async createActivity(activity: Partial<Activity>): Promise<Activity> {
    const res = await fetch('/api/activities', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(activity)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create activity');
    return data;
  },

  async updateActivity(id: string, activity: Partial<Activity>): Promise<Activity> {
    const res = await fetch(`/api/activities/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(activity)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update activity');
    return data;
  },

  async deleteActivity(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/activities/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete activity');
    return data;
  },

  async publishActivity(id: string): Promise<Activity> {
    const res = await fetch(`/api/activities/${id}/publish`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to publish activity');
    return data;
  },

  async unpublishActivity(id: string): Promise<Activity> {
    const res = await fetch(`/api/activities/${id}/unpublish`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to unpublish activity');
    return data;
  },

  // 12. REGISTERED OFWS DIRECTORY
  async getRegisteredOfws(params?: {
    page?: number;
    limit?: number;
    search?: string;
    province?: string;
    municipality?: string;
  }): Promise<RegisteredOfwsDirectoryResponse> {
    const qs = new URLSearchParams();
    if (params?.page) qs.append('page', params.page.toString());
    if (params?.limit) qs.append('limit', params.limit.toString());
    if (params?.search) qs.append('search', params.search);
    if (params?.province) qs.append('province', params.province);
    if (params?.municipality) qs.append('municipality', params.municipality);

    const queryString = qs.toString() ? `?${qs.toString()}` : '';
    const res = await fetch(`/api/registered-ofws${queryString}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch registered OFWs directory');
    }
    return data;
  },

  async getRegisteredOfwProfile(id: string): Promise<any> {
    const res = await fetch(`/api/registered-ofws/${encodeURIComponent(id)}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to load OFW profile');
    }
    return data;
  },

  async getRegisteredOfwHistory(id: string): Promise<OfwHistoryResponse> {
    const res = await fetch(`/api/registered-ofws/${encodeURIComponent(id)}/history`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to load OFW referral and endorsement history');
    }
    return data;
  },

  async getOfwDuplicateReport(): Promise<OfwDuplicateReportResponse> {
    const res = await fetch('/api/admin/ofw-duplicates/report', {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to load duplicate cleanup report');
    }
    return data;
  },

  async resolveOfwFlag(flagId: string, action: 'resolve' | 'dismiss' | 'update_notes', resolutionNotes?: string): Promise<{ success: boolean; flag: OfwFlaggedReview }> {
    const res = await fetch('/api/admin/ofw-duplicates/resolve-flag', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ flagId, action, resolutionNotes })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update flagged review');
    }
    return data;
  },

  async runOfwDuplicateScan(): Promise<{
    scannedCount: number;
    confirmedDuplicatesFound: number;
    potentialAnomaliesFound: number;
    details: Array<{ type: string; title: string; description: string; severity: string }>;
  }> {
    const res = await fetch('/api/admin/ofw-duplicates/run-scan', {
      method: 'POST',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to run duplicate scan');
    }
    return data;
  },

  // FAQs and FAQ Categories API
  async getFaqCategories(): Promise<FAQCategory[]> {
    const res = await fetch('/api/faq-categories', {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch FAQ categories');
    }
    return data;
  },

  async createFaqCategory(payload: Partial<FAQCategory>): Promise<FAQCategory> {
    const res = await fetch('/api/faq-categories', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to create FAQ category');
    }
    return data;
  },

  async updateFaqCategory(id: string, payload: Partial<FAQCategory>): Promise<FAQCategory> {
    const res = await fetch(`/api/faq-categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update FAQ category');
    }
    return data;
  },

  async deleteFaqCategory(id: string): Promise<any> {
    const res = await fetch(`/api/faq-categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete FAQ category');
    }
    return data;
  },

  async getFaqs(params?: { categoryId?: string; search?: string; status?: string }): Promise<FAQ[]> {
    const qs = new URLSearchParams();
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    const query = qs.toString() ? `?${qs.toString()}` : '';

    const res = await fetch(`/api/faqs${query}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch FAQs');
    }
    return data;
  },

  async createFaq(payload: Partial<FAQ>): Promise<FAQ> {
    const res = await fetch('/api/faqs', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to create FAQ');
    }
    return data;
  },

  async updateFaq(id: string, payload: Partial<FAQ>): Promise<FAQ> {
    const res = await fetch(`/api/faqs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update FAQ');
    }
    return data;
  },

  async deleteFaq(id: string): Promise<any> {
    const res = await fetch(`/api/faqs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete FAQ');
    }
    return data;
  }
};



