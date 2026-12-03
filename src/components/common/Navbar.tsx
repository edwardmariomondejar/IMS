/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { User } from '../../types';

interface NavbarProps {
  currentUser: User | null;
  activeTab: string;
  activeAdminSubTab?: string;
  onSelectTab?: (tab: string) => void;
  onTabChange?: (tab: string) => void;
  onLogout?: () => void;
  onOpenLogAssistance?: () => void;
  onOpenNewReferral?: () => void;
  onOpenRegisterWalkIn?: () => void;
}

export interface NavItem {
  id: string;
  label: string;
  isAction?: boolean;
  children?: Array<{ id: string; label: string }>;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  activeAdminSubTab,
  onSelectTab,
  onTabChange,
  onLogout,
  onOpenLogAssistance,
  onOpenNewReferral,
  onOpenRegisterWalkIn,
}) => {
  const [ofwActionsDropdownOpen, setOfwActionsDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOfwActionsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Public tabs according to requirement:
  // Home | Chatbot | DMW Services | OHDOs | Calendar of Activities | Track My Request | Frequently Asked Questions (FAQs)
  const publicTabs: NavItem[] = [
    { id: 'home', label: 'Home' },
    { id: 'chatbot', label: 'Chatbot' },
    { id: 'services', label: 'DMW Services' },
    { id: 'ohdos', label: 'OHDOs' },
    { id: 'activities', label: 'Calendar of Activities' },
    { id: 'track', label: 'Track My Request' },
    { id: 'faqs', label: 'Frequently Asked Questions (FAQs)' },
  ];

  // OHDOS tabs with OFW Actions dropdown:
  // Dashboard | OFW Actions (Register OFWs, OFW Assistance, My Referrals, Endorsement Tracking) | Reports | Calendar of Activities | Profile | Logout
  const ohdosTabs: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard' },
    {
      id: 'ofw-actions',
      label: 'OFW Actions',
      children: [
        { id: 'registered-ofws', label: 'Register OFWs' },
        { id: 'ofw-assistance', label: 'OFW Assistance' },
        { id: 'my-referrals', label: 'My Referrals' },
        { id: 'endorsements', label: 'Endorsement Tracking' },
      ],
    },
    { id: 'print-requirements', label: 'Print Requirements' },
    { id: 'reports', label: 'Reports' },
    { id: 'activities', label: 'Calendar of Activities' },
    { id: 'profile', label: 'Profile' },
    { id: 'logout', label: 'Logout', isAction: true },
  ];

  // PACD tabs: Dashboard | Register Walk-In | Profile | Logout
  const pacdTabs: NavItem[] = [
    { id: 'dashboard', label: 'Walk-In Queue & Dashboard' },
    { id: 'register-walk-in', label: '+ Register Walk-In', isAction: true },
    { id: 'profile', label: 'Profile' },
    { id: 'logout', label: 'Logout', isAction: true },
  ];

  // DMW Personnel tabs: Dashboard | Registered OFWs | Assigned Referrals and Walk-Ins | Endorsement Tracking | Pending / For Call Lists | Calendar of Activities | Profile | Logout
  const personnelTabs: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'registered-ofws', label: 'Registered OFWs' },
    { id: 'assigned-referrals', label: 'Assigned Referrals and Walk-Ins' },
    { id: 'endorsements', label: 'Endorsement Tracking' },
    { id: 'pending-lists', label: 'Pending / For Call Lists' },
    { id: 'activities', label: 'Calendar of Activities' },
    { id: 'profile', label: 'Profile' },
    { id: 'logout', label: 'Logout', isAction: true },
  ];

  // Administrator tabs according to Section 6
  // Dashboard | Registered OFWs | Referrals | Endorsement Tracking | Pending Lists | Calendar of Activities | Feedback | Reports | OHDOS | Users | Settings | Logout
  const adminTabs: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'registered-ofws', label: 'Registered OFWs' },
    { id: 'referrals', label: 'Referrals' },
    { id: 'endorsements', label: 'Endorsements' },
    { id: 'pending-lists', label: 'Pending / For Call Lists' },
    { id: 'activities', label: 'Calendar of Activities' },
    { id: 'feedback', label: 'Feedback' },
    { id: 'reports', label: 'Reports' },
    { id: 'ohdos', label: 'OHDOS' },
    { id: 'users', label: 'Users' },
    { id: 'settings', label: 'Settings' },
    { id: 'logout', label: 'Logout', isAction: true },
  ];

  let navItems = publicTabs;
  if (currentUser) {
    if (currentUser.role === 'OHDOS') navItems = ohdosTabs;
    else if (currentUser.role === 'PACD') navItems = pacdTabs;
    else if (currentUser.role === 'DMW Personnel') navItems = personnelTabs;
    else if (currentUser.role === 'Administrator') navItems = adminTabs;
  }

  const isTabActive = (tabId: string) => {
    if (activeTab === tabId) return true;
    if (tabId === 'registered-ofws' && (activeTab === 'registered-ofws' || activeTab === 'registered_ofws')) return true;
    if (tabId === 'ofw-assistance' && (activeTab === 'ofw-assistance' || activeTab === 'ofw_assistance')) return true;
    if (tabId === 'activities' && (activeTab === 'activities' || activeTab === 'calendar-activities')) return true;
    if (tabId === 'ohdos' && (activeTab === 'ohdos' || activeTab === 'find-ohdos')) return true;
    if (tabId === 'faqs' && (activeTab === 'faqs' || activeTab === 'faq')) return true;
    if (tabId === 'endorsements' && (activeTab === 'endorsements' || (activeTab === 'admin_dashboard' && activeAdminSubTab === 'endorsements'))) return true;
    if (currentUser?.role === 'OHDOS') {
      if (tabId === 'dashboard' && (activeTab === 'dashboard' || activeTab === 'ohdos_dashboard')) return true;
      if (tabId === 'my-referrals' && activeTab === 'my-referrals') return true;
      if (tabId === 'endorsements' && activeTab === 'endorsements') return true;
      if (tabId === 'reports' && activeTab === 'reports') return true;
    } else if (currentUser?.role === 'PACD') {
      if (tabId === 'dashboard' && (activeTab === 'dashboard' || activeTab === 'pacd_dashboard')) return true;
    } else if (currentUser?.role === 'DMW Personnel') {
      if (tabId === 'dashboard' && (activeTab === 'dashboard' || activeTab === 'dmw_dashboard')) return true;
      if (tabId === 'assigned-referrals' && activeTab === 'assigned-referrals') return true;
      if (tabId === 'endorsements' && activeTab === 'endorsements') return true;
      if (tabId === 'pending-lists' && (activeTab === 'pending-lists' || activeTab === 'program_pending_list')) return true;
    } else if (currentUser?.role === 'Administrator') {
      if (tabId === 'dashboard' && (activeTab === 'dashboard' || (activeTab === 'admin_dashboard' && (!activeAdminSubTab || activeAdminSubTab === 'overview')))) return true;
      if (tabId === 'pending-lists' && (activeTab === 'pending-lists' || activeTab === 'program_pending_list')) return true;
      if (tabId === 'endorsements' && (activeTab === 'endorsements' || (activeTab === 'admin_dashboard' && activeAdminSubTab === 'endorsements'))) return true;
      if (activeTab === 'admin_dashboard' && activeAdminSubTab === tabId) return true;
    }
    return false;
  };

  const handleTabClick = (tabId: string) => {
    if (tabId === 'logout') {
      onLogout?.();
      return;
    }
    if (tabId === 'log-ofw-assistance' && onOpenLogAssistance) {
      onOpenLogAssistance();
      return;
    }
    if (tabId === 'new-referral' && onOpenNewReferral) {
      onOpenNewReferral();
      return;
    }
    if (tabId === 'register-walk-in' && onOpenRegisterWalkIn) {
      onOpenRegisterWalkIn();
      return;
    }
    onSelectTab?.(tabId);
    onTabChange?.(tabId);
  };

  return (
    <nav className="bg-blue-900 border-b-2 border-blue-950 text-white shadow-sm sticky top-0 z-30 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
            {navItems.map((item) => {
              if (item.children && item.children.length > 0) {
                const isParentActive = item.children.some((child) => isTabActive(child.id));
                return (
                  <div key={item.id} ref={dropdownRef} className="relative inline-block text-left">
                    <button
                      type="button"
                      onClick={() => setOfwActionsDropdownOpen((prev) => !prev)}
                      className={`px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap transition-all duration-150 rounded-t-lg cursor-pointer border-b-2 flex items-center gap-1.5 ${
                        isParentActive
                          ? 'bg-blue-950 text-white border-amber-400 shadow-2xs font-bold'
                          : 'text-blue-100 hover:text-white hover:bg-blue-800/90 border-transparent'
                      }`}
                      aria-expanded={ofwActionsDropdownOpen}
                      aria-haspopup="true"
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          ofwActionsDropdownOpen ? 'rotate-180 text-amber-400' : 'text-blue-200'
                        }`}
                      />
                    </button>

                    {ofwActionsDropdownOpen && (
                      <div className="absolute left-0 mt-1 w-56 rounded-md shadow-lg bg-blue-950 border border-blue-800/90 ring-1 ring-black/5 z-50 animate-in fade-in zoom-in-95 duration-100">
                        <div className="py-1">
                          {item.children.map((child) => {
                            const isChildActive = isTabActive(child.id);
                            return (
                              <button
                                key={child.id}
                                type="button"
                                onClick={() => {
                                  handleTabClick(child.id);
                                  setOfwActionsDropdownOpen(false);
                                }}
                                className={`w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                                  isChildActive
                                    ? 'bg-blue-900 text-white font-bold border-l-2 border-amber-400 pl-3.5'
                                    : 'text-blue-100 hover:bg-blue-800 hover:text-white'
                                }`}
                              >
                                <span>{child.label}</span>
                                {isChildActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              const isActive = isTabActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap transition-all duration-150 rounded-t-lg cursor-pointer border-b-2 ${
                    isActive
                      ? 'bg-blue-950 text-white border-amber-400 shadow-2xs font-bold'
                      : item.id === 'new-referral'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-transparent font-bold my-1 rounded-md shadow-xs'
                      : item.id === 'logout'
                      ? 'text-slate-300 hover:text-red-300 border-transparent hover:bg-red-950/30'
                      : 'text-blue-100 hover:text-white hover:bg-blue-800/90 border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Quick role indicator */}
          <div className="text-xs text-blue-100 font-medium px-2.5 py-1 bg-blue-950/70 rounded-md border border-blue-800/80 hidden md:flex items-center gap-1.5 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            <span>{currentUser ? `Active Role: ${currentUser.role}` : 'Public Portal View'}</span>
          </div>
        </div>
      </div>
    </nav>
  );
};
