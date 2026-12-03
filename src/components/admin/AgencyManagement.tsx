/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  MapPin,
  FileText,
  UserCheck,
  AlertTriangle,
  X,
  ExternalLink,
  Users,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { Agency, AgencyType, AgencyEndorsement, User } from '../../types';

interface AgencyManagementProps {
  currentUser: User;
  onOpenEndorsementDetail?: (endorsement: AgencyEndorsement) => void;
}

const AGENCY_TYPES: AgencyType[] = [
  'National Government Agency',
  'Local Government Unit',
  'Government-Owned and Controlled Corporation',
  'Partner Organization',
  'Non-Government Organization',
  'Other'
];

export const AgencyManagement: React.FC<AgencyManagementProps> = ({
  currentUser,
  onOpenEndorsementDetail
}) => {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [endorsements, setEndorsements] = useState<AgencyEndorsement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Add Agency Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addAcronym, setAddAcronym] = useState('');
  const [addType, setAddType] = useState<AgencyType>('National Government Agency');
  const [addOfficeUnit, setAddOfficeUnit] = useState('');
  const [addAddress, setAddAddress] = useState('');
  const [addContactPerson, setAddContactPerson] = useState('');
  const [addContactNumber, setAddContactNumber] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addServices, setAddServices] = useState('');
  const [addRemarks, setAddRemarks] = useState('');
  const [addStatus, setAddStatus] = useState<'Active' | 'Inactive'>('Active');
  const [isCreating, setIsCreating] = useState(false);

  // Edit Agency Modal
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [editName, setEditName] = useState('');
  const [editAcronym, setEditAcronym] = useState('');
  const [editType, setEditType] = useState<AgencyType>('National Government Agency');
  const [editOfficeUnit, setEditOfficeUnit] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editContactPerson, setEditContactPerson] = useState('');
  const [editContactNumber, setEditContactNumber] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editServices, setEditServices] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'Inactive'>('Active');
  const [isUpdating, setIsUpdating] = useState(false);

  // View Agency Details Modal
  const [viewingAgency, setViewingAgency] = useState<Agency | null>(null);

  // Delete / Deactivate safety modal
  const [deletingAgency, setDeletingAgency] = useState<Agency | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [agList, endList] = await Promise.all([
        api.getAgencies(),
        api.getEndorsements().catch(() => [] as AgencyEndorsement[])
      ]);
      setAgencies(agList);
      setEndorsements(endList);
    } catch (err) {
      console.error('Failed to load agencies and endorsements:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredAgencies = agencies.filter((a) => {
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      a.agencyName.toLowerCase().includes(q) ||
      (a.acronym && a.acronym.toLowerCase().includes(q)) ||
      (a.officeUnit && a.officeUnit.toLowerCase().includes(q)) ||
      (a.contactPerson && a.contactPerson.toLowerCase().includes(q)) ||
      (a.servicesProvided && a.servicesProvided.toLowerCase().includes(q)) ||
      (a.address && a.address.toLowerCase().includes(q));

    const matchesType = typeFilter === 'ALL' || a.agencyType === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const getEndorsementCount = (agencyId: string, agencyName: string) => {
    return endorsements.filter(
      (e) => e.agencyId === agencyId || e.agencyName.toLowerCase() === agencyName.toLowerCase()
    ).length;
  };

  const handleCreateAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim() || !addAcronym.trim() || !addAddress.trim()) {
      alert('Please fill in required fields (Agency Name, Acronym, and Address).');
      return;
    }

    setIsCreating(true);
    try {
      await api.createAgency({
        agencyName: addName.trim(),
        name: addName.trim(),
        acronym: addAcronym.trim().toUpperCase(),
        agencyType: addType,
        officeUnit: addOfficeUnit.trim() || undefined,
        address: addAddress.trim(),
        contactPerson: addContactPerson.trim() || undefined,
        contactNumber: addContactNumber.trim() || undefined,
        emailAddress: addEmail.trim() || undefined,
        email: addEmail.trim() || undefined,
        servicesProvided: addServices.trim() || undefined,
        remarks: addRemarks.trim() || undefined,
        status: addStatus
      });

      setShowAddModal(false);
      resetAddForm();
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to create agency');
    } finally {
      setIsCreating(false);
    }
  };

  const resetAddForm = () => {
    setAddName('');
    setAddAcronym('');
    setAddType('National Government Agency');
    setAddOfficeUnit('');
    setAddAddress('');
    setAddContactPerson('');
    setAddContactNumber('');
    setAddEmail('');
    setAddServices('');
    setAddRemarks('');
    setAddStatus('Active');
  };

  const handleStartEdit = (agency: Agency) => {
    setEditingAgency(agency);
    setEditName(agency.agencyName || agency.name || '');
    setEditAcronym(agency.acronym || '');
    setEditType((agency.agencyType as AgencyType) || 'National Government Agency');
    setEditOfficeUnit(agency.officeUnit || '');
    setEditAddress(agency.address || '');
    setEditContactPerson(agency.contactPerson || '');
    setEditContactNumber(agency.contactNumber || '');
    setEditEmail(agency.emailAddress || agency.email || '');
    setEditServices(agency.servicesProvided || '');
    setEditRemarks(agency.remarks || '');
    setEditStatus(agency.status || 'Active');
  };

  const handleUpdateAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgency || !editName.trim() || !editAcronym.trim() || !editAddress.trim()) {
      alert('Please fill in required fields (Agency Name, Acronym, and Address).');
      return;
    }

    setIsUpdating(true);
    try {
      await api.updateAgency(editingAgency.id, {
        agencyName: editName.trim(),
        name: editName.trim(),
        acronym: editAcronym.trim().toUpperCase(),
        agencyType: editType,
        officeUnit: editOfficeUnit.trim() || undefined,
        address: editAddress.trim(),
        contactPerson: editContactPerson.trim() || undefined,
        contactNumber: editContactNumber.trim() || undefined,
        emailAddress: editEmail.trim() || undefined,
        email: editEmail.trim() || undefined,
        servicesProvided: editServices.trim() || undefined,
        remarks: editRemarks.trim() || undefined,
        status: editStatus
      });

      setEditingAgency(null);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update agency');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleToggleStatus = async (agency: Agency) => {
    const nextStatus = agency.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.toggleAgencyStatus(agency.id, nextStatus);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update agency status');
    }
  };

  const handleDeleteAgency = async () => {
    if (!deletingAgency) return;
    setIsDeleting(true);
    try {
      const res = await api.deleteAgency(deletingAgency.id);
      alert(res.message || 'Agency record deleted successfully');
      setDeletingAgency(null);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete agency');
    } finally {
      setIsDeleting(false);
    }
  };

  const getTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'National Government Agency':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Local Government Unit':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Government-Owned and Controlled Corporation':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Partner Organization':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Non-Government Organization':
        return 'bg-teal-100 text-teal-800 border-teal-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-900" />
              <h3 className="text-lg font-bold text-slate-900">Partner Agencies & Organizations</h3>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">
              Configure and maintain government agencies, LGUs, and partner organizations for external OFW endorsements. Endorsements made by OHDOS and DMW personnel dynamically select from active agencies.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={loadData}
              className="p-2 text-slate-600 hover:text-blue-900 hover:bg-slate-100 rounded border border-slate-200 cursor-pointer transition-colors"
              title="Refresh Agencies List"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-3.5 py-2 rounded flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Agency</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by agency name, acronym, focal contact, services, or location..."
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded text-xs focus:ring-2 focus:ring-blue-700 bg-slate-50 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 shrink-0">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span>Type:</span>
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-slate-300 rounded px-2.5 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-700 w-full md:w-48"
            >
              <option value="ALL">All Types</option>
              {AGENCY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded px-2.5 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-700 shrink-0"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Agencies Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Agency / Organization</th>
                <th className="py-3 px-4 whitespace-nowrap">Agency Type</th>
                <th className="py-3 px-4">Office & Address</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Endorsements</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-800 mb-2"></div>
                    <p className="text-xs">Loading configured agencies from database...</p>
                  </td>
                </tr>
              ) : filteredAgencies.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <Building2 className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-700">No agencies found</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {searchTerm || typeFilter !== 'ALL' || statusFilter !== 'ALL'
                        ? 'Try clearing search or filters to display all agencies.'
                        : 'No agencies have been configured yet. Click "Add Agency" to register your first partner organization.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredAgencies.map((agency) => {
                  const endCount = getEndorsementCount(agency.id, agency.agencyName);
                  const isInactive = agency.status === 'Inactive';

                  return (
                    <tr
                      key={agency.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isInactive ? 'bg-slate-50/60 opacity-80' : ''
                      }`}
                    >
                      {/* Agency Name & Acronym */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setViewingAgency(agency)}
                            className="font-bold text-slate-900 hover:text-blue-900 hover:underline text-left cursor-pointer"
                          >
                            {agency.agencyName}
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-bold text-blue-900 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200 text-[11px]">
                            {agency.acronym}
                          </span>
                          {agency.servicesProvided && (
                            <span className="text-[11px] text-slate-500 line-clamp-1 max-w-xs" title={agency.servicesProvided}>
                              • {agency.servicesProvided}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Type */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${getTypeBadgeClass(agency.agencyType)}`}>
                          {agency.agencyType}
                        </span>
                      </td>

                      {/* Office & Address */}
                      <td className="py-3 px-4 max-w-xs">
                        {agency.officeUnit && (
                          <div className="font-semibold text-slate-800 text-[11px]">
                            {agency.officeUnit}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 flex items-start gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{agency.address}</span>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {agency.contactPerson && (
                          <div className="font-medium text-slate-800 text-[11px]">
                            {agency.contactPerson}
                          </div>
                        )}
                        <div className="space-y-0.5 text-[10px] text-slate-500 mt-0.5">
                          {agency.contactNumber && (
                            <div className="flex items-center gap-1">
                              <Phone className="w-2.5 h-2.5 text-slate-400" />
                              <span>{agency.contactNumber}</span>
                            </div>
                          )}
                          {(agency.emailAddress || agency.email) && (
                            <div className="flex items-center gap-1">
                              <Mail className="w-2.5 h-2.5 text-slate-400" />
                              <span className="truncate max-w-[140px]">{agency.emailAddress || agency.email}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Endorsements Count */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => setViewingAgency(agency)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-900 border border-slate-200 font-semibold cursor-pointer transition-colors"
                          title="View all OFWs endorsed to this agency"
                        >
                          <Users className="w-3 h-3 text-blue-700" />
                          <span>{endCount}</span>
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(agency)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                            agency.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                          }`}
                          title={`Click to ${agency.status === 'Active' ? 'deactivate' : 'activate'} this agency`}
                        >
                          {agency.status === 'Active' ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 text-slate-400" />
                              <span>Inactive</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewingAgency(agency)}
                            className="p-1.5 text-slate-600 hover:text-blue-900 hover:bg-blue-50 rounded border border-slate-200 cursor-pointer transition-colors"
                            title="View Agency Details & Endorsements"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleStartEdit(agency)}
                            className="p-1.5 text-slate-600 hover:text-blue-900 hover:bg-blue-50 rounded border border-slate-200 cursor-pointer transition-colors"
                            title="Edit Agency Profile"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingAgency(agency)}
                            className="p-1.5 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded border border-slate-200 cursor-pointer transition-colors"
                            title="Delete or Deactivate Agency"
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
      </div>

      {/* 1. Add Agency Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full border border-slate-300 overflow-hidden my-8">
            <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base">Add New Partner Agency / Organization</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAgency} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-slate-800">
                    Agency / Organization Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    placeholder="e.g. Department of Social Welfare and Development"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">
                    Acronym <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addAcronym}
                    onChange={(e) => setAddAcronym(e.target.value)}
                    placeholder="e.g. DSWD"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">
                    Agency Type <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={addType}
                    onChange={(e) => setAddType(e.target.value as AgencyType)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  >
                    {AGENCY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Office / Unit Branch</label>
                  <input
                    type="text"
                    value={addOfficeUnit}
                    onChange={(e) => setAddOfficeUnit(e.target.value)}
                    placeholder="e.g. Regional Field Office XII - Crisis Intervention Unit"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800">
                  Office Address <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addAddress}
                  onChange={(e) => setAddAddress(e.target.value)}
                  placeholder="e.g. Purok Bumanaag, Brgy. Zone III, Koronadal City, South Cotabato"
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Contact Person / Focal Officer</label>
                  <input
                    type="text"
                    value={addContactPerson}
                    onChange={(e) => setAddContactPerson(e.target.value)}
                    placeholder="e.g. Director Juan Santos / Case Officer"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Contact Number</label>
                  <input
                    type="text"
                    value={addContactNumber}
                    onChange={(e) => setAddContactNumber(e.target.value)}
                    placeholder="e.g. (083) 228-8637 / 0917-123-4567"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Official Email Address</label>
                  <input
                    type="email"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="e.g. fo12@dswd.gov.ph"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800">Services / Assistance Handled</label>
                <textarea
                  rows={2}
                  value={addServices}
                  onChange={(e) => setAddServices(e.target.value)}
                  placeholder="e.g. AICS medical, burial, and transportation cash subsidies; Sustainable Livelihood Program..."
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Administrative Remarks</label>
                  <input
                    type="text"
                    value={addRemarks}
                    onChange={(e) => setAddRemarks(e.target.value)}
                    placeholder="e.g. Requires endorsement letter and certificate of indigency"
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Initial Status</label>
                  <select
                    value={addStatus}
                    onChange={(e) => setAddStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  >
                    <option value="Active">Active (Available for Endorsements)</option>
                    <option value="Inactive">Inactive (Disabled in dropdown)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold px-4 py-2 rounded cursor-pointer disabled:bg-slate-400"
                >
                  {isCreating ? 'Saving Agency...' : 'Save Agency'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Edit Agency Modal */}
      {editingAgency && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full border border-slate-300 overflow-hidden my-8">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base">Edit Partner Agency Details</h3>
              </div>
              <button onClick={() => setEditingAgency(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateAgency} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-semibold text-slate-800">
                    Agency / Organization Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">
                    Acronym <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editAcronym}
                    onChange={(e) => setEditAcronym(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">
                    Agency Type <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as AgencyType)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  >
                    {AGENCY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Office / Unit Branch</label>
                  <input
                    type="text"
                    value={editOfficeUnit}
                    onChange={(e) => setEditOfficeUnit(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800">
                  Office Address <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Contact Person / Focal Officer</label>
                  <input
                    type="text"
                    value={editContactPerson}
                    onChange={(e) => setEditContactPerson(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Contact Number</label>
                  <input
                    type="text"
                    value={editContactNumber}
                    onChange={(e) => setEditContactNumber(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Official Email Address</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800">Services / Assistance Handled</label>
                <textarea
                  rows={2}
                  value={editServices}
                  onChange={(e) => setEditServices(e.target.value)}
                  className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Administrative Remarks</label>
                  <input
                    type="text"
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-2 focus:ring-blue-700 bg-white"
                  >
                    <option value="Active">Active (Available for Endorsements)</option>
                    <option value="Inactive">Inactive (Hidden from endorsement dropdown)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAgency(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold px-4 py-2 rounded cursor-pointer disabled:bg-slate-400"
                >
                  {isUpdating ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. View Agency Details & Linked Endorsements Modal */}
      {viewingAgency && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full border border-slate-300 overflow-hidden my-8">
            <div className="bg-blue-950 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-blue-300 font-mono">AGENCY PROFILE & ENDORSEMENTS</div>
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <span>{viewingAgency.agencyName}</span>
                  <span className="bg-amber-400 text-slate-950 text-xs px-2 py-0.5 rounded font-mono font-bold">
                    {viewingAgency.acronym}
                  </span>
                </h3>
              </div>
              <button onClick={() => setViewingAgency(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {/* Agency Card Meta */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 font-medium">Agency Type:</span>
                  <div className="mt-0.5 font-bold text-slate-900">
                    <span className={`px-2 py-0.5 rounded border text-[11px] ${getTypeBadgeClass(viewingAgency.agencyType)}`}>
                      {viewingAgency.agencyType}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 font-medium">Status:</span>
                  <div className="mt-0.5">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                      viewingAgency.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-slate-100 text-slate-600 border-slate-300'
                    }`}>
                      {viewingAgency.status}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 font-medium">Office / Unit:</span>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {viewingAgency.officeUnit || 'Main Regional Office'}
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 font-medium">Address:</span>
                  <div className="font-semibold text-slate-800 mt-0.5 flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{viewingAgency.address}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 font-medium">Contact Person:</span>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {viewingAgency.contactPerson || 'Official Desk Officer'}
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 font-medium">Contact Details:</span>
                  <div className="space-y-0.5 font-mono text-slate-800 mt-0.5 text-[11px]">
                    {viewingAgency.contactNumber && <div>📞 {viewingAgency.contactNumber}</div>}
                    {(viewingAgency.emailAddress || viewingAgency.email) && (
                      <div>✉️ {viewingAgency.emailAddress || viewingAgency.email}</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Services Provided */}
              {viewingAgency.servicesProvided && (
                <div className="bg-blue-50/60 border border-blue-200 rounded-lg p-3.5 space-y-1">
                  <div className="font-bold text-blue-900 uppercase tracking-wider text-[11px]">
                    Services & Assistance Provided:
                  </div>
                  <p className="text-slate-800 leading-relaxed">{viewingAgency.servicesProvided}</p>
                </div>
              )}

              {/* Linked OFW Endorsements */}
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-blue-900" />
                    <span>OFW Endorsements Forwarded to {viewingAgency.acronym}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-bold font-mono text-[11px]">
                    {getEndorsementCount(viewingAgency.id, viewingAgency.agencyName)} Total
                  </span>
                </div>

                {endorsements.filter(
                  (e) => e.agencyId === viewingAgency.id || e.agencyName.toLowerCase() === viewingAgency.agencyName.toLowerCase()
                ).length === 0 ? (
                  <div className="p-6 text-center text-slate-500 bg-slate-50 rounded border border-slate-200">
                    <p className="font-medium">No OFW endorsement records yet for this agency.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      When OHDO or DMW Personnel endorse clients to this agency, records will be tracked here.
                    </p>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Endorsement Ref</th>
                          <th className="py-2.5 px-3">OFW / Beneficiary</th>
                          <th className="py-2.5 px-3">Reason</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Date</th>
                          {onOpenEndorsementDetail && <th className="py-2.5 px-3 text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {endorsements
                          .filter(
                            (e) => e.agencyId === viewingAgency.id || e.agencyName.toLowerCase() === viewingAgency.agencyName.toLowerCase()
                          )
                          .map((end) => (
                            <tr key={end.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono font-bold text-blue-900">
                                {end.endorsementNumber}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-semibold text-slate-900">{end.ofwName}</div>
                                <div className="text-[10px] text-slate-500">{end.parentReferenceNumber}</div>
                              </td>
                              <td className="py-2.5 px-3 max-w-xs">
                                <span className="line-clamp-1">{end.reasonForEndorsement}</span>
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  end.status === 'Completed' || end.status === 'Action Taken'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : end.status === 'Under Agency Processing' || end.status === 'Acknowledged'
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}>
                                  {end.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap text-[11px]">
                                {new Date(end.endorsementDate || end.dateCreated).toLocaleDateString()}
                              </td>
                              {onOpenEndorsementDetail && (
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <button
                                    onClick={() => {
                                      setViewingAgency(null);
                                      onOpenEndorsementDetail(end);
                                    }}
                                    className="text-blue-900 hover:underline font-semibold cursor-pointer"
                                  >
                                    View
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

              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  onClick={() => setViewingAgency(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-4 py-2 rounded cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Delete / Deactivate Confirmation Modal */}
      {deletingAgency && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full border border-slate-300 overflow-hidden">
            <div className="bg-amber-600 text-white px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 text-white" />
                <span>Delete or Deactivate Agency</span>
              </div>
              <button onClick={() => setDeletingAgency(null)} className="text-amber-100 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <p className="text-slate-800">
                Are you sure you want to remove <strong>{deletingAgency.agencyName} ({deletingAgency.acronym})</strong>?
              </p>

              {getEndorsementCount(deletingAgency.id, deletingAgency.agencyName) > 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-700" />
                    <span>Protected Record Notice</span>
                  </div>
                  <p>
                    This agency has <strong>{getEndorsementCount(deletingAgency.id, deletingAgency.agencyName)} linked OFW endorsement(s)</strong> in the database. Per system rules, it cannot be permanently deleted.
                  </p>
                  <p className="font-semibold text-amber-950">
                    Click "Set Inactive" below to disable it from new endorsements while preserving all historical tracking records.
                  </p>
                </div>
              ) : (
                <p className="text-slate-600">
                  This agency has no linked endorsement records and can be safely deleted.
                </p>
              )}

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingAgency(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded cursor-pointer"
                >
                  Cancel
                </button>
                {getEndorsementCount(deletingAgency.id, deletingAgency.agencyName) > 0 ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await handleToggleStatus({ ...deletingAgency, status: 'Active' });
                      setDeletingAgency(null);
                    }}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-semibold px-3 py-1.5 rounded cursor-pointer"
                  >
                    Set as Inactive
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDeleteAgency}
                    className="bg-red-700 hover:bg-red-800 text-white font-semibold px-3 py-1.5 rounded cursor-pointer disabled:bg-slate-400"
                  >
                    {isDeleting ? 'Deleting...' : 'Delete Permanently'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
