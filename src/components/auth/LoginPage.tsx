/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Lock, User as UserIcon, Shield, ArrowLeft, KeyRound } from 'lucide-react';
import { api } from '../../services/api';
import { User } from '../../types';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
  onCancel: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onCancel }) => {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);

  useEffect(() => {
    setUsernameOrEmail('');
    setPassword('');
    setErrorMsg(null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameOrEmail.trim() || !password) {
      setErrorMsg('Please enter both your Username/Email and Password.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.login(usernameOrEmail.trim(), password);
      onLoginSuccess(data.user);
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid credentials. Please verify your username and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
      <div className="mb-4">
        <button
          onClick={onCancel}
          className="text-xs font-bold text-slate-600 hover:text-blue-900 flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Bumalik sa Public Home (Back to Home)
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white p-6 sm:p-7 text-center border-b border-blue-950 relative overflow-hidden">
          <div className="w-14 h-14 bg-white/10 border border-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 text-amber-400 shadow-inner backdrop-blur-xs">
            <Shield className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">DMW Personnel & Staff Login</h2>
          <p className="text-xs text-blue-200 mt-1">
            Opisyal na access para sa mga OHDOS, DMW Personnel, PACD, at Administrators
          </p>
        </div>

        {/* Form as specified by Section 2 */}
        <form onSubmit={handleSubmit} autoComplete="off" className="p-6 sm:p-7 space-y-4 text-sm">
          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Username / Email
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                name="username"
                autoComplete="username"
                required
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                placeholder="Enter username or email"
                className="w-full pl-10 pr-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 transition-all"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Password
              </label>
              <button
                type="button"
                onClick={() => setForgotModalOpen(true)}
                className="text-xs text-blue-800 hover:text-blue-900 font-semibold hover:underline cursor-pointer"
              >
                Forgot Password
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold py-3 rounded-xl shadow-xs transition-colors cursor-pointer text-sm mt-3"
          >
            {loading ? 'Authenticating...' : 'Sign In to Portal'}
          </button>
        </form>
      </div>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full border border-slate-200 shadow-xl text-center">
            <KeyRound className="w-10 h-10 text-blue-700 mx-auto mb-2" />
            <h4 className="font-bold text-slate-900 text-base mb-1">Password Assistance</h4>
            <p className="text-xs text-slate-600 mb-4">
              For security reasons within government networks, password resets for OHDOS and DMW personnel accounts must be coordinated through the <strong>System Administrator</strong> or Region XII IT unit.
            </p>
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-xs text-slate-700 mb-4 text-left">
              <strong>Admin Contact:</strong> admin01@dmw.gov.ph<br />
              <strong>Internal IP Phone:</strong> Local 1204
            </div>
            <button
              onClick={() => setForgotModalOpen(false)}
              className="bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded cursor-pointer w-full"
            >
              Back to Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
