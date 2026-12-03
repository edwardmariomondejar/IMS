/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  FileText,
  Search,
  MapPin,
  Building2,
  Phone,
  Mail,
  Navigation,
  Calendar,
  HelpCircle
} from 'lucide-react';
import { api } from '../../services/api';
import { DMWDivision, RegionalOfficeInfo } from '../../types';
import { INITIAL_REGIONAL_OFFICE_INFO, INITIAL_DIVISIONS } from '../../data/initialData';

interface HomePageProps {
  onNavigate?: (tab: string) => void;
  onNavigateTab?: (tab: string) => void;
  onRequestAssistance?: () => void;
  onNavigateToTrack?: (refNo?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onNavigateTab,
  onNavigateToTrack,
}) => {
  const [officeInfo, setOfficeInfo] = useState<RegionalOfficeInfo>(INITIAL_REGIONAL_OFFICE_INFO);
  const [divisions, setDivisions] = useState<DMWDivision[]>(INITIAL_DIVISIONS);

  useEffect(() => {
    let isMounted = true;
    const fetchPublicData = async () => {
      try {
        const [officeData, divsData] = await Promise.all([
          api.getRegionalOffice().catch(() => null),
          api.getDivisions().catch(() => null),
        ]);
        if (!isMounted) return;
        if (officeData) {
          setOfficeInfo(officeData);
        }
        if (divsData && Array.isArray(divsData)) {
          setDivisions(divsData);
        }
      } catch (err) {
        console.warn('Could not load regional office information', err);
      }
    };
    fetchPublicData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleNav = (tab: string) => {
    if (tab === 'track' && onNavigateToTrack) {
      onNavigateToTrack();
    }
    if (onNavigate) onNavigate(tab);
    if (onNavigateTab) onNavigateTab(tab);
  };

  // Only active divisions should be displayed publicly
  const activeDivisions = divisions.filter(
    (d) => (d.status || 'Active') === 'Active'
  );

  const address = officeInfo.address?.trim() || 'Contact information not yet available.';
  const contactNumber = officeInfo.contactNumber?.trim() || 'Contact information not yet available.';
  const emailAddress = officeInfo.emailAddress?.trim() || 'Contact information not yet available.';

  const destinationQuery = encodeURIComponent(
    officeInfo.address?.trim() || 'Corner of Lapu-Lapu and Benigno Aquino Streets, Barangay Zone III, Koronadal City, 9506 South Cotabato, Philippines'
  );

  const directionsUrl =
    officeInfo.googleMapsUrl?.trim() ||
    `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}`;

  const embedUrl =
    officeInfo.googleMapsEmbedUrl?.trim() ||
    `https://maps.google.com/maps?q=${destinationQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-start">
      {/* Welcoming OFW Hero Banner */}
      <div className="mb-8 sm:mb-10 bg-gradient-to-br from-blue-900 via-blue-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm border border-blue-800/60 relative overflow-hidden">
        {/* Subtle decorative Philippine sun ray glow */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-amber-400/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-3">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            <span>Bagong Pilipinas • DMW Region XII (SOCCSKSARGEN)</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
            Mabuhay, Kabayan! Narito ang DMW para sa iyo.
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
            Malugod kayong tinatanggap sa opisyal na Inquiry Management System ng Department of Migrant Workers Region XII. Paano ka namin matutulungan ngayong araw?
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-blue-200">
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 backdrop-blur-xs">
              <span className="text-amber-400">✓</span>
              <span>Libreng Serbisyong Publiko</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 backdrop-blur-xs">
              <span className="text-amber-400">✓</span>
              <span>Tapat at May Malasakit na Gabay</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 backdrop-blur-xs">
              <span className="text-amber-400">✓</span>
              <span>Direktang Ugnayan sa LGU OHDOs</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Public Function Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5 items-stretch">
        {/* 1. Chatbot */}
        <button
          id="btn-public-ask-maya"
          onClick={() => handleNav('chatbot')}
          className="flex flex-col items-center justify-start p-5 sm:p-6 bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 rounded-2xl text-blue-950 transition-all duration-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer group text-center h-full relative overflow-hidden"
        >
          <div className="w-13 h-13 rounded-2xl bg-blue-600 text-white flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform shadow-sm group-hover:bg-blue-700">
            <MessageSquare className="w-6.5 h-6.5" />
          </div>
          <span className="font-bold text-base sm:text-lg text-slate-900 mb-1 group-hover:text-blue-900 transition-colors">Chatbot</span>
          <span className="text-xs font-semibold text-blue-700 mb-2">
            Ask MAYA: Gabay Mo sa Bawat Hakbang.
          </span>
          <span className="text-xs text-slate-600 leading-relaxed">
            Inquire about DMW programs, services, requirements, and general OFW guidance.
          </span>
        </button>

        {/* 2. DMW Services */}
        <button
          id="btn-public-dmw-programs"
          onClick={() => handleNav('services')}
          className="flex flex-col items-center justify-start p-5 sm:p-6 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-2xl text-slate-900 transition-all duration-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer group text-center h-full relative overflow-hidden"
        >
          <div className="w-13 h-13 rounded-2xl bg-blue-900 text-white flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform shadow-sm group-hover:bg-blue-950">
            <FileText className="w-6.5 h-6.5" />
          </div>
          <span className="font-bold text-base sm:text-lg text-slate-900 mb-1 group-hover:text-blue-900 transition-colors">DMW Services</span>
          <span className="text-xs text-slate-600 leading-relaxed mt-1">
            Explore Pre-Employment, Protection, Welfare and Reintegration programs and benefits
          </span>
        </button>

        {/* 3. Calendar of Activities */}
        <button
          id="btn-public-calendar-activities"
          onClick={() => handleNav('activities')}
          className="flex flex-col items-center justify-start p-5 sm:p-6 bg-white hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-slate-900 transition-all duration-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer group text-center h-full relative overflow-hidden"
        >
          <div className="w-13 h-13 rounded-2xl bg-indigo-700 text-white flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform shadow-sm group-hover:bg-indigo-800">
            <Calendar className="w-6.5 h-6.5" />
          </div>
          <span className="font-bold text-base sm:text-lg text-slate-900 mb-1 group-hover:text-indigo-900 transition-colors">Calendar of Activities</span>
          <span className="text-xs font-semibold text-indigo-700 mb-2">
            Regional Schedules & Events
          </span>
          <span className="text-xs text-slate-600 leading-relaxed">
            View upcoming job fairs, PEOS briefings, livelihood seminars, and community consultations.
          </span>
        </button>

        {/* 4. OHDOs */}
        <button
          id="btn-public-find-ohdos"
          onClick={() => handleNav('ohdos')}
          className="flex flex-col items-center justify-start p-5 sm:p-6 bg-white hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 rounded-2xl text-emerald-950 transition-all duration-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer group text-center h-full relative overflow-hidden"
        >
          <div className="w-13 h-13 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform shadow-sm group-hover:bg-emerald-700">
            <Building2 className="w-6.5 h-6.5" />
          </div>
          <span className="font-bold text-base sm:text-lg text-slate-900 mb-1 group-hover:text-emerald-900 transition-colors">OHDOs</span>
          <span className="text-xs font-semibold text-emerald-700 mb-2">
            OFW Help Desk Offices
          </span>
          <span className="text-xs text-slate-600 leading-relaxed">
            Locate your designated municipal, city, or provincial desk officer in Region XII for frontline assistance.
          </span>
        </button>

        {/* 5. Track My Request */}
        <button
          id="btn-public-track-request"
          onClick={() => handleNav('track')}
          className="flex flex-col items-center justify-start p-5 sm:p-6 bg-white hover:bg-amber-50/60 border border-slate-200 hover:border-amber-300 rounded-2xl text-slate-900 transition-all duration-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer group text-center h-full relative overflow-hidden"
        >
          <div className="w-13 h-13 rounded-2xl bg-amber-600 text-white flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform shadow-sm group-hover:bg-amber-700">
            <Search className="w-6.5 h-6.5" />
          </div>
          <span className="font-bold text-base sm:text-lg text-slate-900 mb-1 group-hover:text-amber-900 transition-colors">Track My Request</span>
          <span className="text-xs text-slate-600 leading-relaxed mt-1">
            Access your existing Walk-in or Referral record, check progress, and provide service feedback.
          </span>
        </button>
      </div>

      {/* FAQ Spotlight Banner */}
      <div className="mt-8 bg-gradient-to-r from-blue-50 via-slate-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0 shadow-sm">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Frequently Asked Questions (FAQs)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 max-w-xl">
              Find instant, administrator-approved answers regarding DMW programs (SPIMS, BPBH, AKSYON, LDAP), OFW assistance, referrals, and OHDO frontline desks.
            </p>
          </div>
        </div>
        <button
          id="btn-public-home-faqs"
          onClick={() => handleNav('faqs')}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <span>Browse FAQs</span>
          <span>→</span>
        </button>
      </div>

      {/* Regional Office Section */}
      <section
        id="section-regional-office"
        className="mt-12 pt-10 border-t border-slate-200"
        aria-label="DMW Region XII Regional Office"
      >
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Section Header */}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50/30 border-b border-slate-200 px-6 py-4.5 flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center shadow-2xs">
                <Building2 className="w-4 h-4" />
              </div>
              <span>DMW Region XII Regional Office</span>
            </h2>
            <span className="text-xs text-slate-500 hidden sm:inline font-medium">
              SOCCSKSARGEN Regional Operations
            </span>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Contact Details & Divisions Column */}
            <div className="lg:col-span-6 space-y-6">
              {/* Office Address */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  <span className="text-base leading-none">📍</span>
                  <span>Office Address</span>
                </div>
                <div className="text-sm font-semibold text-slate-800 leading-relaxed pl-6">
                  {address}
                </div>
              </div>

              {/* Contact Number */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  <span className="text-base leading-none">☎</span>
                  <span>Contact Number</span>
                </div>
                <div className="text-sm font-semibold text-slate-800 pl-6">
                  {contactNumber}
                </div>
              </div>

              {/* Email Address */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  <span className="text-base leading-none">✉</span>
                  <span>Email Address</span>
                </div>
                <div className="text-sm font-semibold text-slate-800 pl-6">
                  {emailAddress !== 'Contact information not yet available.' ? (
                    <a
                      href={`mailto:${emailAddress}`}
                      className="text-blue-700 hover:text-blue-900 hover:underline"
                    >
                      {emailAddress}
                    </a>
                  ) : (
                    emailAddress
                  )}
                </div>
              </div>

              {/* DMW Divisions */}
              <div className="pt-2">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Operating DMW Divisions
                </h3>
                {activeDivisions.length > 0 ? (
                  <div className="space-y-2.5">
                    {activeDivisions.map((division) => (
                      <div
                        key={division.id}
                        className="p-3.5 bg-white border border-slate-200 rounded-xl hover:border-blue-200 hover:shadow-2xs transition-all"
                      >
                        <div className="text-sm font-bold text-slate-900">
                          {division.name}
                        </div>
                        {division.description && (
                          <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {division.description}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">No active divisions listed.</p>
                )}
              </div>
            </div>

            {/* Google Map & Directions Column */}
            <div className="lg:col-span-6 flex flex-col h-full">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Location & Map
                </h3>
                <a
                  id="btn-get-directions"
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-amber-300" />
                  <span>Get Directions</span>
                </a>
              </div>

              {/* Google Map Display */}
              <div className="w-full h-80 sm:h-96 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
                <iframe
                  title="DMW Region XII Regional Office Map"
                  src={embedUrl}
                  width="100%"
                  height="100%"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>

              <div className="mt-2.5 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span>Koronadal City, 9506 South Cotabato, Philippines</span>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 hover:text-blue-900 hover:underline font-semibold"
                >
                  View larger map →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
