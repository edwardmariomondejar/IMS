/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Building2,
  Phone,
  Mail,
  Info,
  Tag,
  Plus,
  Edit2,
  Trash2,
  X,
  CheckCircle,
  AlertCircle,
  Search,
  Filter,
  Users,
  Eye,
  EyeOff,
  UserCheck
} from 'lucide-react';
import { Activity, ActivityType, ActivityStatus, User } from '../../types';
import { api } from '../../services/api';

interface CalendarOfActivitiesViewProps {
  currentUser: User | null;
  onNavigateHome?: () => void;
}

const ACTIVITY_TYPES: ActivityType[] = [
  'Job Fair',
  'Pre-Employment Orientation Seminar (PEOS)',
  'Pre-Departure Orientation Seminar (PDOS)',
  'Reintegration / Livelihood Forum',
  'Anti-Illegal Recruitment Campaign',
  'Community Outreach / Consultation',
  'Financial Literacy / Workshop',
  'Other'
];

export const CalendarOfActivitiesView: React.FC<CalendarOfActivitiesViewProps> = ({
  currentUser,
  onNavigateHome
}) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Selected date / month state
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [selectedFilterType, setSelectedFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Ownership & status filter for authorized users: 'all' | 'mine' | 'drafts'
  const [activityViewFilter, setActivityViewFilter] = useState<'all' | 'mine' | 'drafts'>('all');

  // Modal state for Authorized Activity Management
  const [showAddEditModal, setShowAddEditModal] = useState<boolean>(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<string>('Job Fair');
  const [formDate, setFormDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('');
  const [formEndTime, setFormEndTime] = useState('');
  const [formVenue, setFormVenue] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formOrganizingOffice, setFormOrganizingOffice] = useState('');
  const [formContactInfo, setFormContactInfo] = useState('');
  const [formRegistrationInfo, setFormRegistrationInfo] = useState('');
  const [formStatus, setFormStatus] = useState<ActivityStatus>('Published');

  // Check if current user is authorized to manage activities
  const isAuthorized = useMemo(() => {
    if (!currentUser) return false;
    return (
      currentUser.role === 'DMW Personnel' ||
      currentUser.role === 'OHDOS' ||
      currentUser.role === 'Administrator'
    );
  }, [currentUser]);

  // Check if current user owns the activity
  const isOwnerOfActivity = (act: Activity): boolean => {
    if (!currentUser) return false;
    return (
      act.created_by === currentUser.id ||
      act.createdByUserId === currentUser.id ||
      act.createdBy === currentUser.id
    );
  };

  // Check if current user is authorized to edit the activity
  const canEditActivity = (act: Activity): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'Administrator') return true;
    if (currentUser.role === 'OHDOS' || currentUser.role === 'DMW Personnel') {
      return isOwnerOfActivity(act);
    }
    return false;
  };

  // Check if current user can publish or unpublish the activity
  const canPublishOrUnpublish = (act: Activity): boolean => {
    return canEditActivity(act);
  };

  // Check if current user can delete the activity
  const canDeleteActivity = (act: Activity): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'Administrator') return true;
    if (currentUser.role === 'OHDOS' || currentUser.role === 'DMW Personnel') {
      return isOwnerOfActivity(act);
    }
    return false;
  };

  const loadActivities = async () => {
    setLoading(true);
    setError(null);
    try {
      if (isAuthorized) {
        const data = await api.getAllActivities();
        setActivities(data);
      } else {
        const data = await api.getPublicActivities();
        setActivities(data);
      }
    } catch (err: any) {
      console.error('Failed to load activities', err);
      setError(err.message || 'Unable to load Calendar of Activities');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, [isAuthorized]);

  // Filter activities: public view only displays Published activities
  const displayedActivities = useMemo(() => {
    return activities.filter((act) => {
      // Security rule: if not authorized, strictly ensure status === 'Published'
      if (!isAuthorized && act.status !== 'Published') {
        return false;
      }

      // Role-based view filtering for authorized users
      if (isAuthorized && currentUser) {
        if (activityViewFilter === 'mine') {
          if (!isOwnerOfActivity(act)) return false;
        } else if (activityViewFilter === 'drafts') {
          if (act.status !== 'Draft') return false;
        } else {
          // 'all': if currentUser is not Administrator, drafts created by others remain private
          if (act.status === 'Draft' && currentUser.role !== 'Administrator' && !isOwnerOfActivity(act)) {
            return false;
          }
        }
      }

      if (selectedFilterType !== 'all' && act.activityType !== selectedFilterType) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = act.title.toLowerCase().includes(q);
        const matchVenue = act.venue.toLowerCase().includes(q);
        const matchDesc = act.description.toLowerCase().includes(q);
        const matchOffice = act.organizingOffice.toLowerCase().includes(q);
        if (!matchTitle && !matchVenue && !matchDesc && !matchOffice) return false;
      }

      return true;
    });
  }, [activities, isAuthorized, currentUser, activityViewFilter, selectedFilterType, searchQuery]);

  // Month navigation helpers
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Calendar matrix calculation
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 (Sun) to 6 (Sat)
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    const days: {
      dayNumber: number;
      dateString: string;
      isCurrentMonth: boolean;
      isToday: boolean;
      activities: Activity[];
    }[] = [];

    const todayStr = new Date().toISOString().split('T')[0];

    // Previous month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevMonthTotalDays - i;
      const prevM = month === 0 ? 12 : month;
      const prevY = month === 0 ? year - 1 : year;
      const dStr = `${prevY}-${String(prevM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateString: dStr,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        activities: displayedActivities.filter((a) => a.date === dStr)
      });
    }

    // Current month days
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateString: dStr,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        activities: displayedActivities.filter((a) => a.date === dStr)
      });
    }

    // Next month padding to fill a complete 35 or 42 grid
    const remaining = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = month === 11 ? 1 : month + 2;
      const nextY = month === 11 ? year + 1 : year;
      const dStr = `${nextY}-${String(nextM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateString: dStr,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        activities: displayedActivities.filter((a) => a.date === dStr)
      });
    }

    return days;
  }, [year, month, displayedActivities]);

  // Format date readable
  const formatReadableDate = (dateStr: string) => {
    try {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const formatTimeRange = (start?: string, end?: string) => {
    if (!start && !end) return 'Time TBA';
    const formatTime = (t: string) => {
      if (!t) return '';
      const [h, m] = t.split(':').map(Number);
      if (isNaN(h)) return t;
      const period = h >= 12 ? 'PM' : 'AM';
      const hours12 = h % 12 || 12;
      return `${hours12}:${String(m || 0).padStart(2, '0')} ${period}`;
    };
    if (start && end) return `${formatTime(start)} – ${formatTime(end)}`;
    if (start) return `Starts at ${formatTime(start)}`;
    return `Ends at ${formatTime(end!)}`;
  };

  // Open modal for adding activity
  const handleOpenAdd = () => {
    setEditingActivity(null);
    setFormTitle('');
    setFormType('Job Fair');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormStartTime('09:00');
    setFormEndTime('16:00');
    setFormVenue('');
    setFormDescription('');
    setFormOrganizingOffice(
      currentUser?.role === 'OHDOS'
        ? (currentUser.ohdoName || 'LGU OFW Help Desk Office')
        : (currentUser?.division ? `DMW Region XII - ${currentUser.division} Division` : 'DMW Region XII Regional Office')
    );
    setFormContactInfo(currentUser?.email || currentUser?.officeEmailAddress || '');
    setFormRegistrationInfo('');
    setFormStatus('Published');
    setFormError(null);
    setShowAddEditModal(true);
  };

  // Open modal for editing
  const handleOpenEdit = (act: Activity) => {
    if (!canEditActivity(act)) {
      alert('You are only authorized to edit activities you created.');
      return;
    }
    setEditingActivity(act);
    setFormTitle(act.title);
    setFormType(act.activityType);
    setFormDate(act.date);
    setFormStartTime(act.startTime || '');
    setFormEndTime(act.endTime || '');
    setFormVenue(act.venue);
    setFormDescription(act.description || '');
    setFormOrganizingOffice(act.organizingOffice || '');
    setFormContactInfo(act.contactInfo || '');
    setFormRegistrationInfo(act.registrationInfo || '');
    setFormStatus(act.status);
    setFormError(null);
    setShowAddEditModal(true);
  };

  // Submit Activity Form (Add / Edit) with explicit status option
  const executeFormSubmit = async (targetStatus?: ActivityStatus) => {
    if (!formTitle.trim()) {
      setFormError('Please enter an Activity Title.');
      return;
    }
    if (!formDate.trim()) {
      setFormError('Please select a Date.');
      return;
    }
    if (!formVenue.trim()) {
      setFormError('Please specify the Venue / Location.');
      return;
    }

    setFormSubmitting(true);
    setFormError(null);

    const chosenStatus = targetStatus || formStatus;

    const payload = {
      title: formTitle.trim(),
      activityType: formType,
      date: formDate.trim(),
      startTime: formStartTime.trim(),
      endTime: formEndTime.trim(),
      venue: formVenue.trim(),
      description: formDescription.trim(),
      organizingOffice: formOrganizingOffice.trim(),
      contactInfo: formContactInfo.trim(),
      registrationInfo: formRegistrationInfo.trim(),
      status: chosenStatus
    };

    try {
      if (editingActivity) {
        const updated = await api.updateActivity(editingActivity.id, payload);
        setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        if (selectedActivity?.id === updated.id) {
          setSelectedActivity(updated);
        }
      } else {
        const created = await api.createActivity(payload);
        setActivities((prev) => [created, ...prev]);
        setSelectedActivity(created);
      }
      setShowAddEditModal(false);
    } catch (err: any) {
      setFormError(err.message || 'Failed to save activity');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeFormSubmit();
  };

  // Quick Publish
  const handlePublishActivity = async (act: Activity) => {
    if (!canPublishOrUnpublish(act)) {
      alert('You are not authorized to publish this activity.');
      return;
    }
    try {
      const updated = await api.publishActivity(act.id);
      setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      if (selectedActivity?.id === act.id) {
        setSelectedActivity(updated);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to publish activity');
    }
  };

  // Quick Unpublish (Move to Draft)
  const handleUnpublishActivity = async (act: Activity) => {
    if (!canPublishOrUnpublish(act)) {
      alert('You are not authorized to unpublish this activity.');
      return;
    }
    if (!window.confirm(`Unpublish "${act.title}"? This activity will be saved as Draft and hidden from public view.`)) {
      return;
    }
    try {
      const updated = await api.unpublishActivity(act.id);
      setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      if (selectedActivity?.id === act.id) {
        setSelectedActivity(updated);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to unpublish activity');
    }
  };

  // Delete Activity
  const handleDeleteActivity = async (act: Activity) => {
    if (!canDeleteActivity(act)) {
      alert('You are only authorized to delete activities you created.');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete the activity: "${act.title}"?`)) {
      return;
    }
    try {
      await api.deleteActivity(act.id);
      setActivities((prev) => prev.filter((a) => a.id !== act.id));
      if (selectedActivity?.id === act.id) {
        setSelectedActivity(null);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete activity');
    }
  };

  // Count my activities and drafts for authorized user badges
  const myActivitiesCount = useMemo(() => {
    if (!currentUser) return 0;
    return activities.filter((a) => isOwnerOfActivity(a)).length;
  }, [activities, currentUser]);

  const myDraftsCount = useMemo(() => {
    if (!currentUser) return 0;
    if (currentUser.role === 'Administrator') {
      return activities.filter((a) => a.status === 'Draft').length;
    }
    return activities.filter((a) => a.status === 'Draft' && isOwnerOfActivity(a)).length;
  }, [activities, currentUser]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Header Banner */}
      <div className="mb-6 bg-gradient-to-r from-blue-900 via-blue-950 to-slate-900 text-white p-6 sm:p-8 rounded-2xl shadow-sm border border-blue-800/60 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-3">
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>
                {isAuthorized
                  ? `Activity Management • ${currentUser?.role}`
                  : 'Public Calendar of Activities • DMW Region XII'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Calendar of Activities
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-blue-100 max-w-2xl leading-relaxed">
              {isAuthorized
                ? 'Create, manage, and publish official DMW regional job fairs, PEOS seminars, reintegration forums, and community consultations.'
                : 'Stay updated with scheduled DMW regional job fairs, Pre-Employment Orientation Seminars (PEOS), reintegration forums, livelihood programs, and community consultations across SOCCSKSARGEN.'}
            </p>
          </div>

          {/* Authorized User Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {isAuthorized && (
              <button
                id="btn-add-activity"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition-all duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Activity</span>
              </button>
            )}
            {onNavigateHome && (
              <button
                onClick={onNavigateHome}
                className="text-xs text-blue-200 hover:text-white px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                {currentUser ? 'Return to Dashboard' : 'Back to Home'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Authorized User View Switcher & Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm mb-6 space-y-4">
        {isAuthorized && (
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">
                View:
              </span>
              <button
                onClick={() => setActivityViewFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activityViewFilter === 'all'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All Published ({activities.filter((a) => a.status === 'Published').length})
              </button>
              <button
                onClick={() => setActivityViewFilter('mine')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activityViewFilter === 'mine'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>
                  {currentUser?.role === 'OHDOS' ? 'My Desk Activities' : 'My Activities'} ({myActivitiesCount})
                </span>
              </button>
              <button
                onClick={() => setActivityViewFilter('drafts')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activityViewFilter === 'drafts'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                <span>Drafts (Unpublished)</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200 text-amber-950 font-extrabold">
                  {myDraftsCount}
                </span>
              </button>
            </div>

            <div className="text-xs text-slate-500">
              Logged in as: <strong className="text-slate-800">{currentUser?.fullName}</strong> ({currentUser?.role})
            </div>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search activity by title, venue, or division..."
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-slate-800"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={selectedFilterType}
                onChange={(e) => setSelectedFilterType(e.target.value)}
                className="py-2 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-800"
              >
                <option value="all">All Activity Types</option>
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Public view notice */}
          {!currentUser && (
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 self-center">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Showing officially published DMW activities</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Calendar on Left, Selected / Upcoming Details on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendar View (8 Cols on large) */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white border border-slate-200 rounded-2xl shadow-sm p-4 sm:p-6">
          {/* Calendar Controls */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {monthNames[month]} {year}
              </h2>
              <button
                onClick={handleToday}
                className="px-2.5 py-1 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer"
              >
                Today
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevMonth}
                aria-label="Previous Month"
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={handleNextMonth}
                aria-label="Next Month"
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Days of week header */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Calendar Day Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {calendarDays.map((cd, index) => {
              const hasActivities = cd.activities.length > 0;
              const isSelected = selectedActivity && cd.activities.some((a) => a.id === selectedActivity.id);

              return (
                <div
                  key={`${cd.dateString}-${index}`}
                  className={`min-h-[72px] sm:min-h-[96px] p-1.5 sm:p-2 rounded-xl border transition-all flex flex-col justify-between ${
                    cd.isCurrentMonth
                      ? 'bg-white border-slate-200/90 text-slate-900'
                      : 'bg-slate-50/60 border-slate-100 text-slate-400'
                  } ${
                    cd.isToday
                      ? 'ring-2 ring-blue-600 ring-offset-1 bg-blue-50/30'
                      : ''
                  } ${
                    isSelected ? 'border-amber-400 bg-amber-50/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full ${
                        cd.isToday
                          ? 'bg-blue-900 text-white'
                          : cd.isCurrentMonth
                          ? 'text-slate-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {cd.dayNumber}
                    </span>

                    {hasActivities && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800">
                        {cd.activities.length}
                      </span>
                    )}
                  </div>

                  {/* Activity indicators */}
                  <div className="mt-1 space-y-1">
                    {cd.activities.slice(0, 2).map((act) => (
                      <button
                        key={act.id}
                        onClick={() => setSelectedActivity(act)}
                        className={`w-full text-left truncate px-1.5 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer block ${
                          selectedActivity?.id === act.id
                            ? 'bg-blue-900 text-white font-bold'
                            : act.status === 'Draft'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200'
                        }`}
                        title={`${act.title} (${act.startTime || ''})`}
                      >
                        {act.title}
                      </button>
                    ))}
                    {cd.activities.length > 2 && (
                      <span className="text-[9px] text-blue-700 font-bold block text-center">
                        +{cd.activities.length - 2} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Activity Details & List View (4 Cols on large) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* Selected Activity Detail Box */}
          {selectedActivity ? (
            <div className="bg-white border-2 border-blue-900/30 rounded-2xl shadow-sm p-5 sm:p-6 relative">
              <div className="flex items-start justify-between gap-3 mb-3">
                <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-200">
                  {selectedActivity.activityType}
                </span>

                <div className="flex items-center gap-1.5">
                  {selectedActivity.status === 'Draft' ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                      Draft (Private)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Published
                    </span>
                  )}

                  {/* Actions for Authorized Users */}
                  {isAuthorized && canEditActivity(selectedActivity) && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(selectedActivity)}
                        className="p-1.5 text-slate-500 hover:text-blue-900 hover:bg-blue-50 rounded-lg cursor-pointer transition-colors"
                        title="Edit Activity"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {canDeleteActivity(selectedActivity) && (
                        <button
                          onClick={() => handleDeleteActivity(selectedActivity)}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                          title="Delete Activity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    onClick={() => setSelectedActivity(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                    title="Close Details"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-bold text-slate-900 mb-3 leading-snug">
                {selectedActivity.title}
              </h3>

              {/* Creator Attribution for Authorized View */}
              {isAuthorized && (
                <div className="mb-3 p-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] flex items-center justify-between">
                  <div className="text-slate-600">
                    <span>Created by: </span>
                    <strong className="text-slate-800">{selectedActivity.createdByName}</strong>
                    <span className="text-slate-500"> ({selectedActivity.createdByUserRole})</span>
                  </div>
                  {isOwnerOfActivity(selectedActivity) && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-900">
                      Your Activity
                    </span>
                  )}
                </div>
              )}

              {/* Quick Publish / Unpublish Buttons for Activity Owner or Admin */}
              {isAuthorized && canPublishOrUnpublish(selectedActivity) && (
                <div className="mb-3 flex items-center gap-2">
                  {selectedActivity.status === 'Draft' ? (
                    <button
                      onClick={() => handlePublishActivity(selectedActivity)}
                      className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Publish to Public Calendar</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUnpublishActivity(selectedActivity)}
                      className="w-full py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-300 cursor-pointer transition-colors"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Unpublish (Revert to Draft)</span>
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-3 text-xs text-slate-700 border-t border-slate-100 pt-3">
                <div className="flex items-start gap-2.5">
                  <CalendarIcon className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900">Date:</span>{' '}
                    <span>{formatReadableDate(selectedActivity.date)}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900">Time:</span>{' '}
                    <span>{formatTimeRange(selectedActivity.startTime, selectedActivity.endTime)}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900">Venue / Location:</span>{' '}
                    <span>{selectedActivity.venue}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900">Organizing Office / Division:</span>{' '}
                    <span>{selectedActivity.organizingOffice}</span>
                  </div>
                </div>

                {selectedActivity.description && (
                  <div className="pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-900 block mb-1">Description:</span>
                    <p className="text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {selectedActivity.description}
                    </p>
                  </div>
                )}

                {selectedActivity.contactInfo && (
                  <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100">
                    <Phone className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">Contact Information:</span>{' '}
                      <span className="text-slate-600">{selectedActivity.contactInfo}</span>
                    </div>
                  </div>
                )}

                {selectedActivity.registrationInfo && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <span className="font-bold text-amber-950 block mb-1 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-amber-700" />
                      Registration Information:
                    </span>
                    <p className="text-amber-900 text-[11px] leading-relaxed">
                      {selectedActivity.registrationInfo}
                    </p>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Status:{' '}
                    <strong className={selectedActivity.status === 'Published' ? 'text-emerald-700' : 'text-amber-700'}>
                      {selectedActivity.status}
                    </strong>
                  </span>
                  {selectedActivity.targetAudience && (
                    <span>
                      Audience: <strong>{selectedActivity.targetAudience}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6 text-center text-slate-500">
              <CalendarIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700">Select an activity to view full details</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Click any activity in the calendar or select from the list below.
              </p>
            </div>
          )}

          {/* List-Style View of Activities */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <span>
                  {activityViewFilter === 'mine'
                    ? 'My Activities'
                    : activityViewFilter === 'drafts'
                    ? 'Draft Activities'
                    : 'Activities List'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs">
                  {displayedActivities.length}
                </span>
              </h3>
              <span className="text-[11px] text-slate-500">Chronological</span>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-500">Loading activities...</div>
            ) : displayedActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                {activityViewFilter === 'mine'
                  ? 'You have not created any activities yet.'
                  : activityViewFilter === 'drafts'
                  ? 'No draft activities found.'
                  : 'No published activities match the selected criteria.'}
              </div>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {displayedActivities.map((act) => {
                  const isSelected = selectedActivity?.id === act.id;
                  const isOwner = isOwnerOfActivity(act);

                  return (
                    <div
                      key={act.id}
                      onClick={() => setSelectedActivity(act)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'border-blue-900 bg-blue-50/50 shadow-xs'
                          : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                          {act.activityType}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {act.status === 'Draft' && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300">
                              Draft
                            </span>
                          )}
                          <span className="text-[11px] font-medium text-slate-500">
                            {act.date}
                          </span>
                        </div>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1 mb-1">
                        {act.title}
                      </h4>
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed mb-2">
                        {act.description}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                        <span className="flex items-center gap-1 truncate max-w-[160px]">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{act.venue}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          {isAuthorized && isOwner && (
                            <span className="text-[10px] font-semibold text-blue-900 bg-blue-50 px-1.5 py-0.2 rounded">
                              Yours
                            </span>
                          )}
                          <span className="font-semibold text-blue-800">View Details →</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Activity Modal (Authorized Users Only) */}
      {showAddEditModal && isAuthorized && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-blue-900" />
                <span>{editingActivity ? 'Edit Activity' : 'Add Activity'}</span>
              </h3>
              <button
                onClick={() => setShowAddEditModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Activity Title <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Bagong Bayani Regional Job Fair"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Activity Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {ACTIVITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">End Time</label>
                  <input
                    type="time"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Venue / Location <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formVenue}
                  onChange={(e) => setFormVenue(e.target.value)}
                  placeholder="e.g. South Cotabato Gym and Cultural Center, Koronadal City"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Provide an overview of the event, objectives, and who should attend..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Organizing Office / Division
                </label>
                <input
                  type="text"
                  value={formOrganizingOffice}
                  onChange={(e) => setFormOrganizingOffice(e.target.value)}
                  placeholder="e.g. DMW Region XII - Welfare and Reintegration Division"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Contact Information
                  </label>
                  <input
                    type="text"
                    value={formContactInfo}
                    onChange={(e) => setFormContactInfo(e.target.value)}
                    placeholder="e.g. (083) 228-1234 / info@dmw.gov.ph"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Publication Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as ActivityStatus)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold"
                  >
                    <option value="Published">Published (Public Calendar)</option>
                    <option value="Draft">Draft (Private / Not Public)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Registration Information (if applicable)
                </label>
                <input
                  type="text"
                  value={formRegistrationInfo}
                  onChange={(e) => setFormRegistrationInfo(e.target.value)}
                  placeholder="e.g. Free admission. Bring resume and PEOS certificate."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {/* Action Buttons: Save as Draft vs Publish Activity */}
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddEditModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={formSubmitting}
                    onClick={() => executeFormSubmit('Draft')}
                    className="flex-1 sm:flex-none px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold rounded-xl cursor-pointer transition-colors text-center"
                  >
                    {formSubmitting ? 'Saving...' : 'Save as Draft'}
                  </button>

                  <button
                    type="button"
                    disabled={formSubmitting}
                    onClick={() => executeFormSubmit('Published')}
                    className="flex-1 sm:flex-none px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl shadow-xs cursor-pointer transition-colors text-center"
                  >
                    {formSubmitting ? 'Saving...' : editingActivity ? 'Save & Publish' : 'Publish Activity'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
