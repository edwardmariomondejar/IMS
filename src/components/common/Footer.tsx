/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { RegionalOfficeInfo } from '../../types';
import { api } from '../../services/api';

interface FooterProps {
  regionalOffice?: RegionalOfficeInfo | null;
}

export const Footer: React.FC<FooterProps> = ({ regionalOffice: propOffice }) => {
  const [internalOffice, setInternalOffice] = useState<RegionalOfficeInfo | null>(null);

  // If not provided via prop, fetch directly from existing regional office settings endpoint
  useEffect(() => {
    if (!propOffice) {
      let isMounted = true;
      api.getRegionalOffice()
        .then((data) => {
          if (isMounted && data) {
            setInternalOffice(data);
          }
        })
        .catch(() => {});
      return () => {
        isMounted = false;
      };
    }
  }, [propOffice]);

  const office = propOffice || internalOffice;

  const officeName = office?.officeName?.trim();
  const address = office?.address?.trim();
  const contactNumber = office?.contactNumber?.trim();
  const emailAddress = office?.emailAddress?.trim();

  const contactItems: { label: string; value: string }[] = [];
  if (contactNumber) {
    contactItems.push({ label: 'Contact', value: contactNumber });
  }
  if (emailAddress) {
    contactItems.push({ label: 'Email', value: emailAddress });
  }

  return (
    <footer id="public-footer" className="bg-slate-950 text-slate-400 text-xs py-10 border-t border-slate-800/80 mt-auto">
      <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        <div className="text-center md:text-left space-y-1.5">
          <div className="flex items-center justify-center md:justify-start gap-2 text-slate-300 font-semibold text-xs mb-1">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span>Republika ng Pilipinas • Kagawaran ng Manggagawang Pandarayuhan</span>
          </div>
          {officeName && (
            <div id="footer-office-name" className="font-extrabold text-white text-sm tracking-tight">
              {officeName}
            </div>
          )}
          {address && (
            <div id="footer-office-address" className="text-xs text-slate-400 max-w-md leading-relaxed">
              {address}
            </div>
          )}
          {contactItems.length > 0 && (
            <div id="footer-office-contacts" className="text-xs text-slate-400 pt-1 flex flex-wrap justify-center md:justify-start items-center gap-x-3 gap-y-1">
              {contactItems.map((item, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-slate-600 hidden sm:inline">•</span>}
                  <span>
                    <span className="text-slate-500 font-medium">{item.label}:</span>{' '}
                    <span className="text-slate-300 font-semibold">{item.value}</span>
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
          <p className="text-[11px] text-amber-300/80 pt-1 italic">
            “DMW is here to help you — Serbisyong tapat at may malasakit para sa Bagong Bayani.”
          </p>
        </div>

        <div className="flex flex-col md:items-end gap-2 text-xs text-slate-400 text-center md:text-right">
          <div className="font-semibold text-slate-200">DMW Region XII Inquiry Management System (IMS)</div>
        </div>
      </div>
    </footer>
  );
};
