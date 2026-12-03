/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  MessageCircle,
  ExternalLink,
  Building2,
  FileText,
  Phone,
  RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { FAQ, FAQCategory } from '../../types';

interface FaqPageViewProps {
  onNavigateToServices?: () => void;
  onNavigateToOhdos?: () => void;
  onNavigateToTrack?: () => void;
  onNavigateToChatbot?: () => void;
}

export const FaqPageView: React.FC<FaqPageViewProps> = ({
  onNavigateToServices,
  onNavigateToOhdos,
  onNavigateToTrack,
  onNavigateToChatbot
}) => {
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  // Accordion open IDs set (allows multiple questions expanded simultaneously)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, faqList] = await Promise.all([
        api.getFaqCategories().catch(() => [] as FAQCategory[]),
        api.getFaqs().catch(() => [] as FAQ[])
      ]);
      setCategories(cats);
      setFaqs(faqList);

      // Expand the first 2 questions by default for good initial usability
      if (faqList.length > 0) {
        setExpandedIds(new Set([faqList[0].id, faqList[1]?.id].filter(Boolean)));
      }
    } catch (err: any) {
      console.error('Failed to load FAQs:', err);
      setError(err.message || 'Failed to load FAQs');
    } finally {
      setLoading(false);
    }
  };

  const toggleQuestion = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedIds(new Set(filteredFaqs.map(f => f.id)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  // Filter FAQs based on active category and search keyword
  const filteredFaqs = faqs.filter(faq => {
    const matchesCategory = selectedCategoryId === 'all' || faq.categoryId === selectedCategoryId;
    if (!matchesCategory) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      faq.question.toLowerCase().includes(q) ||
      faq.answer.toLowerCase().includes(q) ||
      (faq.categoryName && faq.categoryName.toLowerCase().includes(q))
    );
  });

  // Group filtered FAQs by category for clean section display
  const groupedFaqs: { category: FAQCategory; items: FAQ[] }[] = [];

  // Order categories according to category.order
  const orderedCategories = [...categories].sort((a, b) => a.order - b.order);

  orderedCategories.forEach(cat => {
    const items = filteredFaqs.filter(f => f.categoryId === cat.id);
    if (items.length > 0) {
      groupedFaqs.push({ category: cat, items });
    }
  });

  // Catch any FAQs with unknown or unassigned categories if any
  const uncategorizedItems = filteredFaqs.filter(
    f => !categories.some(c => c.id === f.categoryId)
  );
  if (uncategorizedItems.length > 0) {
    groupedFaqs.push({
      category: {
        id: 'uncategorized',
        name: 'Additional Information',
        order: 99,
        status: 'Active'
      },
      items: uncategorizedItems
    });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Banner / Header */}
      <div className="mb-8 bg-gradient-to-r from-blue-900 to-slate-900 text-white p-6 sm:p-8 rounded-2xl shadow-sm border border-blue-800/60 relative overflow-hidden">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-semibold mb-3 border border-amber-400/30">
          <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
          <span>Public Knowledge Base</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Frequently Asked Questions (FAQs)
        </h1>
        <p className="text-sm text-blue-100 mt-2 max-w-3xl leading-relaxed">
          Find verified answers to common inquiries about DMW Region XII services, OFW welfare programs, official referrals, agency endorsements, and Helpdesk Offices across SOCCSKSARGEN.
        </p>

        {/* Quick Links */}
        <div className="mt-5 pt-4 border-t border-blue-800/80 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-blue-300 font-medium">Quick Nav:</span>
          {onNavigateToServices && (
            <button
              onClick={onNavigateToServices}
              className="px-2.5 py-1 rounded-lg bg-blue-800/70 hover:bg-blue-700 text-white transition-colors cursor-pointer flex items-center gap-1 border border-blue-700"
            >
              <FileText className="w-3 h-3 text-amber-300" />
              <span>DMW Services</span>
            </button>
          )}
          {onNavigateToOhdos && (
            <button
              onClick={onNavigateToOhdos}
              className="px-2.5 py-1 rounded-lg bg-blue-800/70 hover:bg-blue-700 text-white transition-colors cursor-pointer flex items-center gap-1 border border-blue-700"
            >
              <Building2 className="w-3 h-3 text-emerald-300" />
              <span>Find OHDO Desks</span>
            </button>
          )}
          {onNavigateToTrack && (
            <button
              onClick={onNavigateToTrack}
              className="px-2.5 py-1 rounded-lg bg-blue-800/70 hover:bg-blue-700 text-white transition-colors cursor-pointer flex items-center gap-1 border border-blue-700"
            >
              <Search className="w-3 h-3 text-sky-300" />
              <span>Track My Request</span>
            </button>
          )}
          {onNavigateToChatbot && (
            <button
              onClick={onNavigateToChatbot}
              className="px-2.5 py-1 rounded-lg bg-blue-800/70 hover:bg-blue-700 text-white transition-colors cursor-pointer flex items-center gap-1 border border-blue-700"
            >
              <MessageCircle className="w-3 h-3 text-rose-300" />
              <span>Ask MAYA Assistant</span>
            </button>
          )}
        </div>
      </div>

      {/* Search and Category Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm mb-6 space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search FAQs by question, program keyword (e.g. SPIMS, BPBH, repatriation, endorsement)..."
            className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-800 transition-all text-slate-900"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-3 text-xs text-slate-400 hover:text-slate-600 cursor-pointer font-bold"
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {/* Category Pills & Expand/Collapse All */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">Categories:</span>
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                selectedCategoryId === 'all'
                  ? 'bg-blue-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Topics ({faqs.length})
            </button>
            {categories.map((cat) => {
              const count = faqs.filter(f => f.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    selectedCategoryId === cat.id
                      ? 'bg-blue-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 text-xs">
            <button
              type="button"
              onClick={expandAll}
              className="text-blue-900 hover:text-blue-800 font-semibold hover:underline cursor-pointer"
            >
              Expand All
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={collapseAll}
              className="text-slate-600 hover:text-slate-800 font-medium hover:underline cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm bg-white rounded-2xl border border-slate-200">
          <div className="w-8 h-8 border-2 border-blue-800 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading approved FAQs and knowledge base...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-6 rounded-2xl text-center space-y-2">
          <p className="font-semibold">{error}</p>
          <button
            onClick={loadData}
            className="px-4 py-2 bg-rose-700 text-white rounded-xl text-xs font-bold hover:bg-rose-800 cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      ) : filteredFaqs.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-600 shadow-sm space-y-2">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-2">
            <Search className="w-6 h-6" />
          </div>
          <p className="font-bold text-slate-800 text-base">
            No matching questions found for "{searchQuery}".
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Please try different keywords (such as "repatriation", "programs", "contact", or "hours"), or select another category above. You may also consult with our public chatbot assistant MAYA.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId('all');
              }}
              className="px-3.5 py-1.5 bg-blue-50 text-blue-900 border border-blue-200 rounded-xl text-xs font-bold hover:bg-blue-100 cursor-pointer"
            >
              Reset Filters
            </button>
            {onNavigateToChatbot && (
              <button
                onClick={onNavigateToChatbot}
                className="px-3.5 py-1.5 bg-blue-900 text-white rounded-xl text-xs font-bold hover:bg-blue-800 cursor-pointer flex items-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Ask MAYA</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedFaqs.map(({ category, items }) => (
            <div
              key={category.id}
              className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
            >
              {/* Category Header */}
              <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-blue-950 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-800"></span>
                    <span>{category.name}</span>
                  </h2>
                  {category.description && (
                    <p className="text-xs text-slate-500 mt-0.5 pl-4.5">
                      {category.description}
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-full border border-slate-200 self-start sm:self-auto shrink-0">
                  {items.length} {items.length === 1 ? 'question' : 'questions'}
                </span>
              </div>

              {/* Accordion Questions List */}
              <div className="divide-y divide-slate-100">
                {items.map((faq) => {
                  const isExpanded = expandedIds.has(faq.id);
                  return (
                    <div
                      key={faq.id}
                      className={`transition-colors ${
                        isExpanded ? 'bg-blue-50/20' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      {/* Clickable Question Row */}
                      <button
                        type="button"
                        onClick={() => toggleQuestion(faq.id)}
                        aria-expanded={isExpanded}
                        className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 cursor-pointer focus:outline-none focus:bg-blue-50/40"
                      >
                        <span className="font-semibold text-slate-900 text-sm sm:text-base leading-snug">
                          {faq.question}
                        </span>
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                            isExpanded
                              ? 'bg-blue-900 text-white border-blue-900 rotate-180'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                          aria-hidden="true"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </div>
                      </button>

                      {/* Expandable Answer Content */}
                      {isExpanded && (
                        <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-700 leading-relaxed border-t border-blue-100/60 bg-blue-50/10">
                          <div className="whitespace-pre-line prose prose-sm max-w-none text-slate-800">
                            {faq.answer}
                          </div>

                          {/* Contextual Helpful Action based on Category */}
                          {category.name === 'DMW Programs' && onNavigateToServices && (
                            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
                              <span className="text-[11px] text-slate-500">Need requirements sheet?</span>
                              <button
                                onClick={onNavigateToServices}
                                className="text-xs text-blue-900 hover:text-blue-800 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>Browse DMW Services & Download PDF</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          )}

                          {category.name === 'OHDO Offices' && onNavigateToOhdos && (
                            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
                              <span className="text-[11px] text-slate-500">Need helpdesk locations?</span>
                              <button
                                onClick={onNavigateToOhdos}
                                className="text-xs text-emerald-800 hover:text-emerald-900 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>View Municipal OHDO Directory</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          )}

                          {category.name === 'Referrals and Endorsements' && onNavigateToTrack && (
                            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
                              <span className="text-[11px] text-slate-500">Have a ticket number?</span>
                              <button
                                onClick={onNavigateToTrack}
                                className="text-xs text-amber-800 hover:text-amber-900 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>Go to Track My Request</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Assistance Box */}
      <div className="mt-12 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            Still have questions or need personalized assistance?
          </h3>
          <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
            Our DMW Region XII staff and frontline municipal desk officers are available to evaluate your specific case and guide you through the process.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
          {onNavigateToChatbot && (
            <button
              onClick={onNavigateToChatbot}
              className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4 text-amber-300" />
              <span>Chat with MAYA</span>
            </button>
          )}
          {onNavigateToOhdos && (
            <button
              onClick={onNavigateToOhdos}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold px-4 py-2.5 rounded-xl shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Building2 className="w-4 h-4 text-emerald-700" />
              <span>Find Nearest OHDO Desk</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
