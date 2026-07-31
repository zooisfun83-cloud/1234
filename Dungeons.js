/** Dungeon definitions — linear maps with a clear end (boss gate) */

export const DUNGEONS = [
  {
    id: 'forest', name: 'Verdant Forest', icon: '🌲',
    description: 'A lush path through the woods. Reach the ancient gate.',
    difficulty: 1, waves: 4, mapWidth: 34, mapLength: 70, altarCount: 5,
    enemies: ['slime', 'wolf', 'goblin'], elites: ['elite_slime'],
    miniBoss: 'mini_treant', boss: 'forest_guardian',
    theme: {
      ground: 0x5a9a55, groundAlt: 0x4a8a48, sky: 0xa8d4f0, fog: 0xb8dce8,
      ambient: 0xc8e8c0, sun: 0xfff6e0, trees: true, grass: true, rocks: true,
    },
  },
  {
    id: 'bamboo', name: 'Bamboo Grove', icon: '🎋',
    description: 'Whispering stalks hide ambushes. Reach the shrine gate.',
    difficulty: 1, waves: 4, mapWidth: 32, mapLength: 68, altarCount: 5,
    enemies: ['goblin', 'wolf', 'slime'], elites: ['elite_slime'],
    miniBoss: 'mini_treant', boss: 'thorn_matriarch',
    theme: {
      ground: 0x6aaa58, groundAlt: 0x5a9a48, sky: 0xb8e0c8, fog: 0xc8ead8,
      ambient: 0xd0f0d0, sun: 0xfff8e8, trees: true, grass: true, pine: true,
    },
  },
  {
    id: 'cave', name: 'Shadow Cavern', icon: '🪨',
    description: 'Torch-lit tunnels ending at a crystal gate.',
    difficulty: 2, waves: 4, mapWidth: 32, mapLength: 72, altarCount: 5,
    enemies: ['skeleton', 'goblin', 'wolf'], elites: ['elite_slime'],
    miniBoss: 'mini_golem', boss: 'cave_horror',
    theme: {
      ground: 0x5a5a6a, groundAlt: 0x4a4a58, sky: 0x3a4558, fog: 0x4a5568,
      ambient: 0xa0b0c8, sun: 0xd0e0ff, rocks: true, crystals: true,
    },
  },
  {
    id: 'spider', name: 'Silk Hollow', icon: '🕷️',
    description: 'Web-choked burrows. Cut through to the nest gate.',
    difficulty: 2, waves: 4, mapWidth: 30, mapLength: 74, altarCount: 5,
    enemies: ['skeleton', 'slime', 'goblin', 'wolf'], elites: ['elite_slime'],
    miniBoss: 'mini_wraith', boss: 'spider_queen',
    theme: {
      ground: 0x4a3a48, groundAlt: 0x3a2a38, sky: 0x2a2030, fog: 0x3a3040,
      ambient: 0xa090b0, sun: 0xd0c0e8, rocks: true, crystals: true,
    },
  },
  {
    id: 'swamp', name: 'Misty Swamp', icon: '🐸',
    description: 'Toxic wetlands. The shrine waits at the far shore.',
    difficulty: 2, waves: 4, mapWidth: 36, mapLength: 74, altarCount: 5,
    enemies: ['slime', 'goblin', 'mage'], elites: ['elite_slime'],
    miniBoss: 'mini_treant', boss: 'swamp_hydra',
    theme: {
      ground: 0x4a6a3a, groundAlt: 0x3a5a2a, sky: 0x88a888, fog: 0x9aba9a,
      ambient: 0xb0d0a0, sun: 0xe8f0c0, trees: true, grass: true, swamp: true,
    },
  },
  {
    id: 'beach', name: 'Coral Shore', icon: '🏝️',
    description: 'Tide-worn sands lead to the reef gate.',
    difficulty: 2, waves: 4, mapWidth: 38, mapLength: 72, altarCount: 5,
    enemies: ['slime', 'goblin', 'wolf', 'skeleton'], elites: ['elite_slime'],
    miniBoss: 'mini_golem', boss: 'coral_leviathan',
    theme: {
      ground: 0xe8d090, groundAlt: 0xd8c080, sky: 0x70c0e8, fog: 0xa0d8f0,
      ambient: 0xe0f0ff, sun: 0xfff0c8, cactus: true, rocks: true,
    },
  },
  {
    id: 'desert', name: 'Scorched Dunes', icon: '🏜️',
    description: 'Burning sands stretch to the pharaoh\'s tomb gate.',
    difficulty: 3, waves: 5, mapWidth: 38, mapLength: 76, altarCount: 5,
    enemies: ['goblin', 'orc', 'skeleton', 'mage'], elites: ['elite_orc'],
    miniBoss: 'mini_wraith', boss: 'desert_pharaoh',
    theme: {
      ground: 0xe0c078, groundAlt: 0xd0b068, sky: 0xffe8b0, fog: 0xffe8c8,
      ambient: 0xffe8c0, sun: 0xfff0c0, cactus: true, rocks: true,
    },
  },
  {
    id: 'quarry', name: 'Sunken Quarry', icon: '⛏️',
    description: 'Collapsed pits and dust. Reach the sealed mine gate.',
    difficulty: 3, waves: 5, mapWidth: 36, mapLength: 76, altarCount: 5,
    enemies: ['orc', 'skeleton', 'goblin'], elites: ['elite_orc'],
    miniBoss: 'mini_golem', boss: 'sandworm_emperor',
    theme: {
      ground: 0xb0a080, groundAlt: 0xa09070, sky: 0xd8c8a0, fog: 0xe0d0b0,
      ambient: 0xf0e8d0, sun: 0xfff0d8, rocks: true, pillars: true,
    },
  },
  {
    id: 'ruins', name: 'Forgotten Ruins', icon: '🏛️',
    description: 'Crumbling halls lead to the sealed throne gate.',
    difficulty: 3, waves: 5, mapWidth: 34, mapLength: 78, altarCount: 6,
    enemies: ['skeleton', 'mage', 'orc'], elites: ['elite_orc'],
    miniBoss: 'mini_golem', boss: 'ruin_colossus',
    theme: {
      ground: 0x8a8070, groundAlt: 0x7a7060, sky: 0xc8b898, fog: 0xd8c8a8,
      ambient: 0xe0d8c0, sun: 0xfff0d0, pillars: true, rocks: true,
    },
  },
  {
    id: 'jungle', name: 'Jade Temple', icon: '🗿',
    description: 'Overgrown steps climb to the idol gate.',
    difficulty: 3, waves: 5, mapWidth: 34, mapLength: 80, altarCount: 6,
    enemies: ['goblin', 'orc', 'wolf', 'mage'], elites: ['elite_slime', 'elite_orc'],
    miniBoss: 'mini_treant', boss: 'jungle_idol',
    theme: {
      ground: 0x3a7a40, groundAlt: 0x2a6a30, sky: 0x68a878, fog: 0x78b888,
      ambient: 0xb0e0a8, sun: 0xffe8c0, trees: true, grass: true, rocks: true,
    },
  },
  {
    id: 'bone', name: 'Bone Crypt', icon: '💀',
    description: 'Ossuaries and cold stone. The lich waits past the bone gate.',
    difficulty: 4, waves: 5, mapWidth: 32, mapLength: 78, altarCount: 6,
    enemies: ['skeleton', 'mage', 'wolf'], elites: ['elite_orc'],
    miniBoss: 'mini_wraith', boss: 'bone_lich',
    theme: {
      ground: 0x7a7a70, groundAlt: 0x6a6a60, sky: 0x4a5058, fog: 0x5a6068,
      ambient: 0xc0c8c0, sun: 0xe8f0e8, pillars: true, rocks: true,
    },
  },
  {
    id: 'snow', name: 'Frozen Peak', icon: '❄️',
    description: 'Icy cliffs. The titan waits beyond the frost gate.',
    difficulty: 4, waves: 5, mapWidth: 36, mapLength: 80, altarCount: 6,
    enemies: ['wolf', 'orc', 'skeleton', 'mage'], elites: ['elite_orc', 'elite_slime'],
    miniBoss: 'mini_golem', boss: 'frost_titan',
    theme: {
      ground: 0xe8f4fa, groundAlt: 0xd0e8f0, sky: 0xd0e8f8, fog: 0xe0f0fa,
      ambient: 0xe8f4ff, sun: 0xffffff, snow: true, pine: true, trees: true, rocks: true,
    },
  },
  {
    id: 'thunder', name: 'Thunder Peaks', icon: '⚡',
    description: 'Storm-lashed ridges end at the lightning gate.',
    difficulty: 4, waves: 5, mapWidth: 34, mapLength: 82, altarCount: 6,
    enemies: ['orc', 'mage', 'wolf', 'skeleton'], elites: ['elite_orc'],
    miniBoss: 'mini_wraith', boss: 'thunder_drake',
    theme: {
      ground: 0x5a6070, groundAlt: 0x4a5060, sky: 0x3a4060, fog: 0x4a5070,
      ambient: 0xa0b0e0, sun: 0xddeeff, rocks: true, crystals: true, pine: true, trees: true,
    },
  },
  {
    id: 'crystal', name: 'Crystal Mines', icon: '💎',
    description: 'Glowing shafts. Reach the prism gate at the depths.',
    difficulty: 4, waves: 5, mapWidth: 32, mapLength: 78, altarCount: 6,
    enemies: ['skeleton', 'mage', 'goblin'], elites: ['elite_slime'],
    miniBoss: 'mini_wraith', boss: 'crystal_queen',
    theme: {
      ground: 0x4a5a7a, groundAlt: 0x3a4a6a, sky: 0x2a3a5a, fog: 0x3a4a6a,
      ambient: 0xa0c0ff, sun: 0xccddff, crystals: true, rocks: true, pillars: true,
    },
  },
  {
    id: 'clockwork', name: 'Clockwork Foundry', icon: '⚙️',
    description: 'Gears grind endlessly toward the forge gate.',
    difficulty: 5, waves: 5, mapWidth: 36, mapLength: 80, altarCount: 6,
    enemies: ['orc', 'skeleton', 'mage', 'goblin'], elites: ['elite_orc'],
    miniBoss: 'mini_golem', boss: 'clockwork_tyrant',
    theme: {
      ground: 0x6a6058, groundAlt: 0x5a5048, sky: 0x4a4850, fog: 0x5a5860,
      ambient: 0xd0c0a0, sun: 0xffcc88, pillars: true, rocks: true, lava: true,
    },
  },
  {
    id: 'plague', name: 'Plague Sewers', icon: '🧪',
    description: 'Poison mist fills the tunnels. Escape through the grate gate.',
    difficulty: 5, waves: 5, mapWidth: 30, mapLength: 82, altarCount: 6,
    enemies: ['slime', 'skeleton', 'mage', 'goblin'], elites: ['elite_slime', 'elite_orc'],
    miniBoss: 'mini_wraith', boss: 'plague_doctor',
    theme: {
      ground: 0x4a5a3a, groundAlt: 0x3a4a2a, sky: 0x3a4a38, fog: 0x4a5a48,
      ambient: 0xa0c080, sun: 0xc8e090, swamp: true, rocks: true,
    },
  },
  {
    id: 'volcano', name: 'Magma Depths', icon: '🌋',
    description: 'Rivers of fire. The magma gate seals the lord within.',
    difficulty: 5, waves: 5, mapWidth: 36, mapLength: 82, altarCount: 6,
    enemies: ['orc', 'mage', 'skeleton', 'goblin'], elites: ['elite_orc', 'elite_slime'],
    miniBoss: 'mini_wraith', boss: 'magma_lord',
    theme: {
      ground: 0x6a4030, groundAlt: 0x5a3020, sky: 0x5a3040, fog: 0x6a3840,
      ambient: 0xffaa88, sun: 0xff8844, lava: true, rocks: true, pillars: true,
    },
  },
  {
    id: 'iron', name: 'Iron Fortress', icon: '🛡️',
    description: 'Battlements and ballistae. Breach the war-gate.',
    difficulty: 5, waves: 6, mapWidth: 36, mapLength: 84, altarCount: 6,
    enemies: ['orc', 'skeleton', 'mage', 'wolf'], elites: ['elite_orc'],
    miniBoss: 'mini_golem', boss: 'iron_warden',
    theme: {
      ground: 0x5a5a62, groundAlt: 0x4a4a52, sky: 0x505868, fog: 0x606878,
      ambient: 0xc0c8d0, sun: 0xe8eef8, pillars: true, rocks: true,
    },
  },
  {
    id: 'moon', name: 'Moonlit Lake', icon: '🌙',
    description: 'Silver waters and soft mist. Cross to the lunar gate.',
    difficulty: 5, waves: 5, mapWidth: 38, mapLength: 84, altarCount: 6,
    enemies: ['mage', 'wolf', 'skeleton', 'slime'], elites: ['elite_slime'],
    miniBoss: 'mini_wraith', boss: 'moon_siren',
    theme: {
      ground: 0x3a4a6a, groundAlt: 0x2a3a5a, sky: 0x1a2a48, fog: 0x2a3a58,
      ambient: 0x90b0e8, sun: 0xc8d8ff, crystals: true, grass: true, clouds: true,
    },
  },
  {
    id: 'sky', name: 'Sky Temple', icon: '☁️',
    description: 'Floating bridges end at the celestial gate.',
    difficulty: 5, waves: 5, mapWidth: 34, mapLength: 84, altarCount: 6,
    enemies: ['mage', 'wolf', 'skeleton', 'orc'], elites: ['elite_orc'],
    miniBoss: 'mini_wraith', boss: 'sky_seraph',
    theme: {
      ground: 0xd0d8e8, groundAlt: 0xc0c8d8, sky: 0x90c0f0, fog: 0xb0d0f0,
      ambient: 0xe8f0ff, sun: 0xffffff, pillars: true, clouds: true,
    },
  },
  {
    id: 'fairy', name: 'Fairy Glen', icon: '🧚',
    description: 'Enchanted lights dance toward the blossom gate.',
    difficulty: 6, waves: 5, mapWidth: 34, mapLength: 82, altarCount: 7,
    enemies: ['mage', 'slime', 'wolf', 'goblin'], elites: ['elite_slime'],
    miniBoss: 'mini_treant', boss: 'fairy_monarch',
    theme: {
      ground: 0x6a8a78, groundAlt: 0x5a7a68, sky: 0xc8a0e0, fog: 0xd8b0f0,
      ambient: 0xe8d0ff, sun: 0xffe0ff, trees: true, grass: true, crystals: true,
    },
  },
  {
    id: 'mirror', name: 'Mirror Realm', icon: '🪞',
    description: 'Reflections lie. Find the true path to the glass gate.',
    difficulty: 6, waves: 6, mapWidth: 32, mapLength: 86, altarCount: 7,
    enemies: ['mage', 'skeleton', 'orc', 'wolf'], elites: ['elite_orc', 'elite_slime'],
    miniBoss: 'mini_wraith', boss: 'mirror_doppel',
    theme: {
      ground: 0x8a9aaa, groundAlt: 0x7a8a9a, sky: 0x607088, fog: 0x708098,
      ambient: 0xd0e0f0, sun: 0xffffff, crystals: true, pillars: true,
    },
  },
  {
    id: 'blood', name: 'Blood Cathedral', icon: '🩸',
    description: 'Crimson stained glass. Ascend to the altar gate.',
    difficulty: 6, waves: 6, mapWidth: 34, mapLength: 86, altarCount: 7,
    enemies: ['skeleton', 'mage', 'orc', 'wolf'], elites: ['elite_orc'],
    miniBoss: 'mini_wraith', boss: 'blood_cardinal',
    theme: {
      ground: 0x5a3038, groundAlt: 0x4a2028, sky: 0x3a1820, fog: 0x4a2830,
      ambient: 0xe08090, sun: 0xffa0a8, pillars: true, rocks: true,
    },
  },
  {
    id: 'haunted', name: 'Haunted Manor', icon: '🏚️',
    description: 'Dusty halls and cold drafts. Reach the attic gate.',
    difficulty: 6, waves: 6, mapWidth: 32, mapLength: 84, altarCount: 7,
    enemies: ['skeleton', 'mage', 'wolf', 'goblin'], elites: ['elite_slime'],
    miniBoss: 'mini_wraith', boss: 'night_reaper',
    theme: {
      ground: 0x4a4048, groundAlt: 0x3a3038, sky: 0x2a2838, fog: 0x3a3848,
      ambient: 0xa090b8, sun: 0xc8b8e0, pillars: true, rocks: true,
    },
  },
  {
    id: 'void', name: 'Astral Void', icon: '🌌',
    description: 'Stars bleed into the path. Reach the rift gate.',
    difficulty: 7, waves: 6, mapWidth: 36, mapLength: 88, altarCount: 7,
    enemies: ['mage', 'skeleton', 'orc', 'wolf'], elites: ['elite_orc', 'elite_slime'],
    miniBoss: 'mini_wraith', boss: 'void_herald',
    theme: {
      ground: 0x2a2048, groundAlt: 0x1a1038, sky: 0x100828, fog: 0x201040,
      ambient: 0x8060c0, sun: 0xaa88ff, crystals: true, clouds: true,
    },
  },
  {
    id: 'demon', name: 'Demon Gate', icon: '😈',
    description: 'Hellfire wind scours the road to the infernal gate.',
    difficulty: 7, waves: 6, mapWidth: 36, mapLength: 90, altarCount: 7,
    enemies: ['orc', 'mage', 'skeleton', 'goblin', 'wolf'], elites: ['elite_orc'],
    miniBoss: 'mini_golem', boss: 'demon_overlord',
    theme: {
      ground: 0x5a2820, groundAlt: 0x4a1810, sky: 0x401018, fog: 0x501828,
      ambient: 0xff8060, sun: 0xff6030, lava: true, rocks: true, pillars: true,
    },
  },
  {
    id: 'castle', name: 'Dark Castle', icon: '🏰',
    description: 'The royal corridor. Defeat the king beyond the throne gate.',
    difficulty: 7, waves: 6, mapWidth: 36, mapLength: 88, altarCount: 7,
    enemies: ['skeleton', 'orc', 'mage', 'goblin', 'wolf'], elites: ['elite_orc', 'elite_slime'],
    miniBoss: 'mini_wraith', boss: 'dark_king',
    theme: {
      ground: 0x4a4a58, groundAlt: 0x3a3a48, sky: 0x3a3550, fog: 0x4a4560,
      ambient: 0xb0a0d0, sun: 0xddccff, pillars: true, rocks: true,
    },
  },
  {
    id: 'colossus_path', name: 'Titan Road', icon: '🗿',
    description: 'A road of giants. The astral colossus seals the end.',
    difficulty: 8, waves: 6, mapWidth: 38, mapLength: 92, altarCount: 8,
    enemies: ['orc', 'mage', 'skeleton', 'wolf'], elites: ['elite_orc', 'elite_slime'],
    miniBoss: 'mini_golem', boss: 'astral_colossus',
    theme: {
      ground: 0x6a6a88, groundAlt: 0x5a5a78, sky: 0x4050a0, fog: 0x5060b0,
      ambient: 0xb0c0ff, sun: 0xdde8ff, pillars: true, crystals: true, rocks: true,
    },
  },
  {
    id: 'abyss', name: 'Eternal Abyss', icon: '🕳️',
    description: 'The final descent. Nothing waits beyond but the end.',
    difficulty: 8, waves: 7, mapWidth: 36, mapLength: 96, altarCount: 8,
    enemies: ['orc', 'mage', 'skeleton', 'wolf', 'goblin', 'slime'], elites: ['elite_orc', 'elite_slime'],
    miniBoss: 'mini_wraith', boss: 'abyss_sovereign',
    theme: {
      ground: 0x1a1020, groundAlt: 0x100818, sky: 0x080410, fog: 0x180820,
      ambient: 0x7040a0, sun: 0xaa44ff, crystals: true, pillars: true, lava: true,
    },
  },
];

export function getDungeon(id) {
  return DUNGEONS.find((d) => d.id === id) || DUNGEONS[0];
}

export function getMapBounds(dungeon) {
  const w = dungeon.mapWidth || dungeon.mapSize || 40;
  const l = dungeon.mapLength || dungeon.mapSize || 70;
  return {
    halfW: w * 0.5 - 1.5,
    halfL: l * 0.5 - 1.5,
    width: w,
    length: l,
    startZ: l * 0.5 - 8,
    endZ: -l * 0.5 + 10,
  };
}
