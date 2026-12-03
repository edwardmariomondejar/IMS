/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from './services/api';
import { User, Referral, RegionalOfficeInfo, OfwAssistanceRecord, AgencyEndorsement } from './types';
import { Header } from './components/common/Header';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { HomePage } from './components/public/HomePage';
import { ChatbotView } from './components/public/ChatbotView';
import { ServicesView } from './components/public/ServicesView';
import { TrackReferralView } from './components/public/TrackReferralView';
import { FeedbackView } from './components/public/FeedbackView';
import { FindOhdosView } from './components/public/FindOhdosView';
import { CalendarOfActivitiesView } from './components/public/CalendarOfActivitiesView';
import { LoginPage } from './components/auth/LoginPage';
import { OhdosDashboard } from './components/ohdos/OhdosDashboard';
import { MyReferralsView } from './components/ohdos/MyReferralsView';
import { NewReferralModal } from './components/ohdos/NewReferralModal';
import { ReferralDetailModal } from './components/ohdos/ReferralDetailModal';
import { DmwPersonnelDashboard } from './components/dmw/DmwPersonnelDashboard';
import { AssignedReferralsView } from './components/dmw/AssignedReferralsView';
import { ProgramPendingListView } from './components/dmw/ProgramPendingListView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PacdDashboard } from './components/pacd/PacdDashboard';
import { RegisterWalkInModal } from './components/pacd/RegisterWalkInModal';
import { EmailNotificationModal } from './components/common/EmailNotificationModal';
import { AccessTestModal } from './components/common/AccessTestModal';
import { AgencyEndorsementsListView } from './components/common/AgencyEndorsementsListView';
import { OhdoProfileView } from './components/ohdos/OhdoProfileView';
import { LogOfwAssistanceModal } from './components/ohdos/LogOfwAssistanceModal';
import { OfwAssistanceListView } from './components/ohdos/OfwAssistanceListView';
import { OfwAssistanceDetailModal } from './components/ohdos/OfwAssistanceDetailModal';
import { EndorsementLetterModal } from './components/common/EndorsementLetterModal';
import { OhdosReportsView } from './components/ohdos/OhdosReportsView';
import { RegisteredOfwsDirectory } from './components/common/RegisteredOfwsDirectory';
import { PrintRequirementsView } from './components/ohdos/PrintRequirementsView';
import { FaqPageView } from './components/public/FaqPageView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('home');
  const [adminSubTab, setAdminSubTab] = useState<string>('overview');
  const [emailCount, setEmailCount] = useState<number>(0);

  // Tracking and Feedback state passing
  const [trackRefNo, setTrackRefNo] = useState<string>('');
  const [feedbackRefNo, setFeedbackRefNo] = useState<string>('');
  const [feedbackToken, setFeedbackToken] = useState<string>('');

  // Modals
  const [showEmailModal, setShowEmailModal] = useState<boolean>(false);
  const [showNewReferralModal, setShowNewReferralModal] = useState<boolean>(false);
  const [showLogAssistanceModal, setShowLogAssistanceModal] = useState<boolean>(false);
  const [showRegisterWalkInModal, setShowRegisterWalkInModal] = useState<boolean>(false);
  const [showAccessTestModal, setShowAccessTestModal] = useState<boolean>(false);
  const [newReferralPrefill, setNewReferralPrefill] = useState<any>(undefined);
  const [selectedReferralForDetail, setSelectedReferralForDetail] = useState<Referral | null>(null);
  const [selectedAssistanceForDetail, setSelectedAssistanceForDetail] = useState<OfwAssistanceRecord | null>(null);
  const [selectedEndorsementForLetter, setSelectedEndorsementForLetter] = useState<AgencyEndorsement | null>(null);
  const [referralsVersion, setReferralsVersion] = useState<number>(0);
  const [regionalOffice, setRegionalOffice] = useState<RegionalOfficeInfo | null>(null);
  const [selectedPendingProgram, setSelectedPendingProgram] = useState<'BPBH' | 'AKSYON' | 'LDAP'>('LDAP');

  const handleNavigateToPendingList = (programAcronym: 'BPBH' | 'AKSYON' | 'LDAP') => {
    setSelectedPendingProgram(programAcronym);
    setActiveTab('program_pending_list');
  };

  const refreshEmailCount = () => {
    api.getSentEmails().then((emails) => {
      setEmailCount(emails.length);
    }).catch(() => {});
  };

  // Check auth session, regional office settings, and feedback email links on load
  useEffect(() => {
    // Load Regional Office Info dynamically for public footer and system-wide settings
    api.getRegionalOffice()
      .then((office) => {
        if (office) setRegionalOffice(office);
      })
      .catch((err) => console.warn('Could not load regional office info', err));

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      const ref = params.get('ref');
      if (token) {
        setFeedbackToken(token);
        if (ref) setFeedbackRefNo(ref);
        setActiveTab('feedback');
      }
    }

    api.getCurrentUser().then((user) => {
      if (user) {
        setCurrentUser(user);
        // default landing based on role
        if (user.role === 'OHDOS') setActiveTab('ohdos_dashboard');
        else if (user.role === 'PACD') setActiveTab('pacd_dashboard');
        else if (user.role === 'DMW Personnel') setActiveTab('dmw_dashboard');
        else if (user.role === 'Administrator') setActiveTab('admin_dashboard');
      }
    });
    refreshEmailCount();
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'OHDOS') {
      setActiveTab('ohdos_dashboard');
    } else if (user.role === 'PACD') {
      setActiveTab('pacd_dashboard');
    } else if (user.role === 'DMW Personnel') {
      setActiveTab('dmw_dashboard');
    } else if (user.role === 'Administrator') {
      setActiveTab('admin_dashboard');
    } else {
      setActiveTab('home');
    }
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setActiveTab('home');
  };

  const handleTabSelect = (tab: string) => {
    if (tab === 'track') setTrackRefNo('');

    if (tab === 'logout') {
      handleLogout();
      return;
    }

    if (tab === 'log-ofw-assistance') {
      setShowLogAssistanceModal(true);
      return;
    }

    if (tab === 'new-referral') {
      setNewReferralPrefill(undefined);
      setShowNewReferralModal(true);
      return;
    }

    if (tab === 'register-walk-in') {
      setShowRegisterWalkInModal(true);
      return;
    }

    if (!currentUser) {
      setActiveTab(tab);
      return;
    }

    if (tab === 'registered-ofws' || tab === 'registered_ofws') {
      setActiveTab('registered-ofws');
      return;
    }

    if (currentUser.role === 'OHDOS') {
      if (tab === 'dashboard' || tab === 'ohdos_dashboard') {
        setActiveTab('ohdos_dashboard');
      } else if (tab === 'my-referrals') {
        setActiveTab('my-referrals');
      } else if (tab === 'ofw-assistance' || tab === 'ofw_assistance') {
        setActiveTab('ofw-assistance');
      } else if (tab === 'reports') {
        setActiveTab('reports');
      } else {
        setActiveTab(tab);
      }
    } else if (currentUser.role === 'PACD') {
      if (tab === 'dashboard' || tab === 'pacd_dashboard') {
        setActiveTab('pacd_dashboard');
      } else {
        setActiveTab(tab);
      }
    } else if (currentUser.role === 'DMW Personnel') {
      if (tab === 'dashboard' || tab === 'dmw_dashboard') {
        setActiveTab('dmw_dashboard');
      } else if (tab === 'assigned-referrals') {
        setActiveTab('assigned-referrals');
      } else if (tab === 'pending-lists' || tab === 'program_pending_list') {
        setActiveTab('program_pending_list');
      } else {
        setActiveTab(tab);
      }
    } else if (currentUser.role === 'Administrator') {
      if (tab === 'dashboard' || tab === 'admin_dashboard') {
        setActiveTab('admin_dashboard');
        setAdminSubTab('overview');
      } else if (tab === 'pending-lists' || tab === 'program_pending_list') {
        setActiveTab('program_pending_list');
      } else if (['users', 'referrals', 'endorsements', 'feedback', 'reports', 'ohdos', 'settings'].includes(tab)) {
        setActiveTab('admin_dashboard');
        setAdminSubTab(tab);
      } else {
        setActiveTab(tab);
      }
    } else {
      setActiveTab(tab);
    }
  };

  const handleNavigateToTrack = (refNo?: string) => {
    if (refNo) setTrackRefNo(refNo);
    setActiveTab('track');
  };

  const handleNavigateToFeedback = (refNo?: string, token?: string) => {
    if (refNo) setFeedbackRefNo(refNo);
    if (token) setFeedbackToken(token);
    setActiveTab('feedback');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
      {/* Universal Institutional Header */}
      <Header
        currentUser={currentUser}
        onOpenLogin={() => setActiveTab('login')}
        onLoginClick={() => setActiveTab('login')}
        onLogout={handleLogout}
        onLogoutClick={handleLogout}
        onOpenEmails={() => setShowEmailModal(true)}
        onOpenEmailModal={() => setShowEmailModal(true)}
        unreadEmailCount={emailCount}
        onOpenAccessTest={() => setShowAccessTestModal(true)}
      />

      {/* Primary Navigation Bar with Role Awareness */}
      <Navbar
        activeTab={activeTab}
        activeAdminSubTab={adminSubTab}
        onSelectTab={handleTabSelect}
        onTabChange={handleTabSelect}
        onLogout={handleLogout}
        onOpenLogAssistance={() => setShowLogAssistanceModal(true)}
        onOpenNewReferral={() => {
          setNewReferralPrefill(undefined);
          setShowNewReferralModal(true);
        }}
        onOpenRegisterWalkIn={() => setShowRegisterWalkInModal(true)}
        currentUser={currentUser}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {/* Public Views */}
        {activeTab === 'home' && (
          <HomePage
            onNavigate={setActiveTab}
            onNavigateTab={setActiveTab}
            onNavigateToTrack={handleNavigateToTrack}
          />
        )}

        {activeTab === 'services' && (
          <ServicesView
            onNavigateToFindOhdos={() => setActiveTab('find-ohdos')}
            onSelectProgramForChat={(acronym) => {
              setActiveTab('chatbot');
            }}
            onSelectProgramForChatbot={(acronym) => {
              setActiveTab('chatbot');
            }}
          />
        )}

        {(activeTab === 'ohdos' || activeTab === 'find-ohdos') && (
          <FindOhdosView
            onNavigateToChatbot={() => setActiveTab('chatbot')}
            onNavigateToTrack={() => setActiveTab('track')}
            onNavigateToServices={() => setActiveTab('services')}
          />
        )}

        {activeTab === 'chatbot' && (
          <ChatbotView
            onNavigateToFindOhdos={() => setActiveTab('find-ohdos')}
            onNavigateToServices={() => setActiveTab('services')}
            onNavigateToTrack={() => setActiveTab('track')}
          />
        )}

        {activeTab === 'track' && (
          <TrackReferralView
            initialRefNo={trackRefNo}
            onNavigateToFeedback={handleNavigateToFeedback}
          />
        )}

        {(activeTab === 'activities' || activeTab === 'calendar-activities') && (
          <CalendarOfActivitiesView
            currentUser={currentUser}
            onNavigateHome={() => {
              if (currentUser?.role === 'OHDOS') setActiveTab('ohdos_dashboard');
              else if (currentUser?.role === 'DMW Personnel') setActiveTab('dmw_dashboard');
              else if (currentUser?.role === 'Administrator') setActiveTab('admin_dashboard');
              else if (currentUser?.role === 'PACD') setActiveTab('pacd_dashboard');
              else setActiveTab('home');
            }}
          />
        )}

        {activeTab === 'feedback' && (
          <FeedbackView
            initialRefNo={feedbackRefNo}
            token={feedbackToken}
            onNavigateHome={() => setActiveTab('home')}
            onNavigateToTrack={() => setActiveTab('track')}
          />
        )}

        {(activeTab === 'faqs' || activeTab === 'faq') && (
          <FaqPageView
            onNavigateToServices={() => setActiveTab('services')}
            onNavigateToOhdos={() => setActiveTab('ohdos')}
            onNavigateToTrack={() => setActiveTab('track')}
            onNavigateToChatbot={() => setActiveTab('chatbot')}
          />
        )}

        {activeTab === 'login' && (
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onCancel={() => setActiveTab('home')}
          />
        )}

        {/* Authenticated Role Views */}
        {activeTab === 'ohdos_dashboard' && currentUser?.role === 'OHDOS' && (
          <OhdosDashboard
            currentUser={currentUser}
            onOpenLogAssistance={() => setShowLogAssistanceModal(true)}
            onNavigateToOfwAssistance={() => setActiveTab('ofw-assistance')}
            onNavigateToMyReferrals={() => setActiveTab('my-referrals')}
            onNavigateToProfile={() => setActiveTab('profile')}
            onNavigateToActivities={() => setActiveTab('activities')}
            onNavigateToRegisteredOfws={() => setActiveTab('registered-ofws')}
            onSelectAssistanceDetail={(r) => setSelectedAssistanceForDetail(r)}
            refreshTrigger={referralsVersion}
          />
        )}

        {(activeTab === 'ofw-assistance' || activeTab === 'ofw_assistance') && currentUser?.role === 'OHDOS' && (
          <OfwAssistanceListView
            currentUser={currentUser}
            onOpenLogAssistance={() => setShowLogAssistanceModal(true)}
            onSelectAssistanceDetail={(r) => setSelectedAssistanceForDetail(r)}
            onOpenEndorsementLetter={(e) => setSelectedEndorsementForLetter(e)}
            onSelectReferralDetail={(r) => setSelectedReferralForDetail(r)}
            refreshTrigger={referralsVersion}
          />
        )}

        {activeTab === 'my-referrals' && currentUser?.role === 'OHDOS' && (
          <MyReferralsView
            currentUser={currentUser}
            onOpenNewReferral={(prefill) => {
              setNewReferralPrefill(prefill);
              setShowNewReferralModal(true);
            }}
            onSelectReferralDetail={(r) => setSelectedReferralForDetail(r)}
            onNavigateToDashboard={() => setActiveTab('ohdos_dashboard')}
            refreshTrigger={referralsVersion}
          />
        )}

        {activeTab === 'profile' && currentUser?.role === 'OHDOS' && (
          <OhdoProfileView
            currentUser={currentUser}
            onUpdateCurrentUser={(updated) => setCurrentUser(updated)}
            onNavigateHome={() => setActiveTab('ohdos_dashboard')}
          />
        )}

        {activeTab === 'reports' && currentUser?.role === 'OHDOS' && (
          <OhdosReportsView
            currentUser={currentUser}
            onOpenEndorsementLetter={(e) => setSelectedEndorsementForLetter(e)}
            onNavigateBack={() => setActiveTab('ohdos_dashboard')}
          />
        )}

        {(activeTab === 'print-requirements' || activeTab === 'print_requirements') && currentUser && (
          <PrintRequirementsView
            currentUser={currentUser}
            onNavigateBack={() => setActiveTab('ohdos_dashboard')}
          />
        )}

        {activeTab === 'profile' && currentUser && currentUser.role !== 'OHDOS' && (
          <div className="max-w-2xl mx-auto px-4 py-12">
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">
                User Profile
              </h2>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Full Name:</span>
                  <span className="font-bold text-slate-900">{currentUser.fullName}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Role:</span>
                  <span className="font-semibold text-blue-900">{currentUser.role}</span>
                </div>
                {currentUser.position && (
                  <div className="flex justify-between py-2 border-b border-slate-50">
                    <span className="text-slate-500 font-medium">Position:</span>
                    <span className="font-semibold text-slate-900">{currentUser.position}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Username:</span>
                  <span className="font-mono text-slate-800">{currentUser.username}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Email:</span>
                  <span className="text-slate-800">{currentUser.email}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Account Status:</span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    {currentUser.status}
                  </span>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => {
                    if (currentUser.role === 'PACD') setActiveTab('pacd_dashboard');
                    else if (currentUser.role === 'DMW Personnel') setActiveTab('dmw_dashboard');
                    else setActiveTab('admin_dashboard');
                  }}
                  className="bg-blue-900 hover:bg-blue-800 text-white font-semibold text-xs px-4 py-2 rounded cursor-pointer"
                >
                  Return to Dashboard
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'dmw_dashboard' && (currentUser?.role === 'DMW Personnel' || currentUser?.role === 'Administrator') && (
          <DmwPersonnelDashboard
            currentUser={currentUser}
            onViewEmails={() => setShowEmailModal(true)}
            onNavigateToAssignedReferrals={() => setActiveTab('assigned-referrals')}
            onNavigateToProgramPendingList={handleNavigateToPendingList}
            onNavigateToActivities={() => setActiveTab('activities')}
            onNavigateToRegisteredOfws={() => setActiveTab('registered-ofws')}
            refreshTrigger={referralsVersion}
          />
        )}

        {activeTab === 'assigned-referrals' && (currentUser?.role === 'DMW Personnel' || currentUser?.role === 'Administrator') && (
          <AssignedReferralsView
            currentUser={currentUser}
            onViewEmails={() => setShowEmailModal(true)}
            onNavigateToDashboard={() => setActiveTab('dmw_dashboard')}
            onNavigateToProgramPendingList={handleNavigateToPendingList}
            onReferralUpdated={() => setReferralsVersion((v) => v + 1)}
            refreshTrigger={referralsVersion}
          />
        )}

        {activeTab === 'endorsements' && currentUser && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <AgencyEndorsementsListView
              currentUser={currentUser}
              onNavigateBack={() => {
                if (currentUser.role === 'OHDOS') setActiveTab('ohdos_dashboard');
                else if (currentUser.role === 'DMW Personnel') setActiveTab('dmw_dashboard');
                else if (currentUser.role === 'PACD') setActiveTab('pacd_dashboard');
                else setActiveTab('admin_dashboard');
              }}
              refreshTrigger={referralsVersion}
            />
          </div>
        )}

        {(activeTab === 'program_pending_list' || activeTab === 'pending-lists') && (currentUser?.role === 'DMW Personnel' || currentUser?.role === 'Administrator') && (
          <ProgramPendingListView
            currentUser={currentUser}
            activeProgramAcronym={selectedPendingProgram}
            onNavigateBack={() => {
              if (currentUser.role === 'DMW Personnel') setActiveTab('dmw_dashboard');
              else setActiveTab('admin_dashboard');
            }}
            onSelectProgram={setSelectedPendingProgram}
          />
        )}

        {(activeTab === 'registered-ofws' || activeTab === 'registered_ofws') && currentUser && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <RegisteredOfwsDirectory
              currentUser={currentUser}
              onNavigateHome={() => {
                if (currentUser.role === 'OHDOS') setActiveTab('ohdos_dashboard');
                else if (currentUser.role === 'DMW Personnel') setActiveTab('dmw_dashboard');
                else if (currentUser.role === 'Administrator') setActiveTab('admin_dashboard');
                else setActiveTab('home');
              }}
            />
          </div>
        )}

        {activeTab === 'admin_dashboard' && currentUser?.role === 'Administrator' && (
          <AdminDashboard
            currentUser={currentUser}
            activeAdminSubTab={adminSubTab}
            onNavigateSubTab={setAdminSubTab}
            onRegionalOfficeUpdated={setRegionalOffice}
          />
        )}

        {/* PACD Dashboard */}
        {activeTab === 'pacd_dashboard' && currentUser?.role === 'PACD' && (
          <PacdDashboard
            currentUser={currentUser}
            onOpenRegisterModal={() => setShowRegisterWalkInModal(true)}
            refreshTrigger={referralsVersion}
          />
        )}
      </main>

      {/* Footer */}
      <Footer regionalOffice={regionalOffice} />

      {/* Modals */}
      {/* 1. OHDOS Official Referral Creation Modal (Section 10) */}
      <NewReferralModal
        isOpen={showNewReferralModal}
        prefillData={newReferralPrefill}
        onClose={() => {
          setShowNewReferralModal(false);
          setNewReferralPrefill(undefined);
        }}
        onSuccess={(newRef) => {
          // Keep open to let user copy the generated reference number
          setReferralsVersion((v) => v + 1);
        }}
      />

      {/* 2. PACD Register Walk-in Client Modal */}
      {currentUser && (
        <RegisterWalkInModal
          isOpen={showRegisterWalkInModal}
          currentUser={currentUser}
          onClose={() => setShowRegisterWalkInModal(false)}
          onSuccess={() => {
            setReferralsVersion((v) => v + 1);
          }}
        />
      )}

      {/* 3. Referral Details & Case Action Modal */}
      <ReferralDetailModal
        referral={selectedReferralForDetail}
        currentUser={currentUser}
        onClose={() => setSelectedReferralForDetail(null)}
        onUpdated={(updatedRef) => {
          setSelectedReferralForDetail(updatedRef);
          setReferralsVersion((v) => v + 1);
        }}
      />

      {/* 4. Section 15 Email Notification Outbox Simulator */}
      <EmailNotificationModal
        isOpen={showEmailModal}
        onClose={() => {
          setShowEmailModal(false);
          refreshEmailCount();
        }}
        onSelectFeedbackLink={(refNo, token) => {
          handleNavigateToFeedback(refNo, token);
        }}
      />

      {/* 5. Section 21 Access & Role Security Testing Modal */}
      <AccessTestModal
        isOpen={showAccessTestModal}
        currentUser={currentUser}
        onClose={() => setShowAccessTestModal(false)}
        onSwitchUser={(user) => {
          if (user) {
            handleLoginSuccess(user);
          } else {
            handleLogout();
          }
        }}
      />

      {/* 7. OHDOS Log OFW Assistance Modal */}
      {currentUser && (
        <LogOfwAssistanceModal
          isOpen={showLogAssistanceModal}
          currentUser={currentUser}
          onClose={() => setShowLogAssistanceModal(false)}
          onSuccess={(ast, ref, end) => {
            setReferralsVersion((v) => v + 1);
          }}
          onOpenEndorsementLetter={(end) => setSelectedEndorsementForLetter(end)}
        />
      )}

      {/* 8. OFW Assistance Detail Modal */}
      {currentUser && (
        <OfwAssistanceDetailModal
          isOpen={!!selectedAssistanceForDetail}
          assistanceId={selectedAssistanceForDetail?.id || null}
          currentUser={currentUser}
          onClose={() => setSelectedAssistanceForDetail(null)}
          onOpenEndorsementLetter={(end) => setSelectedEndorsementForLetter(end)}
          onSelectReferralDetail={(ref) => setSelectedReferralForDetail(ref)}
        />
      )}

      {/* 9. Agency Endorsement Letter Modal */}
      {currentUser && selectedEndorsementForLetter && (
        <EndorsementLetterModal
          isOpen={!!selectedEndorsementForLetter}
          endorsement={selectedEndorsementForLetter}
          currentUser={currentUser}
          onClose={() => setSelectedEndorsementForLetter(null)}
          onLetterSaved={() => setReferralsVersion((v) => v + 1)}
        />
      )}
    </div>
  );
}
