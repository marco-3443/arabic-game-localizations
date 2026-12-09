import { supabase } from '../core/supabase.js';

export async function fetchGameLocksMap() {
  const map = new Map();
  try {
    const { data, error } = await supabase.from('game_locks').select('*');
    if (error || !Array.isArray(data)) return map;
    for (const row of data) {
      if (row?.game_id) map.set(row.game_id, row);
    }
  } catch {
    // Fallback to static games.json lock flags
  }
  return map;
}

export function applyDynamicGameLocks(games, locksMap) {
  if (!Array.isArray(games) || !(locksMap instanceof Map) || locksMap.size === 0) {
    return games;
  }
  return games.map((g) => {
    const lock = locksMap.get(g.id);
    if (!lock) return g;
    if (lock.is_locked) {
      return {
        ...g,
        is_locked: true,
        status: 'مقفلة',
        lock_message: lock.lock_message || g.lock_message || '',
        status_note_en: lock.lock_message_en || g.status_note_en || '',
      };
    }
    return {
      ...g,
      is_locked: false,
      status: g.status === 'مقفلة' ? (Number(g.progress) === 100 ? 'مكتمل' : 'قيد التطوير') : g.status,
    };
  });
}
