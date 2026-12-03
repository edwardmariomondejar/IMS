/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Star, CheckCircle2, AlertTriangle, ShieldCheck, Mail, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';

interface FeedbackViewProps {
  initialRefNo?: string;
  token?: string;
  onNavigateHome?: () => void;
  onNavigateToTrack?: () => void;
}

export const FeedbackView: React.FC<FeedbackViewProps> = ({
  initialRefNo,
  token: propToken,
  onNavigateHome,
  onNavigateToTrack,
}) => {
  // Determine token from props or URL search params
  const [token, setToken] = useState<string>(() => {
    if (propToken) return propToken;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('token') || '';
    }
    return '';
  });

  const [refNoFromUrl, setRefNoFromUrl] = useState<string>(() => {
    if (initialRefNo) return initialRefNo;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('ref') || '';
    }
    return '';
  });

  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [ofwName, setOfwName] = useState<string>('');
  const [isEligible, setIsEligible] = useState<boolean | null>(null);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Feedback form state
  const [satisfactionRating, setSatisfactionRating] = useState<number>(5);
  const [overallRating, setOverallRating] = useState<'Outstanding' | 'Very Satisfactory' | 'Satisfactory' | 'Fair' | 'Poor'>('Very Satisfactory');
  const [whatTheyAppreciated, setWhatTheyAppreciated] = useState('');
  const [whatCanBeImproved, setWhatCanBeImproved] = useState('');
  const [comments, setComments] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (propToken) {
      setToken(propToken);
    }
  }, [propToken]);

  useEffect(() => {
    if (initialRefNo) {
      setRefNoFromUrl(initialRefNo);
    }
  }, [initialRefNo]);

  useEffect(() => {
    if (token) {
      verifyToken(token, refNoFromUrl);
    } else {
      setIsEligible(false);
    }
  }, [token, refNoFromUrl]);

  const verifyToken = async (authToken: string, refToCheck?: string) => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const res = await api.verifyFeedbackToken(authToken, refToCheck);
      if (res.eligible && res.referenceNumber) {
        setIsEligible(true);
        setReferenceNumber(res.referenceNumber);
        setOfwName(res.ofwName || 'Valued OFW');
        setAlreadySubmitted(!!res.alreadySubmitted);
        setStatusMessage(null);
      } else {
        setIsEligible(false);
        setStatusMessage(
          res.message ||
          'Feedback is available through the email notification sent after your concern has been addressed. Please use the “Provide Feedback” link in the email.'
        );
      }
    } catch (err: any) {
      setIsEligible(false);
      setStatusMessage('Security verification failed. Please use the original “Provide Feedback” link in your email notification.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referenceNumber || !token) return;

    setSubmitting(true);
    try {
      await api.submitFeedback({
        referenceNumber,
        feedbackToken: token,
        satisfactionRating,
        overallRating,
        whatTheyAppreciated,
        whatCanBeImproved,
        comments,
        suggestions
      });
      setSubmittedSuccess(true);
    } catch (err: any) {
      alert(err.message || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  // Case 1: No token provided -> Display the exact mandated explanation
  if (!token) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-8 shadow-sm text-center">
          <div className="w-14 h-14 bg-blue-50 text-blue-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">
            Feedback Access Notice
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed max-w-lg mx-auto mb-6">
            Feedback is available through the email notification sent after your concern has been addressed. Please use the “Provide Feedback” link in the email.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onNavigateHome?.()}
              className="bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold px-5 py-2.5 rounded-md cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Home</span>
            </button>
            <button
              onClick={() => onNavigateToTrack?.()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-5 py-2.5 rounded-md cursor-pointer transition-colors"
            >
              Track Referral Status
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Loading verification
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-800 mb-4"></div>
        <p className="text-sm text-slate-600 font-medium">
          Verifying authorized feedback link...
        </p>
      </div>
    );
  }

  // Case 3: Token invalid, expired, or mismatched
  if (isEligible === false) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-8 shadow-sm text-center">
          <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">
            Feedback Link Verification
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed max-w-lg mx-auto mb-6">
            {statusMessage || 'Feedback is available through the email notification sent after your concern has been addressed. Please use the “Provide Feedback” link in the email.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onNavigateHome?.()}
              className="bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold px-5 py-2.5 rounded-md cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Home</span>
            </button>
            <button
              onClick={() => onNavigateToTrack?.()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-5 py-2.5 rounded-md cursor-pointer transition-colors"
            >
              Track Referral Status
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Case 4: Feedback submitted successfully
  if (submittedSuccess) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white border border-emerald-300 rounded-lg p-8 shadow-sm text-center">
          <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-700">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">
            Thank you. Your feedback has been submitted successfully.
          </h3>
          <p className="text-sm text-slate-600 max-w-lg mx-auto mb-6">
            We sincerely appreciate your time, <strong>{ofwName}</strong>. Your evaluation for referral <span className="font-mono text-blue-900 font-bold">{referenceNumber}</span> helps the Department of Migrant Workers Region XII continually improve our service delivery to all OFWs.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => onNavigateHome?.()}
              className="bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold px-5 py-2.5 rounded-md cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Home</span>
            </button>
            <button
              onClick={() => onNavigateToTrack?.()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-5 py-2.5 rounded-md cursor-pointer transition-colors"
            >
              Track Referral Status
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Case 5: Verified authorized referral -> Render the Feedback Form
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Page Title */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-1">
          Client Feedback & Satisfaction Survey
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          In line with the DMW Citizen's Charter and Republic Act No. 11032, your honest feedback helps us enhance migrant worker assistance across Region XII.
        </p>

        {/* Section 16 Privacy Notice */}
        <div className="mt-3 bg-slate-50 border border-slate-200 p-2.5 rounded text-xs text-slate-600 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            <strong>Secure Feedback:</strong> You are submitting feedback for your verified referral. Internal lists and feedback reports are strictly restricted to authorized officials.
          </span>
        </div>
      </div>

      <div className="space-y-6">
        {alreadySubmitted && (
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-md text-xs text-blue-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <strong>Previous Evaluation Recorded:</strong> Feedback has already been recorded for this referral. Submitting this form will update your response on file.
            </div>
          </div>
        )}

        {/* Feedback Form for this Verified Referral */}
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <div className="text-xs text-blue-800 font-bold uppercase tracking-wider">
              Verified Referral for Feedback
            </div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">
              Reference No.: <span className="font-mono text-blue-900">{referenceNumber}</span>
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Dear <strong>{ofwName}</strong>, your concern has been resolved. We would appreciate your feedback about the assistance you received.
            </div>
          </div>

          {/* 1. Satisfaction Rating (1-5 stars) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              1. Satisfaction Rating (1 to 5):
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setSatisfactionRating(star)}
                  className="p-1 text-slate-300 hover:text-amber-400 focus:outline-none cursor-pointer transition-colors"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= satisfactionRating
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-sm font-semibold text-slate-700 ml-2">
                {satisfactionRating} of 5 Stars
              </span>
            </div>
          </div>

          {/* 2. Overall Rating */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              2. Overall Rating:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['Outstanding', 'Very Satisfactory', 'Satisfactory', 'Fair', 'Poor'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setOverallRating(r)}
                  className={`px-3 py-2 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    overallRating === r
                      ? 'bg-blue-800 text-white border-blue-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* 3. What they appreciated */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              3. What they appreciated:
            </label>
            <textarea
              rows={2}
              value={whatTheyAppreciated}
              onChange={(e) => setWhatTheyAppreciated(e.target.value)}
              placeholder="What aspects of the DMW assistance or officer handling were most helpful to you?"
              className="w-full border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {/* 4. What can be improved */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              4. What can be improved:
            </label>
            <textarea
              rows={2}
              value={whatCanBeImproved}
              onChange={(e) => setWhatCanBeImproved(e.target.value)}
              placeholder="What could DMW Region XII do better in processing referrals?"
              className="w-full border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {/* 5. Additional Comments & Suggestions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Additional Comments:
              </label>
              <textarea
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Any general remarks or thoughts..."
                className="w-full border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Suggestions:
              </label>
              <textarea
                rows={3}
                value={suggestions}
                onChange={(e) => setSuggestions(e.target.value)}
                placeholder="Recommendations for regional programs..."
                className="w-full border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white font-bold text-sm px-6 py-2.5 rounded-md shadow-sm transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
