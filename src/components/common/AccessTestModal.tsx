/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Shield, Lock, CheckCircle2, XCircle, UserCheck, X, ArrowRight } from 'lucide-react';
import { User } from '../../types';
import { INITIAL_USERS } from '../../data/initialData';
import { api } from '../../services/api';

interface AccessTestModalProps {
  isOpen: boolean;
  currentUser: User | null;
  onClose: () => void;
  onSwitchUser: (user: User | null) => void;
}

export const AccessTestModal: React.FC<AccessTestModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onSwitchUser,
}) => {
  if (!isOpen) return null;

  const handleSelectRole = async (u: User | null) => {
    if (!u) {
      api.logout();
      onSwitchUser(null);
      onClose();
      return;
    }
    try {
      const loggedUser = await api.login(u.username, u.password || 'OHDOS123');
      onSwitchUser(loggedUser);
      onClose();
    } catch {
      // Fallback direct set
      onSwitchUser(u);
      onClose();
    }
  };

  const matrix = [
    {
      feature: 'Browse Programs & Ask MAYA',
      public: true,
      ohdos: true,
      personnel: true,
      admin: true,
    },
    {
      feature: 'Submit Assistance Intake',
      public: true,
      ohdos: true,
      personnel: true,
      admin: true,
    },
    {
      feature: 'Track Concern (Public Redacted)',
      public: true,
      ohdos: true,
      personnel: true,
      admin: true,
    },
    {
      feature: 'Create Official Referral (DMW12-*)',
      public: false,
      ohdos: true,
      personnel: false,
      admin: true,
    },
    {
      feature: 'Triage Assistance Intake Queue',
      public: false,
      ohdos: true,
      personnel: false,
      admin: true,
    },
    {
      feature: 'Division Case Action & Resolution',
      public: false,
      ohdos: false,
      personnel: true,
      admin: true,
    },
    {
      feature: 'Automated Feedback Email Dispatch',
      public: false,
      ohdos: false,
      personnel: true,
      admin: true,
    },
    {
      feature: 'User Management & Audit Logs',
      public: false,
      ohdos: false,
      personnel: false,
      admin: true,
    },
    {
      feature: 'Program & Division Configuration',
      public: false,
      ohdos: false,
      personnel: false,
      admin: true,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Section 21 Role-Based Access Security Testing
              </h2>
              <p className="text-xs text-slate-400">
                Verify authorization boundaries and simulate user roles instantly
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Quick Role Switcher */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-blue-800" />
              <span>Quick Role Switcher (One-Click Test Simulation)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {/* Public Anonymous */}
              <button
                onClick={() => handleSelectRole(null)}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                  !currentUser
                    ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                    : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs text-slate-900">Public Citizen</span>
                  {!currentUser && (
                    <span className="text-[10px] bg-blue-700 text-white font-bold px-1.5 py-0.2 rounded">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">Anonymous / Unauthenticated</div>
                <div className="text-[10px] text-slate-400 mt-1">Zero login barrier access</div>
              </button>

              {/* Defined Users */}
              {INITIAL_USERS.map((u) => {
                const isActive = currentUser?.username === u.username;
                return (
                  <button
                    key={u.id}
                    onClick={() => handleSelectRole(u)}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs text-slate-900">{u.fullName}</span>
                      {isActive && (
                        <span className="text-[10px] bg-blue-700 text-white font-bold px-1.5 py-0.2 rounded">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-medium text-blue-900">{u.role}</div>
                    <div className="text-[10px] text-slate-500">
                      {u.division ? `${u.division} Div.` : `User: ${u.username}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 21 Permissions Matrix */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-blue-800" />
              <span>Section 21 System Access Matrix</span>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3 font-semibold">Capability / Action</th>
                    <th className="py-2.5 px-2 font-semibold text-center">Public</th>
                    <th className="py-2.5 px-2 font-semibold text-center">OHDOS</th>
                    <th className="py-2.5 px-2 font-semibold text-center">Personnel</th>
                    <th className="py-2.5 px-2 font-semibold text-center">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matrix.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-2 px-3 font-medium text-slate-800">{row.feature}</td>
                      <td className="py-2 px-2 text-center">
                        {row.public ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                        ) : (
                          <XCircle className="w-4 h-4 text-slate-300 inline" />
                        )}
                      </td>
                      <td className="py-2 px-2 text-center">
                        {row.ohdos ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                        ) : (
                          <XCircle className="w-4 h-4 text-slate-300 inline" />
                        )}
                      </td>
                      <td className="py-2 px-2 text-center">
                        {row.personnel ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                        ) : (
                          <XCircle className="w-4 h-4 text-slate-300 inline" />
                        )}
                      </td>
                      <td className="py-2 px-2 text-center">
                        {row.admin ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                        ) : (
                          <XCircle className="w-4 h-4 text-slate-300 inline" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Current active user: <strong className="text-slate-800">{currentUser ? `${currentUser.fullName} (${currentUser.role})` : 'Public Citizen'}</strong></span>
          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white font-medium px-4 py-1.5 rounded cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
