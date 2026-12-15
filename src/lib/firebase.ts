import { getAuth, inMemoryPersistence, setPersistence, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, updateProfile } from "firebase/auth";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, initializeFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit, runTransaction } from "firebase/firestore";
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

export const auth = getAuth(app);
export async function logoutLearner() { await signOut(auth); }
export async function isAdmin() { return (await auth.currentUser?.getIdTokenResult())?.claims.admin === true; }
export async function authFetch(url: string, init: RequestInit = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in again.");
  const headers = new Headers(init.headers);
  headers.set("Authorization", "Bearer " + await user.getIdToken());
  return fetch(url, {...init, headers, cache: "no-store"});
}
export async function resetLearnerPassword(email: string) { await sendPasswordResetEmail(auth, email); }
function requireOwner(key: string) {
  if (!auth.currentUser || auth.currentUser.uid !== key) throw new Error("Not authorized");
}
// Helper: Format date YYYY-MM-DD
export function getTodayDateStr(): string {
  const now = new Date();
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  return ["year","month","day"].map(k=>parts.find(p=>p.type===k)?.value).join("-");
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
export async function authenticateLearner(email: string, password: string, create: boolean, name: string, iconId: string): Promise<LearnerIdentity> {
  await setPersistence(auth, inMemoryPersistence);
  const credential = create ? await createUserWithEmailAndPassword(auth, email, password) : await signInWithEmailAndPassword(auth, email, password);
  const user = credential.user;
  try {
    if (create) await updateProfile(user, {displayName:name});
    const ref = doc(db, "learner_profiles_v2", user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data() as LearnerIdentity;
    const today = getTodayDateStr(), now = new Date().toISOString();
    const identity: LearnerIdentity = { key:user.uid, iconId, code:"", name:user.displayName || name || "Learner", daysPracticedThisWeek:1, sentencesLearnedCount:0, lastPracticeDate:today, dailySpeakingAttemptsDate:today, dailySpeakingAttemptsCount:0, dailyPostcardsSentDate:today, dailyPostcardsSentCount:0, createdAt:now,lastActiveAt:now };
    await setDoc(ref, identity);
    return identity;
  } catch (err) { await signOut(auth); throw err; }
}

export async function updateLearnerActivity(identity: LearnerIdentity): Promise<LearnerIdentity> {
  requireOwner(identity.key);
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
    await setDoc(doc(db, "learner_profiles_v2", identity.key), updated, { merge: true });
  } catch (err) {
    console.error("Error updating activity:", err);
  }

  return updated;
}

export async function incrementSpeakingAttempt(identity: LearnerIdentity): Promise<{updated:LearnerIdentity;allowed:boolean}> {
 requireOwner(identity.key);
 const ref=doc(db,"learner_profiles_v2",identity.key),today=getTodayDateStr();
 return runTransaction(db,async tx=>{
   const snap=await tx.get(ref);if(!snap.exists())throw new Error("Account unavailable");
   const current=snap.data() as LearnerIdentity;
   const count=current.dailySpeakingAttemptsDate===today?current.dailySpeakingAttemptsCount:0;
   if(count>=10)return {updated:current,allowed:false};
   const updated={...current,dailySpeakingAttemptsDate:today,dailySpeakingAttemptsCount:count+1,lastActiveAt:new Date().toISOString()};
   tx.update(ref,{dailySpeakingAttemptsDate:updated.dailySpeakingAttemptsDate,dailySpeakingAttemptsCount:updated.dailySpeakingAttemptsCount,lastActiveAt:updated.lastActiveAt});
   return {updated,allowed:true};
 });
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
  requireOwner(identity.key);
  const today = getTodayDateStr();
  
  await recordPracticeAttempt({
    id: `${identity.key}_${missionId}_${Date.now()}`,
    identityKey: identity.key,
    missionId,
    sentence,
    completedAt: new Date().toISOString(),
    score: score ?? 1,
    accuracyPercentage: (score ?? 1) * 20,
    practiceType: "speaking",
    missionTitleEn: missionTitleEn || sentence,
    missionTitleTe: missionTitleTe || "",
    feedback: feedback || "Mastered pronunciation!",
    spokenWords: spokenWords || ""
  });

  const updated: LearnerIdentity = {
    ...identity,
    sentencesLearnedCount: (identity.sentencesLearnedCount || 0) + 1,
    lastPracticeDate: today
  };

  try {
    await setDoc(doc(db, "learner_profiles_v2", identity.key), updated, { merge: true });
  } catch (err) {
    throw new Error("Unable to save learning progress");
  }

  return updated;
}

export async function recordPracticeAttempt(log: PracticeLog): Promise<void> {
  requireOwner(log.identityKey);
  await setDoc(doc(db, "learner_logs_v2", log.id), log);
}
export async function getPracticeLogsForUser(identityKey: string): Promise<PracticeLog[]> {
  requireOwner(identityKey);
  const snaps = await getDocs(query(collection(db,"learner_logs_v2"),where("identityKey","==",identityKey),orderBy("completedAt","desc"),limit(300)));
  return snaps.docs.map(d=>d.data() as PracticeLog).sort((a,b)=>b.completedAt.localeCompare(a.completedAt));
}
// Unmoderated exchange between unknown learners is intentionally disabled.
export async function sendVoicePostcard(_sender: LearnerIdentity,_en:string,_te:string,_audio:string):Promise<{success:boolean;postcard?:VoicePostcard;error?:string}> { return {success:false,error:"Voice sharing is currently disabled for learner safety."}; }
export async function getWaitingPostcardsForUser(_identity:LearnerIdentity):Promise<VoicePostcard[]> { return []; }
export async function replyToPostcard(_id:string,_audio:string,_icon:string):Promise<boolean> { return false; }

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
    if (!(await isAdmin())) throw new Error("Not authorized");
    // 1. Fetch registered identities (limit to 150 for scalability)
    const identitiesQuery = query(collection(db, "learner_profiles_v2"), limit(150));
    const identitiesSnap = await getDocs(identitiesQuery);
    const usersList = identitiesSnap.docs.map(doc => doc.data() as LearnerIdentity);

    // 2. Fetch practice attempts (limit to 300 for high performance)
    const logsQuery = query(collection(db, "learner_logs_v2"), limit(300));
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
