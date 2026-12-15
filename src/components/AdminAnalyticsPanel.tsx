import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { LearnerIdentity, PracticeLog } from "../types";
import { getAdminAnalyticsData } from "../lib/firebase";
import { 
  Users, BarChart2, Calendar, Search, RefreshCw, X, Lock, 
  Settings, Download, TrendingUp, CheckCircle2, Activity,
  Star, MessageCircle, Clock, BookOpen, AlertCircle
} from "lucide-react";

interface Props {
  onClose: () => void;
  language: "en" | "te";
}

interface AnalyticsData {
  totalUsers: number;
  usersList: LearnerIdentity[];
  recentLogs: PracticeLog[];
  dayByDayStats: Array<{
    date: string;
    activeUsersCount: number;
    speakingCount: number;
    quizCount: number;
    avgScore: number;
  }>;
}

export const AdminAnalyticsPanel: React.FC<Props> = ({ onClose, language }) => {
  const [passcode, setPasscode] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [activeTab, setActiveTab] = useState<"days" | "students" | "logs">("days");
  const [studentSearch, setStudentSearch] = useState("");

  // Check if already unlocked in this browser session
  useEffect(() => {
    if (sessionStorage.getItem("chinnu_admin_unlocked") === "true") {
      setIsUnlocked(true);
      fetchAnalytics();
    }
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === "Maara@321") {
      setIsUnlocked(true);
      setErrorMsg("");
      sessionStorage.setItem("chinnu_admin_unlocked", "true");
      fetchAnalytics();
    } else {
      setErrorMsg(language === "en" ? "Incorrect passcode. Please try again!" : "తప్పు పాస్‌కోడ్. మళ్ళీ ప్రయత్నించండి!");
      setPasscode("");
    }
  };

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await getAdminAnalyticsData();
      setData(res);
    } catch (err) {
      console.error("Admin fetch issue:", err);
    } finally {
      setLoading(false);
    }
  };

  // Student list search filter
  const filteredStudents = data?.usersList.filter(s => 
    s.code.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.iconId.toLowerCase().includes(studentSearch.toLowerCase())
  ) || [];

  // Export helper
  const handleExportCSV = () => {
    if (!data) return;
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Date,Active Users,Speaking Attempts,Quiz Attempts,Avg Pronunciation Score\n";
    
    data.dayByDayStats.forEach(row => {
      csvContent += `${row.date},${row.activeUsersCount},${row.speakingCount},${row.quizCount},${row.avgScore}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `chinnu_day_by_day_report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isUnlocked) {
    return (
      <div className="fixed inset-0 z-50 bg-[#233046]/70 backdrop-blur-sm flex items-center justify-center p-4">
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-[#FAF6EE] border-4 border-[#233046] shadow-[8px_8px_0px_0px_#233046] rounded-3xl p-6 sm:p-8 max-w-md w-full relative"
        >
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-[#233046]/70 hover:text-[#233046]"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-[#C97B72]/10 border-2 border-[#C97B72] rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#C97B72]">
              <Lock className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-black font-kalam text-[#233046]">
              {language === "en" ? "Teacher Admin Access" : "టీచర్ అడ్మిన్ లాగిన్"}
            </h3>
            <p className="text-xs text-[#233046]/70 mt-1.5 font-semibold">
              {language === "en" 
                ? "Enter the secure passcode to view day-by-day active user statistics."
                : "రోజువారీ విద్యార్థుల ప్రగతి నివేదికలను చూడటానికి పాస్‌కోడ్ నమోదు చేయండి."}
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#233046]/80 mb-1.5 tracking-wider">
                {language === "en" ? "Admin Passcode:" : "అడ్మిన్ పాస్‌కోడ్:"}
              </label>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 border-2 border-[#233046] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C97B72]/50 font-mono text-center text-lg bg-white"
                autoFocus
              />
            </div>

            {errorMsg && (
              <div className="bg-[#C97B72]/15 border-2 border-[#C97B72] text-[#233046] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#C97B72] shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-[#6E8B63] hover:brightness-105 text-white py-3 rounded-xl font-bold border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] active:translate-y-0.5 transition-all cursor-pointer"
            >
              🔑 {language === "en" ? "Unlock Analytics Console" : "నివేదికల కన్సోల్ అన్‌లాక్ చేయండి"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Maara Studios Enterprise Dashboard
            </span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#233046]/40 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-[#FAF6EE] border-4 border-[#233046] shadow-[8px_8px_0px_0px_#233046] rounded-3xl max-w-5xl w-full h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="bg-[#233046] text-white p-4 sm:p-5 flex items-center justify-between border-b-2 border-[#233046]">
          <div className="flex items-center gap-3">
            <div className="bg-[#C97B72] p-2 rounded-xl border border-white/20">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black font-kalam">
                {language === "en" ? "Maara Spoken English Analytics" : "మార గ్రామీణ ఇంగ్లీష్ విశ్లేషణలు"}
              </h2>
              <p className="text-[10px] font-mono font-semibold tracking-wider text-[#FAF6EE]/70">
                ADMIN ACCESS SECURED (PASSCODE: Maara@321)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchAnalytics}
              disabled={loading}
              className="bg-white/10 hover:bg-white/20 p-2 rounded-lg transition-all border border-white/10 text-white flex items-center gap-1 text-xs font-bold"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button 
              onClick={onClose}
              className="bg-white/10 hover:bg-white/20 p-2 rounded-lg text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Analytics Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading && !data ? (
            <div className="h-full flex flex-col items-center justify-center py-20">
              <RefreshCw className="w-10 h-10 text-[#C97B72] animate-spin mb-4" />
              <p className="font-bold text-[#233046] text-sm animate-pulse">
                Fetching records day-by-day from cloud...
              </p>
            </div>
          ) : data ? (
            <>
              {/* Top Quick Summary Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                <div className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-2xl p-4 flex items-center gap-3">
                  <div className="bg-blue-100 text-blue-600 p-2.5 rounded-xl border border-[#233046]/10">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-black text-[#233046]">{data.totalUsers}</div>
                    <div className="text-[10px] font-black uppercase text-gray-500 tracking-wider">
                      {language === "en" ? "Registered Kids" : "మొత్తం పిల్లలు"}
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-2xl p-4 flex items-center gap-3">
                  <div className="bg-emerald-100 text-emerald-600 p-2.5 rounded-xl border border-[#233046]/10">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-black text-[#233046]">{data.recentLogs.length}</div>
                    <div className="text-[10px] font-black uppercase text-gray-500 tracking-wider">
                      {language === "en" ? "Practice Actions" : "సాధన ప్రయత్నాలు"}
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] rounded-2xl p-4 flex items-center gap-3 col-span-2 sm:col-span-2">
                  <div className="bg-amber-100 text-amber-600 p-2.5 rounded-xl border border-[#233046]/10">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="text-xl sm:text-2xl font-black text-[#6E8B63]">
                      {data.dayByDayStats[0]?.activeUsersCount || 0}
                    </div>
                    <div className="text-[10px] font-black uppercase text-gray-500 tracking-wider">
                      {language === "en" ? "Today's Active Students" : "ఈరోజు సాధన చేసిన వారు"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Middle Navigation Tabs */}
              <div className="flex border-b-2 border-[#233046]/20 mb-6 gap-2">
                <button
                  onClick={() => setActiveTab("days")}
                  className={`px-4 py-2.5 font-bold text-xs sm:text-sm transition-all border-t-2 border-x-2 rounded-t-xl -mb-[2px] ${
                    activeTab === "days"
                      ? "border-[#233046] bg-[#FAF6EE] text-[#C97B72] border-b-2 border-b-[#FAF6EE] font-black"
                      : "border-transparent text-gray-500 hover:text-[#233046]"
                  }`}
                >
                  📅 {language === "en" ? "Day-by-Day Analysis" : "రోజువారీ గణాంకాలు"}
                </button>
                <button
                  onClick={() => setActiveTab("students")}
                  className={`px-4 py-2.5 font-bold text-xs sm:text-sm transition-all border-t-2 border-x-2 rounded-t-xl -mb-[2px] ${
                    activeTab === "students"
                      ? "border-[#233046] bg-[#FAF6EE] text-[#C97B72] border-b-2 border-b-[#FAF6EE] font-black"
                      : "border-transparent text-gray-500 hover:text-[#233046]"
                  }`}
                >
                  🧑‍🎓 {language === "en" ? "Kids Directory" : "పిల్లల డైరెక్టరీ"}
                </button>
                <button
                  onClick={() => setActiveTab("logs")}
                  className={`px-4 py-2.5 font-bold text-xs sm:text-sm transition-all border-t-2 border-x-2 rounded-t-xl -mb-[2px] ${
                    activeTab === "logs"
                      ? "border-[#233046] bg-[#FAF6EE] text-[#C97B72] border-b-2 border-b-[#FAF6EE] font-black"
                      : "border-transparent text-gray-500 hover:text-[#233046]"
                  }`}
                >
                  📜 {language === "en" ? "Recent Practice Logs" : "సాధన లాగ్‌లు"}
                </button>
              </div>

              {/* Tab 1: Day-by-Day Aggregation */}
              {activeTab === "days" && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <h4 className="font-bold text-base text-[#233046]">
                        {language === "en" ? "Chronological Day-by-Day Active Usage" : "రోజువారీ సాధన విశ్లేషణ రేఖలు"}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {language === "en" 
                          ? "Tracks daily unique students (DAU), speaking evaluations, quizzes, and overall average scores."
                          : "ప్రతిరోజూ ఎంతమంది పిల్లలు మాట్లాడారు, క్విజ్ ఆడారు మరియు వారి సగటు స్కోర్ ఎంత ఉందో ఇక్కడ గమనించండి."}
                      </p>
                    </div>

                    <button
                      onClick={handleExportCSV}
                      className="flex items-center gap-1.5 self-start bg-white hover:bg-gray-100 text-[#233046] px-3.5 py-1.5 rounded-xl text-xs font-bold border-2 border-[#233046] shadow-[2px_2px_0px_0px_#233046]"
                    >
                      <Download className="w-4 h-4 text-[#C97B72]" />
                      <span>{language === "en" ? "Export Report (.csv)" : "నివేదిక డౌన్‌లోడ్"}</span>
                    </button>
                  </div>

                  {/* Day by Day Table */}
                  <div className="bg-white border-2 border-[#233046] rounded-2xl overflow-hidden shadow-[4px_4px_0px_0px_#233046]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[700px]">
                        <thead>
                          <tr className="bg-[#233046] text-white font-mono uppercase tracking-wider text-[11px] border-b border-[#233046]">
                            <th className="p-3.5">{language === "en" ? "Date" : "తేదీ"}</th>
                            <th className="p-3.5">{language === "en" ? "Active Users (DAU)" : "యాక్టివ్ యూజర్స్"}</th>
                            <th className="p-3.5">{language === "en" ? "Speaking Practice Logs" : "మాట్లాడిన వాక్యాలు"}</th>
                            <th className="p-3.5">{language === "en" ? "Quiz Submissions" : "పూర్తిచేసిన క్విజ్‌లు"}</th>
                            <th className="p-3.5">{language === "en" ? "Avg Pronunciation Score" : "సగటు స్కోర్"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#233046]/10">
                          {data.dayByDayStats.map((row, idx) => {
                            const isToday = row.date === new Date().toISOString().split("T")[0];
                            return (
                              <tr 
                                key={idx} 
                                className={`hover:bg-[#FAF6EE]/50 transition-colors ${
                                  isToday ? "bg-amber-50/40 font-bold" : ""
                                }`}
                              >
                                <td className="p-3.5 font-mono font-bold flex items-center gap-1.5 text-[#233046]">
                                  <Calendar className="w-4 h-4 text-[#C97B72] shrink-0" />
                                  <span>{row.date}</span>
                                  {isToday && (
                                    <span className="bg-[#EBA834] text-[#233046] text-[9px] font-black px-1.5 py-0.5 rounded border border-[#233046]/20">
                                      TODAY
                                    </span>
                                  )}
                                </td>
                                <td className="p-3.5 font-bold">
                                  <span className={`px-2 py-0.5 rounded-full border ${
                                    row.activeUsersCount > 5
                                      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                      : row.activeUsersCount > 0
                                      ? "bg-blue-100 text-blue-800 border-blue-300"
                                      : "bg-gray-100 text-gray-600 border-gray-300"
                                  }`}>
                                    🔥 {row.activeUsersCount} {language === "en" ? "kids active" : "పిల్లలు యాక్టివ్"}
                                  </span>
                                </td>
                                <td className="p-3.5 font-semibold text-[#233046]/90">
                                  🎤 {row.speakingCount} {language === "en" ? "attempts" : "సార్లు"}
                                </td>
                                <td className="p-3.5 font-semibold text-[#233046]/90">
                                  🧠 {row.quizCount} {language === "en" ? "quizzes" : "క్విజ్‌లు"}
                                </td>
                                <td className="p-3.5">
                                  {row.avgScore > 0 ? (
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-yellow-500">⭐</span>
                                      <span className="font-mono font-black text-[#233046]">{row.avgScore} / 5</span>
                                      <span className="text-gray-400 font-medium">({Math.round(row.avgScore * 20)}%)</span>
                                    </div>
                                  ) : (
                                    <span className="text-gray-400 italic">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Kids Directory */}
              {activeTab === "students" && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-base text-[#233046]">
                        {language === "en" ? "Registered Students Database" : "నమోదైన విద్యార్థుల వివరాలు"}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {language === "en"
                          ? "View each child's secure secret code, icon avatar, total sentences learned, and last active timestamp."
                          : "గ్రామంలోని ప్రతి చిన్నారి ప్రొఫైల్, నేర్చుకున్న వాక్యాలు మరియు చివరిసారి చదువుకున్న సమయం ఇక్కడ చూడవచ్చు."}
                      </p>
                    </div>

                    <div className="relative max-w-xs w-full">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder={language === "en" ? "Search student by secret code..." : "రహస్య కోడ్ ద్వారా వెతకండి..."}
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 border-2 border-[#233046] rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C97B72]/50 bg-white"
                      />
                    </div>
                  </div>

                  {/* Student Directory Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {filteredStudents.length > 0 ? (
                      filteredStudents.map((student, idx) => (
                        <div 
                          key={idx}
                          className="bg-white border-2 border-[#233046] rounded-2xl p-4 shadow-[3px_3px_0px_0px_#233046] hover:scale-[1.02] transition-all flex items-start gap-3 relative"
                        >
                          <div className="w-12 h-12 bg-[#FAF6EE] border border-[#233046]/10 rounded-xl flex items-center justify-center shrink-0">
                            <span className="text-3xl">{student.iconId || "🧑‍🎓"}</span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-black text-sm font-mono text-[#233046] truncate">
                                Code: {student.code}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#C97B72] font-bold mt-0.5">
                              ⭐ {student.sentencesLearnedCount || 0} sentences learned
                            </p>
                            <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span>Last active: {student.lastActiveAt ? new Date(student.lastActiveAt).toLocaleDateString() : "Never"}</span>
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="col-span-full text-center py-10 bg-white border-2 border-dashed border-[#233046]/20 rounded-2xl">
                        <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-xs text-gray-400 font-bold">
                          No students found matching your search.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Recent Activity Logs */}
              {activeTab === "logs" && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-bold text-base text-[#233046]">
                      {language === "en" ? "Real-Time Spoken English Activity Feed" : "తాజా గ్రామీణ సాధన ప్రక్రియలు"}
                    </h4>
                    <p className="text-xs text-gray-500">
                      {language === "en"
                        ? "Real-time list of all speaking pronunciation evaluations and interactive quiz logs."
                        : "పిల్లలు ఇప్పుడే పూర్తిచేసిన సరికొత్త వాక్యాల ఉచ్చారణ విశ్లేషణల నివేదిక ఇక్కడ చూడండి."}
                    </p>
                  </div>

                  {/* Activity Logs Scroll Box */}
                  <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                    {data.recentLogs.length > 0 ? (
                      data.recentLogs.map((log, idx) => (
                        <div 
                          key={idx}
                          className="bg-white border-2 border-[#233046] rounded-2xl p-4 shadow-[2px_2px_0px_0px_#233046] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="bg-[#233046] text-white font-mono text-[9px] font-black px-1.5 py-0.5 rounded">
                                USER: {log.identityKey.split("_")[1] || log.identityKey}
                              </span>
                              <span className="text-gray-400 font-medium">
                                {new Date(log.completedAt).toLocaleString()}
                              </span>
                              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                                log.practiceType === "quiz"
                                  ? "bg-[#EBA834]/15 text-[#EBA834] border-[#EBA834]/40"
                                  : "bg-[#6E8B63]/15 text-[#6E8B63] border-[#6E8B63]/40"
                              }`}>
                                {log.practiceType === "quiz" ? "🧠 Quiz" : "🎤 Speech Practice"}
                              </span>
                            </div>

                            <p className="font-bold text-sm text-[#233046]">
                              "{log.sentence}"
                            </p>

                            {log.spokenWords && log.spokenWords !== log.sentence && (
                              <p className="text-gray-500">
                                <span className="font-bold text-red-400">Heard:</span> <span className="italic font-medium">"{log.spokenWords}"</span>
                              </p>
                            )}

                            {log.feedback && (
                              <div className="flex items-start gap-1 bg-[#FAF6EE] p-1.5 rounded border border-[#233046]/10 mt-1">
                                <MessageCircle className="w-3.5 h-3.5 text-[#C97B72] shrink-0 mt-0.5" />
                                <p className="text-[10px] text-gray-600 italic font-semibold">{log.feedback}</p>
                              </div>
                            )}
                          </div>

                          <div className="shrink-0 flex items-center gap-1.5 bg-[#FAF6EE] border border-[#233046]/15 px-3 py-1.5 rounded-xl self-start sm:self-center">
                            <span className="font-black text-sm text-[#233046] font-mono">
                              ⭐ {log.score} / 5
                            </span>
                            <span className="text-gray-400 font-bold">({log.accuracyPercentage}%)</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-10 bg-white border-2 border-dashed border-[#233046]/20 rounded-2xl">
                        <AlertCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-xs text-gray-400 font-bold">
                          No recent practice logs found in cloud database.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-20 bg-white border-2 border-dashed border-[#233046]/20 rounded-2xl">
              <AlertCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-xs text-gray-400 font-bold">
                Could not fetch database records. Please verify internet connectivity.
              </p>
            </div>
          )}
        </div>

        {/* Footer credits */}
        <div className="bg-[#FAF6EE] p-3 text-center border-t-2 border-[#233046]/20 text-[10px] font-bold text-gray-400 flex flex-wrap justify-between items-center gap-2 px-6">
          <span>MAARA SECURED DASHBOARD VERSION 2.1</span>
          <span>CHINNU Spoken English Team • All rights reserved</span>
        </div>
      </motion.div>
    </div>
  );
};
