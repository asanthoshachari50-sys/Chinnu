import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { SpeakingMission, LearnerIdentity } from "../types";
import { SPEAKING_MISSIONS } from "../data/missions";
import { incrementSpeakingAttempt, recordLearnedSentence, recordPracticeAttempt, getTodayDateStr } from "../lib/firebase";
import { speakText } from "../lib/speech";
import { getSessionDayIndex } from "../lib/sessionTimer";
import { DailySessionBanner } from "./DailySessionBanner";
import { PronunciationHelperModal } from "./PronunciationHelperModal";
import confetti from "canvas-confetti";
import { 
  Mic, 
  Square, 
  Sparkles, 
  Volume2, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  BookOpen, 
  ArrowRight,
  Star,
  Keyboard,
  Lightbulb,
  X,
  Play,
  HelpCircle,
  Headphones
} from "lucide-react";

interface TeluguTip {
  id: string;
  tabNameEn: string;
  tabNameTe: string;
  titleEn: string;
  titleTe: string;
  challengeEn: string;
  challengeTe: string;
  adviceEn: string;
  adviceTe: string;
  examples: Array<{
    pair: string;
    noteEn: string;
    noteTe: string;
  }>;
  audioSpeechText: string;
}

const TELUGU_PRONUNCIATION_TIPS: TeluguTip[] = [
  {
    id: "v-vs-w",
    tabNameEn: "1. 'V' vs 'W'",
    tabNameTe: "1. 'V' vs 'W'",
    titleEn: "'V' vs 'W' Sounds (వ్ vs వ్ తేడా)",
    titleTe: "'V' మరియు 'W' శబ్దాల తేడా",
    challengeEn: "In Telugu, both sounds are often pronounced identically like 'వ్' (va). In English, they require completely different lip shapes!",
    challengeTe: "తెలుగులో 'V' మరియు 'W' రెండింటినీ 'వ్' గానే పలుకుతాం. కానీ ఇంగ్లీష్‌లో ఈ రెండింటికి పెదవుల కదలిక పూర్తిగా భిన్నంగా ఉండాలి!",
    adviceEn: "For 'V' (Village, Very), touch your upper front teeth to your lower lip and make a gentle buzzing sound. For 'W' (Water, Will), make your lips into a round circle (like whistling) without touching your teeth!",
    adviceTe: "'V' (Village) కి పై దంతాలతో కింది పెదవిని తాకి బజ్ శబ్దం చేయాలి. 'W' (Water) కి పెదవులను గుండ్రంగా (O లాగా) మడతపెట్టి దంతాలు తగలకుండా పలకాలి!",
    examples: [
      { pair: "Village vs Will", noteEn: "Teeth touch lip for Village, round circle lips for Will", noteTe: "Village కి దంతాలు తాకాలి, Will కి పెదవులు గుండ్రంగా ఉండాలి" },
      { pair: "Very vs Where", noteEn: "Buzzing 'V' for Very, round soft 'W' for Where", noteTe: "Very కి బజ్ శబ్దం, Where కి గుండ్రని పెదవులు" },
      { pair: "Vest vs West", noteEn: "Notice the lip difference clearly", noteTe: "పెదవుల ఆకారంలో మార్పు గమనించండి" }
    ],
    audioSpeechText: "Pronunciation Tip 1: V versus W. For V like Village and Very, touch your upper teeth to your lower lip. For W like Water and Will, make your lips into a round circle without touching your teeth!"
  },
  {
    id: "no-extra-u",
    tabNameEn: "2. No Extra 'u'",
    tabNameTe: "2. చివర 'ఉ' వద్దు",
    titleEn: "Stopping Cleanly (No Extra Vowel Sounds)",
    titleTe: "పదాల చివర అదనపు అచ్చులు (ఉకారాలు) కలపకూడదు",
    challengeEn: "Telugu words naturally end in vowel sounds (అజంత భాష). When speaking English, learners often instinctively add '-u' or '-a' at the end of words (e.g., saying Book-u, School-u, Road-u).",
    challengeTe: "తెలుగు పదాలు అచ్చులతో ముగుస్తాయి. కాబట్టి ఇంగ్లీష్ మాట్లాడేటప్పుడు అలవాటుగా Book-u, School-u, Road-u అని చివర 'ఉ' శబ్దం కలిపేస్తాం.",
    adviceEn: "Cut off the sound crisply on the consonant! Keep your tongue or lips still once the consonant sound finishes. Say 'Book', never 'Book-u'. Say 'School', never 'School-u'.",
    adviceTe: "పదాన్ని హల్లుతోనే స్పష్టంగా ఆపేయాలి! చివర అదనపు శబ్దం రాకూడదు. Book-u అనకుండా Book అని, School-u అనకుండా School అని పలకాలి.",
    examples: [
      { pair: "Bus (not Bus-u)", noteEn: "Stop cleanly on the hissing 's' sound", noteTe: "'స్' దగ్గరే స్పష్టంగా ఆపేయాలి" },
      { pair: "School (not School-u)", noteEn: "Hold your tongue tip up for 'l' and stop", noteTe: "'ల్' శబ్దంతోనే ముగించాలి" },
      { pair: "Road (not Road-u)", noteEn: "End on a soft 'd' tap without adding vowel", noteTe: "'డ్' తో ఆపాలి, 'ఉ' చేర్చకూడదు" }
    ],
    audioSpeechText: "Pronunciation Tip 2: Stop cleanly at the end of English words. Do not add an extra u sound. Say Bus, not Bus-u. Say School, not School-u. Say Road, not Road-u. Crisp endings sound very natural!"
  },
  {
    id: "s-vs-sh",
    tabNameEn: "3. 'S' vs 'SH'",
    tabNameTe: "3. 'స్' vs 'ష్'",
    titleEn: "'S' vs 'SH' Sounds (స్ vs ష్ శబ్దాలు)",
    titleTe: "'S' (స్) మరియు 'SH' (ష్) స్పష్టమైన ఉచ్చారణ",
    challengeEn: "Mixing up the gentle hissing 'S' sound (See, Seat, School) with the rushing 'SH' sound (She, Sheet, Shop).",
    challengeTe: "సాధారణ 'స్' (See) మరియు గట్టి 'ష్' (She) శబ్దాలను తారుమారు చేయడం లేదా ఒకేలా పలకడం.",
    adviceEn: "For 'S', keep a gentle smile with your tongue tip close to your upper teeth (ssss like a snake). For 'SH', push your lips forward into a round trumpet shape and blow out soft air (shhhh like quieting someone).",
    adviceTe: "'S' కి చిన్న చిరునవ్వుతో పలకాలి (స్స్స్). 'SH' కి పెదవులను ముందుకు చాచి గాలిని బయటకు ఊదాలి (ష్ష్ష్).",
    examples: [
      { pair: "See vs She", noteEn: "Smile for See, round lips forward for She", noteTe: "See కి నవ్వు, She కి ముందుకు పెదవులు" },
      { pair: "Seat vs Sheet", noteEn: "Feel the difference in air pressure", noteTe: "గాలి వేగంలో మార్పును గమనించండి" },
      { pair: "Save vs Shave", noteEn: "Practice slowly one after another", noteTe: "నిదానంగా ఒకదాని తర్వాత ఒకటి పలకండి" }
    ],
    audioSpeechText: "Pronunciation Tip 3: S versus SH. For S like See and Seat, smile slightly and hiss lightly. For SH like She and Sheet, round your lips forward and blow soft air. Listen: See versus She."
  },
  {
    id: "soft-t-d",
    tabNameEn: "4. Soft 'T' & 'D'",
    tabNameTe: "4. మృదువైన 'T' & 'D'",
    titleEn: "Softening English 'T' and 'D' Sounds",
    titleTe: "ఇంగ్లీష్ 'T' మరియు 'D' మృదువుగా పలకడం",
    challengeEn: "In Telugu, 'T' (ట్) and 'D' (డ్) are hard retroflex sounds where the tongue curls far back against the roof of the mouth.",
    challengeTe: "తెలుగులో 'ట్' మరియు 'డ్' పలికేటప్పుడు నాలుకను బాగా వెనక్కి మడతపెట్టి గట్టిగా ఒత్తి పలుకుతాం.",
    adviceEn: "Instead of curling your tongue back, touch the tip of your tongue gently right behind your upper front teeth and release with a tiny puff of air. Keep the sound light and breezy!",
    adviceTe: "నాలుకను వెనక్కి మడవకుండా, నాలుక కొసను పై దంతాల వెనుక భాగంలో సున్నితంగా తాకించి చిన్న గాలి తోపుతో పలకాలి.",
    examples: [
      { pair: "Time & Today", noteEn: "Soft gentle tap behind teeth with a small puff of air", noteTe: "దంతాల వెనుక సున్నితమైన 'ట్' శబ్దం" },
      { pair: "Doctor & Door", noteEn: "Light breezy 'D' without hard tongue curling", noteTe: "గట్టిగా ఒత్తకుండా మృదువైన 'డ్' శబ్దం" },
      { pair: "Table & Water", noteEn: "Notice how smooth and gentle the 't' sounds", noteTe: "ఎంత సున్నితంగా వినబడుతుందో గమనించండి" }
    ],
    audioSpeechText: "Pronunciation Tip 4: Soften your T and D sounds. Instead of a hard curled tongue, touch just behind your top front teeth and let out a gentle puff of air. Listen: Time. Today. Doctor. Water."
  },
  {
    id: "f-vs-p",
    tabNameEn: "5. 'F' vs 'P'",
    tabNameTe: "5. 'F' vs 'P'",
    titleEn: "'F' vs 'P' Sounds (ఫ్ vs ప్ తేడా)",
    titleTe: "'F' (ఫ్) మరియు 'P' (ప్) సరైన విధానం",
    challengeEn: "Pronouncing 'F' words (Food, Fan, Fast) by pressing both lips tightly together like 'P' or 'Ph' (ఫ).",
    challengeTe: "'F' పదాలు (Food, Fan) పలికేటప్పుడు రెండు పెదవులను గట్టిగా కలిపేసి 'ప్' లేదా 'ఫ' లాగా పలకడం.",
    adviceEn: "Never close both lips together when saying 'F'! Rest your top teeth lightly on your lower lip and continuously blow air through. For 'P', close both lips and pop them open.",
    adviceTe: "'F' పలికేటప్పుడు రెండు పెదవులు కలపకూడదు! పై దంతాలతో కింది పెదవిని ఆనించి గాలి ఊదాలి. 'P' కి మాత్రమే రెండు పెదవులు కలపాలి.",
    examples: [
      { pair: "Fan vs Pan", noteEn: "Teeth on bottom lip for Fan, closed lips for Pan", noteTe: "Fan కి దంతాలు-పెదవి, Pan కి రెండు పెదవులు" },
      { pair: "Food vs Pool", noteEn: "Continuous airflow through teeth for Food", noteTe: "Food పలికేటప్పుడు గాలి బయటకు వస్తూ ఉండాలి" },
      { pair: "Fast vs Past", noteEn: "Practice looking in a mirror!", noteTe: "అద్దంలో చూసుకుంటూ సాధన చేయండి" }
    ],
    audioSpeechText: "Pronunciation Tip 5: F versus P. For F like Fan and Food, never close both lips! Rest your top front teeth on your bottom lip and let air flow out continuously. Listen: Fan versus Pan. Food versus Pool."
  }
];

interface Props {
  identity: LearnerIdentity;
  onUpdateIdentity: (id: LearnerIdentity) => void;
  language: "en" | "te";
  onUserAction: () => void;
}

export const MissionPractice: React.FC<Props> = ({
  identity,
  onUpdateIdentity,
  language,
  onUserAction
}) => {
  // Pick today's mission deterministically based on 24h session cycle index
  const sessionDayIndex = getSessionDayIndex();
  const [activeMission, setActiveMission] = useState<SpeakingMission>(
    SPEAKING_MISSIONS[sessionDayIndex % SPEAKING_MISSIONS.length]
  );
  const [showBacklog, setShowBacklog] = useState<boolean>(false);
  const [showQuickTips, setShowQuickTips] = useState<boolean>(false);
  const [showPronunciationHelper, setShowPronunciationHelper] = useState<boolean>(false);
  const [activeTipIdx, setActiveTipIdx] = useState<number>(0);

  // Kid-Friendly Mode and custom speed state variables
  const [kidsMode, setKidsMode] = useState<boolean>(() => {
    return localStorage.getItem("chinnu_kids_mode_active") === "true";
  });
  const [speechSpeed, setSpeechSpeed] = useState<"normal" | "slow">(() => {
    return (localStorage.getItem("chinnu_speech_speed") as "normal" | "slow") || "normal";
  });

  const toggleKidsMode = () => {
    onUserAction();
    const val = !kidsMode;
    setKidsMode(val);
    localStorage.setItem("chinnu_kids_mode_active", String(val));
    if (val) {
      speakText(
        language === "en"
          ? "Chinnu Kids Buddy Mode is active! Speak slowly to win gold stars!"
          : "చిన్న పిల్లల మోడ్ యాక్టివ్ అయింది! మెల్లగా మాట్లాడి నక్షత్రాలు గెలుచుకుందాం!",
        language
      );
    }
  };

  const toggleSpeechSpeed = () => {
    onUserAction();
    const val = speechSpeed === "normal" ? "slow" : "normal";
    setSpeechSpeed(val);
    localStorage.setItem("chinnu_speech_speed", val);
  };

  const handleSessionRotate = () => {
    const newIdx = getSessionDayIndex();
    setActiveMission(SPEAKING_MISSIONS[newIdx % SPEAKING_MISSIONS.length]);
  };

  // Recording & Evaluation State
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [evaluating, setEvaluating] = useState<boolean>(false);
  const [feedbackData, setFeedbackData] = useState<{
    feedback: string;
    feedbackEnglish?: string;
    feedbackTelugu?: string;
    score: number;
    detectedWords?: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showManualInput, setShowManualInput] = useState<boolean>(false);
  const [manualText, setManualText] = useState<string>("");

  // Real-Time Web Speech Pronunciation State for Kids
  const [liveTranscript, setLiveTranscript] = useState<string>("");
  const [matchedWords, setMatchedWords] = useState<Set<string>>(new Set());
  const [micVolume, setMicVolume] = useState<number>(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const cleanWord = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  const targetWordsList = activeMission.sentenceEn.split(/\s+/).map(cleanWord).filter(Boolean);

  const todayStr = getTodayDateStr();
  const dailyCount = identity.dailySpeakingAttemptsDate === todayStr ? (identity.dailySpeakingAttemptsCount || 0) : 0;
  const isLimitReached = dailyCount >= 10;

  // Cleanup on unmount or mission change
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        try { audioContextRef.current.close(); } catch (e) {}
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  // Speak out target sentence using centralized speech helper
  const handleListenTarget = () => {
    onUserAction();
    const rate = speechSpeed === "slow" ? 0.6 : 0.85;
    speakText(activeMission.sentenceEn, "en", rate);
  };

  const handleListenTelugu = () => {
    onUserAction();
    const rate = speechSpeed === "slow" ? 0.6 : 0.85;
    speakText(activeMission.sentenceTe, "te", rate);
  };

  const startRecording = async () => {
    onUserAction();
    setErrorMessage(null);
    setFeedbackData(null);
    setLiveTranscript("");
    setMatchedWords(new Set());

    if (isLimitReached) {
      setErrorMessage(language === "en" ? "Daily practice limit (10 attempts) reached. Come back tomorrow!" : "ఈరోజు సాధన పరిమితి (10 సార్లు) పూర్తయింది. రేపు మళ్ళీ రండి!");
      return;
    }

    try {
      // High quality microphone setup with hardware noise reduction with auto fallback for high compatibility
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
      } catch (micErr) {
        console.warn("Advanced mic options failed, trying fallback standard audio stream:", micErr);
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      // Audio Analyzer for kid-friendly live sound visualizer
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateVolume = () => {
            if (mediaRecorder.state === "recording") {
              analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const avg = sum / dataArray.length;
              setMicVolume(Math.min(100, Math.round(avg * 1.8)));
              animFrameRef.current = requestAnimationFrame(updateVolume);
            }
          };
          updateVolume();
        }
      } catch (audioErr) {
        console.warn("Audio visualizer note:", audioErr);
      }

      // Real-Time Web Speech API Tracker
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = "en-IN"; // Indian English for optimal recognition

          recognition.onresult = (event: any) => {
            let fullSpeech = "";
            for (let i = 0; i < event.results.length; i++) {
              fullSpeech += event.results[i][0].transcript + " ";
            }
            const cleanedSpeech = fullSpeech.trim();
            setLiveTranscript(cleanedSpeech);

            const tWords = activeMission.sentenceEn
              .split(/\s+/)
              .map(cleanWord)
              .filter(Boolean);
            const sWords = cleanedSpeech
              .split(/\s+/)
              .map(cleanWord)
              .filter(Boolean);

            setMatchedWords((prev) => {
              const nextSet = new Set(prev);
              tWords.forEach((tw) => {
                // Precise strict matching: exact word or minor suffix variants (singular/plural/past tense)
                if (
                  sWords.some(
                    (sw) =>
                      sw === tw ||
                      sw === tw + "s" || sw === tw + "es" || sw === tw + "ed" || sw === tw + "ing" ||
                      tw === sw + "s" || tw === sw + "es" || tw === sw + "ed" || tw === sw + "ing"
                  )
                ) {
                  nextSet.add(tw);
                }
              });
              return nextSet;
            });
          };

          recognition.onerror = (e: any) => {
            console.warn("Speech recognition note:", e.error);
          };

          recognition.onend = () => {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
              try {
                recognition.start();
              } catch (e) {}
            }
          };

          recognition.start();
          recognitionRef.current = recognition;
        } catch (recErr) {
          console.warn("Web Speech API startup note:", recErr);
        }
      }

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const recordedMimeType = mediaRecorder.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: recordedMimeType });
        await evaluateAudioBlob(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds(prev => {
          if (prev >= 12) {
            stopRecording();
            return 12;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      console.warn("Audio mic permission error or unsupported browser:", err);
      // Fallback: ask student if they want to speak via text simulator or simulated sample
      setErrorMessage(
        language === "en"
          ? "Microphone access blocked or not supported on this device. Please allow mic permissions or type below to practice."
          : "మీ మొబైల్‌లో మైక్రోఫోన్ అనుమతి లేదు. దయచేసి అనుమతివ్వండి లేదా క్రింద టైప్ చేసి సాధన చేయండి."
      );
      setShowManualInput(true);
      setManualText(activeMission.sentenceEn);
    }
  };

  const stopRecording = () => {
    onUserAction();
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      try { audioContextRef.current.close(); } catch (e) {}
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setMicVolume(0);
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(",")[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const evaluateAudioBlob = async (audioBlob: Blob) => {
    setEvaluating(true);
    try {
      // Increment attempt counter in firestore
      const { updated, allowed } = await incrementSpeakingAttempt(identity);
      if (!allowed) {
        setEvaluating(false);
        setErrorMessage("Daily practice limit reached. Great work today!");
        return;
      }
      onUpdateIdentity(updated);

      const base64 = await blobToBase64(audioBlob);
      const res = await fetch("/api/evaluate-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetSentence: activeMission.sentenceEn,
          audioBase64: base64,
          mimeType: audioBlob.type || "audio/webm",
          transcriptFallback: liveTranscript || undefined,
          language
        })
      });

      const data = await res.json();
      if (data.success) {
        const scoreVal = data.pronunciationScore || 4;
        setFeedbackData({
          feedback: data.feedback,
          feedbackEnglish: data.feedbackEnglish,
          feedbackTelugu: data.feedbackTelugu,
          score: scoreVal,
          detectedWords: data.detectedWords || liveTranscript
        });

        // If score >= 3, celebrate and record as learned sentence!
        if (scoreVal >= 3) {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.7 }
          });
          const idAfterLearn = await recordLearnedSentence(
            updated,
            activeMission.id,
            activeMission.sentenceEn,
            scoreVal,
            activeMission.titleEn,
            activeMission.titleTe,
            data.feedbackEnglish || data.feedback,
            data.detectedWords || liveTranscript || activeMission.sentenceEn
          );
          onUpdateIdentity(idAfterLearn);
        } else {
          // Automatically speak out the correct English pronunciation if they didn't say it right!
          speakText(activeMission.sentenceEn, "en", speechSpeed === "slow" ? 0.6 : 0.85);

          // Record attempt even if score < 3 so history tracks improvement curve
          await recordPracticeAttempt({
            id: `${updated.key}_${activeMission.id}_${Date.now()}`,
            identityKey: updated.key,
            missionId: activeMission.id,
            sentence: activeMission.sentenceEn,
            completedAt: new Date().toISOString(),
            score: scoreVal,
            accuracyPercentage: scoreVal * 20,
            practiceType: "speaking",
            missionTitleEn: activeMission.titleEn,
            missionTitleTe: activeMission.titleTe,
            feedback: data.feedbackEnglish || data.feedback,
            spokenWords: data.detectedWords || liveTranscript || activeMission.sentenceEn
          });
        }
      } else {
        setErrorMessage(data.error || "Please try speaking louder into the phone mic.");
      }
    } catch (err) {
      console.error("Evaluation network error:", err);
      setErrorMessage("Network error connecting to Chinnu teacher. Please check internet connection.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleManualSimulatedPractice = async () => {
    onUserAction();
    if (!manualText.trim() || isLimitReached) return;
    setEvaluating(true);
    setErrorMessage(null);

    try {
      const { updated, allowed } = await incrementSpeakingAttempt(identity);
      if (!allowed) {
        setEvaluating(false);
        return;
      }
      onUpdateIdentity(updated);

      const res = await fetch("/api/evaluate-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetSentence: activeMission.sentenceEn,
          transcriptFallback: manualText,
          language
        })
      });

      const data = await res.json();
      if (data.success) {
        const scoreVal = data.pronunciationScore || 4;
        setFeedbackData({
          feedback: data.feedback,
          feedbackEnglish: data.feedbackEnglish,
          feedbackTelugu: data.feedbackTelugu,
          score: scoreVal,
          detectedWords: manualText
        });
        if (scoreVal >= 3) {
          confetti({ particleCount: 40, spread: 50, origin: { y: 0.7 } });
          const idAfterLearn = await recordLearnedSentence(
            updated,
            activeMission.id,
            activeMission.sentenceEn,
            scoreVal,
            activeMission.titleEn,
            activeMission.titleTe,
            data.feedbackEnglish || data.feedback,
            manualText || activeMission.sentenceEn
          );
          onUpdateIdentity(idAfterLearn);
        } else {
          // Automatically correct voice speech!
          speakText(activeMission.sentenceEn, "en", speechSpeed === "slow" ? 0.6 : 0.85);

          await recordPracticeAttempt({
            id: `${updated.key}_${activeMission.id}_${Date.now()}`,
            identityKey: updated.key,
            missionId: activeMission.id,
            sentence: activeMission.sentenceEn,
            completedAt: new Date().toISOString(),
            score: scoreVal,
            accuracyPercentage: scoreVal * 20,
            practiceType: "speaking",
            missionTitleEn: activeMission.titleEn,
            missionTitleTe: activeMission.titleTe,
            feedback: data.feedbackEnglish || data.feedback,
            spokenWords: manualText || activeMission.sentenceEn
          });
        }
      }
    } catch (err) {
      console.error("Simulated evaluation error:", err);
    } finally {
      setEvaluating(false);
    }
  };

  const handleSelectMission = (mission: SpeakingMission) => {
    onUserAction();
    setActiveMission(mission);
    setFeedbackData(null);
    setErrorMessage(null);
    setShowManualInput(false);
    setShowBacklog(false);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 pb-20">
      {/* 24-Hour Daily Cycle & Lesson Rotation Banner */}
      <DailySessionBanner language={language} onSessionChange={handleSessionRotate} />

      {/* Daily Quota Bar */}
      <div className="flex items-center justify-between mb-4 bg-white/80 border border-[#233046]/30 px-4 py-2 rounded-xl text-xs font-bold text-[#233046]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C97B72]" />
          <span>
            {language === "en" ? "Today's Speaking Attempts:" : "ఈరోజు సాధన చేసిన సార్లు:"}{" "}
            <span className="text-sm text-[#C97B72] font-mono font-black">{dailyCount} / 10</span>
          </span>
        </div>
        <button
          onClick={() => {
            onUserAction();
            setShowBacklog(!showBacklog);
          }}
          className="flex items-center gap-1 text-[#6E8B63] hover:underline cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>{showBacklog ? (language === "en" ? "Hide Backlog" : "జాబితా దాచు") : (language === "en" ? "Past Missions (8)" : "అన్ని పాఠాలు")}</span>
        </button>
      </div>

      {/* Backlog List Overlay */}
      {showBacklog && (
        <div className="bg-white border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-4 mb-6 animate-fadeIn">
          <h3 className="font-bold text-base font-kalam text-[#233046] mb-3 border-b border-dashed border-[#233046]/20 pb-2">
            {language === "en" ? "Pick Any Real-Life Village Mission:" : "మీకు ఇష్టమైన పాఠాన్ని ఎంచుకోండి:"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SPEAKING_MISSIONS.map((m) => {
              const isCurr = m.id === activeMission.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleSelectMission(m)}
                  className={`text-left p-3 rounded-xl border-2 transition-all flex items-start justify-between ${
                    isCurr
                      ? "border-[#C97B72] bg-[#C97B72]/10 font-bold"
                      : "border-[#233046]/20 hover:border-[#233046] bg-[#FAF6EE]/50"
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-[#C97B72] uppercase tracking-wider">
                      {language === "en" ? m.titleEn : m.titleTe}
                    </div>
                    <div className="text-sm text-[#233046] line-clamp-1 mt-0.5 font-medium">
                      "{m.sentenceEn}"
                    </div>
                  </div>
                  {isCurr && <CheckCircle2 className="w-4 h-4 text-[#C97B72] shrink-0 mt-1" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Mission Page Entry (Notebook Card with Red Left Accent) */}
      <div className="bg-[#FAF6EE] border-3 border-[#233046] shadow-[8px_8px_0px_0px_#233046] rounded-2xl p-6 sm:p-8 relative overflow-hidden border-l-8 border-l-[#C97B72]">
        {/* Category Badge & Quick Tips Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#233046] text-white text-xs font-bold font-kalam tracking-wider uppercase px-3 py-1 rounded-md">
              {language === "en" ? activeMission.titleEn : activeMission.titleTe}
            </span>
            <button
              onClick={() => {
                onUserAction();
                setShowQuickTips(true);
              }}
              className="flex items-center gap-1.5 bg-[#EBA834] text-[#233046] hover:brightness-105 px-3 py-1 rounded-lg text-xs font-black transition-all shadow-sm cursor-pointer border border-[#233046]"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#233046] fill-[#233046]" />
              <span>{language === "en" ? "💡 Telugu Quick Tips" : "💡 ఉచ్చారణ చిట్కాలు"}</span>
            </button>
            <button
              onClick={() => {
                onUserAction();
                setShowPronunciationHelper(true);
              }}
              className="flex items-center gap-1.5 bg-[#6E8B63] text-white hover:brightness-105 px-3 py-1 rounded-lg text-xs font-black transition-all shadow-sm cursor-pointer border border-[#233046]"
              id="pronunciation-helper-badge-btn"
            >
              <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
              <span>{language === "en" ? "🗣️ Pronunciation Helper" : "🗣️ ఉచ్చారణ సహాయకం"}</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleListenTarget}
              className="flex items-center gap-1.5 bg-[#233046] text-white hover:brightness-110 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[#FFF3D6]" />
              <span>{language === "en" ? "Hear English" : "ఇంగ్లీష్ వినండి"}</span>
            </button>
            <button
              onClick={handleListenTelugu}
              className="flex items-center gap-1.5 bg-[#C97B72] text-white hover:brightness-110 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-white" />
              <span>{language === "en" ? "Hear Telugu" : "తెలుగు వినండి"}</span>
            </button>
          </div>
        </div>

        {/* Kids Mode Toggle bar & Mascot Container */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white/70 border-2 border-[#233046]/10 rounded-xl p-3 mb-5">
          <div className="flex items-center gap-2">
            <span className="text-xl">🦜</span>
            <div>
              <p className="text-xs font-black text-[#233046]">
                {language === "en" ? "Chinnu Kids Buddy Mode" : "చిన్ను కిడ్స్ సహాయ మోడ్"}
              </p>
              <p className="text-[10px] text-gray-400 font-semibold">
                {language === "en" ? "Slow speech rate & adorable mascot guidance!" : "మెల్లగా మాట్లాడే నేర్పు, ముద్దుల పారట్ సహాయం!"}
              </p>
            </div>
          </div>
          <button
            onClick={toggleKidsMode}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all border-2 shadow-[2px_2px_0px_0px_#233046] cursor-pointer ${
              kidsMode 
                ? "bg-[#6E8B63] text-white border-[#233046]" 
                : "bg-white text-[#233046] border-[#233046]"
            }`}
          >
            {kidsMode ? "✨ ACTIVE (🦜)" : "START KIDS MODE"}
          </button>
        </div>

        {/* Chinnu's Kids Mascot Card */}
        {kidsMode && (
          <div className="mb-6 bg-gradient-to-r from-[#FFF3D6] to-[#FFF9E6] border-3 border-[#233046] rounded-2xl p-4 sm:p-5 shadow-[5px_5px_0px_0px_#233046] relative overflow-hidden flex flex-col md:flex-row items-center gap-4 animate-fadeIn">
            {/* Absolute cute backgrounds */}
            <div className="absolute right-2 bottom-2 text-6xl opacity-10 select-none">🦜</div>
            
            {/* Left Column: Mascot Avatar with anim */}
            <div className="relative shrink-0 flex flex-col items-center">
              <div className="w-16 h-16 bg-white border-2 border-[#233046] rounded-full flex items-center justify-center shadow-inner relative animate-bounce" style={{ animationDuration: '3s' }}>
                <span className="text-4xl">🦜</span>
                <span className="absolute -top-1 -right-1 text-xs animate-pulse">✨</span>
              </div>
              <span className="mt-1 text-[9px] font-black bg-[#C97B72] text-white px-2 py-0.5 rounded-full border border-[#233046] tracking-wider uppercase">
                {language === "en" ? "Chinnu Guru" : "చిన్ను గురు"}
              </span>
            </div>

            {/* Right Column: Bubble & Action Controls */}
            <div className="flex-1 text-center md:text-left">
              <div className="bg-white border-2 border-[#233046] rounded-xl p-3 relative shadow-sm inline-block w-full">
                <div className="hidden md:block absolute top-1/2 -left-2.5 w-3 h-3 bg-white border-l-2 border-b-2 border-[#233046] rotate-45 transform -translate-y-1/2"></div>
                
                <p className="text-xs font-black font-kalam text-[#233046] leading-relaxed">
                  {language === "en"
                    ? "Hello little superstar! Chinnu is here to listen to you! Click the green microphone, talk slowly like a lovely song, and light up the stars to win sweet mangoes! 🥭🌟"
                    : "హలో చిన్న సూపర్ స్టార్! చిన్ను మీ మాటలు వినడానికి సిద్ధంగా ఉన్నాడు! ఆకుపచ్చ మైక్రోఫోన్ నొక్కి, పాటలాగా మెల్లగా మాట్లాడి నక్షత్రాలు వెలిగించండి! 🥭🌟"}
                </p>
              </div>

              {/* Kids helpers */}
              <div className="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                <button
                  onClick={() => {
                    onUserAction();
                    speakText(
                      language === "en"
                        ? "Slower pronunciation helper is active. Listen closely:"
                        : "మెల్లగా పలికే సహాయకం ప్రారంభించబడింది. శ్రద్ధగా వినండి:",
                      language
                    ).then(() => {
                      const rate = speechSpeed === "slow" ? 0.6 : 0.85;
                      speakText(activeMission.sentenceEn, "en", rate);
                    });
                  }}
                  className="flex items-center gap-1 bg-[#6E8B63] hover:brightness-105 text-white px-3 py-1 rounded-xl text-[10px] font-black shadow-sm cursor-pointer border border-[#233046]"
                >
                  <span>🦜 Read Sentence Slowly</span>
                </button>
                
                <div className="text-[10px] font-bold text-[#233046]/70 flex items-center gap-1.5 bg-white/60 px-2.5 py-1 rounded-full border border-[#233046]/15">
                  <span>🐢 Speak Speed:</span>
                  <button
                    onClick={toggleSpeechSpeed}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider transition-all border ${
                      speechSpeed === "slow"
                        ? "bg-[#EBA834] text-[#233046] border-[#233046]"
                        : "bg-gray-100 text-[#233046]/50 border-gray-300"
                    }`}
                  >
                    {speechSpeed === "slow" ? "Slow Mode (🐢)" : "Normal Speed (🐇)"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Target Sentence */}
        <div className="my-6 border-y-2 border-dashed border-[#233046]/20 py-6">
          <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#233046] leading-snug font-worksans tracking-tight">
            "{activeMission.sentenceEn}"
          </div>
          <div className="text-base sm:text-lg font-tillana text-[#C97B72] mt-3 font-semibold leading-relaxed">
            {activeMission.sentenceTe}
          </div>
        </div>

        {/* Kid-Friendly Real-Time Word Magic Tracker */}
        <div className="bg-white border-2 border-[#233046] rounded-2xl p-4 sm:p-5 mb-6 shadow-[4px_4px_0px_0px_#233046]">
          <div className="flex items-center justify-between mb-3 border-b border-dashed border-[#233046]/20 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xl animate-bounce">🎮</span>
              <span className="text-xs sm:text-sm font-bold font-kalam text-[#233046]">
                {language === "en" ? "Word Magic Tracker — Speak & Light Up Words!" : "పదాల మ్యాజిక్ — మాట్లాడి పదాలు వెలిగించండి!"}
              </span>
            </div>
            {targetWordsList.length > 0 && (
              <span className="text-xs font-mono font-black bg-[#FAF6EE] border border-[#233046]/20 px-2.5 py-1 rounded-lg text-[#6E8B63]">
                ⭐ {matchedWords.size} / {targetWordsList.length} {language === "en" ? "words" : "పదాలు"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2 my-2">
            {activeMission.sentenceEn.split(/\s+/).map((rawWord, idx) => {
              const cleaned = cleanWord(rawWord);
              const isMatched = matchedWords.has(cleaned);
              return (
                <div
                  key={idx}
                  className={`px-3 py-1.5 rounded-xl font-bold text-sm sm:text-base flex items-center gap-1.5 transition-all duration-300 ${
                    isMatched
                      ? "bg-[#6E8B63] text-white border-2 border-[#233046] shadow-[2px_2px_0px_0px_#233046] scale-105"
                      : "bg-[#FAF6EE] text-[#233046]/80 border-2 border-dashed border-[#233046]/30"
                  }`}
                >
                  <span>{isMatched ? "🌟" : "⚪"}</span>
                  <span>{rawWord}</span>
                  {isMatched && <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />}
                </div>
              );
            })}
          </div>

          {/* Live Mic Volume Level & Speech Support Indicator */}
          {isRecording && (
            <div className="mt-4 pt-3 border-t border-[#233046]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-[#233046]">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C97B72] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-[#C97B72]"></span>
                </span>
                <span>{language === "en" ? "Mic active! Speak clearly..." : "మైక్ పనిచేస్తోంది! స్పష్టంగా మాట్లాడండి..."}</span>
              </div>
              <div className="flex items-center gap-2 bg-[#FAF6EE] px-3 py-1 rounded-full border border-[#233046]/20">
                <span>🔊 {language === "en" ? "Mic Sound Level:" : "శబ్దం స్థాయి:"}</span>
                <div className="w-24 h-2.5 bg-gray-200 rounded-full overflow-hidden border border-[#233046]/20">
                  <div
                    className="h-full bg-[#6E8B63] transition-all duration-100"
                    style={{ width: `${Math.min(100, micVolume)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {/* Real-time transcription display for kids */}
          {liveTranscript && (
            <div className="mt-3 bg-[#FAF6EE] p-2.5 rounded-xl border border-[#233046]/15 text-xs text-[#233046] flex items-center gap-2">
              <span className="font-bold text-[#C97B72]">{language === "en" ? "Chinnu heard:" : "విన్న మాటలు:"}</span>
              <span className="italic font-medium">"{liveTranscript}"</span>
            </div>
          )}
        </div>

        {/* Pronunciation Tip */}
        <div className="bg-white/80 border border-[#233046]/20 rounded-xl p-3 sm:p-4 mb-6 flex items-start gap-3">
          <span className="text-lg">💡</span>
          <div>
            <div className="text-xs font-bold text-[#233046] uppercase">
              {language === "en" ? "Teacher's Pronunciation Tip" : "ఉచ్చారణ చిట్కా (Tip)"}
            </div>
            <div className="text-xs sm:text-sm text-[#233046]/80 mt-0.5">
              {language === "en" ? activeMission.tipEn : activeMission.tipTe}
            </div>
          </div>
        </div>

        {/* Action Area: Mic Button or Evaluation Loading */}
        <div className="flex flex-col items-center justify-center pt-4">
          {evaluating ? (
            <div className="flex flex-col items-center py-6 animate-pulse">
              <RefreshCw className="w-10 h-10 text-[#C97B72] animate-spin mb-3" />
              <div className="font-bold text-base text-[#233046]">
                {language === "en" ? "Chinnu Teacher is listening..." : "చిన్ను ఉపాధ్యాయులు మీ గొంతు వింటున్నారు..."}
              </div>
              <div className="text-xs text-[#233046]/70 mt-1">
                {language === "en" ? "Checking pronunciation and clarity" : "ఉచ్ఛారణ మరియు స్పష్టతను పరిశీలిస్తున్నారు"}
              </div>
            </div>
          ) : isRecording ? (
            <div className="flex flex-col items-center py-4">
              <button
                onClick={stopRecording}
                className="w-24 h-24 rounded-full bg-[#C97B72] text-white border-4 border-[#233046] shadow-[0px_0px_20px_rgba(201,123,114,0.6)] flex flex-col items-center justify-center animate-bounce cursor-pointer"
              >
                <Square className="w-8 h-8 fill-current mb-1" />
                <span className="text-[11px] font-black tracking-widest">STOP ({12 - recordingSeconds}s)</span>
              </button>
              <div className="text-sm font-bold text-[#C97B72] mt-3 animate-pulse">
                🔴 {language === "en" ? "Speak clearly into the phone mic now..." : "ఇప్పుడు స్పష్టంగా మాట్లాడండి..."}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 w-full">
              <button
                onClick={startRecording}
                disabled={isLimitReached}
                className={`w-full sm:w-auto min-w-[260px] py-4 px-8 rounded-2xl border-3 border-[#233046] font-bold text-lg flex items-center justify-center gap-3 transition-all shadow-[6px_6px_0px_0px_#233046] ${
                  isLimitReached
                    ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                    : "bg-[#6E8B63] text-white hover:bg-[#5a7351] active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0px_0px_#233046]"
                }`}
              >
                <Mic className="w-6 h-6 animate-pulse" />
                <span>
                  {isLimitReached
                    ? (language === "en" ? "Daily Limit Reached" : "ఈరోజు పరిమితి పూర్తయింది")
                    : (language === "en" ? "Tap & Speak Sentence" : "నొక్కి వాక్యం మాట్లాడండి")}
                </span>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
                <button
                  onClick={() => setShowManualInput(!showManualInput)}
                  className="text-xs font-semibold text-[#233046]/70 hover:text-[#233046] flex items-center gap-1 cursor-pointer"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>{language === "en" ? "Can't use microphone? Type or simulate practice" : "మైక్ పనిచేయట్లేదా? ఇక్కడ టైప్ చేయండి"}</span>
                </button>

                <button
                  onClick={() => {
                    onUserAction();
                    setShowQuickTips(true);
                  }}
                  className="text-xs font-bold text-[#C97B72] hover:underline flex items-center gap-1.5 cursor-pointer bg-[#C97B72]/10 px-2.5 py-1 rounded-md border border-[#C97B72]/30"
                >
                  <Lightbulb className="w-3.5 h-3.5 fill-[#C97B72]" />
                  <span>{language === "en" ? "Need Pronunciation Tips for Telugu Speakers?" : "తెలుగు ఉచ్చారణ చిట్కాలు కావాలా?"}</span>
                </button>

                <button
                  onClick={() => {
                    onUserAction();
                    setShowPronunciationHelper(true);
                  }}
                  className="text-xs font-bold text-[#6E8B63] hover:underline flex items-center gap-1.5 cursor-pointer bg-[#6E8B63]/10 px-2.5 py-1 rounded-md border border-[#6E8B63]/30"
                  id="pronunciation-helper-mic-btn"
                >
                  <Sparkles className="w-3.5 h-3.5 fill-[#6E8B63] text-white" />
                  <span>{language === "en" ? "Mouth & Tongue Visual Guides?" : "నోరు, నాలుక కదలికల గైడ్స్ కావాలా?"}</span>
                </button>
              </div>
            </div>
          )}

          {/* Manual Input Fallback */}
          {showManualInput && !evaluating && !isRecording && (
            <div className="w-full mt-4 bg-white p-4 rounded-xl border-2 border-[#233046] animate-fadeIn">
              <div className="text-xs font-bold text-[#233046] mb-2">
                {language === "en" ? "Type the sentence or test simulated speech:" : "వాక్యాన్ని టైప్ చేసి సాధన చేయండి:"}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  className="flex-1 bg-[#FAF6EE] border border-[#233046]/30 px-3 py-2 rounded-lg text-sm font-medium focus:outline-none focus:border-[#233046]"
                  placeholder="Type sentence here..."
                />
                <button
                  onClick={handleManualSimulatedPractice}
                  disabled={isLimitReached || !manualText.trim()}
                  className="bg-[#233046] text-white px-4 py-2 rounded-lg font-bold text-xs hover:bg-[#233046]/90 disabled:opacity-50"
                >
                  {language === "en" ? "Check" : "తనిఖీ చేయి"}
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="w-full mt-4 bg-[#C97B72]/15 border-2 border-[#C97B72] text-[#233046] p-3 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#C97B72] shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      </div>

      {/* Gentle Teacher Feedback Card with Celebratory Framer Motion Animations */}
      <AnimatePresence>
        {feedbackData && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 280, damping: 20 }}
            className="mt-6 bg-white border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-6 relative overflow-hidden"
          >
            {/* Kid-Friendly Celebratory Banner when score >= 3 */}
            {feedbackData.score >= 3 && (
              <motion.div
                initial={{ scale: 0.7, opacity: 0, y: -15 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 350, damping: 14, delay: 0.15 }}
                className="mb-5 bg-gradient-to-r from-[#FAF6EE] via-[#FFF3D6] to-[#FAF6EE] border-2 border-[#6E8B63] rounded-2xl p-4.5 text-center relative overflow-hidden shadow-[4px_4px_0px_0px_#6E8B63]"
              >
                <div className="flex items-center justify-center gap-2 sm:gap-3 mb-1.5">
                  <motion.span
                    animate={{ rotate: [0, -20, 20, -20, 0], scale: [1, 1.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                    className="text-2xl sm:text-3xl inline-block"
                  >
                    🎉
                  </motion.span>
                  <span className="text-sm sm:text-lg font-black font-kalam text-[#6E8B63] tracking-wide">
                    {language === "en" ? "SUPERSTAR ENGLISH SPEAKER!" : "అద్భుతమైన ఇంగ్లీష్ ఉచ్ఛారణ!"}
                  </span>
                  <motion.span
                    animate={{ rotate: [0, 20, -20, 20, 0], scale: [1, 1.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                    className="text-2xl sm:text-3xl inline-block"
                  >
                    🌟
                  </motion.span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#233046] px-2">
                  {language === "en"
                    ? "Fantastic job! You spoke clearly and completed this village mission with flying colors!"
                    : "చాలా బాగా చెప్పారు! మీ గొంతు స్పష్టంగా మరియు ధైర్యంగా వినిపించింది. ఈ పాఠం పూర్తి చేశారు!"}
                </p>
              </motion.div>
            )}

            {feedbackData.score < 3 && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="mb-5 bg-[#FAF6EE] border-2 border-[#C97B72] rounded-2xl p-4 shadow-[4px_4px_0px_0px_#C97B72]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl animate-bounce">🔊</span>
                    <span className="text-xs sm:text-sm font-black font-kalam text-[#C97B72] uppercase tracking-wide">
                      {language === "en" ? "Automatic Voice Correction Active" : "స్వయంచాలక ఉచ్చారణ సవరణ ప్రారంభమైంది"}
                    </span>
                  </div>
                  <button
                    onClick={() => speakText(activeMission.sentenceEn, "en", speechSpeed === "slow" ? 0.6 : 0.85)}
                    className="flex items-center gap-1.5 bg-[#C97B72] hover:bg-[#b56b62] text-white px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{language === "en" ? "Listen to Teacher Again" : "మళ్ళీ వినండి"}</span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#233046] mb-2">
                  {language === "en"
                    ? "Don't worry! Chinnu Teacher automatically spoke the correct sentence for you. Listen closely and repeat:"
                    : "పర్వాలేదు! మీ కోసం ఉపాధ్యాయులు సరియైన ఉచ్చారణ వినిపించారు. శ్రద్ధగా విని మళ్ళీ పలకండి:"}
                </p>
                <div className="bg-white p-3 rounded-xl border border-[#233046]/20 font-bold text-sm sm:text-base text-[#233046] flex items-center justify-between">
                  <span>"{activeMission.sentenceEn}"</span>
                </div>
              </motion.div>
            )}

            <div className="flex items-center justify-between border-b border-dashed border-[#233046]/20 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🌟</span>
                <h3 className="text-lg font-bold font-kalam text-[#233046]">
                  {language === "en" ? "Chinnu Teacher Feedback" : "ఉపాధ్యాయుల సలహా"}
                </h3>
              </div>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star, idx) => (
                  <motion.div
                    key={star}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: idx * 0.1, type: "spring" }}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= feedbackData.score ? "fill-[#C97B72] text-[#C97B72]" : "text-gray-300"
                      }`}
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-base sm:text-lg font-semibold text-[#233046] leading-relaxed">
                "{feedbackData.feedback}"
              </div>
              {feedbackData.feedbackEnglish && feedbackData.feedbackTelugu && language === "te" && (
                <div className="text-xs text-[#233046]/70 bg-[#FAF6EE] p-3 rounded-xl border border-[#233046]/10">
                  <span className="font-bold uppercase text-[10px] block mb-1">English Note:</span>
                  {feedbackData.feedbackEnglish}
                </div>
              )}
              {feedbackData.detectedWords && (
                <div className="text-xs text-[#6E8B63] font-medium pt-2 border-t border-[#233046]/10 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {language === "en" ? "We heard:" : "మేము విన్నది:"} <span className="italic font-bold">"{feedbackData.detectedWords}"</span>
                  </span>
                </div>
              )}
            </div>

            {/* Next Mission Button */}
            <div className="mt-6 flex justify-end">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  const nextIdx = (SPEAKING_MISSIONS.findIndex(m => m.id === activeMission.id) + 1) % SPEAKING_MISSIONS.length;
                  handleSelectMission(SPEAKING_MISSIONS[nextIdx]);
                }}
                className="bg-[#233046] text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-[3px_3px_0px_0px_#C97B72] cursor-pointer"
              >
                <span>{language === "en" ? "Try Next Village Mission" : "తరువాతి పాఠం సాధన చేయండి"}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Tips Audio-Guided Modal Pop-up for Telugu Speakers */}
      <AnimatePresence>
        {showQuickTips && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setShowQuickTips(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FAF6EE] border-4 border-[#233046] shadow-[10px_10px_0px_0px_#233046] rounded-3xl p-5 sm:p-7 max-w-3xl w-full max-h-[90vh] overflow-y-auto relative my-auto flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b-2 border-dashed border-[#233046]/20 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EBA834] border-2 border-[#233046] flex items-center justify-center shadow-[2px_2px_0px_0px_#233046] shrink-0">
                    <Lightbulb className="w-6 h-6 text-[#233046] fill-[#233046]" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-black font-worksans text-[#233046] leading-tight">
                      {language === "en" ? "Telugu Speaker Quick Tips 💡" : "తెలుగు ఉచ్చారణ రహస్యాలు 💡"}
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold font-tillana text-[#C97B72]">
                      {language === "en"
                        ? "Audio-guided advice to master tricky English sounds for Telugu speakers"
                        : "తెలుగు వారికి ఇంగ్లీష్ ఉచ్చారణలో వచ్చే సందేహాలకు ఆడియో చిట్కాలు"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowQuickTips(false)}
                  className="p-2 rounded-xl bg-white border-2 border-[#233046] hover:bg-gray-100 transition-all shadow-[2px_2px_0px_0px_#233046] cursor-pointer shrink-0"
                  title="Close Tips"
                >
                  <X className="w-5 h-5 text-[#233046]" />
                </button>
              </div>

              {/* Tabs Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 scrollbar-thin">
                {TELUGU_PRONUNCIATION_TIPS.map((tip, idx) => {
                  const isSelected = activeTipIdx === idx;
                  return (
                    <button
                      key={tip.id}
                      onClick={() => setActiveTipIdx(idx)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-all border-2 cursor-pointer ${
                        isSelected
                          ? "bg-[#233046] text-white border-[#233046] shadow-[3px_3px_0px_0px_#C97B72]"
                          : "bg-white text-[#233046] border-[#233046]/30 hover:border-[#233046]"
                      }`}
                    >
                      {language === "en" ? tip.tabNameEn : tip.tabNameTe}
                    </button>
                  );
                })}
              </div>

              {/* Active Tip Content Card */}
              {(() => {
                const currentTip = TELUGU_PRONUNCIATION_TIPS[activeTipIdx];
                return (
                  <div className="bg-white border-3 border-[#233046] rounded-2xl p-5 sm:p-6 shadow-[5px_5px_0px_0px_#233046] flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <h3 className="text-base sm:text-lg font-black text-[#233046] font-worksans">
                        {language === "en" ? currentTip.titleEn : currentTip.titleTe}
                      </h3>
                      <button
                        onClick={() => speakText(currentTip.audioSpeechText, "en")}
                        className="bg-[#EBA834] text-[#233046] hover:brightness-105 px-3 py-1.5 rounded-xl font-black text-xs border-2 border-[#233046] shadow-[2px_2px_0px_0px_#233046] flex items-center gap-1.5 cursor-pointer transition-transform active:translate-x-0.5 active:translate-y-0.5"
                      >
                        <Volume2 className="w-4 h-4 text-[#233046]" />
                        <span>{language === "en" ? "🎧 Listen to Audio Advice" : "🎧 ఆడియో సలహా వినండి"}</span>
                      </button>
                    </div>

                    {/* Common Challenge Box */}
                    <div className="bg-[#FAF6EE] border-2 border-[#233046]/20 rounded-xl p-3.5 mb-4">
                      <div className="text-xs font-bold text-[#C97B72] uppercase tracking-wider mb-1 flex items-center gap-1">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>{language === "en" ? "Why is this tricky for Telugu speakers?" : "తెలుగు వారికి ఎందుకు కష్టం?"}</span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-[#233046] leading-relaxed">
                        {language === "en" ? currentTip.challengeEn : currentTip.challengeTe}
                      </p>
                    </div>

                    {/* Secret Technique Box */}
                    <div className="bg-[#6E8B63]/10 border-2 border-[#6E8B63] rounded-xl p-3.5 mb-5">
                      <div className="text-xs font-bold text-[#6E8B63] uppercase tracking-wider mb-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{language === "en" ? "Secret Technique (Mouth & Tongue Position):" : "సరైన ఉచ్చారణ విధానం:"}</span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-[#233046] leading-relaxed">
                        {language === "en" ? currentTip.adviceEn : currentTip.adviceTe}
                      </p>
                    </div>

                    {/* Practice Examples */}
                    <div>
                      <div className="text-xs font-black uppercase text-[#233046] tracking-wider mb-2.5 flex items-center gap-1">
                        <Headphones className="w-3.5 h-3.5 text-[#C97B72]" />
                        <span>{language === "en" ? "Tap & Listen to Example Pairs:" : "నొక్కి ఉదాహరణలు వినండి:"}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {currentTip.examples.map((ex, i) => (
                          <div
                            key={i}
                            onClick={() => speakText(ex.pair, "en")}
                            className="bg-[#FAF6EE] hover:bg-[#FFF3D6] border-2 border-[#233046] rounded-xl p-3 flex flex-col justify-between transition-all cursor-pointer shadow-[2px_2px_0px_0px_#233046] active:translate-x-0.5 active:translate-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="font-black text-sm text-[#233046]">{ex.pair}</span>
                              <Volume2 className="w-4 h-4 text-[#C97B72] shrink-0" />
                            </div>
                            <span className="text-[11px] font-semibold text-[#233046]/75">
                              {language === "en" ? ex.noteEn : ex.noteTe}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Navigation Footer Inside Modal */}
              <div className="flex items-center justify-between gap-3 mt-5 pt-3 border-t-2 border-dashed border-[#233046]/20">
                <button
                  onClick={() => setActiveTipIdx(prev => (prev > 0 ? prev - 1 : TELUGU_PRONUNCIATION_TIPS.length - 1))}
                  className="bg-white border-2 border-[#233046] px-4 py-2 rounded-xl text-xs font-bold text-[#233046] hover:bg-gray-100 cursor-pointer shadow-[2px_2px_0px_0px_#233046]"
                >
                  ← {language === "en" ? "Previous Tip" : "మునుపటి చిట్కా"}
                </button>

                <div className="text-xs font-bold text-[#233046]">
                  {activeTipIdx + 1} / {TELUGU_PRONUNCIATION_TIPS.length}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTipIdx(prev => (prev < TELUGU_PRONUNCIATION_TIPS.length - 1 ? prev + 1 : 0))}
                    className="bg-white border-2 border-[#233046] px-4 py-2 rounded-xl text-xs font-bold text-[#233046] hover:bg-gray-100 cursor-pointer shadow-[2px_2px_0px_0px_#233046]"
                  >
                    {language === "en" ? "Next Tip" : "తరువాతి చిట్కా"} →
                  </button>
                  <button
                    onClick={() => setShowQuickTips(false)}
                    className="bg-[#233046] text-white px-5 py-2 rounded-xl text-xs font-bold hover:brightness-110 cursor-pointer shadow-[3px_3px_0px_0px_#C97B72]"
                  >
                    {language === "en" ? "Got It! Close" : "పూర్తయింది, మూసివేయి"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PronunciationHelperModal
        isOpen={showPronunciationHelper}
        onClose={() => setShowPronunciationHelper(false)}
        language={language}
      />
    </div>
  );
};
