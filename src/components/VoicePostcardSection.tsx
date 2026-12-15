import React, { useState, useEffect, useRef } from "react";
import { LearnerIdentity, VoicePostcard } from "../types";
import { POSTCARD_PROMPTS } from "../data/missions";
import { sendVoicePostcard, getWaitingPostcardsForUser, replyToPostcard, getTodayDateStr } from "../lib/firebase";
import { LearnerIconSvg } from "./LearnerIconSvg";
import { LEARNER_ICONS } from "../data/icons";
import confetti from "canvas-confetti";
import { 
  Mic, 
  Square, 
  Send, 
  Play, 
  MessageSquareHeart, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Volume2,
  Inbox,
  RefreshCw
} from "lucide-react";

interface Props {
  identity: LearnerIdentity;
  onUpdateIdentity: (id: LearnerIdentity) => void;
  language: "en" | "te";
  onUserAction: () => void;
}

export const VoicePostcardSection: React.FC<Props> = ({
  identity,
  onUpdateIdentity,
  language,
  onUserAction
}) => {
  const [waitingPostcards, setWaitingPostcards] = useState<VoicePostcard[]>([]);
  const [loadingList, setLoadingList] = useState<boolean>(true);
  const [selectedPrompt, setSelectedPrompt] = useState(POSTCARD_PROMPTS[0]);

  // Recording State for New Postcard
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordTime, setRecordTime] = useState<number>(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [sending, setSending] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Recording Reply State
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [isRecordingReply, setIsRecordingReply] = useState<boolean>(false);
  const [replyRecordTime, setReplyRecordTime] = useState<number>(0);
  const [replyAudioUrl, setReplyAudioUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const todayStr = getTodayDateStr();
  const sentTodayCount = identity.dailyPostcardsSentDate === todayStr ? (identity.dailyPostcardsSentCount || 0) : 0;
  const limitReached = sentTodayCount >= 3;

  useEffect(() => {
    fetchWaitingPostcards();
  }, [identity.key]);

  const fetchWaitingPostcards = async () => {
    setLoadingList(true);
    try {
      const list = await getWaitingPostcardsForUser(identity);
      setWaitingPostcards(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingList(false);
    }
  };

  const startRecordingPostcard = async (isReply: boolean = false) => {
    onUserAction();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!isReply && limitReached) {
      setErrorMsg(language === "en" ? "Daily postcard limit (3) reached. Please come back tomorrow!" : "ఈరోజు పోస్ట్‌కార్డ్ పరిమితి (3) పూర్తయింది. రేపు మళ్ళీ పంపవచ్చు!");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const rec = new MediaRecorder(stream);
      mediaRecorderRef.current = rec;

      rec.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const recordedMimeType = rec.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: recordedMimeType });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (isReply) {
            setReplyAudioUrl(reader.result as string);
          } else {
            setRecordedAudioUrl(reader.result as string);
          }
        };
        reader.readAsDataURL(blob);
      };

      rec.start();
      if (isReply) {
        setIsRecordingReply(true);
        setReplyRecordTime(0);
      } else {
        setIsRecording(true);
        setRecordTime(0);
      }

      timerIntervalRef.current = setInterval(() => {
        if (isReply) {
          setReplyRecordTime(prev => {
            if (prev >= 19) {
              stopRecording(true);
              return 20;
            }
            return prev + 1;
          });
        } else {
          setRecordTime(prev => {
            if (prev >= 19) {
              stopRecording(false);
              return 20;
            }
            return prev + 1;
          });
        }
      }, 1000);
    } catch (err) {
      setErrorMsg("Microphone permission required to record voice postcard.");
    }
  };

  const stopRecording = (isReply: boolean = false) => {
    onUserAction();
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (isReply) {
      setIsRecordingReply(false);
    } else {
      setIsRecording(false);
    }
  };

  const handleSendNewPostcard = async () => {
    onUserAction();
    if (!recordedAudioUrl) return;
    setSending(true);
    setErrorMsg(null);

    const res = await sendVoicePostcard(identity, selectedPrompt.en, selectedPrompt.te, recordedAudioUrl);
    setSending(false);

    if (res.success) {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      setSuccessMsg(language === "en" ? "Postcard sent to a village friend!" : "మీ వాయిస్ పోస్ట్‌కార్డ్ గ్రామంలోని స్నేహితుడికి పంపబడింది!");
      setRecordedAudioUrl(null);
      // Update identity stats locally
      onUpdateIdentity({
        ...identity,
        dailyPostcardsSentDate: todayStr,
        dailyPostcardsSentCount: sentTodayCount + 1
      });
    } else {
      setErrorMsg(res.error || "Could not send postcard.");
    }
  };

  const handleSendReply = async (postcardId: string) => {
    onUserAction();
    if (!replyAudioUrl) return;
    setSending(true);
    const success = await replyToPostcard(postcardId, replyAudioUrl, identity.iconId);
    setSending(false);

    if (success) {
      confetti({ particleCount: 40, spread: 50 });
      setReplyingToId(null);
      setReplyAudioUrl(null);
      fetchWaitingPostcards();
    } else {
      setErrorMsg("Failed to deliver reply audio.");
    }
  };

  const playAudio = (url: string) => {
    onUserAction();
    if (audioPlayerRef.current) {
      audioPlayerRef.current.src = url;
      audioPlayerRef.current.play();
    } else {
      const audio = new Audio(url);
      audio.play();
    }
  };

  const getIconName = (id: string) => {
    const found = LEARNER_ICONS.find(i => i.id === id);
    return language === "en" ? (found?.nameEn || "Learner") : (found?.nameTe || "విద్యార్థి");
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 pb-20">
      {/* Top Banner explaining Postcards */}
      <div className="bg-[#FAF6EE] border-3 border-[#233046] shadow-[6px_6px_0px_0px_#233046] rounded-2xl p-5 mb-8 border-l-8 border-l-[#6E8B63]">
        <div className="flex items-center gap-3 mb-2">
          <MessageSquareHeart className="w-6 h-6 text-[#C97B72]" />
          <h2 className="text-xl font-bold font-kalam text-[#233046]">
            {language === "en" ? "Village Voice Postcards" : "గ్రామ వాయిస్ పోస్ట్‌కార్డ్‌లు"}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#233046]/80 leading-relaxed">
          {language === "en"
            ? "Record a 20-second English voice clip answering a topic. We randomly deliver it to a village classmate. They listen and answer back! No names shown—just your chosen symbol."
            : "ఒక చిన్న ప్రశ్నకు 20 సెకన్ల ఆంగ్ల వాయిస్ రికార్డ్ చేయండి. అది మన గ్రామంలోని మరొక విద్యార్థికి వెళ్తుంది, వారు మీకు సమాధానం పంపుతారు!"}
        </p>
      </div>

      {/* Section 1: Postcards Waiting for You */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-4 border-b-2 border-dashed border-[#233046]/20 pb-2">
          <h3 className="font-bold text-lg font-kalam text-[#233046] flex items-center gap-2">
            <Inbox className="w-5 h-5 text-[#6E8B63]" />
            <span>{language === "en" ? "Postcards Waiting For You" : "మీ కోసం వచ్చిన వాయిస్ సందేశాలు"}</span>
          </h3>
          <button
            onClick={fetchWaitingPostcards}
            className="text-xs font-bold text-[#6E8B63] hover:underline flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`} />
            <span>{language === "en" ? "Refresh" : "తాజాకరించు"}</span>
          </button>
        </div>

        {loadingList ? (
          <div className="bg-white/60 p-6 rounded-xl border border-[#233046]/20 text-center text-sm font-bold text-[#233046]/60">
            {language === "en" ? "Checking village postbox..." : "సందేశాలను తనిఖీ చేస్తున్నాము..."}
          </div>
        ) : waitingPostcards.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border-2 border-[#233046]/20 text-center">
            <div className="text-3xl mb-2">📬</div>
            <div className="font-bold text-sm text-[#233046]">
              {language === "en" ? "No new postcards in your postbox right now." : "ప్రస్తుతం మీ పోస్ట్‌బాక్స్‌లో కొత్త సందేశాలు ఏమీ లేవు."}
            </div>
            <p className="text-xs text-[#233046]/60 mt-1">
              {language === "en" ? "Send one below to get a reply from a village friend!" : "క్రింద ఒక సందేశం పంపి స్నేహితుడి సమాధానం పొందండి!"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {waitingPostcards.map((pc) => {
              const senderName = getIconName(pc.senderIconId);
              const isReplying = replyingToId === pc.id;

              return (
                <div
                  key={pc.id}
                  className="bg-white border-3 border-[#233046] shadow-[5px_5px_0px_0px_#233046] rounded-2xl p-5 relative overflow-hidden"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-[#FAF6EE] rounded-lg border border-[#233046]">
                        <LearnerIconSvg iconId={pc.senderIconId} className="w-5 h-5 text-[#C97B72]" />
                      </div>
                      <span className="font-bold text-xs uppercase tracking-wider text-[#233046]">
                        {language === "en" ? `From: ${senderName}` : `పంపినవారు: ${senderName}`}
                      </span>
                    </div>
                    <span className="text-[10px] bg-[#6E8B63]/15 text-[#6E8B63] font-bold px-2 py-0.5 rounded">
                      {pc.status === "replied" ? (language === "en" ? "Replied" : "సమాధానం పంపారు") : (language === "en" ? "New Message" : "కొత్త సందేశం")}
                    </span>
                  </div>

                  {/* Prompt Topic */}
                  <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#233046]/10 mb-4">
                    <div className="text-[10px] font-bold text-[#233046]/60 uppercase">
                      {language === "en" ? "Topic Asked:" : "అడిగిన ప్రశ్న:"}
                    </div>
                    <div className="text-sm font-bold text-[#233046] mt-0.5">
                      {language === "en" ? pc.promptTopicEn : pc.promptTopicTe}
                    </div>
                  </div>

                  {/* Play Audio Controls */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => playAudio(pc.audioDataUrl)}
                      className="bg-[#C97B72] text-white px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 shadow-[2px_2px_0px_0px_#233046] hover:brightness-110 active:translate-x-0.5"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{language === "en" ? "Listen to Friend (20s max)" : "వాయిస్ వినండి"}</span>
                    </button>

                    {pc.status !== "replied" && !isReplying && (
                      <button
                        onClick={() => {
                          setReplyingToId(pc.id);
                          setReplyAudioUrl(null);
                        }}
                        className="bg-[#233046] text-white px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 shadow-[2px_2px_0px_0px_#C97B72] hover:brightness-110"
                      >
                        <Mic className="w-4 h-4" />
                        <span>{language === "en" ? "Record Reply" : "సమాధానం రికార్డ్ చేయి"}</span>
                      </button>
                    )}
                  </div>

                  {/* Reply Recording Area */}
                  {isReplying && (
                    <div className="mt-4 pt-4 border-t-2 border-dashed border-[#233046]/20 bg-[#FAF6EE]/50 p-4 rounded-xl animate-fadeIn">
                      <div className="text-xs font-bold text-[#233046] mb-3">
                        {language === "en" ? "Record your 20-second English reply:" : "20 సెకన్ల సమాధానం రికార్డ్ చేయండి:"}
                      </div>

                      {isRecordingReply ? (
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => stopRecording(true)}
                            className="bg-[#C97B72] text-white px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 animate-pulse"
                          >
                            <Square className="w-4 h-4 fill-current" />
                            <span>Stop ({20 - replyRecordTime}s)</span>
                          </button>
                          <span className="text-xs font-bold text-[#C97B72]">🔴 Recording... Speak clearly!</span>
                        </div>
                      ) : replyAudioUrl ? (
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => playAudio(replyAudioUrl)}
                            className="bg-white border border-[#233046] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Preview My Reply</span>
                          </button>
                          <button
                            onClick={() => handleSendReply(pc.id)}
                            disabled={sending}
                            className="bg-[#6E8B63] text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow-[2px_2px_0px_0px_#233046] hover:brightness-110"
                          >
                            {sending ? "Sending..." : (language === "en" ? "Send Reply Now" : "సమాధానం పంపు")}
                          </button>
                          <button
                            onClick={() => setReplyAudioUrl(null)}
                            className="text-xs text-gray-500 hover:underline"
                          >
                            Re-record
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startRecordingPostcard(true)}
                          className="bg-[#6E8B63] text-white px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 shadow-[2px_2px_0px_0px_#233046]"
                        >
                          <Mic className="w-4 h-4" />
                          <span>Start Recording Reply</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Record & Send New Postcard */}
      <div className="bg-[#FAF6EE] border-3 border-[#233046] shadow-[8px_8px_0px_0px_#233046] rounded-2xl p-6 relative">
        <div className="flex items-center justify-between border-b-2 border-dashed border-[#233046]/20 pb-3 mb-4">
          <h3 className="font-bold text-lg font-kalam text-[#233046]">
            {language === "en" ? "Send a Voice Postcard to a Classmate" : "స్నేహితుడికి కొత్త సందేశం పంపండి"}
          </h3>
          <span className="text-xs font-mono font-bold bg-white border border-[#233046] px-2 py-1 rounded">
            {language === "en" ? `Daily Limit: ${sentTodayCount}/3` : `ఈరోజు: ${sentTodayCount}/3`}
          </span>
        </div>

        {/* Pick Prompt */}
        <div className="mb-5">
          <label className="block text-xs font-bold text-[#233046] mb-2 uppercase">
            {language === "en" ? "Select what you want to talk about:" : "మీరు దేని గురించి మాట్లాడతారో ఎంచుకోండి:"}
          </label>
          <div className="space-y-2">
            {POSTCARD_PROMPTS.map((pr) => {
              const isSel = pr.id === selectedPrompt.id;
              return (
                <button
                  key={pr.id}
                  onClick={() => {
                    setSelectedPrompt(pr);
                    setRecordedAudioUrl(null);
                  }}
                  className={`w-full text-left p-3 rounded-xl border-2 transition-all flex items-center justify-between ${
                    isSel
                      ? "border-[#C97B72] bg-[#C97B72]/15 font-bold shadow-[3px_3px_0px_0px_#C97B72]"
                      : "border-[#233046]/20 bg-white/70 hover:border-[#233046]"
                  }`}
                >
                  <span className="text-xs sm:text-sm text-[#233046]">
                    {language === "en" ? pr.en : pr.te}
                  </span>
                  {isSel && <CheckCircle2 className="w-4 h-4 text-[#C97B72] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Recording Box */}
        <div className="bg-white p-5 rounded-2xl border-2 border-[#233046] text-center">
          {limitReached ? (
            <div className="text-sm font-bold text-[#C97B72] py-4">
              {language === "en" ? "You have sent 3 postcards today! Come back tomorrow to send more." : "ఈరోజు 3 సందేశాలు పంపారు! రేపు మళ్ళీ పంపండి."}
            </div>
          ) : isRecording ? (
            <div className="py-4">
              <button
                onClick={() => stopRecording(false)}
                className="mx-auto w-20 h-20 rounded-full bg-[#C97B72] text-white border-3 border-[#233046] shadow-[0_0_15px_#C97B72] flex flex-col items-center justify-center animate-bounce"
              >
                <Square className="w-6 h-6 fill-current mb-0.5" />
                <span className="text-[10px] font-black">STOP</span>
              </button>
              <div className="text-sm font-bold text-[#C97B72] mt-3 animate-pulse">
                🔴 {language === "en" ? `Recording... (${20 - recordTime}s remaining)` : `రికార్డ్ అవుతోంది... (${20 - recordTime} సెకన్లు)`}
              </div>
            </div>
          ) : recordedAudioUrl ? (
            <div className="py-2 space-y-4">
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => playAudio(recordedAudioUrl)}
                  className="bg-white border-2 border-[#233046] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm"
                >
                  <Volume2 className="w-4 h-4 text-[#6E8B63]" />
                  <span>{language === "en" ? "Listen to My Voice Clip" : "నా వాయిస్ వినండి"}</span>
                </button>
                <button
                  onClick={() => setRecordedAudioUrl(null)}
                  className="text-xs font-semibold text-gray-500 hover:underline"
                >
                  {language === "en" ? "Re-record" : "మళ్ళీ రికార్డ్ చేయి"}
                </button>
              </div>

              <button
                onClick={handleSendNewPostcard}
                disabled={sending}
                className="w-full sm:w-auto bg-[#6E8B63] text-white px-8 py-3 rounded-xl font-bold text-sm shadow-[4px_4px_0px_0px_#233046] hover:brightness-110 active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-50"
              >
                {sending ? "Sending across village..." : (language === "en" ? "🚀 Send Postcard to Classmate" : "🚀 వాయిస్ సందేశం పంపు")}
              </button>
            </div>
          ) : (
            <div className="py-2">
              <button
                onClick={() => startRecordingPostcard(false)}
                className="bg-[#233046] text-white px-6 py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 mx-auto shadow-[4px_4px_0px_0px_#C97B72] hover:brightness-110 active:translate-x-0.5"
              >
                <Mic className="w-5 h-5 text-[#C97B72]" />
                <span>{language === "en" ? "Tap & Record Voice Postcard (20s Max)" : "నొక్కి 20 సెకన్ల వాయిస్ రికార్డ్ చేయండి"}</span>
              </button>
              <div className="text-[11px] text-[#233046]/60 mt-2 flex items-center justify-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{language === "en" ? "Strict 20-second limit keeps audio lightweight for 2G/3G data." : "2G/3G నెట్‌వర్క్‌ల కోసం 20 సెకన్ల చిన్న ఆడియో."}</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-3 bg-[#C97B72]/15 text-[#233046] p-3 rounded-xl text-xs font-bold">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="mt-3 bg-[#6E8B63]/20 text-[#6E8B63] p-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
