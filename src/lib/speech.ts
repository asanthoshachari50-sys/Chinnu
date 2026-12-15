// Centralized speech synthesis helper supporting high-clarity cloud audio and offline Web Speech API
let currentAudio: HTMLAudioElement | null = null;

/**
 * Preload browser voices on app startup
 */
export function preloadVoices() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }
}

/**
 * Stop any current speech or audio playback immediately
 */
export function stopAllSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
  }
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch (e) {}
    currentAudio = null;
  }
}

/**
 * Speak text out loud in English or Telugu reliably across all mobile & desktop browsers
 */
export async function speakText(text: string, lang: "en" | "te", rate: number = 0.85): Promise<void> {
  if (!text) return;
  stopAllSpeech();

  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;

  // For Telugu ("te"), since most devices lack a native te-IN voice pack,
  // use our server proxy (/api/tts) first which delivers authentic, crystal-clear Telugu pronunciation.
  if (lang === "te") {
    if (isOnline) {
      try {
        const audioUrl = `/api/tts?text=${encodeURIComponent(text)}&lang=te`;
        const audio = new Audio(audioUrl);
        // Apply custom speech playback rate for slower kids listening
        audio.playbackRate = rate;
        currentAudio = audio;
        
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => {
            reject(new Error("Cloud TTS slow response timeout"));
          }, 1400);

          audio.onended = () => {
            clearTimeout(timer);
            resolve();
          };
          audio.onerror = (err) => {
            clearTimeout(timer);
            reject(err);
          };
          audio.play().then(() => {
            clearTimeout(timer);
          }).catch((err) => {
            clearTimeout(timer);
            reject(err);
          });
        });
        return;
      } catch (err) {
        console.warn("Cloud Telugu TTS failed or slow, trying local Web Speech fallback:", err);
      }
    }

    // Offline / Fallback to browser Web Speech API
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const voices = window.speechSynthesis.getVoices();
      const teVoice = voices.find(
        v => v.lang.toLowerCase().includes("te") || v.name.toLowerCase().includes("telugu") || v.lang.toLowerCase().includes("hi")
      );
      const utterance = new SpeechSynthesisUtterance(text);
      if (teVoice) {
        utterance.voice = teVoice;
        utterance.lang = teVoice.lang;
      } else {
        utterance.lang = "te-IN";
      }
      utterance.rate = rate;
      window.speechSynthesis.speak(utterance);
    }
    return;
  }

  // For English ("en"), native browser synthesis is almost always instant and clear.
  // We check native voices first, and fallback to cloud TTS if needed.
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find(
        v => v.lang.toLowerCase().includes("en-in") || v.lang.toLowerCase().includes("en-us") || v.lang.toLowerCase().startsWith("en")
      );
      const utterance = new SpeechSynthesisUtterance(text);
      if (enVoice) {
        utterance.voice = enVoice;
        utterance.lang = enVoice.lang;
      } else {
        utterance.lang = "en-IN";
      }
      utterance.rate = rate;
      window.speechSynthesis.speak(utterance);
      return;
    } catch (e) {
      console.warn("Local English synthesis failed, trying cloud TTS:", e);
    }
  }

  // Cloud fallback for English if browser speech synthesis is disabled
  if (isOnline) {
    try {
      const audioUrl = `/api/tts?text=${encodeURIComponent(text)}&lang=en`;
      const audio = new Audio(audioUrl);
      audio.playbackRate = rate;
      currentAudio = audio;
      audio.play().catch(() => {});
    } catch (e) {}
  }
}
