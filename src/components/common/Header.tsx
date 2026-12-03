/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Mail, Lock } from 'lucide-react';
import { User } from '../../types';

interface HeaderProps {
  currentUser: User | null;
  onOpenLogin?: () => void;
  onLoginClick?: () => void;
  onLogout?: () => void;
  onLogoutClick?: () => void;
  onOpenEmails?: () => void;
  onOpenEmailModal?: () => void;
  unreadEmailCount?: number;
  onOpenAccessTest?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onOpenLogin,
  onLoginClick,
  onLogout,
  onLogoutClick,
  onOpenEmails,
  onOpenEmailModal,
  unreadEmailCount = 0,
  onOpenAccessTest,
}) => {
  const handleLogin = () => (onOpenLogin || onLoginClick)?.();
  const handleLogout = () => (onLogout || onLogoutClick)?.();
  const handleOpenEmails = () => (onOpenEmails || onOpenEmailModal)?.();
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 shadow-xs relative">
      {/* Top Republic Bar */}
      <div className="bg-slate-950 px-4 py-1.5 text-xs text-slate-300 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]"></span>
            <span className="font-semibold text-slate-100 tracking-wide">Republika ng Pilipinas</span>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="text-slate-300 hidden sm:inline">Official Portal of DMW Region XII (SOCCSKSARGEN)</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 text-xs">
            <button
              onClick={() => onOpenAccessTest?.()}
              className="text-amber-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors font-medium cursor-pointer"
              title="Verify Section 21 Access & Role Security Testing"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Access & Role Testing</span>
            </button>
            <button
              onClick={handleOpenEmails}
              className="text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              title="View Simulated Feedback Notification Emails"
            >
              <Mail className="w-3.5 h-3.5 text-blue-400" />
              <span>Email Inbox Simulation</span>
              {unreadEmailCount > 0 && (
                <span className="bg-blue-600 text-white font-bold text-[10px] px-1.5 py-0.5 rounded-full shadow-xs">
                  {unreadEmailCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Agency Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Official DMW Logo */}
          <div className="relative group shrink-0">
            <img
              src="/dmw-logo.svg"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/dmw-logo.png';
              }}
              alt="Department of Migrant Workers Logo"
              className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-md"
            />
          </div>
          <div>
            <div className="text-[11px] sm:text-xs tracking-wider uppercase text-blue-300 font-semibold flex items-center gap-1.5">
              <span>Department of Migrant Workers</span>
              <span className="text-blue-400/60">•</span>
              <span className="text-amber-300/90 font-medium">Region XII</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2">
              Inquiry Management System
              <span className="text-xs px-2 py-0.5 font-bold uppercase tracking-wider bg-blue-800/80 text-blue-200 border border-blue-700/60 rounded">
                IMS
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <span className="text-amber-400 font-semibold">“DMW is here to help you”</span>
              <span className="text-slate-500 hidden sm:inline">•</span>
              <span className="text-slate-400 hidden sm:inline">Serbisyong may malasakit para sa Bagong Bayani</span>
            </p>
          </div>
        </div>

        {/* User Account State */}
        <div className="flex items-center gap-3">
          {currentUser ? (
            <div className="flex items-center gap-3 bg-slate-800/90 border border-slate-700/90 px-3.5 py-2 rounded-xl shadow-xs">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-inner ring-2 ring-blue-400/30">
                {currentUser.fullName.charAt(0)}
              </div>
              <div className="text-left text-xs">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <span>{currentUser.fullName}</span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-950 text-blue-200 border border-blue-800">
                    {currentUser.role}
                  </span>
                </div>
                <div className="text-slate-400 text-[11px]">
                  {currentUser.division ? `${currentUser.division} Division` : currentUser.email}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="ml-2 text-xs font-semibold text-red-300 hover:text-white hover:bg-red-900/60 transition-colors cursor-pointer px-2.5 py-1 bg-slate-700/60 rounded-md border border-slate-600/40"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-slate-300 hidden sm:inline font-medium">
                Authorized Personnel?
              </span>
              <button
                onClick={handleLogin}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-lg border border-blue-400/40 shadow-sm transition-all duration-150 cursor-pointer flex items-center gap-1.5 hover:shadow-md"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                Staff Login
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
