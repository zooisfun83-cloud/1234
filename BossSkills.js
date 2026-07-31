/** Boss skill metadata — unique names + FX colors */

export const BOSS_SKILLS = {
  // Shared basics (still visually distinct via color)
  slam: { name: 'Ground Slam', color: 0xff4422 },
  dash_strike: { name: 'Rush Strike', color: 0xff8866 },
  teleport_strike: { name: 'Blink Strike', color: 0xcc66ff },

  // Nature / forest
  vine_snare: { name: 'Vine Snare', color: 0x44aa44 },
  spore_burst: { name: 'Spore Burst', color: 0x88ff66 },
  thorn_barrage: { name: 'Thorn Barrage', color: 0x66aa33 },
  canopy_crush: { name: 'Canopy Crush', color: 0x2a8a3a },

  // Horror / spider / cave
  web_trap: { name: 'Web Trap', color: 0xddddee },
  venom_spit: { name: 'Venom Spit', color: 0x88ff44 },
  egg_sac: { name: 'Egg Sac', color: 0xaa66cc },
  screech: { name: 'Terror Screech', color: 0xff44aa },
  tentacle_lash: { name: 'Tentacle Lash', color: 0x6644aa },

  // Water / swamp / coral
  tidal_crash: { name: 'Tidal Crash', color: 0x44aadd },
  whirlpool: { name: 'Whirlpool', color: 0x2288cc },
  poison_mire: { name: 'Poison Mire', color: 0x66aa33 },
  hydra_breath: { name: 'Triple Breath', color: 0x55cc77 },

  // Desert
  sandstorm: { name: 'Sandstorm', color: 0xe8c878 },
  scarab_swarm: { name: 'Scarab Swarm', color: 0xccaa44 },
  desert_tomb: { name: 'Desert Tomb', color: 0xd4b060 },
  curse_beam: { name: 'Curse Beam', color: 0xaa66ff },

  // Stone / ruins / iron
  rock_fall: { name: 'Rock Fall', color: 0x888888 },
  quake_stomp: { name: 'Quake Stomp', color: 0xaa7744 },
  stone_barrage: { name: 'Stone Barrage', color: 0x9a8a70 },
  iron_volley: { name: 'Iron Volley', color: 0xa0b0c8 },
  shield_bash: { name: 'Shield Bash', color: 0x778899 },

  // Ice / moon / crystal
  blizzard: { name: 'Blizzard', color: 0xaaddff },
  ice_shards: { name: 'Ice Shards', color: 0x88ccff },
  freeze_slam: { name: 'Freeze Slam', color: 0x66eeff },
  ice_lance: { name: 'Ice Lance', color: 0xccf0ff },
  prism_beam: { name: 'Prism Beam', color: 0xff88ee },
  crystal_nova: { name: 'Crystal Nova', color: 0xaa88ff },
  moon_song: { name: 'Moon Song', color: 0x88aaff },

  // Fire / magma / demon
  lava_pool: { name: 'Lava Pool', color: 0xff4400 },
  eruption: { name: 'Eruption', color: 0xff6622 },
  fire_breath: { name: 'Fire Breath', color: 0xff8800 },
  meteor_rain: { name: 'Meteor Rain', color: 0xff2200 },
  hellfire_ring: { name: 'Hellfire Ring', color: 0xff3300 },

  // Lightning / sky / fairy
  chain_lightning: { name: 'Chain Lightning', color: 0xffee66 },
  thunder_clap: { name: 'Thunder Clap', color: 0x88aaff },
  heaven_ray: { name: 'Heaven Ray', color: 0xffe8aa },
  feather_storm: { name: 'Feather Storm', color: 0xfff6d0 },
  fairy_dust: { name: 'Fairy Dust', color: 0xffaaff },
  pixie_barrage: { name: 'Pixie Barrage', color: 0xddaaff },

  // Undead / shadow / void
  bone_spiral: { name: 'Bone Spiral', color: 0xf0e8d0 },
  death_bolt: { name: 'Death Bolt', color: 0x66ffaa },
  shadow_blades: { name: 'Shadow Blades', color: 0x7744aa },
  scythe_sweep: { name: 'Scythe Sweep', color: 0x442266 },
  void_nova: { name: 'Void Nova', color: 0x6622aa },
  void_rift: { name: 'Void Rift', color: 0x440066 },
  abyss_collapse: { name: 'Abyss Collapse', color: 0x220033 },

  // Clockwork / plague / blood / mirror
  gear_crush: { name: 'Gear Crush', color: 0xccaa66 },
  spring_trap: { name: 'Spring Trap', color: 0xbbaa77 },
  toxic_cloud: { name: 'Toxic Cloud', color: 0x88cc44 },
  plague_rain: { name: 'Plague Rain', color: 0x66aa22 },
  blood_rite: { name: 'Blood Rite', color: 0xaa1122 },
  crimson_wave: { name: 'Crimson Wave', color: 0xcc2244 },
  mirror_split: { name: 'Mirror Split', color: 0xa0c0d0 },
  reflect_shard: { name: 'Reflect Shard', color: 0xd0e8f0 },

  // Jungle idol
  idol_curse: { name: 'Idol Curse', color: 0x44aa66 },
  jade_pulse: { name: 'Jade Pulse', color: 0x33cc88 },

  // Summons
  summon_slimes: { name: 'Summon Slimes', color: 0x44cc66 },
  mummy_summon: { name: 'Raise Mummies', color: 0xccaa66 },
  summon_knights: { name: 'Summon Knights', color: 0x8888aa },
  egg_sac_summon: { name: 'Hatch Brood', color: 0xaa66cc },
  astral_orbs: { name: 'Astral Orbs', color: 0x6688ff },
  root_wave: { name: 'Root Wave', color: 0x3a8a3a },
};

export function skillMeta(id) {
  return BOSS_SKILLS[id] || { name: id, color: 0xff6688 };
}
