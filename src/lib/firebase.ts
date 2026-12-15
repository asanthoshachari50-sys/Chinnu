import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, initializeFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { LearnerIdentity, PracticeLog, VoicePostcard } from "../types";

const firebaseConfig = {
  apiKey: "AIzaSyDFVMOoZ44wXvSxV85NAfUAY-zWz3evrso",
  authDomain: "fleet-crow-gs7sz.firebaseapp.com",
  projectId: "fleet-crow-gs7sz",
  storageBucket: "fleet-crow-gs7sz.firebasestorage.app",
  messagingSenderId: "133607101866",
  appId: "1:133607101866:web:0fa28e9d299f75f52b07d3"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Use the specific firestore database provisioned by AI Studio
export const db = initializeFirestore(app, {}, "ai-studio-93bd2899-2eb0-4180-9ce1-f9c9de9920ef");

// Helper: Format date YYYY-MM-DD
export function getTodayDateStr(): string {
  const now = new Date();
  return now.toISOString().split("T")[0];
}

// Utility: Clear all local user details, histories, and session caches for a fresh launch
export function clearAllLocalUserData(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith("chinnu_history_") ||
          key.startsWith("chinnu_session_") ||
          key.startsWith("chinnu_postcards_") ||
          key.startsWith("chinnu_last_"))
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
    console.log("Cleared local user data for fresh launch.");
  } catch (e) {
    console.warn("Could not clear localStorage:", e);
  }
}

// Identity operations
export async function getLearnerIdentity(iconId: string, code: string): Promise<LearnerIdentity | null> {
  try {
    const key = `${iconId}_${code}`;
    const docRef = doc(db, "identities", key);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as LearnerIdentity;
    }
    return null;
  } catch (err) {
    console.error("Error fetching identity:", err);
    return null;
  }
}

export async function createLearnerIdentity(iconId: string, code: string): Promise<LearnerIdentity> {
  const key = `${iconId}_${code}`;
  const nowStr = new Date().toISOString();
  const today = getTodayDateStr();

  const newIdentity: LearnerIdentity = {
    key,
    iconId,
    code,
    daysPracticedThisWeek: 1,
    sentencesLearnedCount: 0,
    lastPracticeDate: today,
    dailySpeakingAttemptsDate: today,
    dailySpeakingAttemptsCount: 0,
    dailyPostcardsSentDate: today,
    dailyPostcardsSentCount: 0,
    createdAt: nowStr,
    lastActiveAt: nowStr
  };

  try {
    await setDoc(doc(db, "identities", key), newIdentity);
  } catch (err) {
    console.error("Error creating identity:", err);
  }

  return newIdentity;
}

export async function updateLearnerActivity(identity: LearnerIdentity): Promise<LearnerIdentity> {
  const today = getTodayDateStr();
  const updated = { ...identity };
  const nowStr = new Date().toISOString();

  // Check if date changed for daily reset
  if (updated.dailySpeakingAttemptsDate !== today) {
    updated.dailySpeakingAttemptsDate = today;
    updated.dailySpeakingAttemptsCount = 0;
  }
  if (updated.dailyPostcardsSentDate !== today) {
    updated.dailyPostcardsSentDate = today;
    updated.dailyPostcardsSentCount = 0;
  }

  // Check practice days
  if (updated.lastPracticeDate !== today) {
    updated.daysPracticedThisWeek = (updated.daysPracticedThisWeek || 0) + 1;
    updated.lastPracticeDate = today;
  }

  updated.lastActiveAt = nowStr;

  try {
    await setDoc(doc(db, "identities", identity.key), updated, { merge: true });
  } catch (err) {
    console.error("Error updating activity:", err);
  }

  return updated;
}

export async function incrementSpeakingAttempt(identity: LearnerIdentity): Promise<{ updated: LearnerIdentity; allowed: boolean }> {
  const today = getTodayDateStr();
  let count = identity.dailySpeakingAttemptsDate === today ? (identity.dailySpeakingAttemptsCount || 0) : 0;

  if (count >= 10) {
    return { updated: identity, allowed: false };
  }

  count += 1;
  const updated: LearnerIdentity = {
    ...identity,
    dailySpeakingAttemptsDate: today,
    dailySpeakingAttemptsCount: count,
    lastActiveAt: new Date().toISOString()
  };

  try {
    await setDoc(doc(db, "identities", identity.key), updated, { merge: true });
  } catch (err) {
    console.error("Error incrementing attempts:", err);
  }

  return { updated, allowed: true };
}

export async function recordLearnedSentence(
  identity: LearnerIdentity,
  missionId: string,
  sentence: string,
  score?: number,
  missionTitleEn?: string,
  missionTitleTe?: string,
  feedback?: string,
  spokenWords?: string
): Promise<LearnerIdentity> {
  const today = getTodayDateStr();
  
  await recordPracticeAttempt({
    id: `${identity.key}_${missionId}_${Date.now()}`,
    identityKey: identity.key,
    missionId,
    sentence,
    completedAt: new Date().toISOString(),
    score: score || 5,
    accuracyPercentage: (score || 5) * 20,
    practiceType: "speaking",
    missionTitleEn: missionTitleEn || sentence,
    missionTitleTe: missionTitleTe || "",
    feedback: feedback || "Mastered pronunciation!",
    spokenWords: spokenWords || sentence
  });

  const updated: LearnerIdentity = {
    ...identity,
    sentencesLearnedCount: (identity.sentencesLearnedCount || 0) + 1,
    lastPracticeDate: today
  };

  try {
    await setDoc(doc(db, "identities", identity.key), updated, { merge: true });
  } catch (err) {
    console.error("Error updating learned count:", err);
  }

  return updated;
}

export async function recordPracticeAttempt(log: PracticeLog): Promise<void> {
  // 1. Save to localStorage backup first (instant & offline resilient)
  try {
    const localKey = `chinnu_history_${log.identityKey}`;
    const existing = localStorage.getItem(localKey);
    const logs: PracticeLog[] = existing ? JSON.parse(existing) : [];
    logs.unshift(log); // Add newest to top
    // Keep max 150 attempts locally
    localStorage.setItem(localKey, JSON.stringify(logs.slice(0, 150)));
  } catch (e) {
    console.warn("Local history save issue:", e);
  }

  // 2. Save to Firestore
  try {
    await setDoc(doc(db, "practice_logs", log.id), log);
  } catch (err) {
    console.error("Error saving practice log to Firestore:", err);
  }
}

export async function getPracticeLogsForUser(identityKey: string): Promise<PracticeLog[]> {
  const localKey = `chinnu_history_${identityKey}`;
  let localLogs: PracticeLog[] = [];
  try {
    const existing = localStorage.getItem(localKey);
    if (existing) localLogs = JSON.parse(existing);
  } catch (e) {}

  try {
    const q = query(
      collection(db, "practice_logs"),
      where("identityKey", "==", identityKey),
      limit(100)
    );
    const snaps = await getDocs(q);
    const remoteLogs = snaps.docs.map(d => d.data() as PracticeLog);

    // Merge remote and local logs without duplicates
    const logMap = new Map<string, PracticeLog>();
    remoteLogs.forEach(l => logMap.set(l.id, l));
    localLogs.forEach(l => {
      if (!logMap.has(l.id)) logMap.set(l.id, l);
    });

    const combined = Array.from(logMap.values());
    combined.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    
    // Update local storage cache with combined list
    try {
      localStorage.setItem(localKey, JSON.stringify(combined.slice(0, 150)));
    } catch (e) {}

    return combined;
  } catch (err) {
    console.error("Error fetching remote practice logs, using offline cache:", err);
    return localLogs;
  }
}

// Postcard Operations
export async function sendVoicePostcard(sender: LearnerIdentity, promptTopicEn: string, promptTopicTe: string, audioDataUrl: string): Promise<{ success: boolean; postcard?: VoicePostcard; error?: string }> {
  const today = getTodayDateStr();
  let sentCount = sender.dailyPostcardsSentDate === today ? (sender.dailyPostcardsSentCount || 0) : 0;

  if (sentCount >= 3) {
    return { success: false, error: "Daily postcard limit (3) reached. Please come back tomorrow!" };
  }

  // Find another active learner in the village to receive this postcard
  let recipientKey = "";
  try {
    const q = query(collection(db, "identities"), limit(20));
    const snaps = await getDocs(q);
    const others = snaps.docs
      .map(d => d.data() as LearnerIdentity)
      .filter(i => i.key !== sender.key);

    if (others.length > 0) {
      const randIdx = Math.floor(Math.random() * others.length);
      recipientKey = others[randIdx].key;
    }
  } catch (e) {
    console.error("Error pairing postcard:", e);
  }

  const postcardId = `pc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const postcard: VoicePostcard = {
    id: postcardId,
    senderKey: sender.key,
    senderIconId: sender.iconId,
    recipientKey: recipientKey,
    promptTopicEn,
    promptTopicTe,
    audioDataUrl,
    status: "waiting",
    createdAt: new Date().toISOString()
  };

  try {
    await setDoc(doc(db, "postcards", postcardId), postcard);
    
    // Increment sender limit
    const updatedSender = {
      ...sender,
      dailyPostcardsSentDate: today,
      dailyPostcardsSentCount: sentCount + 1,
      lastActiveAt: new Date().toISOString()
    };
    await setDoc(doc(db, "identities", sender.key), updatedSender, { merge: true });
  } catch (err) {
    console.error("Error saving postcard:", err);
    return { success: false, error: "Failed to send postcard over network." };
  }

  return { success: true, postcard };
}

export async function getWaitingPostcardsForUser(identity: LearnerIdentity): Promise<VoicePostcard[]> {
  try {
    // Look for postcards where recipientKey matches or where recipientKey is empty (community pool)
    const q = query(collection(db, "postcards"), limit(30));
    const snaps = await getDocs(q);
    const all = snaps.docs.map(d => d.data() as VoicePostcard);
    return all.filter(p => (p.recipientKey === identity.key || p.recipientKey === "") && p.senderKey !== identity.key);
  } catch (err) {
    console.error("Error fetching postcards:", err);
    return [];
  }
}

export async function replyToPostcard(postcardId: string, replyAudioDataUrl: string, replySenderIconId: string): Promise<boolean> {
  try {
    const docRef = doc(db, "postcards", postcardId);
    await updateDoc(docRef, {
      replyAudioDataUrl,
      replySenderIconId,
      status: "replied",
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (err) {
    console.error("Error replying to postcard:", err);
    return false;
  }
}

/**
 * Fetch and aggregate day-by-day stats for admin analytics panel
 */
export async function getAdminAnalyticsData(): Promise<{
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
}> {
  try {
    // 1. Fetch registered identities (limit to 150 for scalability)
    const identitiesQuery = query(collection(db, "identities"), limit(150));
    const identitiesSnap = await getDocs(identitiesQuery);
    const usersList = identitiesSnap.docs.map(doc => doc.data() as LearnerIdentity);

    // 2. Fetch practice attempts (limit to 300 for high performance)
    const logsQuery = query(collection(db, "practice_logs"), limit(300));
    const logsSnap = await getDocs(logsQuery);
    const recentLogs = logsSnap.docs.map(doc => doc.data() as PracticeLog);

    // 3. Aggregate day-by-day stats
    const statsMap: {
      [date: string]: {
        activeUsers: Set<string>;
        speakingCount: number;
        quizCount: number;
        sumScore: number;
        countScore: number;
      }
    } = {};

    // Pre-populate last 7 days so teachers always see them
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      statsMap[dateStr] = {
        activeUsers: new Set<string>(),
        speakingCount: 0,
        quizCount: 0,
        sumScore: 0,
        countScore: 0
      };
    }

    // Populate using actual practice logs
    recentLogs.forEach(log => {
      if (!log.completedAt) return;
      const dateStr = log.completedAt.split("T")[0];

      if (!statsMap[dateStr]) {
        statsMap[dateStr] = {
          activeUsers: new Set<string>(),
          speakingCount: 0,
          quizCount: 0,
          sumScore: 0,
          countScore: 0
        };
      }

      const dayData = statsMap[dateStr];
      if (log.identityKey) {
        dayData.activeUsers.add(log.identityKey);
      }
      
      if (log.practiceType === "speaking" || !log.practiceType) {
        dayData.speakingCount += 1;
      } else if (log.practiceType === "quiz") {
        dayData.quizCount += 1;
      }

      if (log.score !== undefined) {
        dayData.sumScore += log.score;
        dayData.countScore += 1;
      }
    });

    // Merge in users list lastActiveAt timestamps
    usersList.forEach(user => {
      if (user.lastActiveAt) {
        const dateStr = user.lastActiveAt.split("T")[0];
        if (statsMap[dateStr]) {
          statsMap[dateStr].activeUsers.add(user.key);
        }
      }
    });

    // Format stats array sorted chronologically (newest first)
    const dayByDayStats = Object.keys(statsMap)
      .sort((a, b) => b.localeCompare(a))
      .map(date => {
        const d = statsMap[date];
        return {
          date,
          activeUsersCount: d.activeUsers.size,
          speakingCount: d.speakingCount,
          quizCount: d.quizCount,
          avgScore: d.countScore > 0 ? Number((d.sumScore / d.countScore).toFixed(1)) : 0
        };
      });

    return {
      totalUsers: usersList.length,
      usersList: usersList.sort((a, b) => {
        const timeA = a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : 0;
        const timeB = b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : 0;
        return timeB - timeA;
      }),
      recentLogs: recentLogs.sort((a, b) => {
        const timeA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
        const timeB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
        return timeB - timeA;
      }),
      dayByDayStats
    };
  } catch (err) {
    console.error("Error building admin analytics:", err);
    throw err;
  }
}
