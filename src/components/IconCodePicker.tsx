import React, { useState } from "react";
import { LEARNER_ICONS } from "../data/icons";
import { LearnerIconSvg } from "./LearnerIconSvg";
import { getLearnerIdentity, createLearnerIdentity, clearAllLocalUserData } from "../lib/firebase";
import { LearnerIdentity } from "../types";
import { Languages, ShieldCheck, Sparkles, Delete, HelpCircle } from "lucide-react";

interface Props {
  onLogin: (identity: LearnerIdentity) => void;
  language: "en" | "te";
  onToggleLanguage: () => void;
}

export const IconCodePicker: React.FC<Props> = ({ onLogin, language, onToggleLanguage }) => {
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [pinCode, setPinCode] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [showConfirmNew, setShowConfirmNew] = useState<boolean>(false);
  const [adminClickCount, setAdminClickCount] = useState<number>(0);

  const handleAdminSecretClick = () => {
    const nextCount = adminClickCount + 1;
    if (nextCount >= 5) {
      setAdminClickCount(0);
      const pass = window.prompt("🔐 Admin Access Only: Enter creator passkey to reset app data:");
      if (pass?.toLowerCase() === "maara" || pass === "admin") {
        clearAllLocalUserData();
        setPinCode("");
        setSelectedIconId(null);
        alert("✨ Admin Reset Complete: All app data has been wiped fresh.");
      }
    } else {
      setAdminClickCount(nextCount);
    }
  };

  const handleNumClick = async (numStr: string) => {
    if (!selectedIconId || loading) return;
    if (pinCode.length >= 3) return;

    const nextCode = pinCode + numStr;
    setPinCode(nextCode);

    if (nextCode.length === 3) {
      await verifyOrConfirmIdentity(selectedIconId, nextCode);
    }
  };

  const verifyOrConfirmIdentity = async (iconId: string, code: string) => {
    setLoading(true);
    try {
      const existing = await getLearnerIdentity(iconId, code);
      if (existing) {
        onLogin(existing);
      } else {
        // Ask learner if they are new
        setShowConfirmNew(true);
      }
    } catch (err) {
      console.error("Error logging in:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = async () => {
    if (!selectedIconId || pinCode.length !== 3) return;
    setLoading(true);
    try {
      const newId = await createLearnerIdentity(selectedIconId, pinCode);
      onLogin(newId);
    } catch (e) {
      console.error("Failed to create identity:", e);
    } finally {
      setLoading(false);
      setShowConfirmNew(false);
    }
  };

  const handleBackspace = () => {
    setPinCode(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPinCode("");
    setShowConfirmNew(false);
  };

  const selectedIconDef = LEARNER_ICONS.find(i => i.id === selectedIconId);

  return (
    <div className="min-h-screen notebook-page notebook-margin flex flex-col justify-center items-center p-4 sm:p-6 text-[#233046] relative">
      {/* Top Bar with Language Toggle - Positioned beautifully above the main card */}
      <div className="w-full max-w-xl flex justify-end z-20 pt-4 px-1">
        <button
          onClick={onToggleLanguage}
          className="flex items-center gap-2 bg-[#FAF6EE] border-2 border-[#233046] px-4 py-2 rounded-full font-bold shadow-sm hover:bg-[#FAF6EE]/80 transition-all text-sm cursor-pointer"
        >
          <Languages className="w-4 h-4 text-[#C97B72]" />
          <span>{language === "en" ? "తెలుగుకి మార్చండి (Telugu)" : "Switch to English"}</span>
        </button>
      </div>

      <div className="max-w-xl w-full bg-[#FAF6EE] border-4 border-[#233046] shadow-[8px_8px_0px_0px_#233046] rounded-2xl p-6 sm:p-8 relative z-10 mt-4 mb-8">
        {/* Title */}
        <div className="text-center mb-6 border-b-2 border-dashed border-[#C97B72] pb-4">
          <h1 className="text-4xl sm:text-5xl font-bold font-kalam tracking-tight text-[#233046]">
            Chinnu
          </h1>
          <h2 className="text-xl sm:text-2xl font-bold font-tillana text-[#C97B72] mt-1">
            చిన్ను - ఆంగ్ల సంభాషణ సాధన
          </h2>
          <p className="text-xs sm:text-sm text-[#233046]/70 mt-2">
            {language === "en"
              ? "Free village English practice • No names or passwords required • Safe for family phones"
              : "ఉచిత గ్రామ ఆంగ్ల సాధన • పేర్లు లేదా పాస్‌వర్డ్‌లు అవసరం లేదు • కుటుంబ ఫోన్‌లలో సురక్షితం"}
          </p>
        </div>

        {/* Step 1: Pick Icon */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-base sm:text-lg text-[#233046]">
              {language === "en" ? "Step 1: Pick your Learner Symbol" : "దశ 1: మీ గుర్తును (Symbol) ఎంచుకోండి"}
            </h3>
            {selectedIconDef && (
              <span className="text-xs font-bold bg-[#6E8B63]/20 text-[#6E8B63] px-2 py-1 rounded">
                {language === "en" ? selectedIconDef.nameEn : selectedIconDef.nameTe}
              </span>
            )}
          </div>
          <p className="text-xs text-[#233046]/70 mb-3">
            {language === "en"
              ? "Choose the same symbol every time you open Chinnu."
              : "చిన్ను తెరిచిన ప్రతిసారీ ఇదే గుర్తును ఎంచుకోండి."}
          </p>

          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {LEARNER_ICONS.map(icon => {
              const isSelected = selectedIconId === icon.id;
              return (
                <button
                  key={icon.id}
                  onClick={() => {
                    setSelectedIconId(icon.id);
                    setPinCode("");
                    setShowConfirmNew(false);
                  }}
                  className={`flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl border-2 transition-all ${
                    isSelected
                      ? "border-[#C97B72] bg-[#C97B72]/15 scale-105 shadow-[3px_3px_0px_0px_#C97B72]"
                      : "border-[#233046]/30 bg-white/60 hover:border-[#233046] hover:bg-white"
                  }`}
                >
                  <LearnerIconSvg iconId={icon.id} className={`w-7 h-7 sm:w-8 sm:h-8 ${isSelected ? "text-[#C97B72]" : "text-[#233046]"}`} />
                  <span className="text-[10px] sm:text-xs font-medium mt-1 truncate max-w-full">
                    {language === "en" ? icon.nameEn.split(" ")[0] : icon.nameTe.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Enter 3-Digit Code */}
        {selectedIconId && (
          <div className="border-t-2 border-[#233046]/10 pt-5 animate-fadeIn">
            <h3 className="font-bold text-base sm:text-lg text-[#233046] text-center mb-1">
              {language === "en" ? "Step 2: Enter your 3-Digit Secret Code" : "దశ 2: మీ 3-అంకెల రహస్య కోడ్‌ను నొక్కండి"}
            </h3>
            <p className="text-xs text-[#233046]/70 text-center mb-4">
              {language === "en"
                ? "First time? Type any 3 numbers you will remember easily."
                : "మొదటిసారా? మీకు సులభంగా గుర్తుండే ఏవైనా 3 అంకెలు నొక్కండి."}
            </p>

            {/* PIN Display */}
            <div className="flex justify-center items-center gap-4 mb-5">
              {[0, 1, 2].map(index => {
                const char = pinCode[index];
                return (
                  <div
                    key={index}
                    className={`w-12 h-14 sm:w-14 sm:h-16 border-3 rounded-xl flex items-center justify-center text-2xl font-bold font-mono transition-all ${
                      char
                        ? "border-[#233046] bg-white text-[#233046] shadow-[2px_2px_0px_0px_#233046]"
                        : "border-[#233046]/30 bg-white/40 text-transparent"
                    }`}
                  >
                    {char || "•"}
                  </div>
                );
              })}
            </div>

            {loading && (
              <div className="text-center py-2 font-bold text-[#C97B72] animate-pulse">
                {language === "en" ? "Opening your practice notebook..." : "మీ సాధన పుస్తకాన్ని తెరుస్తున్నాము..."}
              </div>
            )}

            {/* Confirmation Dialog for New Learners */}
            {showConfirmNew && !loading && (
              <div className="bg-[#6E8B63]/15 border-2 border-[#6E8B63] p-4 rounded-xl mb-4 text-center">
                <div className="flex justify-center mb-2">
                  <Sparkles className="w-6 h-6 text-[#6E8B63]" />
                </div>
                <p className="font-bold text-sm text-[#233046]">
                  {language === "en"
                    ? `Is this a new learner? No saved notebook found for code "${pinCode}".`
                    : `ఇది కొత్త విద్యార్థి ఖాతానా? "${pinCode}" కోడ్‌తో పాత రికార్డు ఏమీ లేదు.`}
                </p>
                <p className="text-xs text-[#233046]/80 mt-1 mb-3">
                  {language === "en"
                    ? `Create a brand new notebook for ${selectedIconDef?.nameEn} (${pinCode})?`
                    : `${selectedIconDef?.nameTe} (${pinCode}) కోసం కొత్త పుస్తకం సృష్టించమంటారా?`}
                </p>
                <div className="flex gap-2 justify-center">
                  <button
                    onClick={handleCreateNew}
                    className="bg-[#6E8B63] text-white px-4 py-2 rounded-lg font-bold text-xs shadow-[2px_2px_0px_0px_#233046] hover:brightness-110"
                  >
                    {language === "en" ? "Yes, Start My Notebook!" : "వును, నా పుస్తకాన్ని ప్రారంభించండి!"}
                  </button>
                  <button
                    onClick={handleClear}
                    className="bg-white border-2 border-[#233046] px-3 py-2 rounded-lg font-bold text-xs hover:bg-gray-100"
                  >
                    {language === "en" ? "No, Re-enter Code" : "కాదు, మళ్లీ టైప్ చేస్తాను"}
                  </button>
                </div>
              </div>
            )}

            {/* Number Pad */}
            {!showConfirmNew && (
              <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(num => (
                  <button
                    key={num}
                    onClick={() => handleNumClick(num)}
                    disabled={loading || pinCode.length >= 3}
                    className="h-12 sm:h-14 bg-white border-2 border-[#233046] rounded-xl font-bold text-xl sm:text-2xl shadow-[3px_3px_0px_0px_#233046] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#233046] transition-all hover:bg-[#FAF6EE] disabled:opacity-50"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={handleClear}
                  disabled={loading}
                  className="h-12 sm:h-14 bg-[#FAF6EE] border-2 border-[#233046] rounded-xl font-bold text-xs text-[#C97B72] shadow-[3px_3px_0px_0px_#233046] active:translate-x-0.5 active:translate-y-0.5 transition-all hover:bg-white"
                >
                  {language === "en" ? "CLEAR" : "క్లియర్"}
                </button>
                <button
                  onClick={() => handleNumClick("0")}
                  disabled={loading || pinCode.length >= 3}
                  className="h-12 sm:h-14 bg-white border-2 border-[#233046] rounded-xl font-bold text-xl sm:text-2xl shadow-[3px_3px_0px_0px_#233046] active:translate-x-0.5 active:translate-y-0.5 transition-all hover:bg-[#FAF6EE] disabled:opacity-50"
                >
                  0
                </button>
                <button
                  onClick={handleBackspace}
                  disabled={loading || pinCode.length === 0}
                  className="h-12 sm:h-14 bg-[#FAF6EE] border-2 border-[#233046] rounded-xl flex items-center justify-center text-[#233046] shadow-[3px_3px_0px_0px_#233046] active:translate-x-0.5 active:translate-y-0.5 transition-all hover:bg-white disabled:opacity-50"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Footer info box */}
        <div className="mt-8 pt-4 border-t border-[#233046]/10 flex items-start gap-3 bg-white/50 p-3 rounded-xl border border-[#233046]/20">
          <ShieldCheck className="w-5 h-5 text-[#6E8B63] shrink-0 mt-0.5" />
          <p className="text-[11px] text-[#233046]/80 leading-relaxed">
            {language === "en"
              ? "Shared Phone Safe: After 3 minutes of inactivity, Chinnu automatically returns to this lock screen so your classmate or family member can practice with their own symbol."
              : "భద్రత: 3 నిమిషాలు ఏమీ చేయకపోతే, మీ సమాచారం ఇతరులకు కనిపించకుండా ఈ స్క్రీన్‌కి తిరిగి వస్తుంది."}
          </p>
        </div>

        {/* Powered by MAARA STUDIOS footer (Admin secret reset on 5 rapid clicks) */}
        <div className="mt-6 text-center">
          <span
            onClick={handleAdminSecretClick}
            title="Powered by MAARA STUDIOS"
            className="inline-block text-xs font-mono font-bold tracking-wider text-[#233046]/70 uppercase select-none cursor-pointer hover:text-[#233046] transition-colors py-2 px-4 rounded-lg hover:bg-white/40"
          >
            Powered by <span className="font-black text-[#C97B72]">MAARA STUDIOS</span>
          </span>
        </div>
      </div>
    </div>
  );
};
