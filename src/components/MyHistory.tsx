import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { LearnerIdentity, PracticeLog } from "../types";
import { getPracticeLogsForUser } from "../lib/firebase";
import { speakText } from "../lib/speech";
import { Award, TrendingUp, Calendar, CheckCircle2, Mic, Sparkles, Volume2, Clock, Filter, Star } from "lucide-react";

interface Props {
  identity: LearnerIdentity;
  language: "en" | "te";
  onUserAction: () => void;
  onNavigateToPractice: () => void;
}

export const MyHistory: React.FC<Props> = ({
  identity,
  language,
  onUserAction,
  onNavigateToPractice
}) => {
  const [logs, setLogs] = useState<PracticeLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError,setLoadError]=useState(false);
  const [filter, setFilter] = useState<"all" | "speaking" | "quiz">("all");

  useEffect(() => {
    let live=true;setLogs([]);setLoading(true);setLoadError(false);
    getPracticeLogsForUser(identity.key).then(fetched=>{if(live)setLogs(fetched);}).catch(()=>{if(live)setLoadError(true);}).finally(()=>{if(live)setLoading(false);});
    return ()=>{live=false;};
  }, [identity.key]);

  const speakEnglish = (text: string) => {
    onUserAction();
    speakText(text, "en");
  };

  const filteredLogs = logs.filter((log) => {
    if (filter === "all") return true;
    return log.practiceType === filter;
  });

  // Calculate stats
  const totalAttempts = logs.length;
  const speakingCount = logs.filter((l) => l.practiceType === "speaking" || !l.practiceType).length;
  const quizCount = logs.filter((l) => l.practiceType === "quiz").length;
  
  const avgScore = totalAttempts > 0
    ? (logs.reduce((acc, l) => acc + (l.score ?? 0), 0) / totalAttempts).toFixed(1)
    : "0.0";
  
  const avgAccuracy = totalAttempts > 0
    ? Math.round(logs.reduce((acc, l) => acc + (l.accuracyPercentage || ((l.score ?? 0) * 20)), 0) / totalAttempts)
    : 0;

  const masteredCount = logs.filter((l) => (l.score ?? 0) >= 3).length;

  return (
    <div className="max-w-4xl mx-auto px-4 pb-20">
      {loadError&&<p role="alert" className="p-4 bg-white border rounded-xl">{language==="en"?"Could not load private history. Check your connection and reopen this tab.":"మీ చరిత్రను తెరవలేకపోయాము. ఇంటర్నెట్ తనిఖీ చేసి ఈ ట్యాబ్ మళ్ళీ తెరవండి."}</p>}
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#FAF6EE] via-[#FFF3D6] to-[#FAF6EE] border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-6 mb-8 text-center relative overflow-hidden">
        <div className="inline-flex items-center gap-2 bg-white px-3.5 py-1 rounded-full border border-[#233046]/20 mb-3 text-xs font-bold text-[#6E8B63]">
          <TrendingUp className="w-4 h-4 text-[#C97B72]" />
          <span>
            {language === "en" ? "Practice Improvement & Accuracy Tracker" : "మీ సాధన పురోగతి & ఖచ్చితత్వం"}
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black font-kalam text-[#233046]">
          {language === "en" ? "My Practice History & Improvement Curve" : "నా సాధన చరిత్ర & పురోగతి రేఖలు"}
        </h2>
        <p className="text-xs sm:text-sm text-[#233046]/80 mt-2 max-w-2xl mx-auto">
          {language === "en"
            ? "Review past speaking attempts and quiz scores over time. Track your consistency and pronunciation accuracy mastery!"
            : "మీరు గతంలో సాధన చేసిన వాక్యాలు మరియు సాధించిన స్కోర్‌లను ఇక్కడ చూసి మీ పురోగతిని తెలుసుకోండి!"}
        </p>
      </div>

      {/* Overview Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <div className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-xl p-4 text-center">
          <div className="w-8 h-8 rounded-lg bg-[#C97B72]/15 text-[#C97B72] flex items-center justify-center mx-auto mb-2">
            <Mic className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#233046]">{totalAttempts}</div>
          <div className="text-[11px] font-bold text-[#233046]/70 uppercase mt-0.5">
            {language === "en" ? "Total Attempts" : "మొత్తం సాధనలు"}
          </div>
        </div>

        <div className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-xl p-4 text-center">
          <div className="w-8 h-8 rounded-lg bg-[#6E8B63]/15 text-[#6E8B63] flex items-center justify-center mx-auto mb-2">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#6E8B63]">{avgAccuracy}%</div>
          <div className="text-[11px] font-bold text-[#233046]/70 uppercase mt-0.5">
            {language === "en" ? "Avg Accuracy" : "సగటు ఖచ్చితత్వం"}
          </div>
        </div>

        <div className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-xl p-4 text-center">
          <div className="w-8 h-8 rounded-lg bg-[#EBA834]/15 text-[#EBA834] flex items-center justify-center mx-auto mb-2">
            <Award className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#233046]">{masteredCount}</div>
          <div className="text-[11px] font-bold text-[#233046]/70 uppercase mt-0.5">
            {language === "en" ? "Mastered Sentences" : "నేర్చుకున్న వాక్యాలు"}
          </div>
        </div>

        <div className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-xl p-4 text-center">
          <div className="w-8 h-8 rounded-lg bg-[#233046]/10 text-[#233046] flex items-center justify-center mx-auto mb-2">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#233046]">{identity.daysPracticedThisWeek || 1}</div>
          <div className="text-[11px] font-bold text-[#233046]/70 uppercase mt-0.5">
            {language === "en" ? "Weekly Days" : "ఈ వారంలో రోజులు"}
          </div>
        </div>
      </div>

      {/* Accuracy Improvement Curve (Visual Bar Chart of Recent Attempts) */}
      {logs.length > 0 && (
        <div className="bg-white border-3 border-[#233046] shadow-[4px_4px_0px_0px_#233046] rounded-2xl p-5 mb-8">
          <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#233046]/20 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#C97B72]" />
              <h3 className="text-sm sm:text-base font-bold text-[#233046]">
                {language === "en" ? "Recent Accuracy Trend (Last 10 Attempts)" : "ఇటీవలి సాధన ఖచ్చితత్వ రేఖ (చివరి 10)"}
              </h3>
            </div>
            <span className="text-xs font-mono text-[#233046]/60">Target: 80%+</span>
          </div>

          <div className="h-36 flex items-end justify-between gap-2 pt-4 pb-2 px-2 border-b border-[#233046]/20">
            {logs.slice(0, 10).reverse().map((log, idx) => {
              const score = log.score ?? 0;
              const pct = log.accuracyPercentage || score * 20;
              const barColor = pct >= 80 ? "bg-[#6E8B63]" : pct >= 60 ? "bg-[#EBA834]" : "bg-[#C97B72]";
              return (
                <div key={log.id || idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                  <div className="text-[10px] font-bold text-[#233046]/80 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pct}%
                  </div>
                  <div
                    className={`w-full max-w-[28px] rounded-t-lg transition-all duration-500 border border-[#233046] ${barColor}`}
                    style={{ height: `${Math.max(15, pct)}%` }}
                  />
                  <div className="text-[9px] font-mono text-[#233046]/60 mt-1 truncate max-w-full">
                    #{idx + 1}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#233046]/70 mt-2 px-1">
            <span>{language === "en" ? "← Older Attempts" : "← పాత సాధనలు"}</span>
            <span>{language === "en" ? "Newest Attempts →" : "కొత్త సాధనలు →"}</span>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-1.5 bg-[#FAF6EE] p-1.5 rounded-xl border-2 border-[#233046]">
          <button
            onClick={() => { onUserAction(); setFilter("all"); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === "all" ? "bg-[#233046] text-white shadow-sm" : "text-[#233046] hover:bg-white/60"
            }`}
          >
            {language === "en" ? `All (${totalAttempts})` : `అన్నీ (${totalAttempts})`}
          </button>
          <button
            onClick={() => { onUserAction(); setFilter("speaking"); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === "speaking" ? "bg-[#C97B72] text-white shadow-sm" : "text-[#233046] hover:bg-white/60"
            }`}
          >
            {language === "en" ? `Speaking (${speakingCount})` : `సంభాషణ (${speakingCount})`}
          </button>
          <button
            onClick={() => { onUserAction(); setFilter("quiz"); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === "quiz" ? "bg-[#6E8B63] text-white shadow-sm" : "text-[#233046] hover:bg-white/60"
            }`}
          >
            {language === "en" ? `Quizzes (${quizCount})` : `క్విజ్‌లు (${quizCount})`}
          </button>
        </div>

        <button
          onClick={onNavigateToPractice}
          className="bg-[#6E8B63] text-white hover:bg-[#58704E] px-4 py-2 rounded-xl text-xs font-bold shadow-[2px_2px_0px_0px_#233046] transition-all cursor-pointer flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4" />
          <span>{language === "en" ? "+ Practice More Now" : "+ ఇప్పుడే సాధన చేయండి"}</span>
        </button>
      </div>

      {/* Practice Log List */}
      {loading ? (
        <div className="bg-white border-2 border-[#233046] rounded-2xl p-12 text-center text-sm font-bold text-[#233046]/70">
          {language === "en" ? "Loading your practice history records..." : "మీ సాధన చరిత్ర లోడ్ అవుతోంది..."}
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="bg-white border-3 border-[#233046] shadow-[4px_4px_0px_0px_#233046] rounded-2xl p-8 text-center">
          <div className="w-14 h-14 bg-[#FAF6EE] border-2 border-[#233046] rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
            📈
          </div>
          <h3 className="text-lg font-bold text-[#233046] mb-2">
            {language === "en" ? "No practice history recorded yet!" : "ఇంకా సాధన చరిత్ర నమోదు కాలేదు!"}
          </h3>
          <p className="text-xs sm:text-sm text-[#233046]/75 max-w-md mx-auto mb-6">
            {language === "en"
              ? "Every time you speak a sentence or complete a quiz question, your accuracy score and feedback will be saved here so you can watch your improvement over time."
              : "మీరు మాట్లాడే ప్రతి వాక్యం మరియు క్విజ్ స్కోర్‌లు ఇక్కడ భద్రపరచబడతాయి. వెంటనే సాధన ప్రారంభించండి!"}
          </p>
          <button
            onClick={onNavigateToPractice}
            className="bg-[#C97B72] text-white hover:bg-[#b0655d] px-6 py-2.5 rounded-xl text-sm font-bold shadow-[3px_3px_0px_0px_#233046] transition-all cursor-pointer inline-flex items-center gap-2"
          >
            <Mic className="w-4 h-4" />
            <span>{language === "en" ? "Start First Speaking Mission" : "మొదటి సాధన ప్రారంభించండి"}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredLogs.map((log) => {
              const score = log.score ?? 0;
              const pct = log.accuracyPercentage || score * 20;
              const isSpeaking = log.practiceType === "speaking" || !log.practiceType;
              const dateFormatted = new Date(log.completedAt).toLocaleDateString(
                language === "en" ? "en-US" : "te-IN",
                { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
              );

              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-[#233046] font-bold text-sm ${
                        pct >= 80 ? "bg-[#6E8B63] text-white" : pct >= 60 ? "bg-[#EBA834] text-white" : "bg-[#C97B72] text-white"
                      }`}
                    >
                      {pct}%
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-[#FAF6EE] border border-[#233046]/20 px-2 py-0.5 rounded text-[#233046]">
                          {isSpeaking ? (language === "en" ? "🗣️ Speaking" : "🗣️ సంభాషణ") : (language === "en" ? "❓ Quiz" : "❓ క్విజ్")}
                        </span>
                        <span className="text-[11px] font-mono text-[#233046]/60 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{dateFormatted}</span>
                        </span>
                        <div className="flex items-center text-amber-500 text-xs">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${i < score ? "fill-amber-400 text-amber-400" : "text-gray-200"}`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="font-bold text-sm sm:text-base text-[#233046] truncate">
                        {log.missionTitleEn || log.sentence}
                      </div>
                      {log.missionTitleTe && (
                        <div className="text-xs text-[#233046]/70 truncate mt-0.5 font-medium">
                          {log.missionTitleTe}
                        </div>
                      )}

                      {log.spokenWords && (
                        <div className="text-xs bg-[#FAF6EE] text-[#233046] px-3 py-2 rounded-xl border border-[#233046]/20 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-medium">
                          <div className="flex items-start gap-1.5 min-w-0 flex-1">
                            <span className="shrink-0 text-base mt-0.5">🗣️</span>
                            <div className="min-w-0 flex-1">
                              <span className="text-[10px] font-bold uppercase text-[#C97B72] block">
                                {isSpeaking ? (language === "en" ? "You Spoke:" : "మీరు మాట్లాడిన వాక్యం:") : (language === "en" ? "Your Answer:" : "మీ సమాధానం:")}
                              </span>
                              <span className="font-bold text-[#233046] text-sm break-words">"{log.spokenWords}"</span>
                            </div>
                          </div>
                          <button
                            onClick={() => speakEnglish(log.spokenWords!)}
                            title="Hear what you said"
                            className="shrink-0 self-start sm:self-center bg-[#C97B72] text-white hover:bg-[#b0655d] px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{language === "en" ? "Hear What You Said" : "మీరు చెప్పింది వినండి"}</span>
                          </button>
                        </div>
                      )}

                      {log.feedback && (
                        <div className="text-xs bg-white text-[#233046]/85 px-2.5 py-1.5 rounded-lg border border-[#233046]/10 mt-1.5 italic flex items-center gap-1.5">
                          <span>💡</span>
                          <span>{log.feedback}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center mt-2 sm:mt-0">
                    {log.spokenWords && (
                      <button
                        onClick={() => speakEnglish(log.spokenWords!)}
                        title="Hear your speech"
                        className="bg-[#FAF6EE] border-2 border-[#C97B72] text-[#C97B72] hover:bg-[#C97B72] hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{language === "en" ? "Hear Your Speech" : "మీ ఉచ్చారణ వినండి"}</span>
                      </button>
                    )}
                    <button
                      onClick={() => speakEnglish(log.missionTitleEn || log.sentence || log.spokenWords || "")}
                      title="Listen to correct pronunciation"
                      className="bg-[#233046] border border-[#233046] text-white hover:bg-[#1a2333] px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#EBA834]" />
                      <span>{language === "en" ? "Hear Correct Sentence" : "సరియైన వాక్యం వినండి"}</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
