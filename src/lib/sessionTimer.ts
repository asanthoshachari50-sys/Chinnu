import { auth } from "./firebase";
// Centralized 24-Hour Session & Lesson Rotation Engine
// Manages daily 24h countdown timers and automatic/manual session rotations for new words, sentences, and Telugu lessons.

const sessionKey = () => "chinnu_session_offset_v2_" + (auth.currentUser?.uid || "guest");

/**
 * Get the current session day offset (for advancing 24h cycles)
 */
export function getSessionOffset(): number {
  if (typeof window === "undefined") return 0;
  try {
    const val = localStorage.getItem(sessionKey());
    return val ? parseInt(val, 10) || 0 : 0;
  } catch (e) {
    return 0;
  }
}

/**
 * Get the deterministic daily session index that rotates every 24 hours
 */
export function getSessionDayIndex(): number {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - startOfYear.getTime();
  const baseDayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return baseDayOfYear + getSessionOffset();
}

/**
 * Advance to the next 24-hour session immediately (unlocking new words, sentences, and Telugu lessons)
 */
export function advanceNextSession(): number {
  const currentOffset = getSessionOffset();
  const nextOffset = currentOffset + 1;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(sessionKey(), nextOffset.toString());
    } catch (e) {}
  }
  return getSessionDayIndex();
}

/**
 * Calculate remaining time until the next 24-hour cycle refresh (midnight local time at night)
 */
export function getRemaining24hTime(): { hours: number; minutes: number; seconds: number; formatted: string; isNightRefresh: boolean } {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, "0");
  const formatted = `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;

  return { hours, minutes, seconds, formatted, isNightRefresh: totalSeconds <= 0 };
}
