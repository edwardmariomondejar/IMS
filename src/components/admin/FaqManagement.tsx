/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  Plus,
  Edit2,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  FolderPlus,
  Layers,
  ArrowUpDown,
  Eye,
  EyeOff,
  X,
  RefreshCw,
  Folder
} from 'lucide-react';
import { api } from '../../services/api';
import { FAQ, FAQCategory } from '../../types';

export const FaqManagement: React.FC = () => {
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filter state
  const [activeTab, setActiveTab] = useState<'faqs' | 'categories'>('faqs');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // FAQ Modal state (Create / Edit)
  const [isFaqModalOpen, setIsFaqModalOpen] = useState<boolean>(false);
  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null);
  const [faqFormQuestion, setFaqFormQuestion] = useState<string>('');
  const [faqFormAnswer, setFaqFormAnswer] = useState<string>('');
  const [faqFormCategoryId, setFaqFormCategoryId] = useState<string>('');
  const [faqFormOrder, setFaqFormOrder] = useState<number>(1);
  const [faqFormStatus, setFaqFormStatus] = useState<'Published' | 'Draft' | 'Archived'>('Published');
  const [isSubmittingFaq, setIsSubmittingFaq] = useState<boolean>(false);

  // Category Modal state (Create / Edit)
  const [isCatModalOpen, setIsCatModalOpen] = useState<boolean>(false);
  const [editingCategory, setEditingCategory] = useState<FAQCategory | null>(null);
  const [catFormName, setCatFormName] = useState<string>('');
  const [catFormDescription, setCatFormDescription] = useState<string>('');
  const [catFormOrder, setCatFormOrder] = useState<number>(1);
  const [catFormStatus, setCatFormStatus] = useState<'Active' | 'Inactive'>('Active');
  const [isSubmittingCat, setIsSubmittingCat] = useState<boolean>(false);

  // Delete modal state
  const [deletingFaq, setDeletingFaq] = useState<FAQ | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<FAQCategory | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, faqList] = await Promise.all([
        api.getFaqCategories(),
        api.getFaqs()
      ]);
      setCategories(cats);
      setFaqs(faqList);
    } catch (err: any) {
      console.error('Failed to load FAQ management data:', err);
      setError(err.message || 'Failed to load FAQ management data');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);
  };

  // Open Create FAQ
  const handleOpenCreateFaq = () => {
    setEditingFaq(null);
    setFaqFormQuestion('');
    setFaqFormAnswer('');
    setFaqFormCategoryId(categories[0]?.id || '');
    setFaqFormOrder(faqs.length + 1);
    setFaqFormStatus('Published');
    setIsFaqModalOpen(true);
  };

  // Open Edit FAQ
  const handleOpenEditFaq = (faq: FAQ) => {
    setEditingFaq(faq);
    setFaqFormQuestion(faq.question);
    setFaqFormAnswer(faq.answer);
    setFaqFormCategoryId(faq.categoryId);
    setFaqFormOrder(faq.order);
    setFaqFormStatus(faq.status);
    setIsFaqModalOpen(true);
  };

  // Save FAQ
  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqFormQuestion.trim() || !faqFormAnswer.trim() || !faqFormCategoryId) {
      alert('Please fill in question, answer, and select a category.');
      return;
    }

    setIsSubmittingFaq(true);
    try {
      if (editingFaq) {
        await api.updateFaq(editingFaq.id, {
          question: faqFormQuestion.trim(),
          answer: faqFormAnswer.trim(),
          categoryId: faqFormCategoryId,
          order: faqFormOrder,
          status: faqFormStatus
        });
        showNotification('FAQ updated successfully.');
      } else {
        await api.createFaq({
          question: faqFormQuestion.trim(),
          answer: faqFormAnswer.trim(),
          categoryId: faqFormCategoryId,
          order: faqFormOrder,
          status: faqFormStatus
        });
        showNotification('New FAQ question created and saved.');
      }
      setIsFaqModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save FAQ');
    } finally {
      setIsSubmittingFaq(false);
    }
  };

  // Quick toggle FAQ publish status
  const handleToggleFaqStatus = async (faq: FAQ) => {
    const nextStatus = faq.status === 'Published' ? 'Draft' : 'Published';
    try {
      await api.updateFaq(faq.id, { status: nextStatus });
      showNotification(`FAQ status changed to ${nextStatus}.`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update FAQ status');
    }
  };

  // Delete FAQ
  const handleConfirmDeleteFaq = async () => {
    if (!deletingFaq) return;
    try {
      await api.deleteFaq(deletingFaq.id);
      showNotification('FAQ deleted successfully.');
      setDeletingFaq(null);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete FAQ');
    }
  };

  // Open Create Category
  const handleOpenCreateCategory = () => {
    setEditingCategory(null);
    setCatFormName('');
    setCatFormDescription('');
    setCatFormOrder(categories.length + 1);
    setCatFormStatus('Active');
    setIsCatModalOpen(true);
  };

  // Open Edit Category
  const handleOpenEditCategory = (cat: FAQCategory) => {
    setEditingCategory(cat);
    setCatFormName(cat.name);
    setCatFormDescription(cat.description || '');
    setCatFormOrder(cat.order);
    setCatFormStatus(cat.status);
    setIsCatModalOpen(true);
  };

  // Save Category
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catFormName.trim()) {
      alert('Please enter category name.');
      return;
    }

    setIsSubmittingCat(true);
    try {
      if (editingCategory) {
        await api.updateFaqCategory(editingCategory.id, {
          name: catFormName.trim(),
          description: catFormDescription.trim(),
          order: catFormOrder,
          status: catFormStatus
        });
        showNotification('FAQ category updated successfully.');
      } else {
        await api.createFaqCategory({
          name: catFormName.trim(),
          description: catFormDescription.trim(),
          order: catFormOrder,
          status: catFormStatus
        });
        showNotification('New FAQ category created.');
      }
      setIsCatModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save FAQ category');
    } finally {
      setIsSubmittingCat(false);
    }
  };

  // Quick toggle category status
  const handleToggleCatStatus = async (cat: FAQCategory) => {
    const nextStatus = cat.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.updateFaqCategory(cat.id, { status: nextStatus });
      showNotification(`Category status updated to ${nextStatus}.`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update category status');
    }
  };

  // Delete Category
  const handleConfirmDeleteCategory = async () => {
    if (!deletingCategory) return;
    try {
      await api.deleteFaqCategory(deletingCategory.id);
      showNotification('Category removed successfully.');
      setDeletingCategory(null);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete category');
    }
  };

  // Filter FAQs
  const filteredFaqs = faqs.filter(f => {
    if (filterCategory !== 'all' && f.categoryId !== filterCategory) return false;
    if (filterStatus !== 'all' && f.status !== filterStatus) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      const matchQ = f.question.toLowerCase().includes(q);
      const matchA = f.answer.toLowerCase().includes(q);
      const matchC = f.categoryName?.toLowerCase().includes(q);
      if (!matchQ && !matchA && !matchC) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-300 text-rose-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={loadData}
            className="underline font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Header and Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="text-[11px] font-semibold text-blue-900 uppercase tracking-wider">
            Admin → Settings → Frequently Asked Questions (FAQs)
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
            FAQ Content Management
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage approved questions, answers, display order, categories, and publication status displayed on the public FAQ knowledge base.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'faqs' ? (
            <button
              onClick={handleOpenCreateFaq}
              className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              <span>+ Add Question</span>
            </button>
          ) : (
            <button
              onClick={handleOpenCreateCategory}
              className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <FolderPlus className="w-4 h-4 text-amber-300" />
              <span>+ Add Category</span>
            </button>
          )}

          <button
            onClick={loadData}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-xl transition-colors cursor-pointer"
            title="Refresh FAQ catalog"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mode Navigation Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('faqs')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'faqs'
              ? 'bg-blue-900 text-white shadow-2xs'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Questions & Answers ({faqs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'categories'
              ? 'bg-blue-900 text-white shadow-2xs'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Categories ({categories.length})</span>
        </button>
      </div>

      {/* --- TAB 1: FAQS LIST --- */}
      {activeTab === 'faqs' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search questions or answers..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="border border-slate-300 rounded-xl px-2.5 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="border border-slate-300 rounded-xl px-2.5 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
              >
                <option value="all">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          {/* FAQs Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 w-16 text-center">Order</th>
                    <th className="py-3 px-4">Question & Answer Preview</th>
                    <th className="py-3 px-4 w-44">Category</th>
                    <th className="py-3 px-4 w-28 text-center">Status</th>
                    <th className="py-3 px-4 w-36 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Loading FAQ records...
                      </td>
                    </tr>
                  ) : filteredFaqs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No questions found matching the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredFaqs.map((faq) => {
                      return (
                        <tr key={faq.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-500">
                            {faq.order}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 text-sm mb-1">
                              {faq.question}
                            </div>
                            <div className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                              {faq.answer}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-semibold text-[11px] border border-slate-200">
                              <Folder className="w-3 h-3 text-slate-400" />
                              <span>{faq.categoryName || 'General'}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => handleToggleFaqStatus(faq)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                                faq.status === 'Published'
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : faq.status === 'Draft'
                                  ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                              }`}
                              title="Click to toggle publish status"
                            >
                              {faq.status}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleOpenEditFaq(faq)}
                                className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer transition-colors"
                                title="Edit Question"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeletingFaq(faq)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                title="Delete Question"
                              >
                                <Trash2 className="w-4 h-4" />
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
        </div>
      )}

      {/* --- TAB 2: CATEGORIES LIST --- */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 w-16 text-center">Order</th>
                  <th className="py-3 px-4 w-60">Category Name</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 w-24 text-center">Questions</th>
                  <th className="py-3 px-4 w-28 text-center">Status</th>
                  <th className="py-3 px-4 w-32 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => {
                  const count = faqs.filter(f => f.categoryId === cat.id).length;
                  return (
                    <tr key={cat.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-500">
                        {cat.order}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 text-sm">
                        {cat.name}
                      </td>
                      <td className="py-3 px-4 text-slate-500 leading-relaxed text-xs">
                        {cat.description || '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-blue-900">
                        {count}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleToggleCatStatus(cat)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                            cat.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          }`}
                          title="Click to toggle Active / Inactive"
                        >
                          {cat.status}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditCategory(cat)}
                            className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer transition-colors"
                            title="Edit Category"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingCategory(cat)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                            title="Delete Category"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- CREATE / EDIT FAQ MODAL --- */}
      {isFaqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full border border-slate-200 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-900" />
                <span>{editingFaq ? 'Edit FAQ Question' : 'Create New FAQ Question'}</span>
              </h3>
              <button
                onClick={() => setIsFaqModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFaq} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  FAQ Category <span className="text-rose-600">*</span>
                </label>
                <select
                  required
                  value={faqFormCategoryId}
                  onChange={(e) => setFaqFormCategoryId(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
                >
                  <option value="" disabled>Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.status === 'Inactive' ? '(Inactive Category)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Question <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={faqFormQuestion}
                  onChange={(e) => setFaqFormQuestion(e.target.value)}
                  placeholder="e.g. What is the AKSYON Fund?"
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Answer <span className="text-rose-600">*</span>
                </label>
                <textarea
                  required
                  rows={6}
                  value={faqFormAnswer}
                  onChange={(e) => setFaqFormAnswer(e.target.value)}
                  placeholder="Enter the official, verified answer to this question..."
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-800 font-sans leading-relaxed"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Tip: Line breaks and bullet points (•) will be preserved in the public accordion answer.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={faqFormOrder}
                    onChange={(e) => setFaqFormOrder(parseInt(e.target.value) || 1)}
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Publication Status
                  </label>
                  <select
                    value={faqFormStatus}
                    onChange={(e) => setFaqFormStatus(e.target.value as any)}
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
                  >
                    <option value="Published">Published (Visible on Website)</option>
                    <option value="Draft">Draft (Internal Only)</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsFaqModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingFaq}
                  className="px-5 py-2 bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                >
                  {isSubmittingFaq ? 'Saving...' : editingFaq ? 'Update Question' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- CREATE / EDIT CATEGORY MODAL --- */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-blue-900" />
                <span>{editingCategory ? 'Edit Category' : 'Create FAQ Category'}</span>
              </h3>
              <button
                onClick={() => setIsCatModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Category Name <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={catFormName}
                  onChange={(e) => setCatFormName(e.target.value)}
                  placeholder="e.g. OFW Assistance"
                  className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={catFormDescription}
                  onChange={(e) => setCatFormDescription(e.target.value)}
                  placeholder="Short overview of what topics this category covers..."
                  className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={catFormOrder}
                    onChange={(e) => setCatFormOrder(parseInt(e.target.value) || 1)}
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={catFormStatus}
                    onChange={(e) => setCatFormStatus(e.target.value as any)}
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCat}
                  className="px-5 py-2 bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                >
                  {isSubmittingCat ? 'Saving...' : editingCategory ? 'Update Category' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- CONFIRM DELETE FAQ MODAL --- */}
      {deletingFaq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full border border-slate-200 shadow-2xl text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-base">
              Delete FAQ Question?
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-slate-900">"{deletingFaq.question}"</span>? This will remove it from the knowledge base.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeletingFaq(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteFaq}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- CONFIRM DELETE CATEGORY MODAL --- */}
      {deletingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full border border-slate-200 shadow-2xl text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-base">
              Delete FAQ Category?
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-slate-900">"{deletingCategory.name}"</span>? Only categories without active questions can be deleted.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeletingCategory(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteCategory}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
