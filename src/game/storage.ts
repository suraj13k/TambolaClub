import { RoundRecord } from './types';

const PLAYER_ID_KEY = 'tambola_club_player_id';
const PLAYER_NAME_KEY = 'tambola_club_player_name';
const SERIES_PREFIX = 'tambola_club_series_';
const MARKS_PREFIX = 'tambola_club_marks_';

export function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const created = `plr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(PLAYER_ID_KEY, created);
    return created;
  } catch {
    return `plr_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim());
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSeriesHistory(roomCode: string): RoundRecord[] {
  try {
    const raw = localStorage.getItem(`${SERIES_PREFIX}${roomCode.toUpperCase()}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSeriesHistory(roomCode: string, history: RoundRecord[]): void {
  try {
    localStorage.setItem(`${SERIES_PREFIX}${roomCode.toUpperCase()}`, JSON.stringify(history));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMarkedNumbers(roomCode: string, roundNumber: number): Record<string, number[]> {
  try {
    const raw = localStorage.getItem(`${MARKS_PREFIX}${roomCode.toUpperCase()}_r${roundNumber}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveMarkedNumbers(
  roomCode: string,
  roundNumber: number,
  marks: Record<string, number[]>,
): void {
  try {
    localStorage.setItem(
      `${MARKS_PREFIX}${roomCode.toUpperCase()}_r${roundNumber}`,
      JSON.stringify(marks),
    );
  } catch {
    // Ignore storage quota errors
  }
}
