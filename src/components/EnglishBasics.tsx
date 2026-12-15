import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Volume2, BookOpen, Sparkles, CheckCircle2, Calendar, GraduationCap, HeartHandshake, Smile, Download, Wifi, WifiOff } from "lucide-react";
import { getTodayDateStr } from "../lib/firebase";
import { saveOfflineLessonPack, getOfflineLessonPack, checkNetworkConnectivity } from "../lib/offlineCache";
import { speakText } from "../lib/speech";
import { getSessionDayIndex } from "../lib/sessionTimer";
import { DailySessionBanner } from "./DailySessionBanner";

export type TargetAudience = "kids" | "btech" | "elders";

interface Props {
  language: "en" | "te";
  onUserAction: () => void;
}

interface VocabWord {
  en: string;
  te: string;
  pronounce: string;
  emoji: string;
  exampleEn: string;
  exampleTe: string;
}

interface GrammarRule {
  titleEn: string;
  titleTe: string;
  explanationEn: string;
  explanationTe: string;
  examples: { en: string; te: string }[];
}

// Curriculum data grouped by target audience
const CURRICULUM_DATA: Record<
  TargetAudience,
  {
    labelEn: string;
    labelTe: string;
    descEn: string;
    descTe: string;
    icon: string;
    categories: { id: string; titleEn: string; titleTe: string; words: VocabWord[] }[];
    grammarRules: GrammarRule[];
  }
> = {
  kids: {
    labelEn: "School Kids (Basics)",
    labelTe: "బడి పిల్లలు (ప్రాథమికం)",
    descEn: "Simple action words, classroom manners, and basic daily speaking for young learners.",
    descTe: "చిన్న పిల్లలకు సులభమైన పదాలు, బడిలో మాట్లాడే పద్ధతులు మరియు చిన్న చిన్న వాక్యాలు.",
    icon: "🎒",
    categories: [
      {
        id: "daily_kids",
        titleEn: "Daily Action Words (Verbs)",
        titleTe: "నిత్యం చేసే పనులు (క్రియలు)",
        words: [
          { en: "Speak", te: "మాట్లాడు", pronounce: "స్పీక్", emoji: "🗣️", exampleEn: "I speak English politely.", exampleTe: "నేను మర్యాదగా ఇంగ్లీష్ మాట్లాడుతాను." },
          { en: "Listen", te: "విను", pronounce: "లిసన్", emoji: "👂", exampleEn: "Listen to the teacher carefully.", exampleTe: "ఉపాధ్యాయులు చెప్పేది శ్రద్ధగా వినండి." },
          { en: "Read", te: "చదువు", pronounce: "రీడ్", emoji: "📖", exampleEn: "We read village stories today.", exampleTe: "మేము ఈరోజు గ్రామీణ కథలు చదివాము." },
          { en: "Write", te: "వ్రాయి", pronounce: "రైట్", emoji: "✍️", exampleEn: "Write your name clearly.", exampleTe: "మీ పేరు స్పష్టంగా వ్రాయండి." },
          { en: "Help", te: "సహాయం చేయి", pronounce: "హెల్ప్", emoji: "🤝", exampleEn: "May I help you with this bag?", exampleTe: "ఈ సంచి మోయడంలో నేను సహాయం చేయనా?" },
          { en: "Play", te: "ఆడుకో", pronounce: "ప్లే", emoji: "⚽", exampleEn: "We play games after school.", exampleTe: "మేము బడి అయ్యాక ఆటలు ఆడుకుంటాము." }
        ]
      },
      {
        id: "school_kids",
        titleEn: "School & Classroom",
        titleTe: "బడి & తరగతి గది పదాలు",
        words: [
          { en: "Teacher", te: "ఉపాధ్యాయులు", pronounce: "టీచర్", emoji: "👩‍🏫", exampleEn: "Good morning, respected teacher.", exampleTe: "శుభోదయం ఉపాధ్యాయుల గారూ." },
          { en: "Question", te: "ప్రశ్న", pronounce: "క్వశ్చన్", emoji: "❓", exampleEn: "Teacher, I have one question.", exampleTe: "టీచర్, నాకు ఒక సందేహం ఉంది." },
          { en: "Notebook", te: "పుస్తకం", pronounce: "నోట్‌బుక్", emoji: "📓", exampleEn: "Please check my English notebook.", exampleTe: "దయచేసి నా ఇంగ్లీష్ పుస్తకం తనిఖీ చేయండి." },
          { en: "Friend", te: "స్నేహితుడు / స్నేహితురాలు", pronounce: "ఫ్రెండ్", emoji: "🧑‍🤝‍🧑", exampleEn: "Raju is my best friend in school.", exampleTe: "బడిలో రాజు నా ప్రాణ స్నేహితుడు." }
        ]
      }
    ],
    grammarRules: [
      {
        titleEn: "Rule 1: Using 'Am', 'Is', and 'Are'",
        titleTe: "నియమం 1: 'Am', 'Is', మరియు 'Are' ఎప్పుడు వాడాలి?",
        explanationEn: "'Am' is only used with 'I'. 'Is' is used for one person/thing (He, She, Chinnu). 'Are' is used for many people (We, You, They).",
        explanationTe: "'Am' ఎల్లప్పుడూ 'I' (నేను) తోనే వస్తుంది. 'Is' ఒకరి గురించి చెప్పేటప్పుడు వాడాలి. 'Are' ఎక్కువ మంది గురించి చెప్పేటప్పుడు వాడాలి.",
        examples: [
          { en: "I am a village student.", te: "నేను ఒక గ్రామీణ విద్యార్థిని." },
          { en: "Chinnu is our English teacher.", te: "చిన్ను మా ఇంగ్లీష్ ఉపాధ్యాయులు." },
          { en: "We are practicing spoken English.", te: "మేము ఇంగ్లీష్ మాట్లాడటం సాధన చేస్తున్నాము." }
        ]
      },
      {
        titleEn: "Rule 2: Asking Polite Questions in Class",
        titleTe: "నియమం 2: తరగతిలో మర్యాదపూర్వకంగా ప్రశ్నలు అడగటం",
        explanationEn: "Start questions with 'May I...' or 'Could you please...' to sound very polite.",
        explanationTe: "ఇంగ్లీష్ మాట్లాడేటప్పుడు 'May I...' లేదా 'Could you please...' తో ప్రశ్న మొదలుపెడితే చాలా మర్యాదగా ఉంటుంది.",
        examples: [
          { en: "May I ask a question, teacher?", te: "టీచర్, నేను ఒక ప్రశ్న అడగవచ్చా?" },
          { en: "Could you please speak slowly?", te: "దయచేసి కొంచెం నిదానంగా మాట్లాడతారా?" },
          { en: "May I come inside the classroom?", te: "నేను లోపలికి రావచ్చా?" }
        ]
      }
    ]
  },
  btech: {
    labelEn: "B.Tech / College Students",
    labelTe: "B.Tech & ఇంటర్వ్యూలు (ఉద్యోగ సాధన)",
    descEn: "Professional communication, IT interview self-introductions, email vocabulary, and corporate fluency.",
    descTe: "ఇంటర్వ్యూలు, క్యాంపస్ ప్లేస్‌మెంట్లు, ఆఫీసు మీటింగ్‌లు మరియు ప్రొఫెషనల్ ఇంగ్లీష్ మాట్లాడే నైపుణ్యాలు.",
    icon: "🎓",
    categories: [
      {
        id: "interview_btech",
        titleEn: "Interview & Professional Action Words",
        titleTe: "ఇంటర్వ్యూ & ఆఫీస్ పదాలు",
        words: [
          { en: "Opportunity", te: "అవకాశం", pronounce: "అపర్చునిటీ", emoji: "🚀", exampleEn: "Thank you for giving me this opportunity to introduce myself.", exampleTe: "నా గురించి చెప్పుకోవడానికి ఈ అవకాశం ఇచ్చినందుకు ధన్యవాదాలు." },
          { en: "Contribute", te: "దోహదపడు / సహకరించు", pronounce: "కంట్రిబ్యూట్", emoji: "💡", exampleEn: "I am eager to contribute my technical skills to our team.", exampleTe: "మన టీమ్ అభివృద్ధికి నా సాంకేతిక నైపుణ్యాలను అందించాలని అనుకుంటున్నాను." },
          { en: "Collaborate", te: "కలిసి పనిచేయు", pronounce: "కొలాబరేట్", emoji: "🤝", exampleEn: "I enjoy collaborating with developers on complex projects.", exampleTe: "క్లిష్టమైన ప్రాజెక్టులలో అందరితో కలిసి పనిచేయడం నాకు ఇష్టం." },
          { en: "Explain", te: "వివరించు", pronounce: "ఎక్స్‌ప్లెయిన్", emoji: "📊", exampleEn: "Let me explain the logic behind my code approach.", exampleTe: "నా కోడ్ వెనుక ఉన్న ఆలోచనా విధానాన్ని వివరిస్తాను." },
          { en: "Upgrade", te: "మెరుగుపరచు", pronounce: "అప్‌గ్రేడ్", emoji: "⚡", exampleEn: "I constantly upgrade my skills in AI and web development.", exampleTe: "నేను నిరంతరం AI మరియు వెబ్ డెవలప్‌మెంట్‌లో నా నైపుణ్యాలను మెరుగుపరుచుకుంటాను." }
        ]
      },
      {
        id: "email_btech",
        titleEn: "Workplace & Email Etiquette",
        titleTe: "ఈమెయిల్ & ఆఫీస్ సంభాషణ",
        words: [
          { en: "Apologize", te: "క్షమాపణ చెప్పు", pronounce: "అపాలజైజ్", emoji: "🙏", exampleEn: "I apologize for the delay in sending the technical report.", exampleTe: "టెక్నికల్ రిపోర్ట్ పంపడంలో ఆలస్యం జరిగినందుకు క్షమించండి." },
          { en: "Acknowledge", te: "గుర్తించు / అంగీకరించు", pronounce: "అక్నాలెడ్జ్", emoji: "✅", exampleEn: "Please acknowledge receipt of this email.", exampleTe: "ఈ ఈమెయిల్ అందినట్లు దయచేసి తెలియజేయండి." },
          { en: "Clarification", te: "స్పష్టత", pronounce: "క్లారిఫికేషన్", emoji: "🔍", exampleEn: "Could you provide some clarification on the project requirements?", exampleTe: "ప్రాజెక్ట్ అవసరాలపై కొంచెం స్పష్టత ఇవ్వగలరా?" }
        ]
      }
    ],
    grammarRules: [
      {
        titleEn: "Rule 1: Professional Self-Introduction Structure",
        titleTe: "నియమం 1: ఇంటర్వ్యూలో స్వయం పరిచయం (Self-Intro)",
        explanationEn: "Use present tense for your current education ('I am pursuing B.Tech...') and past tense for completed milestones ('I graduated from...'). Avoid saying 'Myself Raju'.",
        explanationTe: "ప్రస్తుతం చదివేదానికి 'I am pursuing...' అని చెప్పాలి. పూర్తయిన దానికి 'I completed...' అని చెప్పాలి. 'Myself Raju' అని ఎప్పుడూ అనకూడదు; 'My name is Raju' లేదా 'I am Raju' అని అనాలి.",
        examples: [
          { en: "Good morning sir, my name is Karthik and I am pursuing final year B.Tech.", te: "శుభోదయం సార్, నా పేరు కార్తీక్, నేను చివరి సంవత్సరం B.Tech చదువుతున్నాను." },
          { en: "I have developed two web applications using React and TypeScript.", te: "నేను రియాక్ట్ మరియు టైప్‌స్క్రిప్ట్ ఉపయోగించి రెండు వెబ్ అప్లికేషన్లు తయారుచేశాను." }
        ]
      },
      {
        titleEn: "Rule 2: Passive Voice in Technical Reports",
        titleTe: "నియమం 2: టెక్నికల్ రిపోర్టులలో Passive Voice వాడకం",
        explanationEn: "When describing project achievements or code fixes, use passive voice to sound formal and professional ('The bug was resolved by our team').",
        explanationTe: "ప్రాజెక్ట్ వివరాలు లేదా రిపోర్ట్ చెప్పేటప్పుడు 'We solved the bug' కంటే 'The bug was successfully resolved' అని చెబితే చాలా ప్రొఫెషనల్‌గా ఉంటుంది.",
        examples: [
          { en: "The database schema was successfully updated yesterday.", te: "డేటాబేస్ నిర్మాణం నిన్న విజయవంతంగా నవీకరించబడింది." },
          { en: "All code changes have been verified and tested thoroughly.", te: "కోడ్ మార్పులన్నీ పూర్తిగా పరిశీలించబడ్డాయి." }
        ]
      }
    ]
  },
  elders: {
    labelEn: "Aged Persons / Elders",
    labelTe: "పెద్దలు & గౌరవప్రదమైన సంభాషణలు",
    descEn: "Polite daily phrases for doctors, bank assistance, travel queries, and speaking gently with grandchildren.",
    descTe: "ఆసుపత్రికి వెళ్ళినప్పుడు, బ్యాంకులో, ప్రయాణాల్లో మరియు మనవడు/మనవరాలితో గౌరవంగా మాట్లాడటానికి సులభమైన వాక్యాలు.",
    icon: "👴",
    categories: [
      {
        id: "health_elders",
        titleEn: "Doctor & Health Checkup Phrases",
        titleTe: "ఆసుపత్రి & ఆరోగ్యం గురించి మాట్లాడటం",
        words: [
          { en: "Checkup", te: "వైద్య పరీక్ష", pronounce: "చెక్-అప్", emoji: "🏥", exampleEn: "Doctor, I came for my routine eye checkup today.", exampleTe: "డాక్టర్ గారూ, నేను ఈరోజు సాధారణ కంటి పరీక్ష కోసం వచ్చాను." },
          { en: "Medicine", te: "మందులు / మాత్రలు", pronounce: "మెడిసిన్", emoji: "💊", exampleEn: "Should I take this medicine before or after meals?", exampleTe: "ఈ మందు భోజనానికి ముందు వేసుకోవాలా లేదా తర్వాతనా?" },
          { en: "Comfortable", te: "సుఖవంతంగా / హాయిగా", pronounce: "కంఫర్టబుల్", emoji: "🌿", exampleEn: "I am feeling much more comfortable after resting.", exampleTe: "విశ్రాంతి తీసుకున్నాక నాకు ఇప్పుడు చాలా హాయిగా ఉంది." }
        ]
      },
      {
        id: "bank_elders",
        titleEn: "Bank, Travel & Daily Help",
        titleTe: "బ్యాంకు, ప్రయాణం & సహాయం అడగటం",
        words: [
          { en: "Assistance", te: "సహాయం / తోడ్పాటు", pronounce: "అసిస్టెన్స్", emoji: "🤝", exampleEn: "Could you please give me some assistance with this deposit slip?", exampleTe: "ఈ డిపాజిట్ చీటీ నింపడంలో కొంచెం సహాయం చేయగలరా?" },
          { en: "Directions", te: "దారులు / మార్గదర్శకం", pronounce: "డైరెక్షన్స్", emoji: "🧭", exampleEn: "Excuse me, could you give me directions to the bus station?", exampleTe: "క్షమించండి, బస్టాండ్‌కి వెళ్ళే దారి కొంచెం చెబుతారా?" },
          { en: "Blessings", te: "ఆశీర్వాదాలు", pronounce: "బ్లెస్సింగ్స్", emoji: "🙏", exampleEn: "May God give you health and happiness always.", exampleTe: "భగవంతుడు మీకు ఎల్లప్పుడూ ఆయురారోగ్యాలు ప్రసాదించుగాక." }
        ]
      }
    ],
    grammarRules: [
      {
        titleEn: "Rule 1: Polite Requests in Public Places",
        titleTe: "నియమం 1: ఆసుపత్రి, బ్యాంకులలో మర్యాదగా మాట్లాడే పద్ధతి",
        explanationEn: "Using 'Would you mind...' or 'Could you please...' shows great maturity and gentleness when speaking to hospital staff or bank officers.",
        explanationTe: "బ్యాంకు అధికారులతో లేదా డాక్టర్లతో మాట్లాడేటప్పుడు 'Give me this' అనకుండా 'Could you please help me...' అని అడిగితే ఎంతో గౌరవంగా ఉంటుంది.",
        examples: [
          { en: "Could you please speak a little louder? I am hard of hearing.", te: "దయచేసి కొంచెం గట్టిగా మాట్లాడతారా? నాకు కొంచెం తక్కువగా వినిపిస్తుంది." },
          { en: "Would you please show me where the waiting room is?", te: "దయచేసి వేచి ఉండే గది ఎక్కడుందో చూపిస్తారా?" }
        ]
      },
      {
        titleEn: "Rule 2: Expressing Gratitude & Blessings",
        titleTe: "నియమం 2: కృతజ్ఞతలు & ఆశీస్సులు తెలపడం",
        explanationEn: "In polite English, expressing sincere gratitude creates warmth and builds immediate respect.",
        explanationTe: "ఎవరైనా సహాయం చేసినప్పుడు మనసారా కృతజ్ఞతలు చెప్పడం ఇంగ్లీష్ సంస్కృతిలో ఎంతో మంచి లక్షణం.",
        examples: [
          { en: "Thank you so much for your kind help and patience.", te: "మీ ఓపికకు మరియు చేసిన సహాయానికి హృదయపూర్వక ధన్యవాదాలు." },
          { en: "I am truly grateful for your gentle care.", te: "మీరు చూపిన శ్రద్ధకు నేను నిజంగా కృతజ్ఞుడను." }
        ]
      }
    ]
  }
};

export const EnglishBasics: React.FC<Props> = ({ language, onUserAction }) => {
  const [targetAudience, setTargetAudience] = useState<TargetAudience>("kids");
  const [activeTab, setActiveTab] = useState<"daily_rotation" | "vocab" | "grammar">("daily_rotation");
  const [selectedCat, setSelectedCat] = useState<string>("");
  const [isOffline, setIsOffline] = useState<boolean>(!checkNetworkConnectivity());
  const [isCached, setIsCached] = useState<boolean>(!!getOfflineLessonPack("kids"));
  const [cachingProgress, setCachingProgress] = useState<number | null>(null);
  const [sessionIdx, setSessionIdx] = useState<number>(getSessionDayIndex());

  const currentData = CURRICULUM_DATA[targetAudience];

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

  // Set default category when switching audience & verify offline cache
  useEffect(() => {
    if (currentData.categories.length > 0) {
      setSelectedCat(currentData.categories[0].id);
    }
    const cached = getOfflineLessonPack(targetAudience);
    setIsCached(!!cached);
    if (!cached) {
      saveOfflineLessonPack(targetAudience, currentData.categories, currentData.grammarRules);
      setIsCached(true);
    }
  }, [targetAudience, currentData]);

  const handleDownloadOfflinePack = () => {
    onUserAction();
    setCachingProgress(15);
    setTimeout(() => {
      setCachingProgress(60);
      saveOfflineLessonPack(targetAudience, currentData.categories, currentData.grammarRules);
      setTimeout(() => {
        setCachingProgress(100);
        setIsCached(true);
        setTimeout(() => setCachingProgress(null), 1800);
      }, 350);
    }, 350);
  };

  // Compute Daily Auto-Rotating Lesson based on 24h session cycle index
  const dateStr = getTodayDateStr();
  const rotatingRuleIdx = sessionIdx % currentData.grammarRules.length;
  const todayRule = currentData.grammarRules[rotatingRuleIdx];
  const allWords = currentData.categories.flatMap((c) => c.words);
  const rotatingWordIdx = sessionIdx % Math.max(1, allWords.length);
  const todayWord = allWords[rotatingWordIdx];

  // Dual TTS functions: English vs Telugu using centralized speech helper
  const speakEnglish = (text: string) => {
    onUserAction();
    speakText(text, "en");
  };

  const speakTelugu = (text: string) => {
    onUserAction();
    speakText(text, "te");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pb-16">
      {/* 24-Hour Daily Cycle & Lesson Rotation Banner */}
      <DailySessionBanner language={language} onSessionChange={() => setSessionIdx(getSessionDayIndex())} />

      {/* Target Audience / Level Selector Banner */}
      <div className="bg-white border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-4 sm:p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-4 border-b border-dashed border-[#233046]/20">
          <div className="flex items-center gap-2">
            <span className="text-2xl animate-pulse">🎯</span>
            <div>
              <h3 className="text-base sm:text-lg font-black font-kalam text-[#233046]">
                {language === "en" ? "Select Your Learning Level & Audience" : "మీ వయస్సు & నేర్చుకునే స్థాయి ఎంచుకోండి"}
              </h3>
              <p className="text-xs text-[#233046]/70">
                {language === "en"
                  ? "Every day the vocabulary & grammar changes to master communication step by step!"
                  : "పిల్లలు, B.Tech విద్యార్థులు మరియు పెద్దలకు వేర్వేరు పాఠాలు ప్రతిరోజూ మారుతుంటాయి!"}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
          {(["kids", "btech", "elders"] as TargetAudience[]).map((aud) => {
            const isSelected = targetAudience === aud;
            const item = CURRICULUM_DATA[aud];
            return (
              <button
                key={aud}
                onClick={() => {
                  onUserAction();
                  setTargetAudience(aud);
                }}
                className={`p-3.5 rounded-xl border-2 transition-all text-left flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? "bg-[#233046] text-white border-[#233046] shadow-[4px_4px_0px_0px_#C97B72] scale-[1.02]"
                    : "bg-[#FAF6EE] text-[#233046] border-[#233046]/30 hover:border-[#233046]"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-2xl">{item.icon}</span>
                  {isSelected && <span className="bg-[#6E8B63] text-white text-[10px] font-black px-2 py-0.5 rounded-full">ACTIVE</span>}
                </div>
                <div className="font-bold text-xs sm:text-sm mt-1">
                  {language === "en" ? item.labelEn : item.labelTe}
                </div>
                <div className={`text-[11px] mt-1 line-clamp-2 ${isSelected ? "text-white/80" : "text-[#233046]/70"}`}>
                  {language === "en" ? item.descEn : item.descTe}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Offline Connectivity & Cache Status Banner for Rural Students */}
      <div className={`border-3 border-[#233046] shadow-[4px_4px_0px_0px_#233046] rounded-2xl p-4 mb-6 transition-all ${
        isOffline ? "bg-[#FFF3D6]" : "bg-white"
      }`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border-2 border-[#233046] shrink-0 ${
              isOffline ? "bg-[#C97B72] text-white" : "bg-[#6E8B63] text-white"
            }`}>
              {isOffline ? <WifiOff className="w-5 h-5 animate-pulse" /> : <Wifi className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-black text-[#233046]">
                  {isOffline 
                    ? (language === "en" ? "📴 Offline Mode Active (No Cellular Signal)" : "📴 నెట్‌వర్క్ లేదు (ఆఫ్‌లైన్ మోడ్)")
                    : (language === "en" ? "🟢 Stable Internet Connected" : "🟢 ఆన్‌లైన్ మోడ్ (ఇంటర్నెట్ ఉంది)")}
                </span>
                {isCached && (
                  <span className="bg-[#6E8B63]/15 text-[#6E8B63] border border-[#6E8B63] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{language === "en" ? "Offline Pack Ready" : "ఆఫ్‌లైన్ పాఠాలు సిద్ధం"}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#233046]/75 mt-0.5">
                {isOffline
                  ? (language === "en"
                    ? "Reviewing basic vocabulary & grammar lessons from local notebook memory. You can continue studying without internet!"
                    : "ఇంటర్నెట్ లేకపోయినా బేసిక్ పదాలు మరియు గ్రామర్ పాఠాలు మీ ఫోన్ మెమరీ నుండి లోడ్ అవుతున్నాయి!")
                  : (language === "en"
                    ? "Vocabulary & grammar lessons are automatically cached locally so rural students can review anytime without internet."
                    : "ఇంటర్నెట్ లేనప్పుడు కూడా చదువుకోవడానికి ఈ పాఠాలు ఫోన్‌లో ఆఫ్‌లైన్ కోసం సేవ్ అవుతాయి.")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {cachingProgress !== null ? (
              <div className="flex items-center gap-2 bg-[#FAF6EE] border border-[#233046] px-3 py-1.5 rounded-xl">
                <div className="w-16 bg-gray-200 h-2 rounded-full overflow-hidden border border-[#233046]">
                  <div className="bg-[#6E8B63] h-full transition-all duration-300" style={{ width: `${cachingProgress}%` }} />
                </div>
                <span className="text-xs font-bold text-[#233046]">{cachingProgress}%</span>
              </div>
            ) : (
              <button
                onClick={handleDownloadOfflinePack}
                disabled={cachingProgress !== null}
                className="flex items-center gap-1.5 bg-[#233046] text-white hover:bg-[#C97B72] px-3.5 py-2 rounded-xl text-xs font-bold shadow-[2px_2px_0px_0px_#C97B72] transition-all cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isCached
                    ? (language === "en" ? "Re-sync Offline Pack" : "ఆఫ్‌లైన్ ప్యాక్ అప్‌డేట్")
                    : (language === "en" ? "📥 Save for Offline Study" : "📥 ఆఫ్‌లైన్ కోసం సేవ్ చేయండి")}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Learning Header */}
      <div className="bg-gradient-to-r from-[#FAF6EE] via-[#FFF3D6] to-[#FAF6EE] border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-6 mb-8 text-center relative overflow-hidden">
        <div className="inline-flex items-center gap-2 bg-white px-3.5 py-1 rounded-full border border-[#233046]/20 mb-3 text-xs font-bold text-[#6E8B63]">
          <Calendar className="w-4 h-4 text-[#C97B72]" />
          <span>
            {language === "en"
              ? `Daily Auto-Rotating Curriculum • Date: ${dateStr}`
              : `ప్రతిరోజూ మారే పాఠ్యాంశాలు • తేదీ: ${dateStr}`}
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black font-kalam text-[#233046]">
          {language === "en" ? currentData.labelEn : currentData.labelTe}
        </h2>
        <p className="text-xs sm:text-sm text-[#233046]/80 mt-2 max-w-2xl mx-auto">
          {language === "en"
            ? "Tap '🔊 Hear English' or '🔊 తెలుగు వినండి' below for dual auditory clarity! Master daily spoken fluency step by step."
            : "స్పష్టంగా వినడానికి '🔊 ఇంగ్లీష్ వినండి' లేదా '🔊 తెలుగు వినండి' బటన్లపై నొక్కండి. ప్రతిరోజూ కొత్త వాక్యాలు సాధన చేయండి!"}
        </p>

        {/* Section Switcher Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mt-6">
          <button
            onClick={() => {
              onUserAction();
              setActiveTab("daily_rotation");
            }}
            className={`px-4.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all border-2 border-[#233046] flex items-center gap-1.5 cursor-pointer ${
              activeTab === "daily_rotation"
                ? "bg-[#C97B72] text-white shadow-[3px_3px_0px_0px_#233046]"
                : "bg-white text-[#233046] hover:bg-gray-50"
            }`}
          >
            <span>📅</span>
            <span>{language === "en" ? "Today's Daily Master Lesson" : "ఈరోజు ప్రత్యేక పాఠం"}</span>
          </button>
          <button
            onClick={() => {
              onUserAction();
              setActiveTab("vocab");
            }}
            className={`px-4.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all border-2 border-[#233046] flex items-center gap-1.5 cursor-pointer ${
              activeTab === "vocab"
                ? "bg-[#6E8B63] text-white shadow-[3px_3px_0px_0px_#233046]"
                : "bg-white text-[#233046] hover:bg-gray-50"
            }`}
          >
            <span>📚</span>
            <span>{language === "en" ? "Vocabulary Library" : "పదాల భాండాగారం"}</span>
          </button>
          <button
            onClick={() => {
              onUserAction();
              setActiveTab("grammar");
            }}
            className={`px-4.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all border-2 border-[#233046] flex items-center gap-1.5 cursor-pointer ${
              activeTab === "grammar"
                ? "bg-[#233046] text-white shadow-[3px_3px_0px_0px_#C97B72]"
                : "bg-white text-[#233046] hover:bg-gray-50"
            }`}
          >
            <span>✨</span>
            <span>{language === "en" ? "Grammar Rules" : "గ్రామర్ నియమాలు"}</span>
          </button>
        </div>
      </div>

      {/* 1. DAILY ROTATING MASTER LESSON TAB */}
      {activeTab === "daily_rotation" && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Daily Word Highlight */}
          {todayWord && (
            <div className="bg-white border-3 border-[#233046] rounded-2xl p-6 shadow-[6px_6px_0px_0px_#233046]">
              <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#233046]/20 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🌟</span>
                  <span className="text-xs font-black uppercase tracking-wider bg-[#FAF6EE] text-[#6E8B63] px-3 py-1 rounded-full border border-[#233046]/20">
                    {language === "en" ? "Daily Word of the Day" : "ఈరోజు నేర్చుకోవలసిన ముఖ్య పదం"}
                  </span>
                </div>
                <span className="text-xs font-mono text-[#233046]/60">#{dateStr}</span>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#FAF6EE] p-4 rounded-xl border border-[#233046]/15">
                <div className="flex items-center gap-3">
                  <span className="text-4xl bg-white p-2.5 rounded-xl border border-[#233046]/20">{todayWord.emoji}</span>
                  <div>
                    <h4 className="text-xl sm:text-2xl font-black text-[#233046]">{todayWord.en}</h4>
                    <div className="text-sm font-bold text-[#C97B72]">
                      {todayWord.te} <span className="text-[#233046]/60 font-medium">({todayWord.pronounce})</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => speakEnglish(todayWord.en)}
                    className="flex-1 sm:flex-initial bg-[#233046] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:brightness-110 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-[#FFF3D6]" />
                    <span>{language === "en" ? "Hear English" : "ఇంగ్లీష్ వినండి"}</span>
                  </button>
                  <button
                    onClick={() => speakTelugu(todayWord.te)}
                    className="flex-1 sm:flex-initial bg-[#C97B72] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:brightness-110 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-white" />
                    <span>{language === "en" ? "Hear Telugu" : "తెలుగు వినండి"}</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 bg-white p-4 rounded-xl border border-[#233046]/15 space-y-2">
                <div className="font-bold text-xs uppercase text-[#6E8B63] tracking-wide">🗣️ Example Sentence Practice:</div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-[#233046]">"{todayWord.exampleEn}"</div>
                    <div className="text-xs text-[#233046]/80 mt-1 italic">{todayWord.exampleTe}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => speakEnglish(todayWord.exampleEn)}
                      className="bg-[#FAF6EE] border border-[#233046] px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#233046] hover:text-white transition-all cursor-pointer"
                    >
                      🔊 English
                    </button>
                    <button
                      onClick={() => speakTelugu(todayWord.exampleTe)}
                      className="bg-[#FAF6EE] border border-[#C97B72] text-[#C97B72] px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#C97B72] hover:text-white transition-all cursor-pointer"
                    >
                      🔊 తెలుగు
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Daily Grammar Rule */}
          {todayRule && (
            <div className="bg-white border-3 border-[#233046] rounded-2xl p-6 shadow-[6px_6px_0px_0px_#233046]">
              <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#233046]/20 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#C97B72]" />
                  <span className="text-xs font-black uppercase tracking-wider bg-[#FAF6EE] text-[#C97B72] px-3 py-1 rounded-full border border-[#233046]/20">
                    {language === "en" ? "Today's Grammar Focus" : "ఈరోజు గ్రామర్ సూత్రం"}
                  </span>
                </div>
              </div>

              <h3 className="text-lg sm:text-xl font-bold font-kalam text-[#233046] mb-2">
                {language === "en" ? todayRule.titleEn : todayRule.titleTe}
              </h3>

              <div className="bg-[#FAF6EE] p-4 rounded-xl border border-[#233046]/15 mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#233046]/90 font-medium leading-relaxed">
                  {language === "en" ? todayRule.explanationEn : todayRule.explanationTe}
                </p>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => speakEnglish(todayRule.explanationEn)}
                    className="bg-[#233046] text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:brightness-110 cursor-pointer flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>English</span>
                  </button>
                  <button
                    onClick={() => speakTelugu(todayRule.explanationTe)}
                    className="bg-[#C97B72] text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:brightness-110 cursor-pointer flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>తెలుగు</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6E8B63]">
                  {language === "en" ? "Practice Sentences (ఉదాహరణలు):" : "మాట్లాడే ఉదాహరణలు:"}
                </div>
                {todayRule.examples.map((ex, exIdx) => (
                  <div
                    key={exIdx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50 border border-[#233046]/20 p-3.5 rounded-xl hover:bg-[#FAF6EE] transition-all"
                  >
                    <div>
                      <div className="font-bold text-sm text-[#233046]">"{ex.en}"</div>
                      <div className="text-xs text-[#233046]/70 mt-0.5">{ex.te}</div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => speakEnglish(ex.en)}
                        className="bg-white border border-[#233046] px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-[#233046] hover:text-white transition-all cursor-pointer"
                      >
                        🔊 English
                      </button>
                      <button
                        onClick={() => speakTelugu(ex.te)}
                        className="bg-white border border-[#C97B72] text-[#C97B72] px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-[#C97B72] hover:text-white transition-all cursor-pointer"
                      >
                        🔊 తెలుగు
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* 2. VOCABULARY LIBRARY TAB */}
      {activeTab === "vocab" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {currentData.categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  onUserAction();
                  setSelectedCat(cat.id);
                }}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border-2 border-[#233046] transition-all cursor-pointer ${
                  selectedCat === cat.id
                    ? "bg-[#233046] text-white shadow-[3px_3px_0px_0px_#C97B72]"
                    : "bg-white text-[#233046] hover:bg-[#FAF6EE]"
                }`}
              >
                {language === "en" ? cat.titleEn : cat.titleTe}
              </button>
            ))}
          </div>

          {/* Words Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentData.categories
              .find((c) => c.id === selectedCat)
              ?.words.map((w, idx) => (
                <motion.div
                  key={w.en}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-white border-2 border-[#233046] rounded-2xl p-4 shadow-[4px_4px_0px_0px_#233046] hover:translate-y-[-2px] transition-all"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#233046]/15 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl bg-[#FAF6EE] p-2 rounded-xl border border-[#233046]/20">{w.emoji}</span>
                      <div>
                        <h4 className="text-lg font-black text-[#233046]">{w.en}</h4>
                        <div className="text-xs font-semibold text-[#C97B72]">
                          {w.te} <span className="text-[#233046]/50">({w.pronounce})</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={() => speakEnglish(w.en)}
                        title="Listen English"
                        className="px-2.5 py-1.5 rounded-xl bg-[#233046] text-white text-xs font-bold shadow-sm hover:brightness-110 cursor-pointer flex items-center gap-1"
                      >
                        🔊 En
                      </button>
                      <button
                        onClick={() => speakTelugu(w.te)}
                        title="Listen Telugu"
                        className="px-2.5 py-1.5 rounded-xl bg-[#C97B72] text-white text-xs font-bold shadow-sm hover:brightness-110 cursor-pointer flex items-center gap-1"
                      >
                        🔊 Te
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 bg-[#FAF6EE] p-3 rounded-xl border border-[#233046]/10 text-xs space-y-2">
                    <div className="font-bold text-[#233046]">🗣️ Example Sentence:</div>
                    <div className="font-medium text-sm text-[#233046]">"{w.exampleEn}"</div>
                    <div className="text-xs text-[#233046]/80 italic">{w.exampleTe}</div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        onClick={() => speakEnglish(w.exampleEn)}
                        className="text-[11px] bg-white px-2.5 py-1 rounded border border-[#233046]/20 font-bold hover:bg-[#233046] hover:text-white transition-all cursor-pointer"
                      >
                        🔊 Hear English
                      </button>
                      <button
                        onClick={() => speakTelugu(w.exampleTe)}
                        className="text-[11px] bg-white px-2.5 py-1 rounded border border-[#C97B72] text-[#C97B72] font-bold hover:bg-[#C97B72] hover:text-white transition-all cursor-pointer"
                      >
                        🔊 తెలుగు వినండి
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
          </div>
        </motion.div>
      )}

      {/* 3. GRAMMAR RULES TAB */}
      {activeTab === "grammar" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          {currentData.grammarRules.map((rule, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white border-3 border-[#233046] rounded-2xl p-5 sm:p-6 shadow-[5px_5px_0px_0px_#233046]"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#C97B72]" />
                  <h3 className="text-lg sm:text-xl font-bold font-kalam text-[#233046]">
                    {language === "en" ? rule.titleEn : rule.titleTe}
                  </h3>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => speakEnglish(rule.explanationEn)}
                    className="bg-[#233046] text-white px-2.5 py-1 rounded-lg text-[11px] font-bold hover:brightness-110 cursor-pointer"
                  >
                    🔊 En
                  </button>
                  <button
                    onClick={() => speakTelugu(rule.explanationTe)}
                    className="bg-[#C97B72] text-white px-2.5 py-1 rounded-lg text-[11px] font-bold hover:brightness-110 cursor-pointer"
                  >
                    🔊 Te
                  </button>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#233046]/90 font-medium bg-[#FAF6EE] p-3.5 rounded-xl border border-[#233046]/15 leading-relaxed mb-4">
                {language === "en" ? rule.explanationEn : rule.explanationTe}
              </p>

              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6E8B63]">
                  {language === "en" ? "Practicing Examples (ఉదాహరణలు):" : "మాట్లాడే ఉదాహరణలు:"}
                </div>
                {rule.examples.map((ex, exIdx) => (
                  <div
                    key={exIdx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50 border border-[#233046]/20 p-3 rounded-xl hover:bg-[#FAF6EE] transition-all"
                  >
                    <div>
                      <div className="font-bold text-sm text-[#233046]">"{ex.en}"</div>
                      <div className="text-xs text-[#233046]/70 mt-0.5">{ex.te}</div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => speakEnglish(ex.en)}
                        className="shrink-0 bg-white border border-[#233046] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-[#233046] hover:text-white transition-all cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>English</span>
                      </button>
                      <button
                        onClick={() => speakTelugu(ex.te)}
                        className="shrink-0 bg-white border border-[#C97B72] text-[#C97B72] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-[#C97B72] hover:text-white transition-all cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>తెలుగు</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
};
