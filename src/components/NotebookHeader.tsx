import React from "react";
import { LearnerIdentity } from "../types";
import { LEARNER_ICONS } from "../data/icons";
import { LearnerIconSvg } from "./LearnerIconSvg";
import { Languages, LogOut, MessageSquareHeart, BookOpen, Sparkles, TrendingUp } from "lucide-react";

export type TabType = "missions" | "basics" | "quizzes" | "postcards" | "history";

interface Props {
  identity: LearnerIdentity;
  language: "en" | "te";
  onToggleLanguage: () => void;
  onLogout: () => void;
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  waitingPostcardsCount: number;
  idleTimeSeconds: number;
}

export const NotebookHeader: React.FC<Props> = ({
  identity,
  language,
  onToggleLanguage,
  onLogout,
  activeTab,
  onChangeTab,
  waitingPostcardsCount,
  idleTimeSeconds
}) => {
  const iconDef = LEARNER_ICONS.find(i => i.id === identity.iconId);
  const secondsLeft = Math.max(0, 180 - idleTimeSeconds);

  return (
    <header className="bg-[#FAF6EE] border-b-4 border-[#233046] sticky top-0 z-30 shadow-sm">
      <div className="max-w-4xl mx-auto px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Identity Badge & Title */}
        <div className="flex items-center justify-between md:justify-start gap-4">
          <div className="flex items-center gap-2 bg-white border-2 border-[#233046] px-3 py-1.5 rounded-xl shadow-[2px_2px_0px_0px_#233046]">
            <LearnerIconSvg iconId={identity.iconId} className="w-6 h-6 text-[#C97B72]" />
            <div>
              <div className="text-xs font-bold text-[#233046] leading-none">
                {language === "en" ? iconDef?.nameEn : iconDef?.nameTe}
              </div>
              <div className="text-[10px] font-mono text-[#233046]/70 mt-0.5">
                CODE: •••
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            title={language === "en" ? "Switch Learner" : "వేరే విద్యార్థికి మార్చండి"}
            className="flex items-center gap-1.5 bg-[#C97B72]/10 border border-[#C97B72] text-[#C97B72] hover:bg-[#C97B72] hover:text-white px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{language === "en" ? "Switch Learner" : "లాగౌట్"}</span>
          </button>
        </div>

        {/* Right Controls: Tabs & Lang */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-2.5 pt-2.5 md:pt-0 border-t border-dashed border-[#233046]/10 md:border-t-0 w-full sm:w-auto">
          <div className="flex items-center overflow-x-auto scrollbar-none gap-1 bg-[#233046]/10 p-1 rounded-xl w-full sm:w-auto max-w-full [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => onChangeTab("missions")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                activeTab === "missions"
                  ? "bg-[#233046] text-white shadow-sm"
                  : "text-[#233046] hover:bg-white/60"
              }`}
            >
              {language === "en" ? "Speaking" : "సంభాషణ"}
            </button>
            <button
              onClick={() => onChangeTab("basics")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
                activeTab === "basics"
                  ? "bg-[#233046] text-white shadow-sm"
                  : "text-[#233046] hover:bg-white/60"
              }`}
            >
              <BookOpen className="w-3 h-3 text-[#6E8B63] shrink-0" />
              <span>{language === "en" ? "Learn Basics" : "గ్రామర్ & పదాలు"}</span>
            </button>
            <button
              onClick={() => onChangeTab("quizzes")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
                activeTab === "quizzes"
                  ? "bg-[#233046] text-white shadow-sm"
                  : "text-[#233046] hover:bg-white/60"
              }`}
            >
              <Sparkles className="w-3 h-3 text-[#C97B72] shrink-0" />
              <span>{language === "en" ? "Quizzes" : "క్విజ్ & ఆటలు"}</span>
            </button>
            <button
              onClick={() => onChangeTab("postcards")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all relative flex items-center gap-1 cursor-pointer shrink-0 ${
                activeTab === "postcards"
                  ? "bg-[#233046] text-white shadow-sm"
                  : "text-[#233046] hover:bg-white/60"
              }`}
            >
              <MessageSquareHeart className="w-3 h-3 text-[#C97B72] shrink-0" />
              <span>{language === "en" ? "Postcards" : "పోస్ట్‌కార్డ్‌లు"}</span>
              {waitingPostcardsCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#C97B72] text-white text-[10px] flex items-center justify-center font-bold animate-pulse shrink-0">
                  {waitingPostcardsCount}
                </span>
              )}
            </button>
            <button
              onClick={() => onChangeTab("history")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
                activeTab === "history"
                  ? "bg-[#233046] text-white shadow-sm"
                  : "text-[#233046] hover:bg-white/60"
              }`}
            >
              <TrendingUp className="w-3 h-3 text-[#6E8B63] shrink-0" />
              <span>{language === "en" ? "My History" : "నా చరిత్ర"}</span>
            </button>
          </div>
          
          <div className="flex items-center justify-end shrink-0">
            <button
              onClick={onToggleLanguage}
              className="flex items-center gap-1.5 bg-white border border-[#233046] px-2.5 py-1.5 rounded-lg font-bold text-xs shadow-sm hover:bg-gray-50 transition-all cursor-pointer shrink-0"
            >
              <Languages className="w-3.5 h-3.5 text-[#C97B72]" />
              <span>{language === "en" ? "తెలుగు" : "English"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Auto Idle Warning bar if < 45 seconds */}
      {secondsLeft <= 45 && (
        <div className="bg-[#C97B72] text-white text-xs font-bold py-1 px-4 text-center flex items-center justify-center gap-2 animate-pulse">
          <span>⚠️ {language === "en" ? `Shared phone lock in ${secondsLeft}s due to inactivity. Tap anywhere to keep open.` : `3 నిమిషాల సమయం పూర్తవుతోంది (${secondsLeft} సెకన్లు). స్క్రీన్ లాక్ కాకుండా ఉండటానికి ఎక్కడైనా నొక్కండి.`}</span>
        </div>
      )}
    </header>
  );
};
