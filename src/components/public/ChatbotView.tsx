/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User as UserIcon, AlertCircle, HelpCircle, CheckCircle2, MapPin } from 'lucide-react';
import { api } from '../../services/api';
import { DMWProgram } from '../../types';

interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  matchedPrograms?: DMWProgram[];
  requiresAssistance?: boolean;
}

interface ChatbotViewProps {
  onNavigateToFindOhdos?: () => void;
  onNavigateToTrack?: () => void;
  onNavigateToServices?: () => void;
}

export const ChatbotView: React.FC<ChatbotViewProps> = ({
  onNavigateToFindOhdos,
  onNavigateToTrack,
  onNavigateToServices,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Kumusta! Ako si MAYA.\n\nMay tanong ka tungkol sa pagiging OFW? Maaari mong itanong sa akin ang tungkol sa DMW programs and services, employment, documentation, assistance, welfare, repatriation, and other OFW-related concerns.\n\nAno ang maitutulong ko sa iyo?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || inputQuery).trim();
    if (!textToSend || loading) return;

    const userMsg: Message = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setLoading(true);

    try {
      const response = await api.queryChatbot(textToSend);
      const botMsg: Message = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: response.answer,
        matchedPrograms: response.matchedPrograms,
        requiresAssistance: response.requiresAssistance,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg: Message = {
        id: `bot-err-${Date.now()}`,
        sender: 'bot',
        text: 'Sorry, I am unable to retrieve information at this moment. Please try again or contact your nearest DMW Region XII office directly.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const sampleKeywords = [
    { label: 'Repatriation Assistance', query: 'Do you have repatriation assistance?' },
    { label: 'Legal Help for OFWs', query: 'I need legal help.' },
    { label: 'G2G Job Opportunities', query: 'Are there government-to-government jobs?' },
    { label: 'Returning OFW (BM)', query: 'I am a returning OFW.' },
    { label: 'Where is OHDOS located?', query: 'Where is the OHDOS located?' },
    { label: 'All DMW Programs', query: 'What programs are available for OFWs?' },
    { label: 'Check referral status', query: 'How do I check my referral status?' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8">
      {/* Header card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm mb-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-900 text-amber-300 flex items-center justify-center shrink-0 shadow-2xs">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Ask MAYA
                </h2>
                <span className="text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                  Gabay Mo sa Bawat Hakbang
                </span>
              </div>
              <div className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-800">
                  May tanong tungkol sa pagiging OFW o serbisyo ng DMW?
                </p>
                <p className="text-slate-600 mt-0.5">
                  Narito si MAYA upang magbigay ng mabilis na impormasyon ukol sa mga programa, benepisyo, tulong, at proseso sa Region XII.
                </p>
              </div>
            </div>
          </div>
          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Online & Ready</span>
          </span>
        </div>

        {/* Section 9 Compliance Note */}
        <div className="mt-4 bg-blue-50/60 border border-blue-200/80 rounded-xl p-3 text-xs text-slate-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            <strong className="text-blue-950">Official Notice:</strong> MAYA provides informational guidance only based on approved DMW records. MAYA cannot create an official referral, submit an intake ticket, automatically assign an OHDOS, guarantee eligibility or approval, or make decisions for DMW. OFWs must personally approach their assigned OHDOS to have an official referral created.
          </span>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Karaniwang Tanong (Common Questions):</div>
          <div className="flex flex-wrap gap-2">
            {sampleKeywords.map((item, i) => (
              <button
                key={i}
                onClick={() => handleSend(item.query)}
                className="text-xs bg-slate-50 hover:bg-blue-50 hover:text-blue-900 hover:border-blue-300 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 transition-all cursor-pointer font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages area */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col h-[520px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'bot' && (
                <div className="w-8 h-8 rounded-full bg-blue-900 text-white flex items-center justify-center shrink-0 text-xs">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-lg p-3.5 text-sm ${
                  m.sender === 'user'
                    ? 'bg-blue-900 text-white rounded-br-none'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-line leading-relaxed">{m.text}</div>

                {/* If chatbot indicated need for assistance / OHDOS intervention */}
                {m.requiresAssistance && (
                  <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                    <button
                      onClick={() => onNavigateToFindOhdos?.()}
                      className="bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Find an OHDOS
                    </button>
                    <button
                      onClick={() => onNavigateToTrack?.()}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-medium px-3 py-1.5 rounded cursor-pointer"
                    >
                      Track Existing Referral
                    </button>
                  </div>
                )}

                <div
                  className={`text-[10px] mt-1.5 ${
                    m.sender === 'user' ? 'text-blue-200 text-right' : 'text-slate-400'
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>
              {m.sender === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-700 text-white flex items-center justify-center shrink-0 text-xs">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 justify-start items-center text-slate-500 text-xs">
              <div className="w-8 h-8 rounded-full bg-blue-900 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-slate-600 animate-pulse">
                MAYA is checking approved DMW Region XII records...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Query Input */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask MAYA a question (e.g. 'repatriation', 'legal help', 'returning OFW', 'SPIMS')..."
              className="flex-1 bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
            />
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="bg-blue-800 hover:bg-blue-700 disabled:bg-slate-300 text-white px-4 py-2.5 rounded-md font-semibold text-sm transition-colors flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Ask MAYA</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
