// Données des familles jouables, raretés et poids de tirage.
// Fichier de données pur : aucun import, aucune logique de jeu.

export const RARITIES = [
  { id: 0, key: 'common', name: 'Commun', weight: 45, color: '#9aa7b4', glow: 0x9aa7b4 },
  { id: 1, key: 'uncommon', name: 'Peu commun', weight: 25, color: '#5fd38d', glow: 0x5fd38d },
  { id: 2, key: 'rare', name: 'Rare', weight: 15, color: '#58a6ff', glow: 0x58a6ff },
  { id: 3, key: 'epic', name: 'Épique', weight: 9, color: '#b06bff', glow: 0xb06bff },
  { id: 4, key: 'legendary', name: 'Légendaire', weight: 5, color: '#ffb545', glow: 0xffb545 },
  { id: 5, key: 'mythic', name: 'Mythique', weight: 1, color: '#ff4d6d', glow: 0xff4d6d }
];

export const RARITY_WEIGHTS = [45, 25, 15, 9, 5, 1];

// Modèle de bonus complet, recopié pour chaque famille.
function bonus(over) {
  return Object.assign(
    {
      str: 0, def: 0, int: 0, agi: 0, luck: 0, magic: 0,
      hp: 0, mp: 0, sp: 0,
      dmgMult: 0, crit: 0, lifesteal: 0, moveSpeed: 0, hpRegen: 0,
      elemBonus: {}
    },
    over || {}
  );
}

export const FAMILIES = [
  // ---------------------------------------------------------------------------
  // COMMUN — 45 %
  // ---------------------------------------------------------------------------
  {
    id: 'humain',
    name: 'Humain',
    rarity: 0,
    color: 0xd9c7a3,
    desc: "Polyvalent et adaptable, l'humain excelle dans tous les arts sans jamais dépasser ses limites.",
    bonus: bonus({ str: 3, def: 2, int: 2, agi: 2, luck: 2, magic: 2, hp: 20, mp: 10, sp: 10, dmgMult: 0.03 }),
    passive: { name: 'Polyvalence', desc: '+2 dans toutes les caractéristiques, +20 PV, +10 PM et +3 % de dégâts.', key: 'none' },
    active: {
      name: 'Second Souffle',
      desc: 'Rend 15 % des PV maximum et 40 % de l’endurance.',
      cd: 25,
      type: 'heal',
      params: { healPercent: 0.15, staminaPercent: 0.4 }
    },
    ultimate: {
      name: 'Élan Héroïque',
      desc: 'Déchaîne une onde de choc de 8 m infligeant 4,2 fois les dégâts d’attaque.',
      cd: 45,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.2, color: 0xffd27a }
    }
  },
  {
    id: 'elfe',
    name: 'Elfe',
    rarity: 0,
    color: 0x7fe3a8,
    desc: "Peuple des forêts éternelles, les elfes lisent le flux de la magie comme un livre ouvert.",
    bonus: bonus({ int: 4, agi: 2, magic: 4, mp: 30, crit: 0.02, elemBonus: { nature: 0.1 } }),
    passive: { name: 'Affinité arcanique', desc: '+4 en Intelligence, +4 de maîtrise magique et +30 PM.', key: 'none' },
    active: {
      name: 'Sève de Lune',
      desc: 'Rend 18 % des PV maximum et 20 % des PM maximum.',
      cd: 24,
      type: 'heal',
      params: { healPercent: 0.18, manaPercent: 0.2 }
    },
    ultimate: {
      name: 'Pluie d’Étoiles Vertes',
      desc: 'Une salve de 8 projectiles de nature inflige 2,2 fois les dégâts de magie chacun.',
      cd: 40,
      type: 'projectile',
      params: { count: 8, spread: 1.4, dmgMult: 2.2, speed: 26, color: 0x7fe3a8, element: 'nature' }
    }
  },
  {
    id: 'nain',
    name: 'Nain',
    rarity: 0,
    color: 0xd08a4b,
    desc: "Forgerons et mineurs infatigables, les nains ont la pierre pour alliée et le fer pour serment.",
    bonus: bonus({ str: 3, def: 5, hp: 35, sp: 10, elemBonus: { earth: 0.1 } }),
    passive: { name: 'Peau de Roche', desc: '+5 en Défense et +35 PV.', key: 'none' },
    active: {
      name: 'Mur de Boucliers',
      desc: 'Un voile de pierre absorbe 18 % des PV maximum pendant 8 secondes.',
      cd: 28,
      type: 'shield',
      params: { percent: 0.18, duration: 8 }
    },
    ultimate: {
      name: 'Séisme du Tréfonds',
      desc: 'Fracasse le sol sur 8 m : 4 fois les dégâts d’attaque et étourdit 1,5 seconde.',
      cd: 45,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.0, color: 0xd08a4b, element: 'earth', stun: 1.5 }
    }
  },
  {
    id: 'orc',
    name: 'Orc',
    rarity: 0,
    color: 0x79b04a,
    desc: "La force brute coule dans leurs veines. Un orc ne recule jamais, il avance ou il tombe.",
    bonus: bonus({ str: 6, def: 2, hp: 25, dmgMult: 0.04 }),
    passive: { name: 'Rage Guerrière', desc: '+6 en Force et +4 % de dégâts.', key: 'none' },
    active: {
      name: 'Cri de Bataille',
      desc: 'Augmente les dégâts de 25 % pendant 8 secondes.',
      cd: 26,
      type: 'buff',
      params: { stat: 'dmg', value: 0.25, duration: 8, name: 'Cri de Bataille' }
    },
    ultimate: {
      name: 'Frénésie Sanglante',
      desc: 'Charge dévastatrice de 8 m : 4,5 fois les dégâts et 20 % de vol de vie.',
      cd: 44,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.5, color: 0x79b04a, lifesteal: 0.2 }
    }
  },
  {
    id: 'halfelin',
    name: 'Halfelin',
    rarity: 0,
    color: 0xe6b45c,
    desc: "Petits par la taille, immenses par la chance. Les halfelins trouvent toujours une pièce oubliée.",
    bonus: bonus({ luck: 6, agi: 3, hp: 15, crit: 0.04, moveSpeed: 0.04 }),
    passive: { name: 'Chance du Petit Peuple', desc: '+6 en Chance, +4 % de critique et +4 % de vitesse.', key: 'gold' },
    active: {
      name: 'Coup de Chance',
      desc: 'Augmente les chances de critique de 25 % pendant 8 secondes.',
      cd: 24,
      type: 'buff',
      params: { stat: 'crit', value: 0.25, duration: 8, name: 'Coup de Chance' }
    },
    ultimate: {
      name: 'Pluie de Pièces',
      desc: 'Lance 10 projectiles dorés infligeant 1,8 fois les dégâts d’attaque chacun.',
      cd: 38,
      type: 'projectile',
      params: { count: 10, spread: 1.8, dmgMult: 1.8, speed: 30, color: 0xffd76a }
    }
  },
  {
    id: 'gobelin',
    name: 'Gobelin',
    rarity: 0,
    color: 0x8fbf3f,
    desc: "Rusés et cupides, les gobelins survivent par la ruse et le commerce de tout ce qui brille.",
    bonus: bonus({ agi: 4, luck: 4, dmgMult: 0.04, moveSpeed: 0.06 }),
    passive: { name: 'Nez pour l’Or', desc: '+4 en Agilité, +4 % de dégâts et +6 % de vitesse.', key: 'gold' },
    active: {
      name: 'Coup en Douce',
      desc: 'Téléportation sournoise de 6 m infligeant 1,8 fois les dégâts d’attaque autour du point d’arrivée.',
      cd: 22,
      type: 'blink',
      params: { dist: 6, dmgMult: 1.8, radius: 3 }
    },
    ultimate: {
      name: 'Embuscade Gobeline',
      desc: 'Frappe en éventail : 7 projectiles infligeant 1,6 fois les dégâts d’attaque.',
      cd: 36,
      type: 'projectile',
      params: { count: 7, spread: 1.2, dmgMult: 1.6, speed: 32, color: 0x8fbf3f }
    }
  },
  {
    id: 'felin',
    name: 'Félin',
    rarity: 0,
    color: 0xf0a35e,
    desc: "Souples comme l'ombre et silencieux comme la nuit, les félins dansent autour de leurs proies.",
    bonus: bonus({ agi: 5, luck: 2, crit: 0.05, moveSpeed: 0.08 }),
    passive: { name: 'Réflexes Félins', desc: '+5 en Agilité, +5 % de critique et +8 % de vitesse.', key: 'dodge' },
    active: {
      name: 'Ruée Féline',
      desc: 'Rend 30 % de l’endurance et augmente la vitesse de 30 % pendant 6 secondes.',
      cd: 24,
      type: 'heal',
      params: { healPercent: 0.05, staminaPercent: 0.3 }
    },
    ultimate: {
      name: 'Danse des Griffes',
      desc: 'Tornade de griffes sur 7 m : 4 fois les dégâts d’attaque et +10 % de vitesse après.',
      cd: 42,
      type: 'aoe',
      params: { radius: 7, dmgMult: 4.0, color: 0xf0a35e }
    }
  },
  {
    id: 'gnome',
    name: 'Gnome',
    rarity: 0,
    color: 0x6fd6d6,
    desc: "Inventeurs passionnés, les gnomes mêlent mécanique et magie dans des gadgets improbables.",
    bonus: bonus({ int: 5, magic: 3, mp: 25, elemBonus: { arcane: 0.1 } }),
    passive: { name: 'Esprit Inventif', desc: '+5 en Intelligence, +3 de maîtrise magique et +25 PM.', key: 'mana_regen' },
    active: {
      name: 'Tonic Arcanique',
      desc: 'Rend 30 % des PM maximum et 10 % des PV maximum.',
      cd: 26,
      type: 'heal',
      params: { healPercent: 0.1, manaPercent: 0.3 }
    },
    ultimate: {
      name: 'Décharge Surnuméraire',
      desc: 'Orbe instable : onde arcane de 7 m infligeant 4,4 fois les dégâts d’attaque.',
      cd: 42,
      type: 'aoe',
      params: { radius: 7, dmgMult: 4.4, color: 0x6fd6d6, element: 'arcane' }
    }
  },

  // ---------------------------------------------------------------------------
  // PEU COMMUN — 25 %
  // ---------------------------------------------------------------------------
  {
    id: 'loupgarou',
    name: 'Loup-Garou',
    rarity: 1,
    color: 0xb98a5a,
    desc: "La malédiction de la lune aiguise ses sens et décuple la férocité de ses crocs.",
    bonus: bonus({ str: 5, agi: 3, hp: 30, dmgMult: 0.05, crit: 0.04, moveSpeed: 0.06 }),
    passive: { name: 'Instinct du Prédateur', desc: '+5 en Force, +4 % de critique et +6 % de vitesse.', key: 'none' },
    active: {
      name: 'Hurlement',
      desc: 'Augmente les dégâts de 30 % pendant 8 secondes.',
      cd: 26,
      type: 'buff',
      params: { stat: 'dmg', value: 0.3, duration: 8, name: 'Hurlement' }
    },
    ultimate: {
      name: 'Lune Sanglante',
      desc: 'Morsure frénétique sur 8 m : 4,8 fois les dégâts d’attaque et 15 % de vol de vie.',
      cd: 44,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.8, color: 0xb98a5a, lifesteal: 0.15 }
    }
  },
  {
    id: 'homme_poisson',
    name: 'Homme-Poisson',
    rarity: 1,
    color: 0x49b7d6,
    desc: "Habitant des récifs profonds, il commande aux vagues et respire l'énergie des océans.",
    bonus: bonus({ def: 3, agi: 3, hp: 25, mp: 20, elemBonus: { water: 0.2, ice: 0.08 } }),
    passive: { name: 'Écailles Marines', desc: '+3 en Défense, +20 % aux dégâts d’eau et +25 PV.', key: 'elem' },
    active: {
      name: 'Écume Vivifiante',
      desc: 'Rend 20 % des PV maximum et 15 % des PM maximum.',
      cd: 24,
      type: 'heal',
      params: { healPercent: 0.2, manaPercent: 0.15 }
    },
    ultimate: {
      name: 'Vague Déferlante',
      desc: 'Lame d’eau de 8 m infligeant 4,5 fois les dégâts d’attaque et projetant les ennemis.',
      cd: 42,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.5, color: 0x49b7d6, element: 'water' }
    }
  },
  {
    id: 'sylvestre',
    name: 'Sylvestre',
    rarity: 1,
    color: 0x6bbf6b,
    desc: "Créature née de la sève et des racines, elle se régénère au rythme des saisons.",
    bonus: bonus({ int: 2, def: 2, hp: 30, hpRegen: 0.8, elemBonus: { nature: 0.2 } }),
    passive: { name: 'Sève Vivante', desc: 'Régénère 0,8 PV par seconde et +20 % aux dégâts de nature.', key: 'regen' },
    active: {
      name: 'Écorce Protectrice',
      desc: 'Absorbe 20 % des PV maximum pendant 8 secondes.',
      cd: 27,
      type: 'shield',
      params: { percent: 0.2, duration: 8 }
    },
    ultimate: {
      name: 'Ronces Éveillées',
      desc: 'Les ronces jaillissent sur 8 m : 4,3 fois les dégâts d’attaque, 15 % de soin et étourdit 1 seconde.',
      cd: 44,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.3, color: 0x6bbf6b, element: 'nature', stun: 1.0, healPercent: 0.15 }
    }
  },
  {
    id: 'forgeron',
    name: 'Forgeron',
    rarity: 1,
    color: 0xe07a3f,
    desc: "Le marteau à la main et la forge dans le sang, il transforme le minerai en légende.",
    bonus: bonus({ str: 3, def: 5, hp: 35, sp: 10, elemBonus: { earth: 0.15 } }),
    passive: { name: 'Maître de la Forge', desc: '+5 en Défense, +35 PV et +15 % aux dégâts de terre.', key: 'craft' },
    active: {
      name: 'Trempe de Fer',
      desc: 'Absorbe 22 % des PV maximum pendant 8 secondes.',
      cd: 28,
      type: 'shield',
      params: { percent: 0.22, duration: 8 }
    },
    ultimate: {
      name: 'Enclume Céleste',
      desc: 'Onde de choc de 8 m : 4,6 fois les dégâts d’attaque et étourdit 1,5 seconde.',
      cd: 46,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.6, color: 0xe07a3f, element: 'earth', stun: 1.5 }
    }
  },
  {
    id: 'nomade',
    name: 'Nomade',
    rarity: 1,
    color: 0xd9b36c,
    desc: "Marcheur des dunes et des routes oubliées, il porte sa maison dans son cœur et sa gourde à la ceinture.",
    bonus: bonus({ agi: 4, def: 2, sp: 25, moveSpeed: 0.07, hp: 20 }),
    passive: { name: 'Endurance du Désert', desc: '+25 d’Endurance et +7 % de vitesse.', key: 'none' },
    active: {
      name: 'Coup de Fouet du Vent',
      desc: 'Rend 35 % de l’endurance et augmente la vitesse de 25 % pendant 7 secondes.',
      cd: 24,
      type: 'heal',
      params: { healPercent: 0.08, staminaPercent: 0.35 }
    },
    ultimate: {
      name: 'Tempête de Sable',
      desc: 'Tourbillon de sable sur 8 m : 4,2 fois les dégâts d’attaque et étourdit 1 seconde.',
      cd: 43,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.2, color: 0xd9b36c, element: 'wind', stun: 1.0 }
    }
  },
  {
    id: 'cambion',
    name: 'Cambion',
    rarity: 1,
    color: 0xe0503a,
    desc: "Mi-mortel, mi-démon, le cambion porte une braise infernale qui ne s'éteint jamais.",
    bonus: bonus({ int: 3, str: 2, magic: 3, crit: 0.04, elemBonus: { fire: 0.18, dark: 0.08 } }),
    passive: { name: 'Braise Intérieure', desc: '+18 % aux dégâts de feu et +8 % aux dégâts de ténèbres.', key: 'elem' },
    active: {
      name: 'Brasier Soudain',
      desc: 'Explosion de feu de 5 m infligeant 2,2 fois les dégâts d’attaque.',
      cd: 22,
      type: 'aoe',
      params: { radius: 5, dmgMult: 2.2, color: 0xe0503a, element: 'fire' }
    },
    ultimate: {
      name: 'Pluie de Braises',
      desc: '8 projectiles enflammés infligent 2 fois les dégâts d’attaque chacun.',
      cd: 40,
      type: 'projectile',
      params: { count: 8, spread: 1.5, dmgMult: 2.0, speed: 26, color: 0xff6a2a, element: 'fire' }
    }
  },
  {
    id: 'ecailleux',
    name: 'Écailleux',
    rarity: 1,
    color: 0x5f9e7a,
    desc: "Descendant lointain des grands reptiles, sa carapace encaisse les coups comme une forteresse.",
    bonus: bonus({ def: 8, hp: 50, str: 2, elemBonus: { earth: 0.1 } }),
    passive: { name: 'Carapace Écailleuse', desc: '+8 en Défense et +50 PV.', key: 'none' },
    active: {
      name: 'Carapace Blindée',
      desc: 'Absorbe 24 % des PV maximum pendant 9 secondes.',
      cd: 29,
      type: 'shield',
      params: { percent: 0.24, duration: 9 }
    },
    ultimate: {
      name: 'Queue Fracassante',
      desc: 'Balayage sur 8 m : 4,4 fois les dégâts d’attaque et étourdit 1,2 seconde.',
      cd: 45,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.4, color: 0x5f9e7a, element: 'earth', stun: 1.2 }
    }
  },

  // ---------------------------------------------------------------------------
  // RARE — 15 %
  // ---------------------------------------------------------------------------
  {
    id: 'vampire',
    name: 'Vampire',
    rarity: 2,
    color: 0xb0203a,
    desc: "Immortel assoiffé, il transforme le sang de ses ennemis en force vitale.",
    bonus: bonus({ agi: 4, int: 4, magic: 2, lifesteal: 0.05, hp: 30, elemBonus: { blood: 0.2, dark: 0.1 } }),
    passive: { name: 'Soif Éternelle', desc: '5 % de vol de vie sur tous les dégâts infligés.', key: 'lifesteal' },
    active: {
      name: 'Baiser du Sang',
      desc: 'Draine 20 % des PV maximum et inflige 2,4 fois les dégâts d’attaque sur 6 m.',
      cd: 23,
      type: 'aoe',
      params: { radius: 6, dmgMult: 2.4, color: 0xb0203a, element: 'blood', healPercent: 0.2 }
    },
    ultimate: {
      name: 'Festin Écarlate',
      desc: 'Explosion de sang sur 8 m : 5,2 fois les dégâts d’attaque et 30 % de vol de vie.',
      cd: 42,
      type: 'aoe',
      params: { radius: 8, dmgMult: 5.2, color: 0xb0203a, element: 'blood', lifesteal: 0.3 }
    }
  },
  {
    id: 'kitsune',
    name: 'Kitsune',
    rarity: 2,
    color: 0xff8fc7,
    desc: "Renard à neuf queues, le kitsune tisse des illusions que même les dieux confondent.",
    bonus: bonus({ agi: 6, luck: 4, moveSpeed: 0.1, crit: 0.06, elemBonus: { wind: 0.15 } }),
    passive: { name: 'Illusion Renarde', desc: '+10 % de vitesse et +6 % de critique.', key: 'dodge' },
    active: {
      name: 'Feu Follet',
      desc: 'Téléportation de 8 m qui libère une onde d’illusion de 3 m (1,8 fois les dégâts d’attaque).',
      cd: 22,
      type: 'blink',
      params: { dist: 8, dmgMult: 1.8, radius: 3 }
    },
    ultimate: {
      name: 'Danse des Neuf Queues',
      desc: '9 projectiles spectraux infligent 2 fois les dégâts d’attaque chacun.',
      cd: 40,
      type: 'projectile',
      params: { count: 9, spread: 1.8, dmgMult: 2.0, speed: 28, color: 0xff8fc7, element: 'wind' }
    }
  },
  {
    id: 'esprit',
    name: 'Esprit',
    rarity: 2,
    color: 0x8fd8ff,
    desc: "Âme libérée de son enveloppe, l'esprit glisse dans le vent et boit la mana du monde.",
    bonus: bonus({ int: 4, agi: 5, magic: 3, mp: 40, moveSpeed: 0.12, hpRegen: 0.4 }),
    passive: { name: 'Lévitation', desc: '+12 % de vitesse et +40 PM.', key: 'mana_regen' },
    active: {
      name: 'Lien Éthéré',
      desc: 'Rend 15 % des PV et 30 % des PM maximum.',
      cd: 25,
      type: 'heal',
      params: { healPercent: 0.15, manaPercent: 0.3 }
    },
    ultimate: {
      name: 'Tempête Éthérée',
      desc: 'Explosion d’énergie de 8 m : 5 fois les dégâts d’attaque et étourdit 1 seconde.',
      cd: 44,
      type: 'aoe',
      params: { radius: 8, dmgMult: 5.0, color: 0x8fd8ff, element: 'arcane', stun: 1.0 }
    }
  },
  {
    id: 'mort_vivant',
    name: 'Mort-Vivant',
    rarity: 2,
    color: 0x8a9a5b,
    desc: "La mort n'est qu'un début. Le mort-vivant avance, encore et encore, porté par la nécromancie.",
    bonus: bonus({ def: 5, int: 3, hp: 60, magic: 2, elemBonus: { dark: 0.18 } }),
    passive: { name: 'Ténacité d’Outre-Tombe', desc: 'Survit une fois à un coup mortel et récupère 30 % des PV (60 s de recharge).', key: 'once_survive' },
    active: {
      name: 'Voile d’Os',
      desc: 'Absorbe 22 % des PV maximum pendant 9 secondes.',
      cd: 28,
      type: 'shield',
      params: { percent: 0.22, duration: 9 }
    },
    ultimate: {
      name: 'Ronde Macabre',
      desc: 'Éclat nécrotique sur 8 m : 4,8 fois les dégâts d’attaque, 15 % de soin et étourdit 1,2 seconde.',
      cd: 45,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.8, color: 0x8a9a5b, element: 'dark', stun: 1.2, healPercent: 0.15 }
    }
  },
  {
    id: 'loup_eclair',
    name: 'Loup-Éclair',
    rarity: 2,
    color: 0x6fc8ff,
    desc: "Sa fourrure crépite de foudre. On l'entend rugir après avoir vu l'éclair frapper.",
    bonus: bonus({ agi: 6, str: 3, moveSpeed: 0.12, crit: 0.05, elemBonus: { lightning: 0.2 } }),
    passive: { name: 'Célérité Foudroyante', desc: '+12 % de vitesse et +20 % aux dégâts de foudre.', key: 'elem' },
    active: {
      name: 'Ruée Éclair',
      desc: 'Téléportation fulgurante de 8 m infligeant 2 fois les dégâts d’attaque sur 3 m.',
      cd: 21,
      type: 'blink',
      params: { dist: 8, dmgMult: 2.0, radius: 3 }
    },
    ultimate: {
      name: 'Charge Foudroyante',
      desc: 'Onde électrique sur 8 m : 5 fois les dégâts d’attaque et étourdit 1,5 seconde.',
      cd: 42,
      type: 'aoe',
      params: { radius: 8, dmgMult: 5.0, color: 0x6fc8ff, element: 'lightning', stun: 1.5 }
    }
  },
  {
    id: 'golem',
    name: 'Golem',
    rarity: 2,
    color: 0x9b8d7a,
    desc: "Créature de pierre animée par une rune antique, le golem ne bronche pas sous les coups.",
    bonus: bonus({ def: 15, hp: 90, str: 4, moveSpeed: -0.04, elemBonus: { earth: 0.2 } }),
    passive: { name: 'Corps de Pierre', desc: '+15 en Défense, +90 PV et +20 % aux dégâts de terre.', key: 'none' },
    active: {
      name: 'Peau de Granit',
      desc: 'Absorbe 25 % des PV maximum pendant 9 secondes.',
      cd: 29,
      type: 'shield',
      params: { percent: 0.25, duration: 9 }
    },
    ultimate: {
      name: 'Écrasement Tectonique',
      desc: 'Frappe le sol sur 8 m : 4,6 fois les dégâts d’attaque et étourdit 1,5 seconde.',
      cd: 46,
      type: 'aoe',
      params: { radius: 8, dmgMult: 4.6, color: 0x9b8d7a, element: 'earth', stun: 1.5 }
    }
  },

  // ---------------------------------------------------------------------------
  // ÉPIQUE — 9 %
  // ---------------------------------------------------------------------------
  {
    id: 'ange',
    name: 'Ange',
    rarity: 3,
    color: 0xffe9a8,
    desc: "Messager des cieux, l'ange manie la lumière sacrée avec une grâce infinie.",
    bonus: bonus({ int: 6, magic: 6, mp: 50, hp: 20, hpRegen: 0.5, elemBonus: { light: 0.25 } }),
    passive: { name: 'Grâce Céleste', desc: '+25 % aux dégâts de lumière et 0,5 PV régénéré par seconde.', key: 'regen' },
    active: {
      name: 'Bénédiction',
      desc: 'Rend 15 % des PV maximum et 25 % des PM maximum.',
      cd: 24,
      type: 'heal',
      params: { healPercent: 0.15, manaPercent: 0.25 }
    },
    ultimate: {
      name: 'Jugement du Ciel',
      desc: '8 lances de lumière infligent 2,2 fois les dégâts d’attaque chacune.',
      cd: 40,
      type: 'projectile',
      params: { count: 8, spread: 1.6, dmgMult: 2.2, speed: 30, color: 0xffe9a8, element: 'light', pierce: 2 }
    }
  },
  {
    id: 'demon',
    name: 'Démon',
    rarity: 3,
    color: 0xff3b3b,
    desc: "Seigneur des abysses, le démon tire sa puissance du chaos et de la souffrance.",
    bonus: bonus({ str: 6, int: 5, dmgMult: 0.12, crit: 0.06, elemBonus: { dark: 0.22, fire: 0.12 } }),
    passive: { name: 'Colère Abyssale', desc: '+12 % de dégâts infligés et +6 % de critique.', key: 'none' },
    active: {
      name: 'Explosion Infernale',
      desc: 'Explosion de feu de 6 m infligeant 2,6 fois les dégâts d’attaque.',
      cd: 24,
      type: 'aoe',
      params: { radius: 6, dmgMult: 2.6, color: 0xff3b3b, element: 'fire' }
    },
    ultimate: {
      name: 'Cataclysme Abyssal',
      desc: 'Déferlante de flammes noires sur 9 m : 5,8 fois les dégâts d’attaque.',
      cd: 43,
      type: 'aoe',
      params: { radius: 9, dmgMult: 5.8, color: 0xff3b3b, element: 'dark', lifesteal: 0.1 }
    }
  },
  {
    id: 'dragonkin',
    name: 'Dragonkin',
    rarity: 3,
    color: 0xff7a2f,
    desc: "Héritier du sang des dragons, il porte la tempête et le feu dans ses veines.",
    bonus: bonus({ str: 5, int: 5, magic: 5, def: 4, hp: 50, elemBonus: { fire: 0.2, ice: 0.12, lightning: 0.2 } }),
    passive: { name: 'Sang Draconique', desc: '+20 % aux dégâts de feu et de foudre, +12 % de glace.', key: 'elem' },
    active: {
      name: 'Souffle Draconique',
      desc: 'Cône de flammes de 5 projectiles de 4 m infligeant 1,6 fois les dégâts d’attaque.',
      cd: 23,
      type: 'aoe',
      params: { radius: 5, dmgMult: 2.5, color: 0xff7a2f, element: 'fire' }
    },
    ultimate: {
      name: 'Colère du Dragon',
      desc: 'Déluge élémentaire de 7 projectiles infligent 2,3 fois les dégâts d’attaque.',
      cd: 41,
      type: 'projectile',
      params: { count: 7, spread: 1.3, dmgMult: 2.3, speed: 28, color: 0xff7a2f, element: 'fire', pierce: 2 }
    }
  },
  {
    id: 'phenix',
    name: 'Phénix',
    rarity: 3,
    color: 0xffa63a,
    desc: "Oiseau de feu immortel, le phénix renaît de ses cendres plus fort qu'avant.",
    bonus: bonus({ int: 5, magic: 5, hp: 40, mp: 30, hpRegen: 0.6, crit: 0.05, elemBonus: { fire: 0.2, light: 0.12 } }),
    passive: { name: 'Renaissance', desc: 'Survit une fois à un coup mortel et renaît avec 35 % des PV (60 s de recharge).', key: 'once_survive' },
    active: {
      name: 'Brasier Reconstituant',
      desc: 'Rend 18 % des PV maximum et purge la fatigue (endurance 30 %).',
      cd: 24,
      type: 'heal',
      params: { healPercent: 0.18, staminaPercent: 0.3 }
    },
    ultimate: {
      name: 'Pluie de Météores',
      desc: '6 météores de feu infligent 1,9 fois les dégâts d’attaque chacun.',
      cd: 42,
      type: 'projectile',
      params: { count: 6, spread: 1.4, dmgMult: 1.9, speed: 24, color: 0xffa63a, element: 'fire', pierce: 1 }
    }
  },
  {
    id: 'geant',
    name: 'Géant',
    rarity: 3,
    color: 0xb8a27a,
    desc: "Sa stature défie les montagnes. Chaque pas de géant fait trembler le sol.",
    bonus: bonus({ str: 12, def: 8, hp: 150, sp: 20, dmgMult: 0.05 }),
    passive: { name: 'Force Colossale', desc: '+12 en Force, +8 en Défense et +150 PV.', key: 'none' },
    active: {
      name: 'Peau de Titan',
      desc: 'Absorbe 26 % des PV maximum pendant 9 secondes.',
      cd: 29,
      type: 'shield',
      params: { percent: 0.26, duration: 9 }
    },
    ultimate: {
      name: 'Coup de Masse Sismique',
      desc: 'Impact sur 9 m : 5,4 fois les dégâts d’attaque et étourdit 1,8 seconde.',
      cd: 47,
      type: 'aoe',
      params: { radius: 9, dmgMult: 5.4, color: 0xb8a27a, stun: 1.8 }
    }
  },

  // ---------------------------------------------------------------------------
  // LÉGENDAIRE — 5 %
  // ---------------------------------------------------------------------------
  {
    id: 'titan',
    name: 'Titan',
    rarity: 4,
    color: 0xffc04d,
    desc: "Être primordial antérieur aux dieux, le titan porte le poids du monde sur ses épaules.",
    bonus: bonus({ str: 12, def: 25, hp: 180, sp: 30, dmgMult: 0.08, hpRegen: 0.6, elemBonus: { earth: 0.25 } }),
    passive: { name: 'Éternité Minérale', desc: '+25 en Défense, +180 PV et 0,6 PV régénéré par seconde.', key: 'regen' },
    active: {
      name: 'Forteresse Vivante',
      desc: 'Absorbe 30 % des PV maximum pendant 10 secondes.',
      cd: 30,
      type: 'shield',
      params: { percent: 0.3, duration: 10 }
    },
    ultimate: {
      name: 'Colère du Titan',
      desc: 'Séisme dévastateur sur 10 m : 6,4 fois les dégâts d’attaque, étourdit 2 secondes et rend 12 % des PV.',
      cd: 48,
      type: 'aoe',
      params: { radius: 10, dmgMult: 6.4, color: 0xffc04d, element: 'earth', stun: 2.0, healPercent: 0.12 }
    }
  },
  {
    id: 'astral',
    name: 'Astral',
    rarity: 4,
    color: 0xb18cff,
    desc: "Né des étoiles lointaines, l'Astral plie l'énergie du cosmos et l'espace lui-même.",
    bonus: bonus({ int: 10, magic: 10, agi: 5, mp: 100, crit: 0.08, moveSpeed: 0.08, elemBonus: { arcane: 0.35, gravity: 0.2 } }),
    passive: { name: 'Harmonie Cosmique', desc: '+10 de maîtrise magique, +100 PM et +35 % aux dégâts arcaniques.', key: 'mana_regen' },
    active: {
      name: 'Translation Astrale',
      desc: 'Téléportation de 10 m qui explose sur 3 m pour 2,2 fois les dégâts d’attaque.',
      cd: 21,
      type: 'blink',
      params: { dist: 10, dmgMult: 2.2, radius: 3 }
    },
    ultimate: {
      name: 'Pluie d’Étoiles',
      desc: '10 éclats arcaniques infligent 2,4 fois les dégâts d’attaque chacun.',
      cd: 40,
      type: 'projectile',
      params: { count: 10, spread: 1.8, dmgMult: 2.4, speed: 32, color: 0xb18cff, element: 'arcane', pierce: 2 }
    }
  },
  {
    id: 'souverain_draconique',
    name: 'Souverain Draconique',
    rarity: 4,
    color: 0xff5a1f,
    desc: "Roi des dragons anciens, son rugissement fait plier tous les éléments.",
    bonus: bonus({ str: 10, int: 8, magic: 8, def: 8, hp: 120, dmgMult: 0.2, crit: 0.07, elemBonus: { fire: 0.3, ice: 0.15, lightning: 0.3, wind: 0.15 } }),
    passive: { name: 'Couronne Élémentaire', desc: '+20 % de dégâts infligés et puissance élémentaire accrue.', key: 'elem' },
    active: {
      name: 'Rugissement Royal',
      desc: 'Augmente les dégâts de 35 % pendant 8 secondes.',
      cd: 26,
      type: 'buff',
      params: { stat: 'dmg', value: 0.35, duration: 8, name: 'Rugissement Royal' }
    },
    ultimate: {
      name: 'Apocalypse Draconique',
      desc: 'Déferlante de feu et d’orage sur 10 m : 6,6 fois les dégâts d’attaque.',
      cd: 46,
      type: 'aoe',
      params: { radius: 10, dmgMult: 6.6, color: 0xff5a1f, element: 'fire', stun: 1.2 }
    }
  },

  // ---------------------------------------------------------------------------
  // MYTHIQUE — 1 %
  // ---------------------------------------------------------------------------
  {
    id: 'primordial',
    name: 'Primordial',
    rarity: 5,
    color: 0xff2f7a,
    desc: "Entité issue de l'aube des temps, le Primordial précède la matière et le vide dont tout est né.",
    bonus: bonus({ str: 12, def: 12, int: 12, agi: 12, luck: 10, magic: 12, hp: 220, mp: 120, sp: 40, dmgMult: 0.25, crit: 0.1, lifesteal: 0.05, moveSpeed: 0.08, hpRegen: 1.2 }),
    passive: { name: 'Avant Toute Chose', desc: '+12 dans toutes les caractéristiques, +25 % de dégâts et 1,2 PV régénéré par seconde.', key: 'regen' },
    active: {
      name: 'Décret Originel',
      desc: 'Rend 25 % des PV, 30 % des PM et 40 % de l’endurance.',
      cd: 24,
      type: 'heal',
      params: { healPercent: 0.25, manaPercent: 0.3, staminaPercent: 0.4 }
    },
    ultimate: {
      name: 'Genèse et Fin',
      desc: 'Cataclysme primordial sur 11 m : 8 fois les dégâts d’attaque, étourdit 2 secondes et rend 15 % des PV.',
      cd: 50,
      type: 'aoe',
      params: { radius: 11, dmgMult: 8.0, color: 0xff2f7a, stun: 2.0, healPercent: 0.15 }
    }
  },
  {
    id: 'etoile_vivante',
    name: 'Étoile Vivante',
    rarity: 5,
    color: 0xffe066,
    desc: "Une étoile tombée du firmament s'est éveillée. Son cœur brûle d'une lumière qui ne connaît pas la nuit.",
    bonus: bonus({ int: 14, agi: 8, luck: 12, magic: 12, mp: 150, hp: 120, dmgMult: 0.3, crit: 0.12, moveSpeed: 0.1, hpRegen: 1.5, elemBonus: { light: 0.3, gravity: 0.25, arcane: 0.2 } }),
    passive: { name: 'Lumière Éternelle', desc: '+30 % de dégâts infligés, 1,5 PV régénéré par seconde et +12 % de critique.', key: 'regen' },
    active: {
      name: 'Supernova Naissante',
      desc: 'Explosion stellaire sur 6 m infligeant 2,8 fois les dégâts d’attaque et rend 12 % des PV.',
      cd: 23,
      type: 'aoe',
      params: { radius: 6, dmgMult: 2.8, color: 0xffe066, element: 'light', healPercent: 0.12 }
    },
    ultimate: {
      name: 'Crépuscule Stellaire',
      desc: 'Pluie de 12 éclats d’étoile infligeant 2,6 fois les dégâts d’attaque chacun.',
      cd: 42,
      type: 'projectile',
      params: { count: 12, spread: 2.0, dmgMult: 2.6, speed: 34, color: 0xffe066, element: 'light', pierce: 2 }
    }
  }
];

export function getFamily(id) {
  return FAMILIES.find((f) => f.id === id) || FAMILIES[0];
}
