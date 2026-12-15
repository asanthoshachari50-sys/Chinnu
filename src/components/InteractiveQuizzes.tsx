import { authFetch } from "../lib/firebase";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { Sparkles, CheckCircle2, XCircle, RefreshCw, Volume2, ArrowRight, Award, WifiOff, Download } from "lucide-react";
import { TargetAudience } from "./EnglishBasics";
import { LearnerIdentity } from "../types";
import { recordPracticeAttempt } from "../lib/firebase";
import { cacheQuizzesOffline, getOfflineQuizzes, checkNetworkConnectivity } from "../lib/offlineCache";
import { speakText } from "../lib/speech";
import { getSessionDayIndex } from "../lib/sessionTimer";
import { DailySessionBanner } from "./DailySessionBanner";

interface Props {
  identity?: LearnerIdentity;
  language: "en" | "te";
  onUserAction: () => void;
}

interface QuizQuestion {
  id: string;
  questionEn: string;
  questionTe: string;
  options: string[];
  correctAnswer: string;
  explanationTe: string;
}

const DEFAULT_QUIZZES_BY_AUDIENCE: Record<TargetAudience, QuizQuestion[]> = {
  kids: [
    {
      id: "k1",
      questionEn: "Choose the correct word: 'Chinnu ___ teaching village students.'",
      questionTe: "సరియైన పదం ఎంచుకోండి: 'Chinnu ___ teaching village students.'",
      options: ["is", "am", "are"],
      correctAnswer: "is",
      explanationTe: "Chinnu ఒకరు కాబట్టి 'is' వాడాలి. (Chinnu is teaching...)"
    },
    {
      id: "k2",
      questionEn: "What does 'Listen carefully' mean in Telugu?",
      questionTe: "'Listen carefully' అంటే తెలుగులో అర్థం ఏమిటి?",
      options: ["శ్రద్ధగా వినండి", "వేగంగా నడవండి", "గట్టిగా అరవండి"],
      correctAnswer: "శ్రద్ధగా వినండి",
      explanationTe: "Listen అంటే వినడం, carefully అంటే శ్రద్ధగా / జాగ్రత్తగా."
    },
    {
      id: "k3",
      questionEn: "Complete politely: '___ I ask you a question, sir?'",
      questionTe: "మర్యాదగా ప్రశ్న అడగడానికి సరియైన పదం: '___ I ask you a question, sir?'",
      options: ["May", "Must", "Did"],
      correctAnswer: "May",
      explanationTe: "మర్యాదగా అడగడానికి 'May I...' తో ప్రారంభించాలి."
    },
    {
      id: "k4",
      questionEn: "Rearrange into a correct sentence: 'school / go / to / I / daily'",
      questionTe: "సరిగ్గా అమర్చండి: 'school / go / to / I / daily'",
      options: ["I go to school daily", "Daily school I go to", "To school go I daily"],
      correctAnswer: "I go to school daily",
      explanationTe: "'I go to school daily' (నేను ప్రతిరోజూ బడికి వెళ్తాను) సరైన క్రమం."
    }
  ],
  btech: [
    {
      id: "b1",
      questionEn: "Choose the best formal opening for a corporate email:",
      questionTe: "ఆఫీస్ ఈమెయిల్ రాయడానికి అత్యంత మర్యాదపూర్వకమైన ప్రారంభం ఏది?",
      options: ["Dear Sir/Madam, I am writing to inform you...", "Hey tell me about the report...", "I want report now..."],
      correctAnswer: "Dear Sir/Madam, I am writing to inform you...",
      explanationTe: "ప్రొఫెషనల్ ఈమెయిల్ ఎప్పుడూ 'Dear Sir/Madam' లేదా 'Hi [Name]' తో మర్యాదగా మొదలవ్వాలి."
    },
    {
      id: "b2",
      questionEn: "Choose correct passive voice: 'All software bugs ___ fixed by our technical team yesterday.'",
      questionTe: "సరియైన పదం ఎంచుకోండి: 'All software bugs ___ fixed by our technical team yesterday.'",
      options: ["were", "was", "is"],
      correctAnswer: "were",
      explanationTe: "బహువచనం (All software bugs) మరియు నిన్న జరిగిన పని కాబట్టి 'were fixed' వాడాలి."
    },
    {
      id: "b3",
      questionEn: "During an HR interview, when asked about your project, you should say:",
      questionTe: "ఇంటర్వ్యూలో మీ ప్రాజెక్ట్ గురించి అడిగినప్పుడు ఎలా సమాధానం చెప్పాలి?",
      options: ["I designed and developed a full-stack application using React.", "Myself made one website.", "I don't know much."],
      correctAnswer: "I designed and developed a full-stack application using React.",
      explanationTe: "మీరు చేసిన పనిని 'I designed and developed...' అని స్పష్టంగా ధీమాగా చెప్పాలి."
    }
  ],
  elders: [
    {
      id: "e1",
      questionEn: "How do you politely ask a doctor about your prescription medicine?",
      questionTe: "డాక్టర్ గారితో మందుల గురించి ఎలా మర్యాదగా అడగాలి?",
      options: ["Could you please explain when to take this medicine, doctor?", "Medicine tell me fast.", "Give pills now."],
      correctAnswer: "Could you please explain when to take this medicine, doctor?",
      explanationTe: "'Could you please explain...' అని అడగటం ఎంతో మర్యాదగా మరియు గౌరవంగా ఉంటుంది."
    },
    {
      id: "e2",
      questionEn: "Choose polite bank phrase: 'Excuse me officer, could you help me ___ this passbook?'",
      questionTe: "బ్యాంకులో సహాయం కోరడానికి: 'Excuse me officer, could you help me ___ this passbook?'",
      options: ["update", "demanding", "throwing"],
      correctAnswer: "update",
      explanationTe: "పాస్‌బుక్ నమోదు చేయించడానికి 'update this passbook' అని అడగాలి."
    },
    {
      id: "e3",
      questionEn: "When speaking to your grandchild lovingly in English, you can say:",
      questionTe: "మనవడు లేదా మనవరాలితో ఇంగ్లీష్ లో ప్రేమగా మాట్లాడటానికి:",
      options: ["I am very proud of your hard work, my dear.", "Do work only.", "Run away fast."],
      correctAnswer: "I am very proud of your hard work, my dear.",
      explanationTe: "'I am very proud of your hard work' అని అభినందిస్తే పిల్లలు ఎంతో సంతోషిస్తారు."
    }
  ]
};

export const InteractiveQuizzes: React.FC<Props> = ({ identity, language, onUserAction }) => {
  const [targetAudience, setTargetAudience] = useState<TargetAudience>("kids");
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => {
    return getOfflineQuizzes("kids") || DEFAULT_QUIZZES_BY_AUDIENCE.kids;
  });
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [scoreCount, setScoreCount] = useState<number>(0);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [saveError,setSaveError]=useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(!checkNetworkConnectivity());
  const [sessionIdx, setSessionIdx] = useState<number>(getSessionDayIndex());

  const currentQ = questions[(currentIdx + sessionIdx) % Math.max(1, questions.length)];

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleAudienceChange = (aud: TargetAudience) => {
    onUserAction();
    setTargetAudience(aud);
    const cached = getOfflineQuizzes(aud);
    setQuestions(cached && cached.length > 0 ? cached : DEFAULT_QUIZZES_BY_AUDIENCE[aud]);
    setCurrentIdx(0);
    setSelectedOpt(null);
    setIsSubmitted(false);
  };

  const handleSelectOption = (opt: string) => {
    onUserAction();
    if (isSubmitted) return;
    setSelectedOpt(opt);
  };

  const handleCheckAnswer = () => {
    onUserAction();
    if (!selectedOpt) return;
    setIsSubmitted(true);

    const isCorrect = selectedOpt === currentQ.correctAnswer;
    if (isCorrect) {
      setScoreCount((prev) => prev + 1);
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.65 }
      });
    } else {
      // Automatically correct voice speech!
      speakText(`Correct answer is: ${currentQ.correctAnswer}`, "en");
    }

    if (identity) {
      recordPracticeAttempt({
        id: `${identity.key}_quiz_${currentQ.id}_${Date.now()}`,
        identityKey: identity.key,
        missionId: currentQ.id,
        sentence: currentQ.questionEn,
        completedAt: new Date().toISOString(),
        score: isCorrect ? 5 : 2,
        accuracyPercentage: isCorrect ? 100 : 40,
        practiceType: "quiz",
        missionTitleEn: currentQ.questionEn,
        missionTitleTe: currentQ.questionTe,
        feedback: isCorrect ? "Correct! Well done." : `Correct answer: ${currentQ.correctAnswer}`,
        spokenWords: selectedOpt
      }).catch(()=>setSaveError(true));
    }
  };

  const handleNextQuestion = () => {
    onUserAction();
    setSelectedOpt(null);
    setIsSubmitted(false);
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      confetti({
        particleCount: 100,
        spread: 90,
        origin: { y: 0.5 }
      });
      setCurrentIdx(0);
    }
  };

  const generateNewAIQuiz = async () => {
    onUserAction();
    if (isOffline) {
      const cached = getOfflineQuizzes(targetAudience);
      if (cached) setQuestions(cached);
      return;
    }
    setIsGenerating(true);
    try {
      const res = await authFetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic:
            targetAudience === "btech"
              ? "Professional B.Tech English, Interviews & Corporate Etiquette"
              : targetAudience === "elders"
              ? "Polite Daily Spoken English for Senior Citizens & Hospital/Bank visits"
              : "Spoken English Daily Conversation & Grammar for Kids",
          targetAudience,
          language
        })
      });
      const data = await res.json();
      if (data.success && data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        cacheQuizzesOffline(targetAudience, data.questions);
        setCurrentIdx(0);
        setSelectedOpt(null);
        setIsSubmitted(false);
      }
    } catch (e) {
      console.error("Quiz gen error, falling back to offline cache:", e);
      const cached = getOfflineQuizzes(targetAudience);
      if (cached && cached.length > 0) setQuestions(cached);
    } finally {
      setIsGenerating(false);
    }
  };

  const speakEnglish = (text: string) => {
    onUserAction();
    speakText(text, "en");
  };

  const speakTelugu = (text: string) => {
    onUserAction();
    speakText(text, "te");
  };

  return (
    <div className="max-w-3xl mx-auto px-4 pb-16">
      {saveError&&<p role="alert" className="p-3 bg-white border rounded-lg">{language==="en"?"Quiz progress was not saved. Check your connection.":"క్విజ్ పురోగతి సేవ్ కాలేదు. ఇంటర్నెట్ తనిఖీ చేయండి."}</p>}
      {/* 24-Hour Daily Cycle & Lesson Rotation Banner */}
      <DailySessionBanner language={language} onSessionChange={() => setSessionIdx(getSessionDayIndex())} />

      {/* Target Audience Selector Bar */}
      <div className="bg-white border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-4 mb-6">
        <div className="text-xs font-bold uppercase tracking-wider text-[#6E8B63] mb-2 flex items-center gap-1.5">
          <span>🎯</span>
          <span>{language === "en" ? "Select Quiz Level & Audience:" : "క్విజ్ స్థాయి ఎంచుకోండి:"}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: "kids", labelEn: "🎒 Kids", labelTe: "🎒 పిల్లలు" },
            { id: "btech", labelEn: "🎓 B.Tech / Job", labelTe: "🎓 B.Tech & ఆఫీస్" },
            { id: "elders", labelEn: "👴 Elders", labelTe: "👴 పెద్దలు" }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleAudienceChange(item.id as TargetAudience)}
              className={`py-2 px-3 rounded-xl font-bold text-xs sm:text-sm border-2 transition-all cursor-pointer ${
                targetAudience === item.id
                  ? "bg-[#233046] text-white border-[#233046] shadow-sm scale-[1.02]"
                  : "bg-[#FAF6EE] text-[#233046] border-[#233046]/30 hover:border-[#233046]"
              }`}
            >
              {language === "en" ? item.labelEn : item.labelTe}
            </button>
          ))}
        </div>
      </div>

      {/* Header & AI Generator */}
      <div className="bg-gradient-to-r from-[#FAF6EE] via-[#FFF3D6] to-[#FAF6EE] border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-6 mb-6 text-center relative overflow-hidden">
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-2xl animate-bounce">🎮</span>
          <h2 className="text-2xl sm:text-3xl font-black font-kalam text-[#233046]">
            {language === "en" ? "Interactive English Quizzes & Games" : "ఆటలు & ఇంగ్లీష్ క్విజ్ సాధన"}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#233046]/80 mb-4">
          {language === "en"
            ? "Test your grammar knowledge! Listen in English or Telugu for dual clarity."
            : "మీ ఇంగ్లీష్ పరిజ్ఞానాన్ని పరీక్షించుకోండి! స్పష్టంగా అర్థం చేసుకోవడానికి ఇంగ్లీష్ లేదా తెలుగు ఉచ్ఛారణ వినండి."}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="bg-[#6E8B63] text-white px-3 py-1 rounded-xl text-xs font-bold shadow-sm">
            ⭐ Score: {scoreCount}
          </span>
          <span className="bg-white text-[#233046] px-3 py-1 rounded-xl text-xs font-bold border border-[#233046]/20">
            {language === "en"
              ? `Question ${currentIdx + 1} of ${questions.length}`
              : `ప్రశ్న ${currentIdx + 1} / ${questions.length}`}
          </span>
          <button
            onClick={generateNewAIQuiz}
            disabled={isGenerating}
            className="bg-[#C97B72] text-white px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-[2px_2px_0px_0px_#233046] hover:brightness-110 active:translate-x-0.5 active:translate-y-0.5 cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{language === "en" ? "Generate Fresh AI Quiz (MAARA STUDIO AI)" : "కొత్త AI క్విజ్ తయారుచేయి (MAARA STUDIO AI)"}</span>
          </button>
        </div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        {currentQ && (
          <motion.div
            key={currentQ.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="bg-white border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-6 sm:p-8"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-dashed border-[#233046]/20">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#FAF6EE] text-[#C97B72] px-2.5 py-1 rounded-lg border border-[#233046]/20">
                  {language === "en" ? "Challenge" : "ప్రశ్న"}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#233046] mt-2 leading-relaxed">
                  {currentQ.questionEn}
                </h3>
                <div className="text-xs sm:text-sm text-[#233046]/70 mt-1">{currentQ.questionTe}</div>
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => speakEnglish(currentQ.questionEn)}
                  title="Listen English"
                  className="px-3 py-2 rounded-xl bg-[#233046] text-white text-xs font-bold hover:brightness-110 transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>English</span>
                </button>
                <button
                  onClick={() => speakTelugu(currentQ.questionTe)}
                  title="Listen Telugu"
                  className="px-3 py-2 rounded-xl bg-[#C97B72] text-white text-xs font-bold hover:brightness-110 transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>తెలుగు</span>
                </button>
              </div>
            </div>

            {/* Options List */}
            <div className="space-y-3">
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedOpt === opt;
                const isCorrect = opt === currentQ.correctAnswer;
                let optStyle = "bg-[#FAF6EE] text-[#233046] border-2 border-[#233046]/40 hover:border-[#233046]";

                if (isSelected) {
                  optStyle = "bg-[#233046] text-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#C97B72]";
                }
                if (isSubmitted) {
                  if (isCorrect) {
                    optStyle = "bg-[#6E8B63] text-white border-2 border-[#233046] shadow-[3px_3px_0px_0px_#233046] scale-[1.02]";
                  } else if (isSelected && !isCorrect) {
                    optStyle = "bg-[#C97B72] text-white border-2 border-[#233046] opacity-90";
                  }
                }

                return (
                  <motion.button
                    key={opt}
                    whileHover={{ scale: isSubmitted ? 1 : 1.015 }}
                    whileTap={{ scale: isSubmitted ? 1 : 0.985 }}
                    onClick={() => handleSelectOption(opt)}
                    disabled={isSubmitted}
                    className={`w-full p-4 rounded-xl font-bold text-sm sm:text-base flex items-center justify-between transition-all cursor-pointer ${optStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-white/20 border border-current flex items-center justify-center text-xs font-black">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </div>

                    {isSubmitted && isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0 animate-bounce text-white" />}
                    {isSubmitted && isSelected && !isCorrect && <XCircle className="w-5 h-5 shrink-0 text-white" />}
                  </motion.button>
                );
              })}
            </div>

            {/* Celebratory Feedback Popup when Correct! */}
            <AnimatePresence>
              {isSubmitted && (
                <motion.div
                  initial={{ opacity: 0, y: 15, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 350, damping: 18 }}
                  className={`mt-6 p-4.5 rounded-2xl border-2 ${
                    selectedOpt === currentQ.correctAnswer
                      ? "bg-gradient-to-r from-[#FAF6EE] via-[#FFF3D6] to-[#FAF6EE] border-[#6E8B63] text-[#233046]"
                      : "bg-[#FAF6EE] border-[#C97B72] text-[#233046]"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-dashed border-[#233046]/15 mb-2">
                    <div className="flex items-center gap-2 font-black text-sm sm:text-base">
                      {selectedOpt === currentQ.correctAnswer ? (
                        <>
                          <motion.span
                            animate={{ scale: [1, 1.4, 1], rotate: [0, 15, -15, 0] }}
                            transition={{ duration: 0.8 }}
                            className="text-xl"
                          >
                            🎉
                          </motion.span>
                          <span className="text-[#6E8B63]">
                            {language === "en" ? "Brilliant! Exactly right!" : "అద్భుతం! ఖచ్చితంగా సరియైన సమాధానం!"}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-xl">💡</span>
                          <span className="text-[#C97B72]">
                            {language === "en" ? "Not quite right. Here is the learning note:" : "సరియైన సమాధానం కాదు. గమనిక చూడండి:"}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => speakTelugu(currentQ.explanationTe)}
                      className="self-start sm:self-auto bg-[#C97B72] text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm hover:brightness-110 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{language === "en" ? "Hear Explanation (Te)" : "వివరణ తెలుగులో వినండి"}</span>
                    </button>
                  </div>

                  <div className="text-xs sm:text-sm text-[#233046]/90 font-medium leading-relaxed">
                    {currentQ.explanationTe}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="mt-6 flex justify-end gap-3">
              {!isSubmitted ? (
                <button
                  onClick={handleCheckAnswer}
                  disabled={!selectedOpt}
                  className="bg-[#6E8B63] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-[4px_4px_0px_0px_#233046] hover:brightness-110 active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {language === "en" ? "Check Answer" : "సమాధానం తనిఖీ చేయి"}
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="bg-[#233046] text-white px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 shadow-[4px_4px_0px_0px_#C97B72] hover:brightness-110 active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                >
                  <span>
                    {currentIdx + 1 < questions.length
                      ? language === "en"
                        ? "Next Challenge"
                        : "తరువాతి ప్రశ్న"
                      : language === "en"
                      ? "Play Again"
                      : "మళ్ళీ ఆడండి"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
