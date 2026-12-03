/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Users, FileText, Star, BarChart3, Settings, Shield, Plus, CheckCircle2, Edit2, AlertTriangle, X, Trash2, Building2, MapPin, Phone, Mail, Share2, PenTool, HelpCircle } from 'lucide-react';
import { api } from '../../services/api';
import { User, Referral, FeedbackRecord, DMWProgram, DMWDivision, RegionalOfficeInfo, OHDOSLocation, Province, Municipality } from '../../types';
import { OhdosManagement } from './OhdosManagement';
import { AgencyManagement } from './AgencyManagement';
import { SignatoriesManagement } from './SignatoriesManagement';
import { FaqManagement } from './FaqManagement';
import { AgencyEndorsementsListView } from '../common/AgencyEndorsementsListView';
import { OfwDuplicateCleanupView } from './OfwDuplicateCleanupView';

interface AdminDashboardProps {
  currentUser: User;
  activeAdminSubTab?: string;
  onNavigateSubTab?: (subTab: string) => void;
  onRegionalOfficeUpdated?: (info: RegionalOfficeInfo) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  activeAdminSubTab = 'overview',
  onNavigateSubTab,
  onRegionalOfficeUpdated
}) => {
  const [currentTab, setCurrentTab] = useState(activeAdminSubTab);

  useEffect(() => {
    if (activeAdminSubTab) {
      setCurrentTab(activeAdminSubTab);
    }
  }, [activeAdminSubTab]);
  const [stats, setStats] = useState<{
    totalReferrals: number;
    pendingReferrals: number;
    resolvedReferrals: number;
    totalFeedback: number;
    averageSatisfactionRating: string;
    divisionStats: Record<string, number>;
    statusStats: Record<string, number>;
  }>({
    totalReferrals: 0,
    pendingReferrals: 0,
    resolvedReferrals: 0,
    totalFeedback: 0,
    averageSatisfactionRating: '5.0',
    divisionStats: {},
    statusStats: {}
  });

  const [users, setUsers] = useState<User[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackRecord[]>([]);
  const [programs, setPrograms] = useState<DMWProgram[]>([]);
  const [divisions, setDivisions] = useState<DMWDivision[]>([]);
  const [loading, setLoading] = useState(true);

  // New user form modal state
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserFullName, setNewUserFullName] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'OHDOS' | 'DMW Personnel' | 'Administrator'>('OHDOS');
  const [newUserDivision, setNewUserDivision] = useState('Protection');
  const [newUserProvince, setNewUserProvince] = useState('');
  const [newUserMunicipality, setNewUserMunicipality] = useState('');
  const [newUserOhdoLocationId, setNewUserOhdoLocationId] = useState('');

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserFullName, setEditUserFullName] = useState('');
  const [editUserUsername, setEditUserUsername] = useState('');
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserRole, setEditUserRole] = useState<'OHDOS' | 'DMW Personnel' | 'Administrator'>('OHDOS');
  const [editUserDivision, setEditUserDivision] = useState('Protection');
  const [editUserStatus, setEditUserStatus] = useState<'Active' | 'Inactive'>('Active');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [editUserProvince, setEditUserProvince] = useState('');
  const [editUserMunicipality, setEditUserMunicipality] = useState('');
  const [editUserOhdoLocationId, setEditUserOhdoLocationId] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);

  // Master locations for OHDOS coverage selection
  const [ohdosLocationsList, setOhdosLocationsList] = useState<OHDOSLocation[]>([]);
  const [provincesList, setProvincesList] = useState<Province[]>([]);
  const [municipalitiesList, setMunicipalitiesList] = useState<Municipality[]>([]);

  // Delete user modal state
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);

  const [settingsTab, setSettingsTab] = useState<'divisions' | 'programs' | 'agencies' | 'office' | 'signatories' | 'faqs'>('divisions');

  // New division form modal state
  const [showAddDivModal, setShowAddDivModal] = useState(false);
  const [newDivName, setNewDivName] = useState('');
  const [newDivCode, setNewDivCode] = useState('');
  const [newDivDesc, setNewDivDesc] = useState('');
  const [newDivFocal, setNewDivFocal] = useState('');
  const [newDivEmail, setNewDivEmail] = useState('');
  const [newDivStatus, setNewDivStatus] = useState<'Active' | 'Inactive'>('Active');

  // Edit division modal state
  const [editingDivision, setEditingDivision] = useState<DMWDivision | null>(null);
  const [editDivName, setEditDivName] = useState('');
  const [editDivCode, setEditDivCode] = useState('');
  const [editDivDesc, setEditDivDesc] = useState('');
  const [editDivFocal, setEditDivFocal] = useState('');
  const [editDivEmail, setEditDivEmail] = useState('');
  const [editDivStatus, setEditDivStatus] = useState<'Active' | 'Inactive'>('Active');
  const [isSavingDiv, setIsSavingDiv] = useState(false);

  // New program modal state (Prompt Section 4 fields)
  const [showAddProgModal, setShowAddProgModal] = useState(false);
  const [newProgName, setNewProgName] = useState('');
  const [newProgAcronym, setNewProgAcronym] = useState('');
  const [newProgFocalIds, setNewProgFocalIds] = useState<string[]>([]);
  const [newFocalSearch, setNewFocalSearch] = useState('');
  const [newProgShortDesc, setNewProgShortDesc] = useState('');
  const [newProgFullDesc, setNewProgFullDesc] = useState('');
  const [newProgTargetBeneficiaries, setNewProgTargetBeneficiaries] = useState('');
  const [newProgBasicRequirements, setNewProgBasicRequirements] = useState('');
  const [newProgServicesProvided, setNewProgServicesProvided] = useState('');
  const [newProgHowToApply, setNewProgHowToApply] = useState('');
  const [newProgContactInfo, setNewProgContactInfo] = useState('');
  const [newProgDivision, setNewProgDivision] = useState('Protection');
  const [newProgStatus, setNewProgStatus] = useState<'Active' | 'Inactive'>('Active');

  // Edit program modal state (Prompt Section 4 fields)
  const [editingProgram, setEditingProgram] = useState<DMWProgram | null>(null);
  const [editProgName, setEditProgName] = useState('');
  const [editProgAcronym, setEditProgAcronym] = useState('');
  const [editProgFocalIds, setEditProgFocalIds] = useState<string[]>([]);
  const [editFocalSearch, setEditFocalSearch] = useState('');
  const [editProgShortDesc, setEditProgShortDesc] = useState('');
  const [editProgFullDesc, setEditProgFullDesc] = useState('');
  const [editProgTargetBeneficiaries, setEditProgTargetBeneficiaries] = useState('');
  const [editProgBasicRequirements, setEditProgBasicRequirements] = useState('');
  const [editProgServicesProvided, setEditProgServicesProvided] = useState('');
  const [editProgHowToApply, setEditProgHowToApply] = useState('');
  const [editProgContactInfo, setEditProgContactInfo] = useState('');
  const [editProgDivision, setEditProgDivision] = useState('Protection');
  const [editProgStatus, setEditProgStatus] = useState<'Active' | 'Inactive'>('Active');
  const [isSavingProg, setIsSavingProg] = useState(false);

  // Regional Office Info state (Admin only)
  const [regionalOffice, setRegionalOffice] = useState<RegionalOfficeInfo | null>(null);
  const [isEditingOffice, setIsEditingOffice] = useState(false);
  const [officeName, setOfficeName] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [officeContact, setOfficeContact] = useState('');
  const [officeEmail, setOfficeEmail] = useState('');
  const [officeMapsUrl, setOfficeMapsUrl] = useState('');
  const [isSavingOffice, setIsSavingOffice] = useState(false);
  const [officeSaveMsg, setOfficeSaveMsg] = useState('');

  useEffect(() => {
    if (activeAdminSubTab) {
      if (['divisions', 'programs', 'agencies', 'office', 'regional-office', 'signatories', 'faqs', 'faq'].includes(activeAdminSubTab)) {
        setCurrentTab('settings');
        if (activeAdminSubTab === 'divisions') setSettingsTab('divisions');
        else if (activeAdminSubTab === 'programs') setSettingsTab('programs');
        else if (activeAdminSubTab === 'agencies') setSettingsTab('agencies');
        else if (activeAdminSubTab === 'office' || activeAdminSubTab === 'regional-office') setSettingsTab('office');
        else if (activeAdminSubTab === 'signatories') setSettingsTab('signatories');
        else if (activeAdminSubTab === 'faqs' || activeAdminSubTab === 'faq') setSettingsTab('faqs');
      } else {
        setCurrentTab(activeAdminSubTab);
      }
    }
  }, [activeAdminSubTab]);

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [summary, usersData, refsData, fbData, progsData, divsData, officeData, locsData, provsData, munsData] = await Promise.all([
        api.getReportsSummary(),
        api.getUsers(),
        api.getReferrals(),
        api.getInternalFeedbackList(),
        api.getPrograms(),
        api.getDivisions(),
        api.getRegionalOffice().catch(() => null),
        api.getOhdosLocations().catch(() => []),
        api.getProvinces('Active').catch(() => []),
        api.getMunicipalities({ status: 'Active' }).catch(() => [])
      ]);
      setStats(summary);
      setUsers(usersData);
      setReferrals(refsData);
      setFeedbackList(fbData);
      setPrograms(progsData);
      setDivisions(divsData);
      setOhdosLocationsList(locsData || []);
      setProvincesList(provsData || []);
      setMunicipalitiesList(munsData || []);
      if (officeData) {
        setRegionalOffice(officeData);
        setOfficeName(officeData.officeName || '');
        setOfficeAddress(officeData.address || '');
        setOfficeContact(officeData.contactNumber || '');
        setOfficeEmail(officeData.emailAddress || '');
        setOfficeMapsUrl(officeData.googleMapsUrl || '');
      }
    } catch (e) {
      console.error('Error loading admin data', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createUser({
        fullName: newUserFullName.trim(),
        username: newUserUsername.trim(),
        email: newUserEmail.trim(),
        password: newUserPassword.trim(),
        role: newUserRole,
        division: newUserRole === 'DMW Personnel' ? newUserDivision : undefined,
        assignedMunicipality: newUserRole === 'OHDOS' ? (newUserMunicipality || undefined) : undefined,
        assignedMunicipalities: newUserRole === 'OHDOS' && newUserMunicipality ? [newUserMunicipality] : undefined,
        assignedProvince: newUserRole === 'OHDOS' ? (newUserProvince || undefined) : undefined,
        ohdoLocationId: newUserRole === 'OHDOS' ? (newUserOhdoLocationId || undefined) : undefined,
        status: 'Active'
      });
      setShowAddUserModal(false);
      setNewUserFullName('');
      setNewUserUsername('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserProvince('');
      setNewUserMunicipality('');
      setNewUserOhdoLocationId('');
      loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to create user');
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    const nextStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    // Protection: Prevent deactivating the last active Administrator
    const activeAdmins = users.filter(u => u.role === 'Administrator' && u.status === 'Active');
    if (user.role === 'Administrator' && user.status === 'Active' && nextStatus === 'Inactive' && activeAdmins.length <= 1) {
      alert('Cannot deactivate the last active Administrator account. At least one active Administrator account must remain.');
      return;
    }
    try {
      await api.updateUser(user.id, { status: nextStatus });
      loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update user status');
    }
  };

  const handleStartEditUser = (u: User) => {
    setEditingUser(u);
    setEditUserFullName(u.fullName);
    setEditUserUsername(u.username);
    setEditUserEmail(u.email);
    setEditUserRole(u.role);
    setEditUserDivision(u.division || 'Protection');
    setEditUserStatus(u.status || 'Active');
    setEditUserPassword('');
    setEditUserProvince(u.assignedProvince || '');
    setEditUserMunicipality(u.assignedMunicipality || '');
    setEditUserOhdoLocationId(u.ohdoLocationId || '');
  };

  const handleCancelEditUser = () => {
    setEditingUser(null);
    setEditUserPassword('');
    setEditUserProvince('');
    setEditUserMunicipality('');
    setEditUserOhdoLocationId('');
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editUserFullName.trim() || !editUserUsername.trim() || !editUserEmail.trim()) return;

    // Protection check for last active Administrator
    const activeAdmins = users.filter(u => u.role === 'Administrator' && u.status === 'Active');
    const isTargetActiveAdmin = editingUser.role === 'Administrator' && editingUser.status === 'Active';
    if (isTargetActiveAdmin && activeAdmins.length <= 1) {
      if (editUserRole !== 'Administrator' || editUserStatus === 'Inactive') {
        alert('Cannot deactivate or change the role of the last active Administrator account. At least one active Administrator account must remain.');
        return;
      }
    }

    setIsSavingUser(true);
    try {
      await api.updateUser(editingUser.id, {
        fullName: editUserFullName.trim(),
        username: editUserUsername.trim(),
        email: editUserEmail.trim(),
        role: editUserRole,
        division: editUserRole === 'DMW Personnel' ? editUserDivision : undefined,
        assignedMunicipality: editUserRole === 'OHDOS' ? (editUserMunicipality || undefined) : undefined,
        assignedMunicipalities: editUserRole === 'OHDOS' && editUserMunicipality ? [editUserMunicipality] : undefined,
        assignedProvince: editUserRole === 'OHDOS' ? (editUserProvince || undefined) : undefined,
        ohdoLocationId: editUserRole === 'OHDOS' ? (editUserOhdoLocationId || undefined) : undefined,
        status: editUserStatus,
        ...(editUserPassword.trim() ? { password: editUserPassword.trim() } : {})
      });
      setEditingUser(null);
      setEditUserPassword('');
      setEditUserProvince('');
      setEditUserMunicipality('');
      setEditUserOhdoLocationId('');
      await loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update user');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleStartDeleteUser = (u: User) => {
    setDeletingUser(u);
  };

  const handleCancelDeleteUser = () => {
    setDeletingUser(null);
  };

  const handleConfirmDeleteUser = async () => {
    if (!deletingUser) return;

    // Protection check for last active Administrator
    const activeAdmins = users.filter(u => u.role === 'Administrator' && u.status === 'Active');
    if (deletingUser.role === 'Administrator' && deletingUser.status === 'Active' && activeAdmins.length <= 1) {
      alert('Cannot delete or deactivate the last active Administrator account. At least one active Administrator account must remain.');
      return;
    }

    setIsDeletingUser(true);
    try {
      const res = await api.deleteUser(deletingUser.id);
      setDeletingUser(null);
      await loadAllAdminData();
      if (res.deactivated) {
        alert(res.message);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete user');
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleSaveOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingOffice(true);
    try {
      const destinationQuery = encodeURIComponent(officeAddress.trim() || 'Corner of Lapu-Lapu and Benigno Aquino Streets, Barangay Zone III, Koronadal City, 9506 South Cotabato, Philippines');
      const updated = await api.updateRegionalOffice({
        officeName: officeName.trim() || undefined,
        address: officeAddress.trim(),
        contactNumber: officeContact.trim(),
        emailAddress: officeEmail.trim(),
        googleMapsUrl: officeMapsUrl.trim() || `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}`,
        googleMapsEmbedUrl: `https://maps.google.com/maps?q=${destinationQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`
      });
      setRegionalOffice(updated);
      setIsEditingOffice(false);
      setOfficeSaveMsg('Regional Office information updated successfully.');
      setTimeout(() => setOfficeSaveMsg(''), 4000);
      onRegionalOfficeUpdated?.(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to update regional office info');
    } finally {
      setIsSavingOffice(false);
    }
  };

  const formatLastUpdated = (dateStr?: string) => {
    if (!dateStr) return 'Mar 25, 2026';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const handleCreateDivision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDivName.trim() || !newDivCode.trim()) return;
    setIsSavingDiv(true);
    try {
      await api.createDivision({
        name: newDivName.trim(),
        code: newDivCode.trim().toUpperCase(),
        description: newDivDesc.trim(),
        focalPerson: newDivFocal.trim() || undefined,
        email: newDivEmail.trim() || undefined,
        status: newDivStatus
      });
      setShowAddDivModal(false);
      setNewDivName('');
      setNewDivCode('');
      setNewDivDesc('');
      setNewDivFocal('');
      setNewDivEmail('');
      setNewDivStatus('Active');
      await loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to create division');
    } finally {
      setIsSavingDiv(false);
    }
  };

  const handleToggleDivisionStatus = async (d: DMWDivision) => {
    const nextStatus = d.status === 'Inactive' ? 'Active' : 'Inactive';
    try {
      await api.updateDivision(d.id, { status: nextStatus });
      await loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update division status');
    }
  };

  const handleStartEditDivision = (d: DMWDivision) => {
    setEditingDivision(d);
    setEditDivName(d.name);
    setEditDivCode(d.code || '');
    setEditDivDesc(d.description || '');
    setEditDivFocal(d.focalPerson || '');
    setEditDivEmail(d.email || '');
    setEditDivStatus(d.status || 'Active');
  };

  const handleCancelEditDivision = () => {
    setEditingDivision(null);
  };

  const handleUpdateDivision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDivision || !editDivName.trim() || !editDivCode.trim()) return;
    setIsSavingDiv(true);
    try {
      await api.updateDivision(editingDivision.id, {
        name: editDivName.trim(),
        code: editDivCode.trim().toUpperCase(),
        description: editDivDesc.trim(),
        focalPerson: editDivFocal.trim() || undefined,
        email: editDivEmail.trim() || undefined,
        status: editDivStatus
      });
      setEditingDivision(null);
      await loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update division');
    } finally {
      setIsSavingDiv(false);
    }
  };

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProgName.trim()) return;
    setIsSavingProg(true);
    try {
      await api.createProgram({
        name: newProgName.trim(),
        acronym: (newProgAcronym.trim() || '—'),
        programFocalIds: newProgFocalIds,
        shortDescription: newProgShortDesc.trim(),
        fullDescription: newProgFullDesc.trim(),
        description: newProgShortDesc.trim() || newProgFullDesc.trim(),
        targetBeneficiaries: newProgTargetBeneficiaries.trim() || undefined,
        eligibility: newProgTargetBeneficiaries.trim() || undefined,
        basicRequirementsText: newProgBasicRequirements.trim() || undefined,
        servicesProvided: newProgServicesProvided.trim() || undefined,
        howToApply: newProgHowToApply.trim() || undefined,
        contactInfo: newProgContactInfo.trim() || undefined,
        contactDivision: newProgDivision,
        status: newProgStatus,
        lastUpdated: new Date().toISOString()
      });
      setShowAddProgModal(false);
      setNewProgName('');
      setNewProgAcronym('');
      setNewProgFocalIds([]);
      setNewFocalSearch('');
      setNewProgShortDesc('');
      setNewProgFullDesc('');
      setNewProgTargetBeneficiaries('');
      setNewProgBasicRequirements('');
      setNewProgServicesProvided('');
      setNewProgHowToApply('');
      setNewProgContactInfo('');
      setNewProgStatus('Active');
      await loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to create program');
    } finally {
      setIsSavingProg(false);
    }
  };

  const handleToggleProgramStatus = async (p: DMWProgram) => {
    const nextStatus = p.status === 'Inactive' ? 'Active' : 'Inactive';
    try {
      await api.updateProgram(p.id, {
        status: nextStatus,
        lastUpdated: new Date().toISOString()
      });
      await loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update program status');
    }
  };

  const handleStartEditProgram = (p: DMWProgram) => {
    setEditingProgram(p);
    setEditProgName(p.name);
    setEditProgAcronym(p.acronym || '—');
    const existingFocalIds = p.programFocalIds && p.programFocalIds.length > 0
      ? p.programFocalIds
      : (p.programFocals && p.programFocals.length > 0
          ? p.programFocals.map(f => f.userId)
          : (p.programFocalId ? [p.programFocalId] : []));
    setEditProgFocalIds(existingFocalIds);
    setEditFocalSearch('');
    setEditProgShortDesc(p.shortDescription || p.description || '');
    setEditProgFullDesc(p.fullDescription || p.description || '');
    setEditProgTargetBeneficiaries(p.targetBeneficiaries || p.eligibility || '');
    setEditProgBasicRequirements(p.basicRequirementsText || (Array.isArray(p.requirements) ? p.requirements.map(r => '• ' + r).join('\n') : ''));
    setEditProgServicesProvided(p.servicesProvided || (Array.isArray(p.benefits) ? p.benefits.map(b => '• ' + b).join('\n') : ''));
    setEditProgHowToApply(p.howToApply || '');
    setEditProgContactInfo(p.contactInfo || (p.contactDivision ? `DMW ${p.contactDivision} Division` : ''));
    setEditProgDivision(p.contactDivision || 'Protection');
    setEditProgStatus(p.status || 'Active');
  };

  const handleCancelEditProgram = () => {
    setEditingProgram(null);
  };

  const handleUpdateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProgram || !editProgName.trim()) return;
    setIsSavingProg(true);
    try {
      await api.updateProgram(editingProgram.id, {
        name: editProgName.trim(),
        acronym: (editProgAcronym.trim() || '—'),
        programFocalIds: editProgFocalIds,
        shortDescription: editProgShortDesc.trim(),
        fullDescription: editProgFullDesc.trim(),
        description: editProgShortDesc.trim() || editProgFullDesc.trim(),
        targetBeneficiaries: editProgTargetBeneficiaries.trim() || undefined,
        eligibility: editProgTargetBeneficiaries.trim() || undefined,
        basicRequirementsText: editProgBasicRequirements.trim() || undefined,
        servicesProvided: editProgServicesProvided.trim() || undefined,
        howToApply: editProgHowToApply.trim() || undefined,
        contactInfo: editProgContactInfo.trim() || undefined,
        contactDivision: editProgDivision,
        status: editProgStatus,
        lastUpdated: new Date().toISOString()
      });
      setEditingProgram(null);
      await loadAllAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update program');
    } finally {
      setIsSavingProg(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Title */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">System Administrator Dashboard</h2>
          <p className="text-xs text-slate-600">
            DMW Region XII Central Administration & Audit Portal
          </p>
        </div>
        <div className="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-900 rounded-md border border-blue-200">
          Admin Access Active
        </div>
      </div>

      {/* Section 19 Show metrics: Total Referrals, Pending Referrals, Resolved Referrals, Total Feedback */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total Referrals</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalReferrals}</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="text-xs text-amber-700 font-medium">Pending Referrals</div>
          <div className="text-2xl font-bold text-amber-900 mt-1">{stats.pendingReferrals}</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="text-xs text-emerald-700 font-medium">Resolved Referrals</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{stats.resolvedReferrals}</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="text-xs text-blue-700 font-medium">Total Feedback</div>
          <div className="text-2xl font-bold text-blue-900 mt-1">{stats.totalFeedback}</div>
        </div>
      </div>

      {/* Section 19 Secondary Navigation: Users, Referrals, Feedback, Reports, OHDOS, Endorsements, Settings */}
      <div className="flex border-b border-slate-200 mb-6 gap-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'users', label: 'Users' },
          { id: 'referrals', label: 'Referrals' },
          { id: 'endorsements', label: 'Endorsement Tracking' },
          { id: 'feedback', label: 'Feedback' },
          { id: 'reports', label: 'Reports' },
          { id: 'ohdos', label: 'OHDOS' },
          { id: 'duplicates', label: 'OFW Duplicate Cleanup' },
          { id: 'settings', label: 'Settings' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => {
              setCurrentTab(tab.id);
              if (onNavigateSubTab) onNavigateSubTab(tab.id);
            }}
            className={`pb-2.5 px-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              currentTab === tab.id
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-VIEWS */}

      {/* 1. OVERVIEW */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
              <h3 className="font-bold text-sm text-slate-800 mb-2">Referrals by Division</h3>
              <div className="space-y-2 text-xs">
                {Object.entries(stats.divisionStats).map(([divName, count]) => (
                  <div key={divName} className="flex justify-between items-center py-1 border-b border-slate-100">
                    <span className="text-slate-600">{divName}</span>
                    <span className="font-bold text-slate-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
              <h3 className="font-bold text-sm text-slate-800 mb-2">Status Breakdown</h3>
              <div className="space-y-2 text-xs">
                {Object.entries(stats.statusStats).map(([status, count]) => (
                  <div key={status} className="flex justify-between items-center py-1 border-b border-slate-100">
                    <span className="text-slate-600">{status}</span>
                    <span className="font-bold text-slate-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
              <h3 className="font-bold text-sm text-slate-800 mb-2">Feedback Satisfaction</h3>
              <div className="flex items-center gap-3 my-2">
                <span className="text-3xl font-extrabold text-amber-500">{stats.averageSatisfactionRating}</span>
                <span className="text-xs text-slate-500">out of 5.0 Average Client Score</span>
              </div>
              <div className="text-xs text-slate-600 mt-2">
                Total verified feedback entries recorded: <strong>{stats.totalFeedback}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. USERS MANAGEMENT */}
      {currentTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-800">User Account Management</h3>
              <p className="text-xs text-slate-500">Manage OHDOS, DMW Personnel, and Administrator accounts</p>
            </div>
            <button
              onClick={() => setShowAddUserModal(true)}
              className="bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add User Account
            </button>
          </div>

          {/* Alert banner for active OHDOS accounts missing municipality assignment */}
          {users.some(u => u.role === 'OHDOS' && u.status === 'Active' && !u.assignedMunicipality && (!u.assignedMunicipalities || u.assignedMunicipalities.length === 0) && !u.ohdoLocationId) && (
            <div className="p-3 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Administrator Review Required:</strong> One or more OHDOS accounts have no municipality assignment. Edit the account to select an authorized Region XII Municipality/City so the account can perform municipality-scoped operations.
              </span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Username / Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Division / Coverage</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-slate-900">{u.fullName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{u.username}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        u.role === 'Administrator'
                          ? 'bg-purple-100 text-purple-800'
                          : u.role === 'OHDOS'
                          ? 'bg-amber-100 text-amber-900'
                          : u.role === 'PACD'
                          ? 'bg-teal-100 text-teal-800 border border-teal-200'
                          : 'bg-blue-100 text-blue-900'
                      }`}>
                        {u.role === 'PACD' ? 'PACD Desk' : u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {u.role === 'OHDOS' ? (
                        u.assignedMunicipality || u.ohdoName ? (
                          <span className="font-semibold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-amber-700 shrink-0" />
                            {u.assignedMunicipality || u.ohdoName}
                          </span>
                        ) : (
                          <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded text-[10px] font-bold border border-rose-200">
                            No Coverage Configured
                          </span>
                        )
                      ) : (
                        u.division || (u.role === 'Administrator' ? 'All Jurisdictions' : 'Region XII')
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleStartEditUser(u)}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer transition-colors"
                          title="Edit user details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleStartDeleteUser(u)}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-700 hover:text-red-900 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer transition-colors"
                          title="Delete or deactivate user"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. REFERRALS (All System Referrals) */}
      {currentTab === 'referrals' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h3 className="font-bold text-sm text-slate-800">All System Referrals ({referrals.length})</h3>
            <p className="text-xs text-slate-500">Master database of all inquiries referred by OHDOS</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Ref No.</th>
                  <th className="py-3 px-4">Tracking Code</th>
                  <th className="py-3 px-4">OFW</th>
                  <th className="py-3 px-4">Concern Category</th>
                  <th className="py-3 px-4">Division</th>
                  <th className="py-3 px-4">OHDOS Officer</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {referrals.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900">{r.referenceNumber}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-emerald-800">{r.specialTrackingCode || '—'}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{r.ofwName}</td>
                    <td className="py-3 px-4 text-slate-700">{r.concernCategory}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{r.assignedDivision}</td>
                    <td className="py-3 px-4 text-slate-600">{r.ohdosName}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-slate-100 font-bold rounded text-[11px] text-slate-800">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{new Date(r.dateSubmitted).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3.5 INTER-AGENCY ENDORSEMENT TRACKING */}
      {currentTab === 'endorsements' && (
        <AgencyEndorsementsListView currentUser={currentUser} />
      )}

      {/* 4. INTERNAL FEEDBACK LIST (Section 14 & 16: Admin View Only) */}
      {currentTab === 'feedback' && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h3 className="font-bold text-sm text-slate-800">Internal Client Feedback Records</h3>
            <p className="text-xs text-slate-500">
              Confidential internal list of submitted feedback from verified OFWs for resolved referrals (Section 14 & 16)
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {feedbackList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No feedback records recorded yet.
              </div>
            ) : (
              feedbackList.map((fb) => (
                <div key={fb.id} className="p-4 space-y-2 hover:bg-slate-50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-900 text-sm">{fb.referenceNumber}</span>
                      <span className="text-slate-400">•</span>
                      <span className="font-semibold text-slate-800 text-xs">OFW: {fb.ofwName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-900 font-bold text-[11px] rounded">
                        ★ {fb.satisfactionRating} / 5 ({fb.overallRating})
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        {new Date(fb.dateSubmitted).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {fb.whatTheyAppreciated && (
                    <div className="text-xs text-slate-700">
                      <strong className="text-emerald-800">Appreciated:</strong> {fb.whatTheyAppreciated}
                    </div>
                  )}

                  {fb.whatCanBeImproved && (
                    <div className="text-xs text-slate-700">
                      <strong className="text-amber-800">For Improvement:</strong> {fb.whatCanBeImproved}
                    </div>
                  )}

                  {fb.comments && (
                    <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-200">
                      <strong>Comments:</strong> "{fb.comments}"
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. REPORTS */}
      {currentTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
            <h3 className="font-bold text-base text-slate-900 mb-1">Administrative Performance Report</h3>
            <p className="text-xs text-slate-600 mb-6">
              Executive summary metrics for DMW Region XII Inquiry Management System
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 bg-slate-50 rounded border border-slate-200">
                <div className="text-xs text-slate-500 font-medium">Resolution Rate</div>
                <div className="text-2xl font-bold text-emerald-800 mt-1">
                  {stats.totalReferrals > 0
                    ? `${Math.round((stats.resolvedReferrals / stats.totalReferrals) * 100)}%`
                    : '0%'}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {stats.resolvedReferrals} of {stats.totalReferrals} concerns resolved
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded border border-slate-200">
                <div className="text-xs text-slate-500 font-medium">Average Client Satisfaction</div>
                <div className="text-2xl font-bold text-amber-600 mt-1">
                  {stats.averageSatisfactionRating} / 5.0
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Based on {stats.totalFeedback} authenticated survey entries
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded border border-slate-200">
                <div className="text-xs text-slate-500 font-medium">Active Regional Desks</div>
                <div className="text-2xl font-bold text-blue-900 mt-1">
                  5 Satellite Desks
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Koronadal, GenSan, Cotabato, Tacurong, Kidapawan
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. OHDOS MANAGEMENT (Dedicated Top-Level Admin Tab) */}
      {currentTab === 'ohdos' && (
        <OhdosManagement currentUser={currentUser} />
      )}

      {/* 6. OFW DUPLICATE CLEANUP & AUDIT CONSOLE */}
      {currentTab === 'duplicates' && (
        <OfwDuplicateCleanupView currentUser={currentUser} />
      )}

      {/* 6. SETTINGS (Separated sections for Divisions, Approved DMW Programs, and Regional Office) */}
      {currentTab === 'settings' && (
        <div className="space-y-6">
          {/* Settings Section Header & Tabs Navigation */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-blue-900" />
                  Settings
                </h3>
                <p className="text-xs text-slate-500">
                  Select a settings module below to manage system divisions, approved public program records, or regional office information.
                </p>
              </div>
            </div>

            {/* Clear separate tabs */}
            <div className="flex gap-2 pt-3 overflow-x-auto">
              <button
                onClick={() => setSettingsTab('divisions')}
                className={`px-4 py-2 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  settingsTab === 'divisions'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Building2 className="w-4 h-4" />
                1. Divisions
              </button>

              <button
                onClick={() => setSettingsTab('programs')}
                className={`px-4 py-2 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  settingsTab === 'programs'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <FileText className="w-4 h-4" />
                2. Approved DMW Program Information
              </button>

              <button
                onClick={() => setSettingsTab('agencies')}
                className={`px-4 py-2 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  settingsTab === 'agencies'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Building2 className="w-4 h-4" />
                3. Agencies
              </button>

              <button
                onClick={() => setSettingsTab('office')}
                className={`px-4 py-2 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  settingsTab === 'office'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <MapPin className="w-4 h-4" />
                4. Regional Office
              </button>

              <button
                onClick={() => setSettingsTab('signatories')}
                className={`px-4 py-2 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  settingsTab === 'signatories'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <PenTool className="w-4 h-4" />
                5. Authorized Signatories
              </button>

              <button
                onClick={() => setSettingsTab('faqs')}
                className={`px-4 py-2 text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  settingsTab === 'faqs'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                6. Frequently Asked Questions (FAQs)
              </button>
            </div>
          </div>

          {/* SECTION 1: DIVISIONS (Admin → Settings → Divisions) */}
          {settingsTab === 'divisions' && (
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-blue-900 uppercase tracking-wide">Admin → Settings → Divisions</div>
                  <h3 className="font-bold text-sm text-slate-800">DMW Divisions</h3>
                  <p className="text-xs text-slate-500">Manage DMW divisions used across referrals, personnel assignment, routing, and reports.</p>
                </div>
                <button
                  onClick={() => {
                    setNewDivName('');
                    setNewDivCode('');
                    setNewDivDesc('');
                    setNewDivFocal('');
                    setNewDivEmail('');
                    setNewDivStatus('Active');
                    setShowAddDivModal(true);
                  }}
                  className="bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded cursor-pointer flex items-center gap-1 self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" /> Add Division
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="p-3">Division</th>
                      <th className="p-3">Code</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {divisions.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                          {d.name}
                          {d.focalPerson && (
                            <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                              Focal: <strong>{d.focalPerson}</strong>
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                          {d.code || '—'}
                        </td>
                        <td className="p-3 text-slate-600 max-w-md">
                          <p className="line-clamp-2">{d.description}</p>
                          {d.email && <span className="text-[11px] text-slate-400 font-mono block mt-0.5">{d.email}</span>}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            d.status === 'Inactive'
                              ? 'bg-slate-100 text-slate-600 border-slate-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {d.status || 'Active'}
                          </span>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleToggleDivisionStatus(d)}
                              className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                                d.status === 'Inactive'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                  : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                              }`}
                              title={d.status === 'Inactive' ? 'Activate this division' : 'Deactivate this division'}
                            >
                              {d.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                            </button>
                            <button
                              onClick={() => handleStartEditDivision(d)}
                              className="flex items-center gap-1 px-3 py-1 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 2: APPROVED DMW PROGRAM INFORMATION (Admin → Settings → Approved DMW Program Information) */}
          {settingsTab === 'programs' && (
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-blue-900 uppercase tracking-wide">Admin → Settings → Approved DMW Program Information</div>
                  <h3 className="font-bold text-sm text-slate-800">Approved DMW Program Information</h3>
                  <p className="text-xs text-slate-500">Official DMW program information displayed on the public website and used by Ask MAYA for basic inquiries.</p>
                </div>
                <button
                  onClick={() => {
                    setNewProgName('');
                    setNewProgAcronym('');
                    setNewProgShortDesc('');
                    setNewProgFullDesc('');
                    setNewProgTargetBeneficiaries('');
                    setNewProgBasicRequirements('');
                    setNewProgServicesProvided('');
                    setNewProgHowToApply('');
                    setNewProgContactInfo('');
                    setNewProgDivision(divisions[0]?.name || 'Protection');
                    setNewProgStatus('Active');
                    setShowAddProgModal(true);
                  }}
                  className="bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded cursor-pointer flex items-center gap-1 self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" /> Add Program
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="p-3">Program</th>
                      <th className="p-3">Acronym</th>
                      <th className="p-3">Program Focals</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Last Updated</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {programs.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-slate-900 text-xs sm:text-sm">{p.name}</div>
                          <div className="text-slate-500 text-[11px] mt-0.5 line-clamp-1 max-w-md">
                            {p.shortDescription || p.description}
                          </div>
                        </td>
                        <td className="p-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                          {p.acronym || '—'}
                        </td>
                        <td className="p-3">
                          {(() => {
                            // Gather all assigned focals
                            const assignedFocals = (p.programFocals && p.programFocals.length > 0)
                              ? p.programFocals
                              : (p.programFocalIds && p.programFocalIds.length > 0)
                                ? p.programFocalIds.map(fid => {
                                    const u = users.find(usr => usr.id === fid);
                                    return {
                                      userId: fid,
                                      fullName: u?.fullName || fid,
                                      division: u?.division || p.contactDivision,
                                      status: u?.status || 'Active'
                                    };
                                  })
                                : p.programFocalId
                                  ? [{
                                      userId: p.programFocalId,
                                      fullName: p.programFocalName || (users.find(u => u.id === p.programFocalId)?.fullName || p.programFocalId),
                                      division: users.find(u => u.id === p.programFocalId)?.division || p.contactDivision,
                                      status: users.find(u => u.id === p.programFocalId)?.status || 'Active'
                                    }]
                                  : [];

                            if (assignedFocals.length > 0) {
                              return (
                                <div className="flex flex-wrap gap-1.5 max-w-xs">
                                  {assignedFocals.map((f, fIdx) => {
                                    const isInactive = f.status === 'Inactive';
                                    return (
                                      <div
                                        key={f.userId || fIdx}
                                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${
                                          isInactive
                                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                                            : 'bg-slate-100 text-slate-800 border-slate-200'
                                        }`}
                                      >
                                        <span className="font-semibold">{f.fullName}</span>
                                        {f.division && (
                                          <span className="text-[10px] text-slate-500 ml-1">({f.division})</span>
                                        )}
                                        {isInactive && (
                                          <span className="text-[10px] text-rose-600 font-bold ml-1">(Inactive)</span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            }
                            return (
                              <span className="inline-flex items-center text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300 font-medium">
                                No assigned focal
                              </span>
                            );
                          })()}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            p.status === 'Inactive'
                              ? 'bg-slate-100 text-slate-600 border-slate-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {p.status || 'Active'}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 whitespace-nowrap">
                          {formatLastUpdated(p.lastUpdated)}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleToggleProgramStatus(p)}
                              className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                                p.status === 'Inactive'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                  : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                              }`}
                              title={p.status === 'Inactive' ? 'Activate this program' : 'Deactivate this program'}
                            >
                              {p.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                            </button>
                            <button
                              onClick={() => handleStartEditProgram(p)}
                              className="flex items-center gap-1 px-3 py-1 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 3: AGENCIES (Admin → Settings → Agencies) */}
          {settingsTab === 'agencies' && (
            <AgencyManagement currentUser={currentUser} />
          )}

          {/* SECTION 4: REGIONAL OFFICE INFORMATION (Admin → Settings → Regional Office) */}
          {settingsTab === 'office' && (
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-blue-900 uppercase tracking-wide">Admin → Settings → Regional Office</div>
                  <h3 className="font-bold text-sm text-slate-800">DMW Region XII Regional Office Information</h3>
                  <p className="text-xs text-slate-500">Official contact details and map displayed on the public footer and homepage</p>
                </div>
                {!isEditingOffice && (
                  <button
                    onClick={() => {
                      setOfficeName(regionalOffice?.officeName || '');
                      setOfficeAddress(regionalOffice?.address || '');
                      setOfficeContact(regionalOffice?.contactNumber || '');
                      setOfficeEmail(regionalOffice?.emailAddress || '');
                      setOfficeMapsUrl(regionalOffice?.googleMapsUrl || '');
                      setIsEditingOffice(true);
                    }}
                    className="bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded cursor-pointer flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Information
                  </button>
                )}
              </div>

              {officeSaveMsg && (
                <div className="mx-4 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{officeSaveMsg}</span>
                </div>
              )}

              <div className="p-4 text-xs">
                {isEditingOffice ? (
                  <form onSubmit={handleSaveOffice} className="space-y-4">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Regional Office Name
                      </label>
                      <input
                        type="text"
                        required
                        value={officeName}
                        onChange={(e) => setOfficeName(e.target.value)}
                        placeholder="e.g. Department of Migrant Workers (DMW) — Regional Office XII"
                        className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-blue-800"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Regional Office Address
                      </label>
                      <input
                        type="text"
                        required
                        value={officeAddress}
                        onChange={(e) => setOfficeAddress(e.target.value)}
                        className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-blue-800"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Telephone / Contact Number
                        </label>
                        <input
                          type="text"
                          required
                          value={officeContact}
                          onChange={(e) => setOfficeContact(e.target.value)}
                          className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-blue-800"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={officeEmail}
                          onChange={(e) => setOfficeEmail(e.target.value)}
                          className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-blue-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Google Maps URL / Directions Link
                      </label>
                      <input
                        type="url"
                        value={officeMapsUrl}
                        onChange={(e) => setOfficeMapsUrl(e.target.value)}
                        placeholder="https://maps.google.com/?q=..."
                        className="w-full border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-blue-800"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        Leave blank to automatically construct directions link using the address.
                      </p>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingOffice(false)}
                        className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded hover:bg-slate-100 font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingOffice}
                        className="px-4 py-1.5 bg-blue-800 text-white rounded hover:bg-blue-700 font-semibold disabled:opacity-50"
                      >
                        {isSavingOffice ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <span className="font-semibold text-slate-600 block mb-0.5">Office Name:</span>
                      <p className="text-slate-800 font-medium">{regionalOffice?.officeName || 'Contact information not yet available.'}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600 block mb-0.5">Office Address:</span>
                      <p className="text-slate-800 font-medium">{regionalOffice?.address || 'Contact information not yet available.'}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600 block mb-0.5">Contact Number:</span>
                      <p className="text-slate-800 font-medium">{regionalOffice?.contactNumber || 'Contact information not yet available.'}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600 block mb-0.5">Email Address:</span>
                      <p className="text-slate-800 font-medium">{regionalOffice?.emailAddress || 'Contact information not yet available.'}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600 block mb-0.5">Google Maps Link:</span>
                      <p className="text-slate-800 font-medium truncate">{regionalOffice?.googleMapsUrl || 'Default directions to address'}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 5: AUTHORIZED SIGNATORIES (Admin → Settings → Authorized Signatories) */}
          {settingsTab === 'signatories' && (
            <SignatoriesManagement currentUser={currentUser} />
          )}

          {/* SECTION 6: FAQS & KNOWLEDGE BASE (Admin → Settings → Frequently Asked Questions) */}
          {settingsTab === 'faqs' && (
            <FaqManagement />
          )}
        </div>
      )}

      {/* Modal: Add User Account */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <h4 className="font-bold text-slate-900 text-base mb-3">Create Staff User Account</h4>
            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newUserFullName}
                  onChange={e => setNewUserFullName(e.target.value)}
                  placeholder="e.g. Reynaldo D. Cruz"
                  className="w-full border p-2 rounded"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={newUserUsername}
                  onChange={e => setNewUserUsername(e.target.value)}
                  placeholder="e.g. rcruz01"
                  className="w-full border p-2 rounded"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={e => setNewUserEmail(e.target.value)}
                  placeholder="e.g. rcruz@dmw.gov.ph"
                  className="w-full border p-2 rounded"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={newUserPassword}
                  onChange={e => setNewUserPassword(e.target.value)}
                  placeholder="Temporary password"
                  className="w-full border p-2 rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Role</label>
                  <select
                    value={newUserRole}
                    onChange={e => setNewUserRole(e.target.value as any)}
                    className="w-full border p-2 rounded bg-white"
                  >
                    <option value="OHDOS">OHDOS</option>
                    <option value="PACD">PACD (Public Assistance & Complaints Desk)</option>
                    <option value="DMW Personnel">DMW Personnel</option>
                    <option value="Administrator">Administrator</option>
                  </select>
                </div>
                {newUserRole === 'DMW Personnel' && (
                  <div>
                    <label className="block font-semibold mb-1">Division</label>
                    <select
                      value={newUserDivision}
                      onChange={e => setNewUserDivision(e.target.value)}
                      className="w-full border p-2 rounded bg-white"
                    >
                      {divisions.map(d => (
                        <option key={d.id} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {newUserRole === 'OHDOS' && (
                <div className="bg-amber-50/70 border border-amber-200 rounded p-3 space-y-2">
                  <div className="font-bold text-amber-950 flex items-center gap-1.5 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-amber-700" />
                    <span>Authorized Municipal Coverage (OHDOS Jurisdiction)</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Associated OHDOS Help Desk
                    </label>
                    <select
                      value={newUserOhdoLocationId}
                      onChange={e => {
                        const locId = e.target.value;
                        setNewUserOhdoLocationId(locId);
                        const matchedLoc = ohdosLocationsList.find(l => l.id === locId);
                        if (matchedLoc) {
                          if (matchedLoc.municipalityCity) setNewUserMunicipality(matchedLoc.municipalityCity);
                          if (matchedLoc.province) setNewUserProvince(matchedLoc.province);
                        }
                      }}
                      className="w-full border border-slate-300 p-1.5 rounded bg-white text-xs"
                    >
                      <option value="">-- Select Help Desk Location --</option>
                      {ohdosLocationsList.map(loc => (
                        <option key={loc.id} value={loc.id}>
                          {loc.locationName} ({loc.municipalityCity})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Assigned Province
                      </label>
                      <select
                        value={newUserProvince}
                        onChange={e => setNewUserProvince(e.target.value)}
                        className="w-full border border-slate-300 p-1.5 rounded bg-white text-xs"
                      >
                        <option value="">-- Select Province --</option>
                        {provincesList.map(p => (
                          <option key={p.id} value={p.provinceName}>{p.provinceName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Authorized Municipality / City *
                      </label>
                      <select
                        value={newUserMunicipality}
                        onChange={e => {
                          const munName = e.target.value;
                          setNewUserMunicipality(munName);
                          const matchedMun = municipalitiesList.find(m => m.municipalityName.toLowerCase() === munName.toLowerCase());
                          if (matchedMun && matchedMun.provinceName && !newUserProvince) {
                            setNewUserProvince(matchedMun.provinceName);
                          }
                        }}
                        className="w-full border border-slate-300 p-1.5 rounded bg-white text-xs"
                      >
                        <option value="">-- Select Municipality / City --</option>
                        {municipalitiesList
                          .filter(m => !newUserProvince || m.provinceName === newUserProvince)
                          .map(m => (
                            <option key={m.id} value={m.municipalityName}>
                              {m.municipalityName} ({m.provinceName})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-[10px] text-amber-900 leading-tight">
                    * The OHDOS user will be authorized to view and search registered OFWs strictly within this municipality/city.
                  </p>
                </div>
              )}
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-3 py-1.5 border rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-800 text-white px-4 py-1.5 rounded font-semibold cursor-pointer"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Division */}
      {showAddDivModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Add DMW Division</h4>
                <p className="text-xs text-slate-500">Create a new official operating division (Admin → Settings → Divisions)</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDivModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDivision} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Division Name *</label>
                  <input
                    type="text"
                    required
                    value={newDivName}
                    onChange={e => setNewDivName(e.target.value)}
                    placeholder="e.g. Welfare and Reintegration Services"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    value={newDivCode}
                    onChange={e => setNewDivCode(e.target.value)}
                    placeholder="e.g. WRS"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none font-mono uppercase"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={2}
                  required
                  value={newDivDesc}
                  onChange={e => setNewDivDesc(e.target.value)}
                  placeholder="Functions, services, and responsibilities covered..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Focal Person</label>
                  <input
                    type="text"
                    value={newDivFocal}
                    onChange={e => setNewDivFocal(e.target.value)}
                    placeholder="e.g. Elena Tan"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={newDivStatus}
                    onChange={e => setNewDivStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
                <input
                  type="email"
                  value={newDivEmail}
                  onChange={e => setNewDivEmail(e.target.value)}
                  placeholder="e.g. welfare.r12@dmw.gov.ph"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddDivModal(false)}
                  disabled={isSavingDiv}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingDiv}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {isSavingDiv ? 'Saving...' : 'Save Division'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Division */}
      {editingDivision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Edit DMW Division</h4>
                <p className="text-xs text-slate-500">Update division: {editingDivision.name}</p>
              </div>
              <button
                type="button"
                onClick={handleCancelEditDivision}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateDivision} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Division Name *</label>
                  <input
                    type="text"
                    required
                    value={editDivName}
                    onChange={e => setEditDivName(e.target.value)}
                    placeholder="e.g. Protection"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    value={editDivCode}
                    onChange={e => setEditDivCode(e.target.value)}
                    placeholder="e.g. PROT"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none font-mono uppercase"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={editDivDesc}
                  onChange={e => setEditDivDesc(e.target.value)}
                  placeholder="Division responsibilities..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Focal Person</label>
                  <input
                    type="text"
                    value={editDivFocal}
                    onChange={e => setEditDivFocal(e.target.value)}
                    placeholder="e.g. Maria Santos"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editDivStatus}
                    onChange={e => setEditDivStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
                <input
                  type="email"
                  value={editDivEmail}
                  onChange={e => setEditDivEmail(e.target.value)}
                  placeholder="e.g. protection.r12@dmw.gov.ph"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCancelEditDivision}
                  disabled={isSavingDiv}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingDiv}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {isSavingDiv ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Program (Prompt Section 4 Fields) */}
      {showAddProgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg p-6 max-w-xl w-full border border-slate-200 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Add Approved DMW Program</h4>
                <p className="text-xs text-slate-500">Admin → Settings → Approved DMW Program Information</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddProgModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProgram} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Program Name *</label>
                  <input
                    type="text"
                    required
                    value={newProgName}
                    onChange={e => setNewProgName(e.target.value)}
                    placeholder="e.g. Balik Pinay, Balik Hanapbuhay"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Acronym</label>
                  <input
                    type="text"
                    value={newProgAcronym}
                    onChange={e => setNewProgAcronym(e.target.value)}
                    placeholder="e.g. BPBH (or leave blank for —)"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Managing Division</label>
                  <select
                    value={newProgDivision}
                    onChange={e => setNewProgDivision(e.target.value)}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    {divisions.map(d => (
                      <option key={d.id} value={d.name}>{d.name} Division</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={newProgStatus}
                    onChange={e => setNewProgStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    <option value="Active">Active (Public & Chatbot Accessible)</option>
                    <option value="Inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Program Focals (Authorized DMW Personnel)
                </label>
                <div className="space-y-2 border border-slate-300 rounded-lg p-3 bg-slate-50">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newFocalSearch}
                      onChange={e => setNewFocalSearch(e.target.value)}
                      placeholder="Search personnel by name or division..."
                      className="flex-1 border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                    />
                    <select
                      onChange={e => {
                        const val = e.target.value;
                        if (val && !newProgFocalIds.includes(val)) {
                          setNewProgFocalIds([...newProgFocalIds, val]);
                        }
                        e.target.value = '';
                      }}
                      defaultValue=""
                      className="border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:ring-1 focus:ring-blue-800 outline-none cursor-pointer"
                    >
                      <option value="" disabled>+ Add Focal Personnel</option>
                      {users
                        .filter(u => u.status === 'Active' && (u.role === 'DMW Personnel' || u.role === 'Administrator'))
                        .filter(u => !newFocalSearch || u.fullName.toLowerCase().includes(newFocalSearch.toLowerCase()) || (u.division && u.division.toLowerCase().includes(newFocalSearch.toLowerCase())))
                        .map(u => {
                          const isAlreadySelected = newProgFocalIds.includes(u.id);
                          return (
                            <option key={u.id} value={u.id} disabled={isAlreadySelected}>
                              {u.fullName} {u.division ? `(${u.division} Division)` : `(${u.role})`} {isAlreadySelected ? '✓ (Selected)' : ''}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  {/* Selected Focals Badges */}
                  <div>
                    <div className="text-[11px] font-semibold text-slate-600 mb-1">
                      Assigned Program Focals ({newProgFocalIds.length}):
                    </div>
                    {newProgFocalIds.length === 0 ? (
                      <div className="text-[11px] text-amber-800 italic bg-amber-50 p-2 rounded border border-amber-200">
                        No Program Focal selected yet. You can assign one or multiple personnel as focals for this program.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {newProgFocalIds.map(fid => {
                          const u = users.find(user => user.id === fid);
                          return (
                            <span
                              key={fid}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-900 rounded-md text-xs font-medium shadow-2xs"
                            >
                              <span className="font-semibold">{u?.fullName || fid}</span>
                              <span className="text-[10px] text-blue-700">({u?.division || u?.role || 'DMW Personnel'})</span>
                              <button
                                type="button"
                                onClick={() => setNewProgFocalIds(newProgFocalIds.filter(id => id !== fid))}
                                className="text-blue-500 hover:text-rose-600 ml-1 font-bold text-sm leading-none cursor-pointer"
                                title="Remove this focal"
                              >
                                &times;
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Configure one or more authorized DMW personnel who will handle and receive referrals for this approved program.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={newProgShortDesc}
                  onChange={e => setNewProgShortDesc(e.target.value)}
                  placeholder="Concise 1-2 sentence overview for tables, cards, and quick summary..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={newProgFullDesc}
                  onChange={e => setNewProgFullDesc(e.target.value)}
                  placeholder="Comprehensive description of the program background and purpose..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Who May Avail / Target Beneficiaries</label>
                <textarea
                  rows={2}
                  value={newProgTargetBeneficiaries}
                  onChange={e => setNewProgTargetBeneficiaries(e.target.value)}
                  placeholder="Eligibility criteria and target groups (e.g. Returning women OFWs displaced or distressed...)"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Basic Requirements</label>
                <textarea
                  rows={3}
                  value={newProgBasicRequirements}
                  onChange={e => setNewProgBasicRequirements(e.target.value)}
                  placeholder="Required documents or qualifications (bulleted or one per line)..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Services / Assistance Provided</label>
                <textarea
                  rows={3}
                  value={newProgServicesProvided}
                  onChange={e => setNewProgServicesProvided(e.target.value)}
                  placeholder="Grants, starter kits, training, legal representation, or benefits provided..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">How to Apply / Avail</label>
                <textarea
                  rows={2}
                  value={newProgHowToApply}
                  onChange={e => setNewProgHowToApply(e.target.value)}
                  placeholder="Steps and application process for OFWs and families..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contact / Referral Information</label>
                <input
                  type="text"
                  value={newProgContactInfo}
                  onChange={e => setNewProgContactInfo(e.target.value)}
                  placeholder="e.g. Welfare and Reintegration Division (welfare.r12@dmw.gov.ph | 0917-555-DMW12)"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddProgModal(false)}
                  disabled={isSavingProg}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProg}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {isSavingProg ? 'Saving...' : 'Save Program'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Program (Prompt Section 4 Fields) */}
      {editingProgram && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg p-6 max-w-xl w-full border border-slate-200 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Edit Approved DMW Program</h4>
                <p className="text-xs text-slate-500">Update approved program: {editingProgram.name}</p>
              </div>
              <button
                type="button"
                onClick={handleCancelEditProgram}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateProgram} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Program Name *</label>
                  <input
                    type="text"
                    required
                    value={editProgName}
                    onChange={e => setEditProgName(e.target.value)}
                    placeholder="e.g. Balik Pinay, Balik Hanapbuhay"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Acronym</label>
                  <input
                    type="text"
                    value={editProgAcronym}
                    onChange={e => setEditProgAcronym(e.target.value)}
                    placeholder="e.g. BPBH"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Managing Division</label>
                  <select
                    value={editProgDivision}
                    onChange={e => setEditProgDivision(e.target.value)}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    {divisions.map(d => (
                      <option key={d.id} value={d.name}>{d.name} Division</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editProgStatus}
                    onChange={e => setEditProgStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    <option value="Active">Active (Public & Chatbot Accessible)</option>
                    <option value="Inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Program Focals (Authorized DMW Personnel)
                </label>
                <div className="space-y-2 border border-slate-300 rounded-lg p-3 bg-slate-50">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editFocalSearch}
                      onChange={e => setEditFocalSearch(e.target.value)}
                      placeholder="Search personnel by name or division..."
                      className="flex-1 border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                    />
                    <select
                      onChange={e => {
                        const val = e.target.value;
                        if (val && !editProgFocalIds.includes(val)) {
                          setEditProgFocalIds([...editProgFocalIds, val]);
                        }
                        e.target.value = '';
                      }}
                      defaultValue=""
                      className="border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:ring-1 focus:ring-blue-800 outline-none cursor-pointer"
                    >
                      <option value="" disabled>+ Add Focal Personnel</option>
                      {users
                        .filter(u => u.status === 'Active' && (u.role === 'DMW Personnel' || u.role === 'Administrator'))
                        .filter(u => !editFocalSearch || u.fullName.toLowerCase().includes(editFocalSearch.toLowerCase()) || (u.division && u.division.toLowerCase().includes(editFocalSearch.toLowerCase())))
                        .map(u => {
                          const isAlreadySelected = editProgFocalIds.includes(u.id);
                          return (
                            <option key={u.id} value={u.id} disabled={isAlreadySelected}>
                              {u.fullName} {u.division ? `(${u.division} Division)` : `(${u.role})`} {isAlreadySelected ? '✓ (Selected)' : ''}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  {/* Selected Focals Badges */}
                  <div>
                    <div className="text-[11px] font-semibold text-slate-600 mb-1">
                      Assigned Program Focals ({editProgFocalIds.length}):
                    </div>
                    {editProgFocalIds.length === 0 ? (
                      <div className="text-[11px] text-amber-800 italic bg-amber-50 p-2 rounded border border-amber-200">
                        No Program Focal selected yet. You can assign one or multiple personnel as focals for this program.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {editProgFocalIds.map(fid => {
                          const u = users.find(user => user.id === fid);
                          const isInactive = u && u.status === 'Inactive';
                          return (
                            <span
                              key={fid}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border shadow-2xs ${
                                isInactive
                                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                                  : 'bg-blue-50 border-blue-200 text-blue-900'
                              }`}
                            >
                              <span className="font-semibold">{u?.fullName || fid}</span>
                              <span className={`text-[10px] ${isInactive ? 'text-rose-700' : 'text-blue-700'}`}>
                                ({u?.division || u?.role || 'DMW Personnel'}){isInactive ? ' [Inactive]' : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditProgFocalIds(editProgFocalIds.filter(id => id !== fid))}
                                className="text-slate-400 hover:text-rose-600 ml-1 font-bold text-sm leading-none cursor-pointer"
                                title="Remove this focal"
                              >
                                &times;
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Configure one or more authorized DMW personnel who will handle and receive referrals for this approved program.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={editProgShortDesc}
                  onChange={e => setEditProgShortDesc(e.target.value)}
                  placeholder="Concise overview..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={editProgFullDesc}
                  onChange={e => setEditProgFullDesc(e.target.value)}
                  placeholder="Detailed description..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Who May Avail / Target Beneficiaries</label>
                <textarea
                  rows={2}
                  value={editProgTargetBeneficiaries}
                  onChange={e => setEditProgTargetBeneficiaries(e.target.value)}
                  placeholder="Eligibility criteria..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Basic Requirements</label>
                <textarea
                  rows={3}
                  value={editProgBasicRequirements}
                  onChange={e => setEditProgBasicRequirements(e.target.value)}
                  placeholder="Required documents or qualifications..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Services / Assistance Provided</label>
                <textarea
                  rows={3}
                  value={editProgServicesProvided}
                  onChange={e => setEditProgServicesProvided(e.target.value)}
                  placeholder="Grants, kits, training, services..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">How to Apply / Avail</label>
                <textarea
                  rows={2}
                  value={editProgHowToApply}
                  onChange={e => setEditProgHowToApply(e.target.value)}
                  placeholder="Application procedures..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contact / Referral Information</label>
                <input
                  type="text"
                  value={editProgContactInfo}
                  onChange={e => setEditProgContactInfo(e.target.value)}
                  placeholder="e.g. Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCancelEditProgram}
                  disabled={isSavingProg}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProg}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {isSavingProg ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Edit User Account */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Edit User Account</h4>
                <p className="text-xs text-slate-500">Update existing account: {editingUser.fullName}</p>
              </div>
              <button
                type="button"
                onClick={handleCancelEditUser}
                disabled={isSavingUser}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Check if last active Administrator */}
            {editingUser.role === 'Administrator' &&
              editingUser.status === 'Active' &&
              users.filter(u => u.role === 'Administrator' && u.status === 'Active').length <= 1 && (
              <div className="mb-3 p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Last Active Administrator:</strong> This is the only active Administrator account. At least one active Administrator must remain (Role must stay Administrator and Status must stay Active).
                </div>
              </div>
            )}

            <form onSubmit={handleUpdateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editUserFullName}
                  onChange={e => setEditUserFullName(e.target.value)}
                  placeholder="e.g. Juan Dela Cruz"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Username *</label>
                <input
                  type="text"
                  required
                  value={editUserUsername}
                  onChange={e => setEditUserUsername(e.target.value)}
                  placeholder="e.g. jdelacruz"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={editUserEmail}
                  onChange={e => setEditUserEmail(e.target.value)}
                  placeholder="e.g. jdelacruz@dmw.gov.ph"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  New Password <span className="text-slate-400 font-normal">(leave blank to keep current password)</span>
                </label>
                <input
                  type="password"
                  value={editUserPassword}
                  onChange={e => setEditUserPassword(e.target.value)}
                  placeholder="•••••••• (unchanged if blank)"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">Existing password is not displayed for security.</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role *</label>
                  <select
                    value={editUserRole}
                    onChange={e => setEditUserRole(e.target.value as any)}
                    disabled={
                      editingUser.role === 'Administrator' &&
                      editingUser.status === 'Active' &&
                      users.filter(u => u.role === 'Administrator' && u.status === 'Active').length <= 1
                    }
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    <option value="OHDOS">OHDOS</option>
                    <option value="PACD">PACD (Public Assistance & Complaints Desk)</option>
                    <option value="DMW Personnel">DMW Personnel</option>
                    <option value="Administrator">Administrator</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                  <select
                    value={editUserStatus}
                    onChange={e => setEditUserStatus(e.target.value as 'Active' | 'Inactive')}
                    disabled={
                      editingUser.role === 'Administrator' &&
                      editingUser.status === 'Active' &&
                      users.filter(u => u.role === 'Administrator' && u.status === 'Active').length <= 1
                    }
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {editUserRole === 'DMW Personnel' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Division</label>
                  <select
                    value={editUserDivision}
                    onChange={e => setEditUserDivision(e.target.value)}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    {divisions.map(d => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {editUserRole === 'OHDOS' && (
                <div className="bg-amber-50/70 border border-amber-200 rounded p-3 space-y-2">
                  <div className="font-bold text-amber-950 flex items-center gap-1.5 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-amber-700" />
                    <span>Authorized Municipal Coverage (OHDOS Jurisdiction)</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Associated OHDOS Help Desk
                    </label>
                    <select
                      value={editUserOhdoLocationId}
                      onChange={e => {
                        const locId = e.target.value;
                        setEditUserOhdoLocationId(locId);
                        const matchedLoc = ohdosLocationsList.find(l => l.id === locId);
                        if (matchedLoc) {
                          if (matchedLoc.municipalityCity) setEditUserMunicipality(matchedLoc.municipalityCity);
                          if (matchedLoc.province) setEditUserProvince(matchedLoc.province);
                        }
                      }}
                      className="w-full border border-slate-300 p-1.5 rounded bg-white text-xs"
                    >
                      <option value="">-- Select Help Desk Location --</option>
                      {ohdosLocationsList.map(loc => (
                        <option key={loc.id} value={loc.id}>
                          {loc.locationName} ({loc.municipalityCity})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Assigned Province
                      </label>
                      <select
                        value={editUserProvince}
                        onChange={e => setEditUserProvince(e.target.value)}
                        className="w-full border border-slate-300 p-1.5 rounded bg-white text-xs"
                      >
                        <option value="">-- Select Province --</option>
                        {provincesList.map(p => (
                          <option key={p.id} value={p.provinceName}>{p.provinceName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Authorized Municipality / City *
                      </label>
                      <select
                        value={editUserMunicipality}
                        onChange={e => {
                          const munName = e.target.value;
                          setEditUserMunicipality(munName);
                          const matchedMun = municipalitiesList.find(m => m.municipalityName.toLowerCase() === munName.toLowerCase());
                          if (matchedMun && matchedMun.provinceName && !editUserProvince) {
                            setEditUserProvince(matchedMun.provinceName);
                          }
                        }}
                        className="w-full border border-slate-300 p-1.5 rounded bg-white text-xs"
                      >
                        <option value="">-- Select Municipality / City --</option>
                        {municipalitiesList
                          .filter(m => !editUserProvince || m.provinceName === editUserProvince)
                          .map(m => (
                            <option key={m.id} value={m.municipalityName}>
                              {m.municipalityName} ({m.provinceName})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-[10px] text-amber-900 leading-tight">
                    * The OHDOS user will be authorized to view and search registered OFWs strictly within this municipality/city.
                  </p>
                </div>
              )}

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCancelEditUser}
                  disabled={isSavingUser}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {isSavingUser ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Delete User Confirmation */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-700">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Delete User?</h4>
                  <p className="text-xs text-slate-500">Confirm user removal or deactivation</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelDeleteUser}
                disabled={isDeletingUser}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-700 font-medium">
              Are you sure you want to delete this user? This action cannot be undone.
            </p>

            <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
              <div><span className="text-slate-500">Name:</span> <strong className="text-slate-900">{deletingUser.fullName}</strong></div>
              <div><span className="text-slate-500">Username / Email:</span> <span className="text-slate-800">{deletingUser.username} ({deletingUser.email})</span></div>
              <div><span className="text-slate-500">Role:</span> <span className="font-semibold text-slate-800">{deletingUser.role}</span></div>
              {deletingUser.division && (
                <div><span className="text-slate-500">Division:</span> <span className="text-slate-800">{deletingUser.division}</span></div>
              )}
              <div><span className="text-slate-500">Current Status:</span> <span className="font-semibold text-slate-800">{deletingUser.status}</span></div>
            </div>

            {/* If target user is the last active Admin */}
            {deletingUser.role === 'Administrator' &&
            deletingUser.status === 'Active' &&
            users.filter(u => u.role === 'Administrator' && u.status === 'Active').length <= 1 ? (
              <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Action Not Allowed:</strong> This is the only active Administrator account. At least one active Administrator account must remain in the system.
                </div>
              </div>
            ) : referrals.some(r => r.ohdosUserId === deletingUser.id || r.assignedDmwPersonnelId === deletingUser.id) ? (
              <div className="mt-3 p-2.5 bg-blue-50 border border-blue-200 rounded text-[11px] text-blue-900 flex items-start gap-2">
                <Shield className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Protected Record Notice:</strong> This user has associated historical referral records. To safeguard audit history and prevent broken records, confirming will safely <strong>deactivate</strong> the account (Status: Inactive) and prevent login without altering any existing referrals.
                </div>
              </div>
            ) : null}

            <div className="pt-4 mt-4 flex justify-end gap-2 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={handleCancelDeleteUser}
                disabled={isDeletingUser}
                className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUser}
                disabled={
                  isDeletingUser ||
                  (deletingUser.role === 'Administrator' &&
                    deletingUser.status === 'Active' &&
                    users.filter(u => u.role === 'Administrator' && u.status === 'Active').length <= 1)
                }
                className={`px-4 py-1.5 rounded font-semibold text-white cursor-pointer flex items-center gap-1.5 ${
                  deletingUser.role === 'Administrator' &&
                  deletingUser.status === 'Active' &&
                  users.filter(u => u.role === 'Administrator' && u.status === 'Active').length <= 1
                    ? 'bg-slate-300 cursor-not-allowed'
                    : 'bg-red-700 hover:bg-red-800'
                }`}
              >
                {isDeletingUser ? 'Processing...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
