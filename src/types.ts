export interface LearnerIdentity {
  key: string; // Firebase Auth UID
  name?: string;
  iconId: string;
  code: string;
  daysPracticedThisWeek: number;
  sentencesLearnedCount: number;
  lastPracticeDate: string; // YYYY-MM-DD
  dailySpeakingAttemptsDate: string; // YYYY-MM-DD
  dailySpeakingAttemptsCount: number;
  dailyPostcardsSentDate: string; // YYYY-MM-DD
  dailyPostcardsSentCount: number;
  createdAt?: string;
  lastActiveAt?: string;
}

export interface SpeakingMission {
  id: string;
  category: "ration_shop" | "bus" | "doctor" | "school" | "directions" | "market" | "bank" | "intro";
  titleEn: string;
  titleTe: string;
  sentenceEn: string;
  sentenceTe: string;
  tipEn: string;
  tipTe: string;
}

export interface PracticeLog {
  id: string;
  identityKey: string;
  missionId: string;
  sentence: string;
  completedAt: string;
  score?: number; // Score out of 5
  accuracyPercentage?: number; // e.g. 80 for 4/5
  practiceType?: "speaking" | "quiz";
  missionTitleEn?: string;
  missionTitleTe?: string;
  feedback?: string;
  spokenWords?: string;
}

export interface VoicePostcard {
  id: string;
  senderKey: string;
  senderIconId: string;
  recipientKey: string; // assigned village peer or empty
  promptTopicEn: string;
  promptTopicTe: string;
  audioDataUrl: string; // base64 audio clip (max 20 sec)
  transcript?: string;
  replyAudioDataUrl?: string;
  replySenderIconId?: string;
  replyTranscript?: string;
  status: "waiting" | "replied";
  createdAt: string;
  updatedAt?: string;
}

export interface LearnerIconDef {
  id: string;
  nameEn: string;
  nameTe: string;
}

export interface CachedLessonPack {
  audience: "kids" | "btech" | "elders";
  savedAt: string;
  version: string;
  categories: any[];
  grammarRules: any[];
  quizzes?: any[];
}
