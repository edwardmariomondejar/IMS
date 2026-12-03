/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Building2,
  PenTool,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Star,
  StarOff,
  Power,
  RefreshCw,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Shield,
  X,
  Check,
  AlertTriangle
} from 'lucide-react';
import { api } from '../../services/api';
import { User, OhdoSignatory } from '../../types';

interface OhdoProfileViewProps {
  currentUser: User;
  onUpdateCurrentUser?: (updatedUser: User) => void;
  onNavigateHome?: () => void;
}

export const OhdoProfileView: React.FC<OhdoProfileViewProps> = ({
  currentUser,
  onUpdateCurrentUser,
  onNavigateHome
}) => {
  const [profile, setProfile] = useState<User>(currentUser);
  const [signatories, setSignatories] = useState<OhdoSignatory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Edit Personal Info Modal
  const [showEditPersonalModal, setShowEditPersonalModal] = useState<boolean>(false);
  const [formFullName, setFormFullName] = useState<string>('');
  const [formPosition, setFormPosition] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formContactNumber, setFormContactNumber] = useState<string>('');

  // Edit OHDO Info Modal
  const [showEditOhdoModal, setShowEditOhdoModal] = useState<boolean>(false);
  const [formOhdoName, setFormOhdoName] = useState<string>('');
  const [formOfficeAddress, setFormOfficeAddress] = useState<string>('');
  const [formOfficeContact, setFormOfficeContact] = useState<string>('');
  const [formOfficeEmail, setFormOfficeEmail] = useState<string>('');

  // Add / Edit Signatory Modal
  const [showSignatoryModal, setShowSignatoryModal] = useState<boolean>(false);
  const [editingSignatory, setEditingSignatory] = useState<OhdoSignatory | null>(null);
  const [sigName, setSigName] = useState<string>('');
  const [sigPosition, setSigPosition] = useState<string>('Desk Officer');
  const [sigOffice, setSigOffice] = useState<string>('');
  const [sigStatus, setSigStatus] = useState<'Active' | 'Inactive'>('Active');
  const [sigIsDefault, setSigIsDefault] = useState<boolean>(false);
  const [savingSig, setSavingSig] = useState<boolean>(false);

  useEffect(() => {
    loadProfileAndSignatories();
  }, []);

  const showNotification = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setActionSuccess(msg);
      setActionError(null);
      setTimeout(() => setActionSuccess(null), 4500);
    } else {
      setActionError(msg);
      setActionSuccess(null);
    }
  };

  const loadProfileAndSignatories = async () => {
    setLoading(true);
    setActionError(null);
    try {
      const [profileData, sigList] = await Promise.all([
        api.getOhdoProfile().catch(() => currentUser),
        api.getOhdoSignatories().catch(() => [] as OhdoSignatory[])
      ]);
      setProfile(profileData);
      setSignatories(sigList);
    } catch (err: any) {
      console.error('Failed to load OHDO profile/signatories:', err);
      showNotification('error', err.message || 'Failed to load profile details.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditPersonal = () => {
    setFormFullName(profile.fullName || '');
    setFormPosition(profile.position || 'Desk Officer');
    setFormEmail(profile.email || '');
    setFormContactNumber(profile.contactNumber || '');
    setShowEditPersonalModal(true);
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFullName.trim() || !formEmail.trim() || !formPosition.trim()) {
      showNotification('error', 'Full Name, Position, and Email are required.');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await api.updateOhdoProfile({
        fullName: formFullName.trim(),
        position: formPosition.trim(),
        email: formEmail.trim(),
        contactNumber: formContactNumber.trim()
      });
      setProfile(updated);
      onUpdateCurrentUser?.(updated);
      setShowEditPersonalModal(false);
      showNotification('success', 'Personal information successfully updated.');
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to update personal information.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOpenEditOhdo = () => {
    setFormOhdoName(profile.ohdoName || 'Koronadal City OHDO');
    setFormOfficeAddress(profile.officeAddress || '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato');
    setFormOfficeContact(profile.officeContactNumber || '(083) 228-1234');
    setFormOfficeEmail(profile.officeEmailAddress || 'koronadal.ohdo@dmw.gov.ph');
    setShowEditOhdoModal(true);
  };

  const handleSaveOhdo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formOhdoName.trim() || !formOfficeAddress.trim()) {
      showNotification('error', 'OHDO Name and Office Address are required.');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await api.updateOhdoProfile({
        ohdoName: formOhdoName.trim(),
        officeAddress: formOfficeAddress.trim(),
        officeContactNumber: formOfficeContact.trim(),
        officeEmailAddress: formOfficeEmail.trim()
      });
      setProfile(updated);
      onUpdateCurrentUser?.(updated);
      setShowEditOhdoModal(false);
      showNotification('success', 'OHDO office information successfully updated.');
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to update OHDO office information.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOpenAddSignatory = () => {
    setEditingSignatory(null);
    setSigName('');
    setSigPosition('Desk Officer');
    setSigOffice(profile.ohdoName || 'Koronadal City OHDO');
    setSigStatus('Active');
    setSigIsDefault(signatories.filter(s => s.status === 'Active').length === 0);
    setShowSignatoryModal(true);
  };

  const handleOpenEditSignatory = (sig: OhdoSignatory) => {
    setEditingSignatory(sig);
    setSigName(sig.name);
    setSigPosition(sig.position);
    setSigOffice(sig.office || profile.ohdoName || 'Koronadal City OHDO');
    setSigStatus(sig.status);
    setSigIsDefault(sig.isDefault);
    setShowSignatoryModal(true);
  };

  const handleSaveSignatory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sigName.trim() || !sigPosition.trim()) {
      showNotification('error', 'Signatory name and position are required.');
      return;
    }

    setSavingSig(true);
    try {
      if (editingSignatory) {
        const updated = await api.updateOhdoSignatory(editingSignatory.id, {
          name: sigName.trim(),
          position: sigPosition.trim(),
          office: sigOffice.trim(),
          status: sigStatus,
          isDefault: sigIsDefault
        });
        showNotification('success', `Signatory "${updated.name}" updated successfully.`);
      } else {
        const created = await api.createOhdoSignatory({
          name: sigName.trim(),
          position: sigPosition.trim(),
          office: sigOffice.trim(),
          status: sigStatus,
          isDefault: sigIsDefault
        });
        showNotification('success', `Signatory "${created.name}" added successfully.`);
      }
      setShowSignatoryModal(false);
      await loadProfileAndSignatories();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to save signatory.');
    } finally {
      setSavingSig(false);
    }
  };

  const handleToggleSignatoryStatus = async (sig: OhdoSignatory) => {
    const nextStatus = sig.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.updateOhdoSignatory(sig.id, { status: nextStatus });
      showNotification('success', `Signatory "${sig.name}" status changed to ${nextStatus}.`);
      await loadProfileAndSignatories();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to change signatory status.');
    }
  };

  const handleSetDefaultSignatory = async (sig: OhdoSignatory) => {
    if (sig.status !== 'Active') {
      showNotification('error', 'Only active signatories can be designated as the default signatory.');
      return;
    }
    try {
      await api.updateOhdoSignatory(sig.id, { isDefault: true });
      showNotification('success', `"${sig.name}" is now the default endorsement signatory.`);
      await loadProfileAndSignatories();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to set default signatory.');
    }
  };

  const handleDeleteSignatory = async (sig: OhdoSignatory) => {
    if (!confirm(`Are you sure you want to delete signatory "${sig.name}"? If this signatory was used in past endorsements, the system will protect historical integrity.`)) {
      return;
    }

    try {
      await api.deleteOhdoSignatory(sig.id);
      showNotification('success', `Signatory "${sig.name}" removed.`);
      await loadProfileAndSignatories();
    } catch (err: any) {
      showNotification('error', err.message || 'Cannot delete signatory.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
              OHDOS Desk Account
            </span>
            <span className="text-xs text-slate-500">•</span>
            <span className="text-xs text-slate-600 font-semibold">{profile.ohdoName || 'Koronadal City OHDO'}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">My Profile & Endorsement Signatories</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Manage your personal desk officer information, official OHDO office details, and authorized endorsement letter signatories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onNavigateHome && (
            <button
              onClick={onNavigateHome}
              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3.5 py-2 rounded-md shadow-2xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
          )}
          <button
            onClick={loadProfileAndSignatories}
            disabled={loading}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs px-3 py-2 rounded-md shadow-2xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Refresh profile data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {actionSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-950 flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-950 flex items-start gap-2 shadow-2xs">
          <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <strong>Notice:</strong>
            <p className="mt-0.5 text-rose-900">{actionError}</p>
          </div>
        </div>
      )}

      {/* Two Column Layout: Personal Info & OHDO Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. PERSONAL INFORMATION */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center">
                <UserIcon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Personal Information</h3>
                <p className="text-[11px] text-slate-500">Desk Officer identity & official position</p>
              </div>
            </div>
            <button
              onClick={handleOpenEditPersonal}
              className="bg-white hover:bg-slate-100 text-blue-900 border border-slate-300 font-semibold text-xs px-2.5 py-1.5 rounded flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-700" />
              <span>Edit</span>
            </button>
          </div>

          <div className="p-5 space-y-3.5 text-xs">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-slate-400" /> Full Name:
              </span>
              <strong className="text-slate-900 text-sm">{profile.fullName}</strong>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-400" /> Official Position:
              </span>
              <span className="px-2 py-0.5 rounded font-bold bg-blue-50 text-blue-900 border border-blue-200">
                {profile.position || 'Desk Officer'}
              </span>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address:
              </span>
              <span className="text-slate-800 font-medium">{profile.email}</span>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> Contact Number:
              </span>
              <span className="text-slate-800 font-medium">{profile.contactNumber || '0917-123-4567'}</span>
            </div>

            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-slate-400" /> System Role & Status:
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">
                  {profile.role}
                </span>
                <span className="font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded text-[11px]">
                  {profile.status}
                </span>
              </div>
            </div>
          </div>
          <div className="bg-slate-50 p-3 text-[11px] text-slate-500 border-t border-slate-100">
            * This position is officially used as default designation on generated agency endorsement documents.
          </div>
        </div>

        {/* 2. OHDO INFORMATION */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">OHDO Information</h3>
                <p className="text-[11px] text-slate-500">Official Help Desk station & office contacts</p>
              </div>
            </div>
            <button
              onClick={handleOpenEditOhdo}
              className="bg-white hover:bg-slate-100 text-amber-900 border border-slate-300 font-semibold text-xs px-2.5 py-1.5 rounded flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            >
              <Edit2 className="w-3.5 h-3.5 text-amber-700" />
              <span>Edit</span>
            </button>
          </div>

          <div className="p-5 space-y-3.5 text-xs">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400" /> OHDO Name / Station:
              </span>
              <strong className="text-slate-900 font-bold">{profile.ohdoName || 'Koronadal City OHDO'}</strong>
            </div>

            <div className="py-1.5 border-b border-slate-100 space-y-1">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" /> Office Address:
              </span>
              <p className="text-slate-800 font-medium pl-5 leading-relaxed">
                {profile.officeAddress || '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato'}
              </p>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> Office Contact:
              </span>
              <span className="text-slate-800 font-medium">{profile.officeContactNumber || '(083) 228-1234'}</span>
            </div>

            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Office Email:
              </span>
              <span className="text-slate-800 font-medium">{profile.officeEmailAddress || 'koronadal.ohdo@dmw.gov.ph'}</span>
            </div>
          </div>
          <div className="bg-slate-50 p-3 text-[11px] text-slate-500 border-t border-slate-100">
            * Office contact details are referenced on formal OFW correspondence and endorsement routing.
          </div>
        </div>
      </div>

      {/* 3. ENDORSEMENT SIGNATORIES SECTION */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <PenTool className="w-4 h-4 text-blue-900" />
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
                Endorsement Signatories
              </h3>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Authorized personnel who sign official DMW Region XII Endorsement Letters for <strong>{profile.ohdoName || 'Koronadal City OHDO'}</strong>.
            </p>
          </div>

          <button
            onClick={handleOpenAddSignatory}
            className="bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs px-3.5 py-2 rounded-md shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Signatory</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Signatory Full Name</th>
                <th className="py-3 px-4">Official Position</th>
                <th className="py-3 px-4">Station / Office</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Default Signatory</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {signatories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No endorsement signatories configured for this OHDO. Click <strong>+ Add Signatory</strong> to configure authorized personnel.
                  </td>
                </tr>
              ) : (
                signatories.map((sig) => {
                  const isActive = sig.status === 'Active';
                  return (
                    <tr key={sig.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                        {sig.isDefault ? (
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold" title="Default Signatory">
                            ✓
                          </span>
                        ) : (
                          <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center font-bold">
                            ○
                          </span>
                        )}
                        <span>{sig.name}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-medium">
                        {sig.position}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {sig.office || profile.ohdoName || 'Koronadal City OHDO'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                          isActive
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : 'bg-slate-100 text-slate-600 border border-slate-300'
                        }`}>
                          {sig.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {sig.isDefault ? (
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-600 text-white shadow-2xs">
                            YES (Default)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[11px] text-slate-500">
                            NO
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!sig.isDefault && isActive && (
                            <button
                              onClick={() => handleSetDefaultSignatory(sig)}
                              className="px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer transition-colors"
                              title="Set as Default Signatory for new Agency Endorsements"
                            >
                              Set Default
                            </button>
                          )}

                          <button
                            onClick={() => handleToggleSignatoryStatus(sig)}
                            className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer transition-colors ${
                              isActive
                                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200'
                                : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                            }`}
                            title={isActive ? 'Deactivate signatory' : 'Activate signatory'}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>

                          <button
                            onClick={() => handleOpenEditSignatory(sig)}
                            className="p-1 text-slate-600 hover:text-blue-900 hover:bg-slate-100 rounded cursor-pointer transition-colors"
                            title="Edit signatory details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteSignatory(sig)}
                            className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                            title="Delete signatory (protected if used in records)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-50 border-t border-slate-200 p-3.5 text-[11px] text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <strong>Rule:</strong> When creating a new Agency Endorsement, the system automatically uses the <strong>Default Signatory</strong>. You may also select any other <strong>Active</strong> signatory.
          </div>
          <div className="text-slate-500 shrink-0">
            Exactly one active default signatory per OHDO.
          </div>
        </div>
      </div>

      {/* MODAL: Edit Personal Information */}
      {showEditPersonalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Edit Personal Information</h4>
                <p className="text-xs text-slate-500">Update your desk officer credentials</p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditPersonalModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePersonal} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
                  placeholder="e.g. Juan Dela Cruz"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Official Position <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                  placeholder="e.g. Desk Officer"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Designation printed beneath your name on official letters and endorsements.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email Address <span className="text-red-600">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="e.g. ohdos01@dmw.gov.ph"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Contact Number
                </label>
                <input
                  type="text"
                  value={formContactNumber}
                  onChange={(e) => setFormContactNumber(e.target.value)}
                  placeholder="e.g. 0917-123-4567"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditPersonalModal(false)}
                  disabled={savingProfile}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {savingProfile ? 'Saving...' : 'Save Personal Info'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit OHDO Office Information */}
      {showEditOhdoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Edit OHDO Office Information</h4>
                <p className="text-xs text-slate-500">Update official station & location details</p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditOhdoModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOhdo} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  OHDO Name / Office Station <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formOhdoName}
                  onChange={(e) => setFormOhdoName(e.target.value)}
                  placeholder="e.g. Koronadal City OHDO"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Office Physical Address <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={formOfficeAddress}
                  onChange={(e) => setFormOfficeAddress(e.target.value)}
                  placeholder="Physical street address / government building..."
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Office Contact Number
                  </label>
                  <input
                    type="text"
                    value={formOfficeContact}
                    onChange={(e) => setFormOfficeContact(e.target.value)}
                    placeholder="e.g. (083) 228-1234"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Office Email Address
                  </label>
                  <input
                    type="email"
                    value={formOfficeEmail}
                    onChange={(e) => setFormOfficeEmail(e.target.value)}
                    placeholder="e.g. koronadal.ohdo@dmw.gov.ph"
                    className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditOhdoModal(false)}
                  disabled={savingProfile}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {savingProfile ? 'Saving...' : 'Save Office Info'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add / Edit Signatory */}
      {showSignatoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-base">
                  {editingSignatory ? 'Edit Endorsement Signatory' : 'Add Authorized Signatory'}
                </h4>
                <p className="text-xs text-slate-500">
                  Configure desk officer authorized to sign for {profile.ohdoName || 'Koronadal City OHDO'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSignatoryModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSignatory} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Signatory Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={sigName}
                  onChange={(e) => setSigName(e.target.value)}
                  placeholder="e.g. Maria Santos"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Official Position <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={sigPosition}
                  onChange={(e) => setSigPosition(e.target.value)}
                  placeholder="e.g. Desk Officer or Senior Desk Officer"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  OHDO / Office
                </label>
                <input
                  type="text"
                  value={sigOffice}
                  onChange={(e) => setSigOffice(e.target.value)}
                  placeholder="e.g. Koronadal City OHDO"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={sigStatus}
                    onChange={(e) => setSigStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sigIsDefault}
                      onChange={(e) => setSigIsDefault(e.target.checked)}
                      className="w-4 h-4 text-blue-900 rounded border-slate-300 focus:ring-blue-800"
                    />
                    <span className="font-semibold text-slate-800">Set as Default</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSignatoryModal(false)}
                  disabled={savingSig}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSig}
                  className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-1.5 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  {savingSig ? 'Saving...' : (editingSignatory ? 'Save Changes' : 'Add Signatory')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
