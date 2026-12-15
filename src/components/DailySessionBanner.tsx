import React, { useState, useEffect } from "react";
import { getRemaining24hTime, getSessionDayIndex, advanceNextSession } from "../lib/sessionTimer";
import { Clock, Sparkles, RefreshCw, Calendar } from "lucide-react";

interface Props {
  language: "en" | "te";
  onSessionChange: () => void;
}

export const DailySessionBanner: React.FC<Props> = ({ language, onSessionChange }) => {
  const [timeLeft, setTimeLeft] = useState(getRemaining24hTime());
  const [sessionIndex, setSessionIndex] = useState(getSessionDayIndex());
  const [isRotating, setIsRotating] = useState(false);
  const [currentDateStr, setCurrentDateStr] = useState(() => new Date().toDateString());

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = getRemaining24hTime();
      setTimeLeft(remaining);

      const nowDayStr = new Date().toDateString();
      // If timer reaches zero OR date changes (midnight refresh at night), automatically refresh session index
      if (remaining.isNightRefresh || nowDayStr !== currentDateStr) {
        setCurrentDateStr(nowDayStr);
        setSessionIndex(getSessionDayIndex());
        onSessionChange();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [currentDateStr, onSessionChange]);

  const handleAdvanceSession = () => {
    setIsRotating(true);
    const nextIdx = advanceNextSession();
    setSessionIndex(nextIdx);
    onSessionChange();
    setTimeout(() => setIsRotating(false), 600);
  };

  return (
    <div className="bg-[#FAF6EE] border-2 border-[#233046] shadow-[4px_4px_0px_0px_#233046] rounded-xl p-3 sm:p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="bg-[#233046] text-[#FFF3D6] p-2 sm:p-2.5 rounded-xl shrink-0 border border-[#233046]">
          <Clock className="w-5 h-5 animate-pulse text-[#C97B72]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-black text-[#233046] font-worksans uppercase tracking-wider">
              {language === "en" ? "Nightly Refresh Timer (12:00 AM)" : "రాత్రి 12 గంటలకు కొత్త పాఠాల సమయం"}
            </span>
          </div>
          <div className="text-xs sm:text-sm font-semibold text-[#C97B72] font-tillana mt-1 flex flex-wrap items-center gap-1.5">
            <span>
              {language === "en"
                ? `Time from now until nightly lesson & topic refresh: `
                : `ఇప్పటి నుండి రాత్రి కొత్త పాఠాలు వచ్చే వరకు సమయం: `}
            </span>
            <span className="font-mono font-bold text-[#233046] bg-white px-2 py-0.5 rounded-lg border border-[#233046]/20 inline-flex items-center gap-1 shrink-0 shadow-sm">
              ⏳ {timeLeft.formatted}
            </span>
          </div>
        </div>
      </div>

      <button
        onClick={handleAdvanceSession}
        disabled={isRotating}
        className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#C97B72] hover:bg-[#b56b62] text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-[2px_2px_0px_0px_#233046] border-2 border-[#233046] transition-all cursor-pointer active:translate-x-0.5 active:translate-y-0.5 shrink-0"
      >
        <RefreshCw className={`w-4 h-4 ${isRotating ? "animate-spin" : ""}`} />
        <span>
          {language === "en" ? "Next 24h Session (New Lessons)" : "తదుపరి 24-గంటల పాఠాలు (కొత్తవి)"}
        </span>
      </button>
    </div>
  );
};
