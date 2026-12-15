import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Volume2, HelpCircle, Eye, Info, Sparkles } from "lucide-react";
import { speakText } from "../lib/speech";

interface SoundGuide {
  id: string;
  nameEn: string;
  nameTe: string;
  ipa: string;
  titleEn: string;
  titleTe: string;
  descEn: string;
  descTe: string;
  lipEn: string;
  lipTe: string;
  tongueEn: string;
  tongueTe: string;
  practiceWords: string[];
  // SVG paths/shapes for visualization
  tonguePath: string; // Side profile tongue shape path
  teethClose: boolean; // Style state for jaw closure
  lipState: "f-v" | "w" | "th" | "s" | "sh" | "s-sh" | "t-d";
}

const SOUND_GUIDES: SoundGuide[] = [
  {
    id: "f-v",
    nameEn: "F & V Sounds",
    nameTe: "F & V శబ్దాలు",
    ipa: "/f/ & /v/",
    titleEn: "The Teeth-on-Lip Touch",
    titleTe: "దంతాలు-పెదవి తాకే విధానం",
    descEn: "Never close both lips! Rest your upper front teeth gently on your bottom lip and blow air through. /f/ is silent (whisper), /v/ is voiced (adds a motor-like buzzing in your throat).",
    descTe: "రెండు పెదవులను అస్సలు కలపకూడదు! పై దంతాలను కింది పెదవిపై ఆనించి గాలి ఊదాలి. /f/ కి గొంతు కదలదు, /v/ కి మోటార్ లాంటి బజ్ శబ్దం వస్తుంది.",
    lipEn: "Rest upper front teeth on the wet inner part of lower lip. Keep corners of mouth relaxed.",
    lipTe: "పై దంతాలను కింది పెదవి లోపలి తడి భాగంపై ఆనించి ఉంచండి.",
    tongueEn: "Tongue rests flat and relaxed inside the mouth, not playing an active role.",
    tongueTe: "నాలుక నోటి లోపల ప్రశాంతంగా ఫ్లాట్ గా ఉంటుంది, పైకి లేవదు.",
    practiceWords: ["Fan", "Van", "Fast", "Very", "Life", "Live"],
    tonguePath: "M 100,160 Q 140,165 170,175", // Flat and low
    teethClose: false,
    lipState: "f-v"
  },
  {
    id: "w",
    nameEn: "W Sound",
    nameTe: "W శబ్దం",
    ipa: "/w/",
    titleEn: "The Round Pucker / Whistle",
    titleTe: "గుండ్రటి పెదవుల ముద్దు ఆకారం",
    descEn: "Do NOT touch your teeth to your lips! Round your lips into a tight circle (like whistling or blowing out a candle), then smoothly widen them into the next vowel sound.",
    descTe: "దంతాలను పెదవులకు తగిలించవద్దు! పెదవులను ఈల వేసేటప్పుడు లేదా క్యాండిల్ ఆర్పివేసేటప్పుడు లాగా గుండ్రంగా (O ఆకారంలో) చేసి వదలాలి.",
    lipEn: "Pucker lips forward into a small, tight circle. Teeth are completely hidden.",
    lipTe: "పెదవులను ముందుకు చాచి చిన్న గుండ్రని O ఆకారం చేయండి. దంతాలు కనిపించవు.",
    tongueEn: "Back of the tongue is raised up towards the roof of your mouth, while the tip stays down.",
    tongueTe: "నాలుక వెనుక భాగం కొద్దిగా పైకి లేస్తుంది, కానీ నాలుక కొస కిందికి ఉంటుంది.",
    practiceWords: ["Water", "Will", "Where", "Work", "Sweet", "Watch"],
    tonguePath: "M 100,160 Q 120,135 170,175", // Back hump
    teethClose: false,
    lipState: "w"
  },
  {
    id: "th",
    nameEn: "TH Sound",
    nameTe: "TH శబ్దం",
    ipa: "/θ/ & /ð/",
    titleEn: "The Tongue-Tickler",
    titleTe: "నాలుక-దంతాల సున్నిత స్పర్శ",
    descEn: "Place the very tip of your tongue slightly between your upper and lower front teeth. Blow continuous air over the tongue. Don't bite too hard—just let the air slide out!",
    descTe: "నాలుక కొసను కొద్దిగా పై, కింది దంతాల మధ్య ఉంచండి. నాలుక పైనుండి గాలిని నిరంతరంగా బయటకు ఊదాలి. గట్టిగా కొరకవద్దు!",
    lipEn: "Lips are parted slightly, framing the teeth and tongue tip.",
    lipTe: "పెదవులు కొద్దిగా తెరిచి ఉండి, మధ్యలో నాలుక కొస కనిపించేలా ఉండాలి.",
    tongueEn: "Tongue tip extends slightly out of the teeth, flat and relaxed to allow airflow above it.",
    tongueTe: "నాలుక కొస పళ్ళ మధ్య నుండి కొద్దిగా బయటకు వస్తుంది, గాలి బయటకు పోయేలా ఫ్లాట్ గా ఉంటుంది.",
    practiceWords: ["Think", "That", "Thank you", "Them", "With", "Breathe"],
    tonguePath: "M 100,155 Q 150,145 190,148", // Tongue tip sticking out
    teethClose: false,
    lipState: "th"
  },
  {
    id: "s-sh",
    nameEn: "S vs SH Sounds",
    nameTe: "S vs SH తేడాలు",
    ipa: "/s/ vs /ʃ/",
    titleEn: "The Smile vs. The Trumpet",
    titleTe: "చిరునవ్వు vs ట్రంపెట్ పెదవులు",
    descEn: "For /s/, smile wide and make a sharp snake-like hiss. For /sh/, push your lips forward like a trumpet and make a deep, soft rushing sound (like shushing a baby).",
    descTe: "/s/ కి పెదవులను పక్కకు చాచి నవ్వుతూ పాము బుసకొట్టినట్లు (స్స్స్) అనండి. /sh/ కి పెదవులను ముందుకు చాచి బుజ్జగించినట్లు (ష్ష్ష్) అనండి.",
    lipEn: "/s/: Wide smiling shape, teeth closely aligned. /sh/: Puckered, rounded lips flared outward.",
    lipTe: "/s/: చిరునవ్వు ఆకారం, పళ్ళు దగ్గరగా ఉంటాయి. /sh/: పెదవులు గుండ్రంగా ముందుకు చొచ్చుకు వస్తాయి.",
    tongueEn: "/s/: Tip near upper teeth ridge (high channel). /sh/: Tongue drawn back and sides touch top teeth.",
    tongueTe: "/s/: నాలుక కొస పైపళ్ళ వెనుక భాగంలో ఉంటుంది. /sh/: నాలుక కొద్దిగా వెనక్కి ముడుచుకుంటుంది.",
    practiceWords: ["See", "She", "Seat", "Sheet", "Sip", "Ship"],
    tonguePath: "M 100,150 Q 130,120 165,130", // High tongue curved towards ridge
    teethClose: true,
    lipState: "s-sh"
  },
  {
    id: "t-d",
    nameEn: "Soft English T & D",
    nameTe: "మృదువైన T & D",
    ipa: "/t/ & /d/",
    titleEn: "The Alveolar Ridge Tap",
    titleTe: "దంతాల వెనుక సున్నిత ట్యాప్",
    descEn: "Do NOT curl your tongue far back like in Telugu! Instead, tap the very tip of your tongue gently on the flat gum ridge right behind your top front teeth, releasing with a soft puff of air.",
    descTe: "తెలుగులో వలె నాలుకను బాగా వెనక్కి మడతపెట్టవద్దు! నాలుక కొసను పై దంతాల వెనుక ఉండే సున్నితమైన గమ్ భాగంలో మాత్రమే తాకించి తేలికగా వదలాలి.",
    lipEn: "Lips are relaxed and neutral, opening slightly when the sound is released.",
    lipTe: "పెదవులు ప్రశాంతంగా ఉంటాయి, శబ్దం వచ్చేటప్పుడు కొద్దిగా తెరుచుకుంటాయి.",
    tongueEn: "Tip touches and momentarily seals the ridge behind top teeth, then drops down cleanly.",
    tongueTe: "నాలుక కొస పై దంతాల వెనుక గమ్ ను తాకి, గాలిని ఆపి, ఒకేసారి తేలికగా వదులుతుంది.",
    practiceWords: ["Time", "Today", "Doctor", "Door", "Water", "Table"],
    tonguePath: "M 100,150 Q 130,110 160,115", // Tongue touching top ridge
    teethClose: true,
    lipState: "t-d"
  }
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  language: "en" | "te";
}

export const PronunciationHelperModal: React.FC<Props> = ({ isOpen, onClose, language }) => {
  const [activeGuideId, setActiveGuideId] = useState<string>("f-v");
  const activeGuide = SOUND_GUIDES.find(g => g.id === activeGuideId) || SOUND_GUIDES[0];

  if (!isOpen) return null;

  // Render front view lip shape vector dynamically based on active sound state
  const renderFrontViewLip = (state: string) => {
    switch (state) {
      case "f-v":
        return (
          <svg viewBox="0 0 160 120" className="w-28 h-28 mx-auto" id="lip-front-fv">
            {/* Upper lip */}
            <path d="M 30,55 Q 50,45 80,50 Q 110,45 130,55 Q 80,62 30,55" fill="#E86A5A" stroke="#233046" strokeWidth="2" />
            {/* Top teeth resting on lower lip */}
            <rect x="62" y="55" width="16" height="12" rx="2" fill="white" stroke="#233046" strokeWidth="1.5" />
            <rect x="82" y="55" width="16" height="12" rx="2" fill="white" stroke="#233046" strokeWidth="1.5" />
            {/* Lower Lip curled under */}
            <path d="M 30,55 Q 80,85 130,55 Q 80,68 30,55" fill="#D34B3B" stroke="#233046" strokeWidth="2" />
            {/* Air flow indicator */}
            <path d="M 70,75 Q 80,85 90,75 M 65,82 Q 80,95 95,82" stroke="#6E8B63" strokeWidth="2.5" strokeLinecap="round" fill="none" className="animate-pulse" />
          </svg>
        );
      case "w":
        return (
          <svg viewBox="0 0 160 120" className="w-28 h-28 mx-auto" id="lip-front-w">
            {/* Puckered lips circle */}
            <circle cx="80" cy="60" r="24" fill="#D34B3B" stroke="#233046" strokeWidth="3" />
            <circle cx="80" cy="60" r="12" fill="#233046" />
            {/* Shading/Depth */}
            <circle cx="80" cy="60" r="20" fill="none" stroke="#E86A5A" strokeWidth="2" />
            {/* Air flow lines */}
            <line x1="80" y1="30" x2="80" y2="15" stroke="#6E8B63" strokeWidth="2.5" strokeLinecap="round" className="animate-bounce" />
            <line x1="50" y1="60" x2="35" y2="60" stroke="#6E8B63" strokeWidth="2.5" strokeLinecap="round" className="animate-bounce" />
            <line x1="110" y1="60" x2="125" y2="60" stroke="#6E8B63" strokeWidth="2.5" strokeLinecap="round" className="animate-bounce" />
          </svg>
        );
      case "th":
        return (
          <svg viewBox="0 0 160 120" className="w-28 h-28 mx-auto" id="lip-front-th">
            {/* Mouth open slightly */}
            <path d="M 30,55 Q 80,25 130,55 Q 80,85 30,55" fill="#582924" stroke="#233046" strokeWidth="2" />
            {/* Top teeth */}
            <rect x="58" y="42" width="14" height="10" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            <rect x="73" y="42" width="14" height="10" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            <rect x="88" y="42" width="14" height="10" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            {/* Tongue peaking out */}
            <path d="M 60,62 Q 80,50 100,62 Q 80,72 60,62" fill="#FF8D85" stroke="#233046" strokeWidth="1.5" />
            {/* Bottom teeth */}
            <rect x="63" y="66" width="12" height="8" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            <rect x="76" y="66" width="12" height="8" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            <rect x="89" y="66" width="12" height="8" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            {/* Lips outside */}
            <path d="M 30,55 Q 80,35 130,55" fill="none" stroke="#E86A5A" strokeWidth="3" strokeLinecap="round" />
            <path d="M 30,55 Q 80,75 130,55" fill="none" stroke="#E86A5A" strokeWidth="3" strokeLinecap="round" />
          </svg>
        );
      case "s-sh":
        return (
          <svg viewBox="0 0 160 120" className="w-28 h-28 mx-auto" id="lip-front-ssh">
            {/* Wide smiling mouth / teeth showing */}
            <path d="M 25,55 Q 80,40 135,55 Q 80,80 25,55" fill="#582924" stroke="#233046" strokeWidth="2.5" />
            {/* White teeth grid */}
            <path d="M 45,49 L 115,49 L 115,61 L 45,61 Z" fill="white" stroke="#233046" strokeWidth="1.5" />
            <line x1="57" y1="49" x2="57" y2="61" stroke="#233046" strokeWidth="1" />
            <line x1="69" y1="49" x2="69" y2="61" stroke="#233046" strokeWidth="1" />
            <line x1="81" y1="49" x2="81" y2="61" stroke="#233046" strokeWidth="1.5" />
            <line x1="93" y1="49" x2="93" y2="61" stroke="#233046" strokeWidth="1" />
            <line x1="105" y1="49" x2="105" y2="61" stroke="#233046" strokeWidth="1" />
            {/* Lips */}
            <path d="M 25,55 Q 80,30 135,55 Q 80,88 25,55" fill="none" stroke="#E86A5A" strokeWidth="3" strokeLinecap="round" />
            {/* Hiss lines */}
            <path d="M 15,40 Q 25,40 35,45 M 145,40 Q 135,40 125,45" stroke="#C97B72" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );
      case "t-d":
      default:
        return (
          <svg viewBox="0 0 160 120" className="w-28 h-28 mx-auto" id="lip-front-td">
            {/* Simple parted lips showing top teeth behind */}
            <path d="M 30,55 Q 80,35 130,55 Q 80,75 30,55" fill="#582924" stroke="#233046" strokeWidth="2" />
            {/* Top teeth row */}
            <rect x="55" y="44" width="16" height="10" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            <rect x="72" y="44" width="16" height="10" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            <rect x="89" y="44" width="16" height="10" rx="1" fill="white" stroke="#233046" strokeWidth="1" />
            {/* Red Lips */}
            <path d="M 30,55 Q 80,30 130,55" fill="none" stroke="#E86A5A" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 30,55 Q 80,78 130,55" fill="none" stroke="#E86A5A" strokeWidth="3.5" strokeLinecap="round" />
            {/* Pop sound waves */}
            <path d="M 72,70 Q 80,78 88,70" fill="none" stroke="#EBA834" strokeWidth="2.5" strokeLinecap="round" className="animate-ping" />
          </svg>
        );
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#233046]/80 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-4xl bg-[#FAF6EE] border-4 border-[#233046] rounded-3xl shadow-[8px_8px_0px_0px_#233046] overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 bg-[#233046] text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#EBA834] fill-[#EBA834] animate-pulse" />
              <div>
                <h2 className="text-xl sm:text-2xl font-bold font-kalam">
                  {language === "en" ? "Pronunciation Helper" : "ఇంగ్లీష్ పలకడంలో సహాయకం"}
                </h2>
                <p className="text-[10px] sm:text-xs text-[#FAF6EE]/80 font-medium">
                  {language === "en" ? "Master tricky sounds with simple mouth & tongue guides!" : "పెదవులు, నాలుక కదలికలతో ఇంగ్లీష్ సులువుగా పలకండి!"}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close modal"
              id="close-helper-modal-btn"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
            {/* Sidebar Sound Tabs */}
            <div className="w-full md:w-64 border-b-2 md:border-b-0 md:border-r-2 border-[#233046] bg-white p-3 flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto scrollbar-thin shrink-0">
              <div className="hidden md:block text-xs font-black uppercase text-[#233046]/50 tracking-wider px-2 mb-1">
                {language === "en" ? "Tricky Sound Guides" : "కష్టమైన శబ్దాలు"}
              </div>
              {SOUND_GUIDES.map((guide) => {
                const isActive = activeGuideId === guide.id;
                return (
                  <button
                    key={guide.id}
                    onClick={() => setActiveGuideId(guide.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition-all border-2 flex items-center justify-between gap-2 shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-[#233046] text-white border-[#233046] shadow-[2px_2px_0px_0px_#C97B72]"
                        : "bg-[#FAF6EE] text-[#233046] border-transparent hover:border-[#233046]/30"
                    }`}
                  >
                    <div className="text-left">
                      <div className="font-bold text-xs sm:text-sm">
                        {language === "en" ? guide.nameEn : guide.nameTe}
                      </div>
                      <div className={`text-[10px] font-mono ${isActive ? "text-[#EBA834]" : "text-[#C97B72]"}`}>
                        {guide.ipa}
                      </div>
                    </div>
                    <span className="text-xs bg-white/15 px-1.5 py-0.5 rounded-md border border-white/10">✨</span>
                  </button>
                );
              })}
            </div>

            {/* Main Interactive Guide Content */}
            <div className="flex-1 p-5 sm:p-6 overflow-y-auto bg-[#FAF6EE]/50 flex flex-col">
              {/* Sound Intro Heading */}
              <div className="flex flex-wrap items-baseline gap-2.5 border-b-2 border-dashed border-[#C97B72]/30 pb-3 mb-4">
                <h3 className="text-lg sm:text-2xl font-black text-[#233046] font-worksans">
                  {language === "en" ? activeGuide.titleEn : activeGuide.titleTe}
                </h3>
                <span className="text-sm font-mono font-bold text-white bg-[#C97B72] px-2.5 py-0.5 rounded-full border border-[#233046]/10">
                  {activeGuide.ipa}
                </span>
              </div>

              {/* Explanatory Quote Banner */}
              <div className="bg-[#FAF6EE] border-2 border-[#233046] rounded-2xl p-4 shadow-[3px_3px_0px_0px_#233046] mb-5">
                <div className="flex gap-2">
                  <HelpCircle className="w-5 h-5 text-[#C97B72] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-black uppercase text-[#C97B72] tracking-wider mb-0.5">
                      {language === "en" ? "Common Challenge for Telugu Learners" : "తెలుగు వారికి ఎదురయ్యే ప్రధాన సమస్య"}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#233046] font-medium leading-relaxed">
                      {language === "en" ? activeGuide.descEn : activeGuide.descTe}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Visual diagrams Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                {/* 1. Lip Positioning Guide */}
                <div className="bg-white border-2 border-[#233046] rounded-2xl p-4 shadow-[3px_3px_0px_0px_#233046] flex flex-col items-center">
                  <div className="text-xs font-black uppercase text-[#233046] border-b border-gray-100 pb-1.5 mb-3 w-full flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-[#6E8B63]" />
                    <span>{language === "en" ? "1. Lip shape (Front View)" : "1. పెదవుల ఆకారం (ముందు నుండి)"}</span>
                  </div>
                  <div className="bg-[#FAF6EE] border-2 border-[#233046]/10 rounded-xl p-2 w-32 h-32 flex items-center justify-center shadow-inner mb-3">
                    {renderFrontViewLip(activeGuide.lipState)}
                  </div>
                  <p className="text-xs text-[#233046]/80 text-center font-medium leading-relaxed px-1">
                    {language === "en" ? activeGuide.lipEn : activeGuide.lipTe}
                  </p>
                </div>

                {/* 2. Tongue Placement Guide */}
                <div className="bg-white border-2 border-[#233046] rounded-2xl p-4 shadow-[3px_3px_0px_0px_#233046] flex flex-col items-center">
                  <div className="text-xs font-black uppercase text-[#233046] border-b border-gray-100 pb-1.5 mb-3 w-full flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-[#C97B72]" />
                    <span>{language === "en" ? "2. Tongue Placement (Side view)" : "2. నాలుక ఉంచాల్సిన స్థానం (సైడ్ వ్యూ)"}</span>
                  </div>
                  <div className="bg-[#FAF6EE] border-2 border-[#233046]/10 rounded-xl p-2 w-32 h-32 flex items-center justify-center shadow-inner mb-3">
                    {/* SVG Side view of Mouth, Tongue, Teeth */}
                    <svg viewBox="0 0 200 200" className="w-28 h-28 mx-auto" id="tongue-side-svg">
                      {/* Upper jaw outline & roof of mouth */}
                      <path d="M 60,60 L 100,60 Q 140,65 150,100" fill="none" stroke="#233046" strokeWidth="4" strokeLinecap="round" />
                      <path d="M 150,100 Q 155,115 152,130" fill="none" stroke="#233046" strokeWidth="4" />
                      {/* Upper Teeth */}
                      <path d="M 148,100 L 148,112 L 144,112 L 144,100 Z" fill="white" stroke="#233046" strokeWidth="1.5" />
                      {/* Lower jaw/teeth */}
                      <path d="M 148,140 L 148,128 L 144,128 L 144,140 Z" fill="white" stroke="#233046" strokeWidth="1.5" />
                      <path d="M 60,180 L 100,180 Q 140,175 150,140" fill="none" stroke="#233046" strokeWidth="4" strokeLinecap="round" />
                      {/* Throat / back area */}
                      <path d="M 60,60 L 40,80 L 40,160 L 60,180" fill="none" stroke="#233046" strokeWidth="2" strokeDasharray="3,3" />
                      
                      {/* Dynamic Tongue Layer */}
                      <path d={activeGuide.tonguePath} fill="none" stroke="#E86A5A" strokeWidth="14" strokeLinecap="round" className="transition-all duration-300" />
                      {/* Tongue shadow */}
                      <path d={activeGuide.tonguePath} fill="none" stroke="#FF8D85" strokeWidth="6" strokeLinecap="round" className="transition-all duration-300" />
                      
                      {/* Highlight label pointers */}
                      <circle cx="145" cy="115" r="4" fill="#EBA834" className="animate-ping" />
                    </svg>
                  </div>
                  <p className="text-xs text-[#233046]/80 text-center font-medium leading-relaxed px-1">
                    {language === "en" ? activeGuide.tongueEn : activeGuide.tongueTe}
                  </p>
                </div>
              </div>

              {/* Try Saying interactive words */}
              <div className="bg-[#6E8B63]/10 border-2 border-[#6E8B63] rounded-2xl p-4">
                <h4 className="text-xs font-black uppercase text-[#6E8B63] tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-[#6E8B63]" />
                  <span>{language === "en" ? "Tap to Listen & Try Speaking:" : "నొక్కి విని పలికేందుకు ప్రయత్నించండి:"}</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {activeGuide.practiceWords.map((word) => (
                    <button
                      key={word}
                      onClick={() => speakText(word, "en")}
                      className="bg-white hover:bg-[#FAF6EE] border-2 border-[#233046] active:translate-x-0.5 active:translate-y-0.5 text-[#233046] font-black text-sm py-2 px-3.5 rounded-xl shadow-[2px_2px_0px_0px_#233046] flex items-center justify-between transition-all cursor-pointer"
                    >
                      <span>{word}</span>
                      <Volume2 className="w-3.5 h-3.5 text-[#C97B72]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Got it Close Button */}
          <div className="p-4 bg-white border-t-2 border-[#233046] flex justify-end">
            <button
              onClick={onClose}
              className="bg-[#233046] text-white hover:brightness-110 font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-[4px_4px_0px_0px_#C97B72] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer transition-all"
              id="close-helper-footer-btn"
            >
              {language === "en" ? "Done! Let's Practice" : "అయిపోయింది! ప్రాక్టీస్ చేద్దాం"}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
