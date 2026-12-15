import React, { useState, useEffect, useRef, useCallback } from "react";
import { LearnerIdentity } from "./types";
import { auth, updateLearnerActivity, logoutLearner, isAdmin, clearAllLocalUserData } from "./lib/firebase";
import { IconCodePicker } from "./components/IconCodePicker";
import { NotebookHeader, TabType } from "./components/NotebookHeader";
import { MissionPractice } from "./components/MissionPractice";
import { VoicePostcardSection } from "./components/VoicePostcardSection";
import { EnglishBasics } from "./components/EnglishBasics";
import { InteractiveQuizzes } from "./components/InteractiveQuizzes";
import { MyHistory } from "./components/MyHistory";
import { preloadVoices, stopAllSpeech } from "./lib/speech";
import { AdminAnalyticsPanel } from "./components/AdminAnalyticsPanel";

export default function App() {
  const [identity, setIdentity] = useState<LearnerIdentity | null>(null);
  const [language, setLanguage] = useState<"en" | "te">("en");
  const [activeTab, setActiveTab] = useState<TabType>("missions");
  const [waitingCount] = useState<number>(0);
  const [admin, setAdmin] = useState(false);
  const [voiceError,setVoiceError]=useState(false);
  useEffect(()=>{const handler=()=>setVoiceError(true);window.addEventListener("chinnu-voice-error",handler);return ()=>window.removeEventListener("chinnu-voice-error",handler);},[]);
  const [showAdmin, setShowAdmin] = useState<boolean>(false);

  useEffect(() => {
    preloadVoices();
    // Execute a one-time fresh launch cleanup of all legacy test & demo user details
    const FRESH_LAUNCH_KEY = "chinnu_fresh_launch_reset_v1";
    if (!localStorage.getItem(FRESH_LAUNCH_KEY)) {
      clearAllLocalUserData();
      localStorage.setItem(FRESH_LAUNCH_KEY, "true");
    }
  }, []);

  // 3-minute idle auto-return timer (180 seconds)
  const [idleSeconds, setIdleSeconds] = useState<number>(0);
  const idleTimerRef = useRef<any>(null);

  const resetIdleTimer = useCallback(() => {
    setIdleSeconds(0);
  }, []);

  // Set up event listeners for any activity
  useEffect(() => {
    const events = ["mousedown", "mousemove", "keypress", "scroll", "touchstart"];
    const handler = () => resetIdleTimer();
    events.forEach(event => window.addEventListener(event, handler));

    idleTimerRef.current = setInterval(() => {
      setIdleSeconds(prev => {
        const next = prev + 1;
        if (next >= 180 && identity) {
          // Auto logout after 3 minutes of inactivity on shared device
          void logoutLearner().catch(()=>{});
          setIdentity(null);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => {
      events.forEach(event => window.removeEventListener(event, handler));
      if (idleTimerRef.current) clearInterval(idleTimerRef.current);
    };
  }, [identity, resetIdleTimer]);

  useEffect(() => {
    if (!identity) {
      stopAllSpeech();
      setAdmin(false); setShowAdmin(false); setActiveTab("missions");
      // Sign-out happens in explicit or idle logout handler.
      return;
    }
    let cancelled=false;
    isAdmin().then(v=>{if(!cancelled)setAdmin(v);}).catch(()=>{});
    return ()=>{cancelled=true;};
  },[identity?.key]);
  const handleLogin = async (id: LearnerIdentity) => {
    resetIdleTimer();
    setVoiceError(false); setActiveTab("missions"); setIdentity(id);
    try { const updated=await updateLearnerActivity(id); if (auth.currentUser?.uid===id.key) setIdentity(updated); } catch {}
  };
  const handleLogout = () => {
    stopAllSpeech(); setIdentity(null); setAdmin(false); setShowAdmin(false); setIdleSeconds(0);
    void logoutLearner().catch(()=>{});
  };

  const toggleLanguage = () => {
    resetIdleTimer();
    setLanguage(prev => (prev === "en" ? "te" : "en"));
  };

  if (!identity) {
    return (
      <IconCodePicker
        onLogin={handleLogin}
        language={language}
        onToggleLanguage={toggleLanguage}
      />
    );
  }

  return (
    <div className="min-h-screen notebook-page notebook-margin text-[#233046]">
      <NotebookHeader
        identity={identity}
        language={language}
        onToggleLanguage={toggleLanguage}
        onLogout={handleLogout}
        activeTab={activeTab}
        onChangeTab={(t) => {
          resetIdleTimer();
          setActiveTab(t);
        }}
        waitingPostcardsCount={waitingCount}
        idleTimeSeconds={idleSeconds}
      />

      <main className="pt-6">
        {voiceError&&<div role="alert" className="mx-4 p-3 border rounded-xl bg-white text-sm">{language==="en"?"Audio is unavailable. Check your sound, internet or installed language voice.":"ఆడియో అందుబాటులో లేదు. శబ్దం, ఇంటర్నెట్ లేదా భాష వాయిస్‌ను తనిఖీ చేయండి."} <button onClick={()=>setVoiceError(false)} className="underline">OK</button></div>}
        {activeTab === "missions" && (
          <MissionPractice
            identity={identity}
            onUpdateIdentity={(id) => { if(auth.currentUser?.uid===id.key) setIdentity(id); }}
            language={language}
            onUserAction={resetIdleTimer}
          />
        )}
        {activeTab === "basics" && (
          <EnglishBasics
            language={language}
            onUserAction={resetIdleTimer}
          />
        )}
        {activeTab === "quizzes" && (
          <InteractiveQuizzes
            identity={identity}
            language={language}
            onUserAction={resetIdleTimer}
          />
        )}
        {activeTab === "postcards" && (
          <VoicePostcardSection
            identity={identity}
            onUpdateIdentity={(id) => { if(auth.currentUser?.uid===id.key) setIdentity(id); }}
            language={language}
            onUserAction={resetIdleTimer}
          />
        )}
        {activeTab === "history" && (
          <MyHistory
            identity={identity}
            language={language}
            onUserAction={resetIdleTimer}
            onNavigateToPractice={() => setActiveTab("missions")}
          />
        )}
      </main>

      {/* Footer credits / notebook bottom line */}
      <footer className="py-8 text-center text-xs font-mono font-semibold text-[#233046]/70 border-t border-dashed border-[#233046]/10 mt-12 bg-[#FAF6EE]/90">
        Chinnu • Village Spoken English Practice Notebook • Powered by{" "}
        <button 
          onClick={() => { if(admin) setShowAdmin(true); }} 
          className="font-black text-[#C97B72] hover:underline cursor-pointer focus:outline-none"
        >
          MAARA STUDIOS
        </button>
      </footer>

      {admin && showAdmin && (
        <AdminAnalyticsPanel 
          onClose={() => setShowAdmin(false)} 
          language={language} 
        />
      )}
    </div>
  );
}
