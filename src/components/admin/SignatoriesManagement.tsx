/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  PenTool,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  AlertCircle,
  X,
  Star,
  Building,
  UserCheck
} from 'lucide-react';
import { api } from '../../services/api';
import { AuthorizedSignatory, User } from '../../types';

interface SignatoriesManagementProps {
  currentUser: User;
}

export const SignatoriesManagement: React.FC<SignatoriesManagementProps> = ({ currentUser }) => {
  const [signatories, setSignatories] = useState<AuthorizedSignatory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSignatory, setEditingSignatory] = useState<AuthorizedSignatory | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formOffice, setFormOffice] = useState('');
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSignatories();
  }, []);

  const loadSignatories = async () => {
    setLoading(true);
    try {
      const data = await api.getSignatories();
      setSignatories(data);
    } catch (err: any) {
      console.error('Failed to load signatories:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setFormName('');
    setFormPosition('');
    setFormOffice('Office of the Regional Director – DMW Regional Office XII');
    setFormIsDefault(signatories.length === 0);
    setFormStatus('Active');
    setShowAddModal(true);
  };

  const handleOpenEdit = (sig: AuthorizedSignatory) => {
    setEditingSignatory(sig);
    setFormName(sig.name);
    setFormPosition(sig.position);
    setFormOffice(sig.divisionOffice);
    setFormIsDefault(Boolean(sig.isDefault));
    setFormStatus(sig.status);
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPosition.trim() || !formOffice.trim()) return;

    setIsSubmitting(true);
    try {
      await api.createSignatory({
        name: formName.trim(),
        position: formPosition.trim(),
        divisionOffice: formOffice.trim(),
        isDefault: formIsDefault,
        status: formStatus
      });
      setShowAddModal(false);
      setFeedbackMsg({ type: 'success', text: `Authorized signatory ${formName} successfully created.` });
      await loadSignatories();
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to create signatory');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSignatory || !formName.trim() || !formPosition.trim() || !formOffice.trim()) return;

    setIsSubmitting(true);
    try {
      await api.updateSignatory(editingSignatory.id, {
        name: formName.trim(),
        position: formPosition.trim(),
        divisionOffice: formOffice.trim(),
        isDefault: formIsDefault,
        status: formStatus
      });
      setEditingSignatory(null);
      setFeedbackMsg({ type: 'success', text: `Signatory ${formName} successfully updated.` });
      await loadSignatories();
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to update signatory');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (sig: AuthorizedSignatory) => {
    const nextStatus = sig.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.updateSignatory(sig.id, { status: nextStatus });
      await loadSignatories();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle signatory status');
    }
  };

  const handleSetDefault = async (sig: AuthorizedSignatory) => {
    try {
      await api.updateSignatory(sig.id, { isDefault: true, status: 'Active' });
      await loadSignatories();
    } catch (err: any) {
      alert(err.message || 'Failed to set default signatory');
    }
  };

  const handleDelete = async (sig: AuthorizedSignatory) => {
    if (!confirm(`Are you sure you want to delete or deactivate signatory "${sig.name}"?`)) return;
    try {
      const res = await api.deleteSignatory(sig.id);
      if (res.deactivated) {
        alert(res.message);
      }
      await loadSignatories();
    } catch (err: any) {
      alert(err.message || 'Failed to delete signatory');
    }
  };

  // Filtered list
  const filtered = signatories.filter(s => {
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.position.toLowerCase().includes(q) ||
      s.divisionOffice.toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-blue-900 uppercase tracking-wide">
            Admin → Settings → Authorized Signatories
          </div>
          <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
            <PenTool className="w-4 h-4 text-blue-900" />
            <span>Authorized Signatories for Official Documents & Letters</span>
          </h3>
          <p className="text-xs text-slate-500">
            Configure official signatories (e.g. Regional Director, Division Chiefs) used on printable DMW Region XII Endorsement Letters.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded cursor-pointer flex items-center gap-1 self-start sm:self-auto shadow-2xs"
        >
          <Plus className="w-4 h-4" /> Add Signatory
        </button>
      </div>

      {feedbackMsg && (
        <div className="mx-4 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Information Banner */}
      <div className="m-4 p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs text-blue-950 flex items-start gap-2.5">
        <UserCheck className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold">Official Government Letter Signatory Rule:</p>
          <p className="text-[11px] text-blue-900 leading-relaxed">
            Per DMW standards, official Endorsement Letters automatically use the active signatory configured here. The system will never invent a fictitious signatory name or position. Ensure at least one signatory is marked as <strong>Active</strong>.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-white flex flex-col sm:flex-row gap-2 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search by name, position, or office..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-blue-800 outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="text-xs border border-slate-300 rounded px-2.5 py-1.5 bg-white focus:ring-1 focus:ring-blue-800 outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses ({signatories.length})</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
            <tr>
              <th className="p-3">Signatory Name</th>
              <th className="p-3">Official Position</th>
              <th className="p-3">Division / Office</th>
              <th className="p-3">Default</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  Loading authorized signatories...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  No authorized signatories found. Click <strong>Add Signatory</strong> to create one.
                </td>
              </tr>
            ) : (
              filtered.map(sig => (
                <tr key={sig.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3">
                    <div className="font-bold text-slate-900 text-xs sm:text-sm">{sig.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">ID: {sig.id}</div>
                  </td>
                  <td className="p-3 font-semibold text-slate-800">
                    {sig.position}
                  </td>
                  <td className="p-3 text-slate-600 max-w-xs truncate">
                    {sig.divisionOffice}
                  </td>
                  <td className="p-3">
                    {sig.isDefault ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-600" />
                        Default
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSetDefault(sig)}
                        className="text-[11px] text-slate-500 hover:text-blue-900 underline cursor-pointer"
                        title="Set as default signatory for official letters"
                      >
                        Set as Default
                      </button>
                    )}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      sig.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-300'
                    }`}>
                      {sig.status}
                    </span>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleToggleStatus(sig)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                          sig.status === 'Inactive'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        {sig.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                      </button>
                      <button
                        onClick={() => handleOpenEdit(sig)}
                        className="px-2.5 py-1 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer transition-colors flex items-center gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(sig)}
                        className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                        title="Delete or safely deactivate signatory"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Add Signatory */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Add Authorized Signatory</h4>
                <p className="text-xs text-slate-500">Configure new official signatory for DMW Region XII</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdd} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name & Honorifics *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Atty. Raden C. Marquez"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Position *</label>
                <input
                  type="text"
                  required
                  value={formPosition}
                  onChange={e => setFormPosition(e.target.value)}
                  placeholder="e.g. Regional Director"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Division / Office *</label>
                <input
                  type="text"
                  required
                  value={formOffice}
                  onChange={e => setFormOffice(e.target.value)}
                  placeholder="e.g. Office of the Regional Director – DMW Regional Office XII"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value as any)}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex items-center pt-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsDefault}
                      onChange={e => setFormIsDefault(e.target.checked)}
                      className="rounded border-slate-300 text-blue-900 focus:ring-blue-800 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-700">Set as Default Signatory</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={isSubmitting}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-1.5 rounded font-semibold cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Signatory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Signatory */}
      {editingSignatory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-md w-full border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Edit Authorized Signatory</h4>
                <p className="text-xs text-slate-500">Update official signatory: {editingSignatory.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSignatory(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name & Honorifics *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Atty. Raden C. Marquez"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Position *</label>
                <input
                  type="text"
                  required
                  value={formPosition}
                  onChange={e => setFormPosition(e.target.value)}
                  placeholder="e.g. Regional Director"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Division / Office *</label>
                <input
                  type="text"
                  required
                  value={formOffice}
                  onChange={e => setFormOffice(e.target.value)}
                  placeholder="e.g. Office of the Regional Director – DMW Regional Office XII"
                  className="w-full border border-slate-300 p-2 rounded focus:ring-1 focus:ring-blue-800 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value as any)}
                    className="w-full border border-slate-300 p-2 rounded bg-white focus:ring-1 focus:ring-blue-800 outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex items-center pt-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsDefault}
                      onChange={e => setFormIsDefault(e.target.checked)}
                      className="rounded border-slate-300 text-blue-900 focus:ring-blue-800 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-700">Set as Default Signatory</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSignatory(null)}
                  disabled={isSubmitting}
                  className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-blue-800 hover:bg-blue-700 text-white px-4 py-1.5 rounded font-semibold cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
