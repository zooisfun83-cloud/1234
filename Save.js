import { starterEquipment } from '../data/Equipment.js';
import { DUNGEONS } from '../data/Dungeons.js';

const SAVE_KEY = 'dungeon_legion_save_v1';
const SAVE_VERSION = 2;

export function defaultSave() {
  return {
    version: SAVE_VERSION,
    playerName: 'Hero',
    gems: 5,
    totalCoins: 0,
    kills: 0,
    bossesKilled: 0,
    soldiersSummoned: 0,
    golemSummoned: false,
    mythicFound: false,
    flawlessBoss: false,
    cleared: [],
    unlockedDungeon: 1,
    equipment: starterEquipment(),
    inventory: [],
    permanentLevels: {},
    achievements: [],
    collection: ['swordsman'],
    settings: {
      master: 70,
      music: 50,
      sfx: 80,
      damageNumbers: true,
      screenShake: true,
    },
    runInProgress: null,
    lastPlayed: Date.now(),
    lastSavedAt: null,
  };
}

function migrate(data) {
  const base = defaultSave();
  const merged = {
    ...base,
    ...data,
    settings: { ...base.settings, ...(data.settings || {}) },
    equipment: data.equipment || base.equipment,
    inventory: Array.isArray(data.inventory) ? data.inventory : [],
    permanentLevels: data.permanentLevels || {},
    achievements: Array.isArray(data.achievements) ? data.achievements : [],
    collection: Array.isArray(data.collection) ? data.collection : base.collection,
    cleared: Array.isArray(data.cleared) ? data.cleared : [],
  };

  // Cap unlock to known dungeon count (handles older saves + new maps)
  merged.unlockedDungeon = Math.max(1, Math.min(
    DUNGEONS.length,
    Number(merged.unlockedDungeon) || 1
  ));

  if (!merged.version || merged.version < 2) {
    merged.version = SAVE_VERSION;
  }
  return merged;
}

export const SaveSystem = {
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return migrate(JSON.parse(raw));
    } catch {
      return defaultSave();
    }
  },

  save(data) {
    try {
      data.version = SAVE_VERSION;
      data.lastPlayed = Date.now();
      data.lastSavedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },

  clear() {
    localStorage.removeItem(SAVE_KEY);
  },

  hasContinue(data) {
    return !!(data?.runInProgress?.dungeonId);
  },

  continueLabel(data) {
    const run = data?.runInProgress;
    if (!run?.dungeonId) return 'CONTINUE';
    const d = DUNGEONS.find((x) => x.id === run.dungeonId);
    const name = d?.name || run.dungeonId;
    const wave = run.wave > 0 ? ` · W${run.wave}` : '';
    const phase = run.phase === 'boss' ? ' · Boss' : run.phase === 'miniboss' ? ' · Mini' : wave;
    return `CONTINUE — ${name}${phase}`;
  },

  exportString(data) {
    return JSON.stringify({ ...data, exportedAt: Date.now() }, null, 2);
  },

  importString(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid save');
    const migrated = migrate(parsed);
    this.save(migrated);
    return migrated;
  },

  formatSavedAt(data) {
    const t = data?.lastSavedAt || data?.lastPlayed;
    if (!t) return 'Never';
    try {
      return new Date(t).toLocaleString();
    } catch {
      return 'Unknown';
    }
  },
};
