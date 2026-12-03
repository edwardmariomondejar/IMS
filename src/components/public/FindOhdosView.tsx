/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  Building,
  Phone,
  Mail,
  Clock,
  Info,
  HelpCircle,
  Eye,
  X,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../services/api';
import { OHDOSLocation } from '../../types';

interface FindOhdosViewProps {
  onNavigateToChatbot?: () => void;
  onNavigateToTrack?: () => void;
  onNavigateToServices?: () => void;
}

export const FindOhdosView: React.FC<FindOhdosViewProps> = ({
  onNavigateToChatbot,
  onNavigateToTrack,
  onNavigateToServices,
}) => {
  const [locations, setLocations] = useState<OHDOSLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('All');
  const [selectedLocationForModal, setSelectedLocationForModal] = useState<OHDOSLocation | null>(null);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    setLoading(true);
    try {
      const data = await api.getOhdosLocations();
      // Only active records should be shown publicly
      const activeOnly = (data || []).filter(
        (loc) => (loc.status || 'Active') === 'Active'
      );
      setLocations(activeOnly);
    } catch (err) {
      console.error('Failed to load OHDO locations:', err);
    } finally {
      setLoading(false);
    }
  };

  const provinces = [
    'All',
    'South Cotabato',
    'Cotabato (North Cotabato)',
    'Sultan Kudarat',
    'Sarangani',
    'Cotabato City'
  ];

  const filteredLocations = locations.filter((loc) => {
    const matchesProvince = selectedProvince === 'All' || loc.province === selectedProvince;
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      loc.municipalityCity.toLowerCase().includes(q) ||
      loc.province.toLowerCase().includes(q) ||
      loc.locationName.toLowerCase().includes(q) ||
      (loc.address && loc.address.toLowerCase().includes(q)) ||
      (loc.deskOfficer && loc.deskOfficer.toLowerCase().includes(q));

    return matchesProvince && matchesSearch;
  });

  const getOfficeHallBadge = (officeHall: string) => {
    switch (officeHall) {
      case 'City Hall':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <Building className="w-3 h-3 mr-1" />
            City Hall
          </span>
        );
      case 'Provincial Hall':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-200">
            <Building className="w-3 h-3 mr-1" />
            Provincial Hall
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
            <Building className="w-3 h-3 mr-1" />
            Municipal Hall
          </span>
        );
    }
  };

  const fallbackInfo = 'Contact local office or DMW Region XII';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Title & Institutional Description */}
      <div className="mb-6 bg-gradient-to-r from-blue-900 to-slate-900 text-white p-6 sm:p-8 rounded-2xl shadow-sm border border-blue-800/60 relative overflow-hidden">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-400/20 text-amber-300 text-xs font-semibold rounded-full mb-3 border border-amber-400/30">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
          <span>DMW Region XII (SOCCSKSARGEN) Public Directory</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          OFW Help Desk Offices (OHDOs)
        </h1>
        <p className="text-sm sm:text-base text-blue-100 mt-2 max-w-3xl leading-relaxed font-normal">
          Ang mga OFW Help Desk Offices (OHDOs) sa bawat munisipyo, lungsod, at lalawigan sa Rehiyon XII ay inyong kaagapay para sa konsultasyon, pagtanggap ng sumbong, at opisyal na pag-endorso sa mga programa ng DMW.
        </p>
      </div>

      {/* Information Banner: Workflow & What to Bring */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="md:col-span-2 bg-white border border-blue-200/90 rounded-2xl p-5 sm:p-6 text-slate-800 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center shrink-0">
              <Info className="w-5 h-5 text-blue-800" />
            </div>
            <div className="space-y-2">
              <h2 className="font-bold text-base text-blue-950">
                Frontline OFW Assistance & Referral Workflow
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                Kung kayo ay isang OFW o kapamilya na may katanungan sa sahod, kontrata, repatriation, o livelihood, magtungo sa inyong lokal na OHDO desk officer.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-900">
                <span className="px-3 py-1.5 bg-blue-50 text-blue-900 rounded-lg border border-blue-200">1. Visit local OHDO</span>
                <span className="text-slate-400 font-bold">→</span>
                <span className="px-3 py-1.5 bg-blue-50 text-blue-900 rounded-lg border border-blue-200">2. Officer logs concern & referral</span>
                <span className="text-slate-400 font-bold">→</span>
                <span className="px-3 py-1.5 bg-blue-50 text-blue-900 rounded-lg border border-blue-200">3. DMW Focal takes action</span>
              </div>
            </div>
          </div>
        </div>

        {/* Preparation Guidelines */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 text-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-amber-600" />
              What to Bring When Visiting
            </h3>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>Valid Government-issued ID / OFW Passport</li>
              <li>Employment Contract / OEC (kung mayroon)</li>
              <li>Agency or Employer contact details</li>
              <li>Incident summary or case documents</li>
            </ul>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 font-medium">
            Walang appointment na kailangan para sa walk-in inquiries.
          </div>
        </div>
      </div>

      {/* Directory Search & Filter Controls */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs mb-6 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search OHDO by Municipality, City, Province, or Office Name..."
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {/* Province Dropdown for Mobile / Compact */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">Province:</span>
            <select
              value={selectedProvince}
              onChange={(e) => setSelectedProvince(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 w-full sm:w-auto font-medium"
            >
              {provinces.map((p) => (
                <option key={p} value={p}>
                  {p === 'All' ? 'All Provinces' : p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Province Quick Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-xs text-slate-500 font-medium mr-1">Quick Filter:</span>
          {provinces.map((p) => (
            <button
              key={p}
              onClick={() => setSelectedProvince(p)}
              className={`text-xs px-3 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                selectedProvince === p
                  ? 'bg-blue-800 text-white font-semibold shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p === 'All' ? 'All Region XII' : p}
            </button>
          ))}
        </div>
      </div>

      {/* Results Counter */}
      <div className="flex items-center justify-between mb-3 text-xs text-slate-600 px-1">
        <div>
          Showing <strong>{filteredLocations.length}</strong> active OFW Help Desk Offices (OHDOs)
          {selectedProvince !== 'All' && <span> in <strong>{selectedProvince}</strong></span>}
        </div>
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="text-blue-700 hover:underline cursor-pointer font-medium"
          >
            Clear search
          </button>
        )}
      </div>

      {/* Directory Content */}
      {loading ? (
        <div className="bg-white p-12 text-center text-slate-500 text-sm border border-slate-200 rounded-xl shadow-xs">
          Loading OFW Help Desk Offices directory...
        </div>
      ) : filteredLocations.length === 0 ? (
        <div className="bg-white p-10 text-center border border-slate-200 rounded-xl shadow-xs">
          <p className="text-slate-700 font-semibold text-sm">
            No matching OFW Help Desk Office found.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Try searching for a different municipality, city, or select "All Region XII" above.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop & Tablet Table Layout */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">OHDO</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Address</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Office Hours</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredLocations.map((loc) => {
                    const hasAddress = Boolean(loc.address && loc.address.trim());
                    const hasContact = Boolean(loc.contactNumber && loc.contactNumber.trim());
                    const hasEmail = Boolean(loc.officialEmail && loc.officialEmail.trim());
                    const hasHours = Boolean(loc.operatingHours && loc.operatingHours.trim());

                    return (
                      <tr key={loc.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* OHDO Name & Hall Badge */}
                        <td className="py-3.5 px-4 align-top min-w-[200px]">
                          <div className="font-bold text-slate-900 text-sm">
                            {loc.locationName}
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                            {getOfficeHallBadge(loc.officeHall)}
                            {loc.deskOfficer && (
                              <span className="text-[11px] text-slate-500 font-medium">
                                Officer: {loc.deskOfficer}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Location */}
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="font-bold text-blue-900">
                            {loc.municipalityCity}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            {loc.province}
                          </div>
                        </td>

                        {/* Address */}
                        <td className="py-3.5 px-4 max-w-xs align-top">
                          {hasAddress ? (
                            <span className="text-slate-800 leading-relaxed">
                              {loc.address}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">
                              {fallbackInfo}
                            </span>
                          )}
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          {hasContact ? (
                            <a
                              href={`tel:${loc.contactNumber}`}
                              className="text-slate-800 font-medium hover:text-blue-800 hover:underline flex items-center gap-1"
                            >
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{loc.contactNumber}</span>
                            </a>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">
                              {fallbackInfo}
                            </span>
                          )}
                        </td>

                        {/* Email */}
                        <td className="py-3.5 px-4 align-top max-w-[180px] truncate">
                          {hasEmail ? (
                            <a
                              href={`mailto:${loc.officialEmail}`}
                              className="text-blue-700 hover:text-blue-900 hover:underline text-[11px] flex items-center gap-1"
                              title={loc.officialEmail}
                            >
                              <Mail className="w-3 h-3 text-blue-500 shrink-0" />
                              <span className="truncate">{loc.officialEmail}</span>
                            </a>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">
                              {fallbackInfo}
                            </span>
                          )}
                        </td>

                        {/* Office Hours */}
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="text-slate-700 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{hasHours ? loc.operatingHours : 'Mon - Fri: 8:00 AM - 5:00 PM'}</span>
                          </div>
                        </td>

                        {/* Action */}
                        <td className="py-3.5 px-4 align-top text-center">
                          <button
                            type="button"
                            onClick={() => setSelectedLocationForModal(loc)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-semibold rounded-lg text-xs border border-blue-200 transition-colors cursor-pointer shadow-2xs"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card Layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
            {filteredLocations.map((loc) => {
              const hasAddress = Boolean(loc.address && loc.address.trim());
              const hasContact = Boolean(loc.contactNumber && loc.contactNumber.trim());
              const hasEmail = Boolean(loc.officialEmail && loc.officialEmail.trim());

              return (
                <div
                  key={loc.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-slate-900 text-sm">
                        {loc.locationName}
                      </h3>
                      {getOfficeHallBadge(loc.officeHall)}
                    </div>

                    <div className="text-xs font-semibold text-blue-900 mb-3">
                      📍 {loc.municipalityCity}, {loc.province}
                    </div>

                    <div className="space-y-2 text-xs text-slate-600 mb-4">
                      {loc.deskOfficer && (
                        <div>
                          <span className="font-semibold text-slate-700">Desk Officer:</span>{' '}
                          {loc.deskOfficer}
                        </div>
                      )}

                      {hasAddress && (
                        <div className="leading-relaxed">
                          <span className="font-semibold text-slate-700">Address:</span>{' '}
                          {loc.address}
                        </div>
                      )}

                      {hasContact && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <a
                            href={`tel:${loc.contactNumber}`}
                            className="font-medium text-slate-800 hover:underline"
                          >
                            {loc.contactNumber}
                          </a>
                        </div>
                      )}

                      {hasEmail && (
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-blue-500 shrink-0" />
                          <a
                            href={`mailto:${loc.officialEmail}`}
                            className="text-blue-700 hover:underline truncate"
                          >
                            {loc.officialEmail}
                          </a>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{loc.operatingHours || 'Mon - Fri: 8:00 AM - 5:00 PM'}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedLocationForModal(loc)}
                    className="w-full mt-2 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-900 font-semibold rounded-lg text-xs border border-blue-200 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Complete Details</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Regional Office Reference Card */}
      <div className="mt-8 bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-700 shrink-0" />
            <span>DMW Regional Office XII — Regional Center</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Corner of Lapu-Lapu and Benigno Aquino Streets, Barangay Zone III, Koronadal City, 9506 South Cotabato, Philippines
          </p>
          <div className="text-xs text-slate-500 mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            <span>Desk: <strong>(083) 520-9991</strong></span>
            <span>Mobile: <strong>0917-882-8412</strong></span>
            <span>Hotline: <strong>1349</strong></span>
            <span>Email: <strong>koronadal@dmw.gov.ph</strong></span>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {onNavigateToChatbot && (
            <button
              onClick={onNavigateToChatbot}
              className="text-xs bg-white hover:bg-slate-100 text-slate-800 font-semibold px-3 py-2 rounded-lg border border-slate-300 cursor-pointer shadow-xs"
            >
              Ask MAYA
            </button>
          )}
          {onNavigateToTrack && (
            <button
              onClick={onNavigateToTrack}
              className="text-xs bg-blue-800 hover:bg-blue-700 text-white font-semibold px-3.5 py-2 rounded-lg cursor-pointer shadow-xs"
            >
              Track My Request
            </button>
          )}
        </div>
      </div>

      {/* Modal: Detailed OHDO Information */}
      {selectedLocationForModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
          onClick={() => setSelectedLocationForModal(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-blue-900 text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Building className="w-5 h-5 text-blue-200" />
                <div>
                  <h3 className="font-bold text-base leading-tight">
                    {selectedLocationForModal.locationName}
                  </h3>
                  <p className="text-xs text-blue-200 mt-0.5">
                    OFW Help Desk Office (OHDO) Details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLocationForModal(null)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-800 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500 text-xs block">Municipality / City:</span>
                  <span className="font-bold text-blue-950 text-sm">
                    {selectedLocationForModal.municipalityCity}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Province:</span>
                  <span className="font-bold text-slate-800 text-sm">
                    {selectedLocationForModal.province}
                  </span>
                </div>
              </div>

              {selectedLocationForModal.deskOfficer && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-xs block mb-0.5">Designated Desk Officer:</span>
                  <span className="font-semibold text-slate-900">
                    {selectedLocationForModal.deskOfficer}
                  </span>
                </div>
              )}

              <div className="space-y-3 pt-2">
                <div>
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">
                    Office Address
                  </span>
                  <p className="text-slate-800 font-medium leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {selectedLocationForModal.address || fallbackInfo}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">
                      Contact Number
                    </span>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      {selectedLocationForModal.contactNumber ? (
                        <a
                          href={`tel:${selectedLocationForModal.contactNumber}`}
                          className="font-bold text-blue-800 hover:underline flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{selectedLocationForModal.contactNumber}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">{fallbackInfo}</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">
                      Email Address
                    </span>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      {selectedLocationForModal.officialEmail ? (
                        <a
                          href={`mailto:${selectedLocationForModal.officialEmail}`}
                          className="font-semibold text-blue-700 hover:underline truncate block flex items-center gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{selectedLocationForModal.officialEmail}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">{fallbackInfo}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">
                    Operating Hours
                  </span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <span>{selectedLocationForModal.operatingHours || 'Monday – Friday: 8:00 AM – 5:00 PM'}</span>
                  </p>
                </div>

                {selectedLocationForModal.notes && (
                  <div>
                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">
                      Available Services & Notes
                    </span>
                    <p className="text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-relaxed text-xs">
                      {selectedLocationForModal.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Informational Guidance */}
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                <p className="text-xs text-blue-950 leading-relaxed">
                  Visit this office during operating hours for assistance with case documentation, welfare verification, and creation of official referrals to DMW Region XII.
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedLocationForModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg text-xs cursor-pointer shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
