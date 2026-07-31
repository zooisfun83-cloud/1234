/** Permanent meta-progression upgrades (purchased with gems) */

export const PERMANENT_UPGRADES = [
  {
    id: 'max_hp',
    name: 'Vitality',
    icon: '❤️',
    desc: '+15 Max HP per level',
    maxLevel: 10,
    bonusKey: 'bonusMaxHp',
    perLevel: 15,
  },
  {
    id: 'damage',
    name: 'Might',
    icon: '⚔️',
    desc: '+3% Damage per level',
    maxLevel: 10,
    bonusKey: 'bonusDamageMult',
    perLevel: 0.03,
  },
  {
    id: 'attack_speed',
    name: 'Haste',
    icon: '⚡',
    desc: '+2% Attack Speed per level',
    maxLevel: 8,
    bonusKey: 'bonusAttackSpeed',
    perLevel: 0.02,
  },
  {
    id: 'move_speed',
    name: 'Swiftness',
    icon: '👟',
    desc: '+2% Move Speed per level',
    maxLevel: 8,
    bonusKey: 'bonusMoveSpeed',
    perLevel: 0.02,
  },
  {
    id: 'crit',
    name: 'Precision',
    icon: '🎯',
    desc: '+2% Crit Chance per level',
    maxLevel: 8,
    bonusKey: 'bonusCrit',
    perLevel: 0.02,
  },
  {
    id: 'coin_gain',
    name: 'Fortune',
    icon: '🪙',
    desc: '+5% Coin Gain per level',
    maxLevel: 8,
    bonusKey: 'bonusCoinMult',
    perLevel: 0.05,
  },
  {
    id: 'soldier_hp',
    name: 'Legion Armor',
    icon: '🛡️',
    desc: '+8% Soldier HP per level',
    maxLevel: 8,
    bonusKey: 'bonusSoldierHp',
    perLevel: 0.08,
  },
  {
    id: 'soldier_dmg',
    name: 'Legion Fury',
    icon: '⚔️',
    desc: '+6% Soldier Damage per level',
    maxLevel: 8,
    bonusKey: 'bonusSoldierDmg',
    perLevel: 0.06,
  },
  {
    id: 'skill_power',
    name: 'Arcane Mastery',
    icon: '✨',
    desc: '+5% Skill Damage per level',
    maxLevel: 8,
    bonusKey: 'bonusSkillDmg',
    perLevel: 0.05,
  },
  {
    id: 'luck',
    name: 'Luck',
    icon: '🍀',
    desc: '+3% Drop Luck per level',
    maxLevel: 6,
    bonusKey: 'bonusLuck',
    perLevel: 0.03,
  },
];

export function upgradeCost(upgrade, currentLevel) {
  const base = 2;
  return base + currentLevel * 2 + Math.floor(currentLevel / 3);
}

export function applyAllPermanent(levels = {}) {
  const bonuses = {};
  for (const up of PERMANENT_UPGRADES) {
    const lv = levels[up.id] || 0;
    if (lv <= 0) continue;
    bonuses[up.bonusKey] = (bonuses[up.bonusKey] || 0) + up.perLevel * lv;
  }
  return bonuses;
}
