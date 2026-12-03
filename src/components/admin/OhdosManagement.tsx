/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Building, MapPin, Plus, Edit2, Trash2, ShieldAlert, CheckCircle2, AlertTriangle, X, Search, Clock, User as UserIcon } from 'lucide-react';
import { api } from '../../services/api';
import { User, OHDOSLocation } from '../../types';

interface OhdosManagementProps {
  currentUser: User;
}

export const OhdosManagement: React.FC<OhdosManagementProps> = ({ currentUser }) => {
  const [locations, setLocations] = useState<OHDOSLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'warning' | 'error'; message: string } | null>(null);

  // Add Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addProvince, setAddProvince] = useState('South Cotabato');
  const [addMunicipalityCity, setAddMunicipalityCity] = useState('');
  const [addLocationName, setAddLocationName] = useState('');
  const [addOfficeHall, setAddOfficeHall] = useState<'City Hall' | 'Municipal Hall' | 'Provincial Hall' | 'Provincial Capitol'>('Municipal Hall');
  const [addDeskOfficer, setAddDeskOfficer] = useState('');
  const [addOperatingHours, setAddOperatingHours] = useState('Monday – Friday: 8:00 AM – 5:00 PM');
  const [addAddress, setAddAddress] = useState('');
  const [addContactNumber, setAddContactNumber] = useState('');
  const [addOfficialEmail, setAddOfficialEmail] = useState('');
  const [addNotes, setAddNotes] = useState('');
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Edit Modal State
  const [editingLocation, setEditingLocation] = useState<OHDOSLocation | null>(null);
  const [editProvince, setEditProvince] = useState('');
  const [editMunicipalityCity, setEditMunicipalityCity] = useState('');
  const [editLocationName, setEditLocationName] = useState('');
  const [editOfficeHall, setEditOfficeHall] = useState<'City Hall' | 'Municipal Hall' | 'Provincial Hall' | 'Provincial Capitol'>('Municipal Hall');
  const [editDeskOfficer, setEditDeskOfficer] = useState('');
  const [editOperatingHours, setEditOperatingHours] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editContactNumber, setEditContactNumber] = useState('');
  const [editOfficialEmail, setEditOfficialEmail] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'Inactive'>('Active');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Delete / Deactivate Confirmation Modal State
  const [deletingLocation, setDeletingLocation] = useState<OHDOSLocation | null>(null);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);

  const provinces = [
    'South Cotabato',
    'Cotabato (North Cotabato)',
    'Sultan Kudarat',
    'Sarangani',
    'Cotabato City'
  ];

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    setLoading(true);
    try {
      const data = await api.getOhdosLocations();
      setLocations(data);
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message || 'Failed to load OHDOS locations.' });
    } finally {
      setLoading(false);
    }
  };

  // Access Control: Non-Administrator rejection
  if (currentUser.role !== 'Administrator') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center max-w-xl mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-red-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-red-900">Unauthorized Access</h3>
        <p className="text-sm text-red-700 mt-1">
          Only System Administrators are authorized to access and manage OHDOS locations directory.
        </p>
      </div>
    );
  }

  const handleOpenAddModal = () => {
    setAddProvince('South Cotabato');
    setAddMunicipalityCity('');
    setAddLocationName('');
    setAddOfficeHall('Municipal Hall');
    setAddDeskOfficer('');
    setAddOperatingHours('Monday – Friday: 8:00 AM – 5:00 PM');
    setAddAddress('');
    setAddContactNumber('');
    setAddOfficialEmail('');
    setAddNotes('');
    setShowAddModal(true);
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addProvince.trim() || !addMunicipalityCity.trim() || !addLocationName.trim()) {
      alert('Please fill in Province, Municipality/City, and OHDOS Location name.');
      return;
    }

    setIsSubmittingAdd(true);
    try {
      await api.createOhdosLocation({
        province: addProvince.trim(),
        municipalityCity: addMunicipalityCity.trim(),
        locationName: addLocationName.trim(),
        officeHall: addOfficeHall,
        deskOfficer: addDeskOfficer.trim() || undefined,
        operatingHours: addOperatingHours.trim() || 'Monday – Friday: 8:00 AM – 5:00 PM',
        address: addAddress.trim() || undefined,
        contactNumber: addContactNumber.trim() || undefined,
        officialEmail: addOfficialEmail.trim() || undefined,
        notes: addNotes.trim() || undefined,
        status: 'Active'
      });

      setShowAddModal(false);
      setActionNotice({
        type: 'success',
        message: `OHDOS Location "${addLocationName}" in ${addMunicipalityCity} has been successfully added.`
      });
      await loadLocations();
    } catch (err: any) {
      alert(err.message || 'Failed to create OHDOS location.');
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const handleStartEdit = (loc: OHDOSLocation) => {
    setEditingLocation(loc);
    setEditProvince(loc.province);
    setEditMunicipalityCity(loc.municipalityCity);
    setEditLocationName(loc.locationName);
    setEditOfficeHall((loc.officeHall as any) || 'Municipal Hall');
    setEditDeskOfficer(loc.deskOfficer || '');
    setEditOperatingHours(loc.operatingHours || 'Monday – Friday: 8:00 AM – 5:00 PM');
    setEditAddress(loc.address || '');
    setEditContactNumber(loc.contactNumber || '');
    setEditOfficialEmail(loc.officialEmail || '');
    setEditNotes(loc.notes || '');
    setEditStatus(loc.status || 'Active');
  };

  const handleUpdateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLocation) return;
    if (!editProvince.trim() || !editMunicipalityCity.trim() || !editLocationName.trim()) {
      alert('Please fill in Province, Municipality/City, and OHDOS Location name.');
      return;
    }

    setIsSubmittingEdit(true);
    try {
      await api.updateOhdosLocation(editingLocation.id, {
        province: editProvince.trim(),
        municipalityCity: editMunicipalityCity.trim(),
        locationName: editLocationName.trim(),
        officeHall: editOfficeHall,
        deskOfficer: editDeskOfficer.trim() || undefined,
        operatingHours: editOperatingHours.trim() || 'Monday – Friday: 8:00 AM – 5:00 PM',
        address: editAddress.trim() || undefined,
        contactNumber: editContactNumber.trim() || undefined,
        officialEmail: editOfficialEmail.trim() || undefined,
        notes: editNotes.trim() || undefined,
        status: editStatus
      });

      setEditingLocation(null);
      setActionNotice({
        type: 'success',
        message: `OHDOS Location "${editLocationName}" updated successfully in the database.`
      });
      await loadLocations();
    } catch (err: any) {
      alert(err.message || 'Failed to update OHDOS location.');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleStartDelete = (loc: OHDOSLocation) => {
    setDeletingLocation(loc);
  };

  const handleConfirmDelete = async () => {
    if (!deletingLocation) return;
    setIsSubmittingDelete(true);
    try {
      const res = await api.deleteOhdosLocation(deletingLocation.id);
      setDeletingLocation(null);
      setActionNotice({
        type: res.action === 'deactivated' ? 'warning' : 'success',
        message: res.message
      });
      await loadLocations();
    } catch (err: any) {
      alert(err.message || 'Failed to delete OHDOS location.');
    } finally {
      setIsSubmittingDelete(false);
    }
  };

  const filteredLocations = locations.filter((loc) => {
    const matchesProvince = selectedProvince === 'All' || loc.province === selectedProvince;
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Active' && loc.status !== 'Inactive') ||
      (statusFilter === 'Inactive' && loc.status === 'Inactive');

    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      loc.municipalityCity.toLowerCase().includes(q) ||
      loc.province.toLowerCase().includes(q) ||
      loc.locationName.toLowerCase().includes(q) ||
      (loc.deskOfficer && loc.deskOfficer.toLowerCase().includes(q));

    return matchesProvince && matchesStatus && matchesSearch;
  });

  const activeCount = locations.filter(l => l.status !== 'Inactive').length;
  const inactiveCount = locations.filter(l => l.status === 'Inactive').length;

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      {actionNotice && (
        <div
          className={`p-4 rounded-md text-xs flex items-start justify-between gap-3 border ${
            actionNotice.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : actionNotice.type === 'warning'
              ? 'bg-amber-50 text-amber-900 border-amber-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {actionNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : actionNotice.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span className="leading-relaxed font-medium">{actionNotice.message}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Card */}
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-base text-slate-900">OHDOS Location Directory</h3>
            <span className="text-[11px] px-2 py-0.5 bg-blue-100 text-blue-800 font-semibold rounded">
              Administrator Managed
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Manage official Region XII local desk locations, office assignments, desk officers, and operating schedules displayed on the public Find an OHDOS portal.
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-500 mt-2">
            <span>Total Locations: <strong>{locations.length}</strong></span>
            <span>Active (Public): <strong className="text-emerald-700">{activeCount}</strong></span>
            {inactiveCount > 0 && (
              <span>Inactive: <strong className="text-amber-700">{inactiveCount}</strong></span>
            )}
          </div>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2 rounded-md shadow-xs cursor-pointer flex items-center gap-1.5 shrink-0 self-start sm:self-center"
        >
          <Plus className="w-4 h-4" /> Add OHDOS
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Municipality, City, Location, or Desk Officer..."
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2">
            <select
              value={selectedProvince}
              onChange={(e) => setSelectedProvince(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-1.5 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-800"
            >
              <option value="All">All Provinces</option>
              {provinces.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="border border-slate-300 rounded-md px-3 py-1.5 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-800"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* OHDOS Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Province</th>
                <th className="py-3 px-4">Municipality / City</th>
                <th className="py-3 px-4">OHDOS Location</th>
                <th className="py-3 px-4">Office / Desk Officer</th>
                <th className="py-3 px-4">Operating Hours</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Loading OHDOS locations...
                  </td>
                </tr>
              ) : filteredLocations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No matching OHDOS records found.
                  </td>
                </tr>
              ) : (
                filteredLocations.map((loc) => {
                  const isActive = loc.status !== 'Inactive';
                  return (
                    <tr key={loc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap align-top">
                        {loc.province}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-blue-900 text-sm whitespace-nowrap align-top">
                        {loc.municipalityCity}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-semibold text-slate-800">
                          {loc.locationName}
                        </div>
                        {loc.address && (
                          <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {loc.address}
                          </div>
                        )}
                        {loc.contactNumber && (
                          <div className="text-[11px] text-slate-500">
                            Tel: {loc.contactNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 mb-1">
                          {loc.officeHall || 'Municipal Hall'}
                        </div>
                        <div className="text-slate-700 font-medium">
                          {loc.deskOfficer || (
                            <span className="text-slate-400 italic text-[11px]">Unassigned / Pending</span>
                          )}
                        </div>
                        {loc.officialEmail && (
                          <div className="text-[11px] text-blue-700">
                            {loc.officialEmail}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap text-slate-600">
                        {loc.operatingHours || 'Mon – Fri: 8:00 AM – 5:00 PM'}
                      </td>
                      <td className="py-3.5 px-4 align-top text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-300'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleStartEdit(loc)}
                            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-2.5 py-1 rounded border border-slate-300 cursor-pointer flex items-center gap-1"
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={() => handleStartDelete(loc)}
                            className="text-xs bg-red-50 hover:bg-red-100 text-red-700 font-medium px-2.5 py-1 rounded border border-red-200 cursor-pointer flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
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

      {/* ADD OHDOS MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div>
                <h4 className="text-base font-bold text-slate-900">Add OHDOS Location</h4>
                <p className="text-xs text-slate-500">Register a new local help desk for Region XII</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLocation} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Province *</label>
                  <select
                    value={addProvince}
                    onChange={(e) => setAddProvince(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-blue-800"
                    required
                  >
                    {provinces.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Municipality / City *</label>
                  <input
                    type="text"
                    value={addMunicipalityCity}
                    onChange={(e) => setAddMunicipalityCity(e.target.value)}
                    placeholder="e.g. Surallah, General Santos City"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">OHDOS Location Name *</label>
                <input
                  type="text"
                  value={addLocationName}
                  onChange={(e) => setAddLocationName(e.target.value)}
                  placeholder="e.g. OHDOS Surallah Help Desk"
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Office / Hall Type *</label>
                  <select
                    value={addOfficeHall}
                    onChange={(e) => setAddOfficeHall(e.target.value as any)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-blue-800"
                    required
                  >
                    <option value="Municipal Hall">Municipal Hall</option>
                    <option value="City Hall">City Hall</option>
                    <option value="Provincial Hall">Provincial Hall</option>
                    <option value="Provincial Capitol">Provincial Capitol</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Desk Officer / Contact Person</label>
                  <input
                    type="text"
                    value={addDeskOfficer}
                    onChange={(e) => setAddDeskOfficer(e.target.value)}
                    placeholder="e.g. Maria Santos (PESO Focal)"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Operating Hours / Schedule</label>
                <input
                  type="text"
                  value={addOperatingHours}
                  onChange={(e) => setAddOperatingHours(e.target.value)}
                  placeholder="e.g. Monday – Friday: 8:00 AM – 5:00 PM"
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Number (Hotline / Tel)</label>
                  <input
                    type="text"
                    value={addContactNumber}
                    onChange={(e) => setAddContactNumber(e.target.value)}
                    placeholder="e.g. (083) 228-1234 or 0917-..."
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    value={addOfficialEmail}
                    onChange={(e) => setAddOfficialEmail(e.target.value)}
                    placeholder="e.g. ohdos.surallah@dmw.gov.ph"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Physical Address</label>
                <input
                  type="text"
                  value={addAddress}
                  onChange={(e) => setAddAddress(e.target.value)}
                  placeholder="e.g. Ground Floor, Municipal Hall Complex, Surallah, South Cotabato"
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Guidance</label>
                <textarea
                  rows={2}
                  value={addNotes}
                  onChange={(e) => setAddNotes(e.target.value)}
                  placeholder="Optional guidance notes, room numbers, or landmarks"
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded font-medium hover:bg-slate-50 cursor-pointer"
                  disabled={isSubmittingAdd}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAdd}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-2 rounded font-semibold cursor-pointer shadow-xs"
                >
                  {isSubmittingAdd ? 'Saving...' : 'Save OHDOS Location'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT OHDOS MODAL */}
      {editingLocation && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div>
                <h4 className="text-base font-bold text-slate-900">Edit OHDOS Location</h4>
                <p className="text-xs text-slate-500">Update location details for {editingLocation.municipalityCity}</p>
              </div>
              <button
                onClick={() => setEditingLocation(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateLocation} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Province *</label>
                  <select
                    value={editProvince}
                    onChange={(e) => setEditProvince(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-blue-800"
                    required
                  >
                    {provinces.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Municipality / City *</label>
                  <input
                    type="text"
                    value={editMunicipalityCity}
                    onChange={(e) => setEditMunicipalityCity(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">OHDOS Location Name *</label>
                <input
                  type="text"
                  value={editLocationName}
                  onChange={(e) => setEditLocationName(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Office / Hall Type *</label>
                  <select
                    value={editOfficeHall}
                    onChange={(e) => setEditOfficeHall(e.target.value as any)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-blue-800"
                    required
                  >
                    <option value="Municipal Hall">Municipal Hall</option>
                    <option value="City Hall">City Hall</option>
                    <option value="Provincial Hall">Provincial Hall</option>
                    <option value="Provincial Capitol">Provincial Capitol</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Desk Officer / Contact Person</label>
                  <input
                    type="text"
                    value={editDeskOfficer}
                    onChange={(e) => setEditDeskOfficer(e.target.value)}
                    placeholder="e.g. Maria Santos (PESO Focal)"
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Operating Hours</label>
                  <input
                    type="text"
                    value={editOperatingHours}
                    onChange={(e) => setEditOperatingHours(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-blue-800"
                  >
                    <option value="Active">Active (Publicly Visible)</option>
                    <option value="Inactive">Inactive (Hidden from Public)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Number</label>
                  <input
                    type="text"
                    value={editContactNumber}
                    onChange={(e) => setEditContactNumber(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    value={editOfficialEmail}
                    onChange={(e) => setEditOfficialEmail(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Physical Address</label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingLocation(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded font-medium hover:bg-slate-50 cursor-pointer"
                  disabled={isSubmittingEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEdit}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-2 rounded font-semibold cursor-pointer shadow-xs"
                >
                  {isSubmittingEdit ? 'Saving Changes...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingLocation && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 bg-red-100 text-red-700 rounded-full shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">Delete OHDOS Location</h4>
                <p className="text-xs text-slate-600 mt-1">
                  Are you sure you want to delete or deactivate this OHDOS location?
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded border border-slate-200 text-xs mb-4 space-y-1">
              <div>
                <span className="text-slate-500">Location:</span> <strong>{deletingLocation.locationName}</strong>
              </div>
              <div>
                <span className="text-slate-500">Municipality/City:</span> <strong>{deletingLocation.municipalityCity}</strong>
              </div>
              <div>
                <span className="text-slate-500">Province:</span> <strong>{deletingLocation.province}</strong>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-900 mb-6">
              <p className="font-semibold mb-0.5">Historical Record Protection</p>
              <p className="leading-relaxed text-[11px]">
                If this OHDOS location is associated with existing referrals or historical case records, it will be safely marked as <strong>Inactive</strong> instead of being removed, keeping all referral audit trails intact.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingLocation(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs rounded font-medium hover:bg-slate-50 cursor-pointer"
                disabled={isSubmittingDelete}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isSubmittingDelete}
                className="bg-red-700 hover:bg-red-800 text-white text-xs px-4 py-2 rounded font-semibold cursor-pointer shadow-xs flex items-center gap-1"
              >
                {isSubmittingDelete ? 'Processing...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
