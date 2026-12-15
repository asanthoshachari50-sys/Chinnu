import { auth } from "./firebase";
// Offline Cache Engine for Rural Students without stable internet connection
import { CachedLessonPack } from "../types";

const OFFLINE_PACK_KEY_PREFIX = "chinnu_offline_pack_v2_";
const quizKey = () => "chinnu_offline_quizzes_v3_" + (auth.currentUser?.uid || "guest");

export interface OfflineStatus {
  isOnline: boolean;
  cachedAudiences: string[];
  lastCachedAt: string | null;
}

/**
 * Saves full vocabulary, grammar lessons, and practice examples into local persistent storage
 */
export function saveOfflineLessonPack(
  audience: "kids" | "btech" | "elders",
  categories: any[],
  grammarRules: any[],
  quizzes?: any[]
): CachedLessonPack {
  const pack: CachedLessonPack = {
    audience,
    savedAt: new Date().toISOString(),
    version: "2.0",
    categories,
    grammarRules,
    quizzes: quizzes || []
  };

  try {
    const key = `${OFFLINE_PACK_KEY_PREFIX}${audience}`;
    localStorage.setItem(key, JSON.stringify(pack));
    
    // Also update global cache timestamp
    localStorage.setItem("chinnu_last_offline_cache_time", pack.savedAt);
  } catch (err) {
    console.warn("Storage limit note while saving offline pack:", err);
  }

  return pack;
}

/**
 * Retrieves cached vocabulary and grammar lesson pack from local storage
 */
export function getOfflineLessonPack(audience: "kids" | "btech" | "elders"): CachedLessonPack | null {
  try {
    const key = `${OFFLINE_PACK_KEY_PREFIX}${audience}`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as CachedLessonPack;
  } catch (err) {
    console.error("Error reading offline pack:", err);
    return null;
  }
}

/**
 * Returns list of audience packs currently cached offline
 */
export function getCachedAudiences(): ("kids" | "btech" | "elders")[] {
  const audiences: ("kids" | "btech" | "elders")[] = ["kids", "btech", "elders"];
  return audiences.filter(aud => {
    try {
      return localStorage.getItem(`${OFFLINE_PACK_KEY_PREFIX}${aud}`) !== null;
    } catch (e) {
      return false;
    }
  });
}

/**
 * Checks if browser has internet connectivity
 */
export function checkNetworkConnectivity(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

/**
 * Save custom generated AI quizzes for offline re-play
 */
export function cacheQuizzesOffline(audience: string, questions: any[]): void {
  try {
    const existingRaw = localStorage.getItem(quizKey());
    const map = existingRaw ? JSON.parse(existingRaw) : {};
    map[audience] = questions;
    localStorage.setItem(quizKey(), JSON.stringify(map));
  } catch (e) {
    console.warn("Could not cache quizzes offline:", e);
  }
}

/**
 * Get cached AI quizzes for offline re-play
 */
export function getOfflineQuizzes(audience: string): any[] | null {
  try {
    const existingRaw = localStorage.getItem(quizKey());
    if (!existingRaw) return null;
    const map = JSON.parse(existingRaw);
    return map[audience] || null;
  } catch (e) {
    return null;
  }
}
