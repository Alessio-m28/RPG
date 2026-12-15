// Arcane Realms — Données des 12 éléments et de leurs 48 sorts
// Chaque élément possède 4 sorts : basique (tier 0), avancé (1), avancé supérieur (2), ultime (3).

export const ELEMENT_IDS = [
  'fire', 'water', 'ice', 'lightning', 'wind', 'earth',
  'light', 'dark', 'nature', 'blood', 'arcane', 'gravity'
];

export const ELEMENTS = {
  // ------------------------------------------------------------------- FEU
  fire: {
    id: 'fire', name: 'Feu', color: 0xff6a2a, css: '#ff6a2a', icon: '🔥',
    desc: "La magie de la destruction brute. Le feu brûle les ennemis et réagit violemment à l’eau, au vent et à la terre.",
    strongAgainst: 'Efficace contre les créatures de glace, de nature et les essaims.',
    spells: [
      { id: 'fire_1', name: 'Boule de feu', tier: 0, desc: 'Lance une boule de feu qui explose à l’impact et embrase la cible.', mana: 12, cd: 0.7, type: 'projectile', params: { dmgMult: 1.3, speed: 28, radius: 0.45, pierce: 1, explodeRadius: 2.4, color: 0xff6a2a, status: 'burning' } },
      { id: 'fire_2', name: 'Explosion', tier: 1, desc: 'Fait détoner une charge de feu à l’endroit visé.', mana: 26, cd: 2.0, type: 'aoe', params: { radius: 4.5, dmgMult: 2.4, color: 0xff8a3a, target: 'aim', knockback: 3 } },
      { id: 'fire_3', name: 'Mur de flammes', tier: 2, desc: 'Dresse un rideau de feu qui brûle longuement la zone.', mana: 38, cd: 9, type: 'zone', params: { radius: 3.5, duration: 6, tickInterval: 0.5, dmgMult: 0.55, color: 0xff6a2a, status: 'burning' } },
      { id: 'fire_4', name: 'Météore', tier: 3, desc: 'Ultime : trois météores s’écrasent sur la zone visée.', mana: 85, cd: 32, type: 'meteor', params: { count: 3, radius: 4, dmgMult: 7.5, delay: 1.1, color: 0xff5a1a } }
    ]
  },

  // ------------------------------------------------------------------- EAU
  water: {
    id: 'water', name: 'Eau', color: 0x3aa0ff, css: '#3aa0ff', icon: '💧',
    desc: "La magie fluide et adaptative. L’eau mouille les ennemis et prépare des réactions dévastatrices avec la foudre et la glace.",
    strongAgainst: 'Efficace contre les créatures de feu et de terre.',
    spells: [
      { id: 'water_1', name: "Jet d'eau", tier: 0, desc: 'Un jet d’eau perçant qui mouille les ennemis.', mana: 10, cd: 0.6, type: 'projectile', params: { dmgMult: 1.2, speed: 30, radius: 0.45, pierce: 2, color: 0x3aa0ff, status: 'wet' } },
      { id: 'water_2', name: 'Vague', tier: 1, desc: 'Une vague de choc projette les ennemis de la zone.', mana: 24, cd: 2.0, type: 'aoe', params: { radius: 5, dmgMult: 2.2, color: 0x3aa0ff, target: 'aim', knockback: 4 } },
      { id: 'water_3', name: "Prison d'eau", tier: 2, desc: 'Enferme les ennemis dans une prison d’eau qui les immobilise.', mana: 38, cd: 10, type: 'zone', params: { radius: 3.2, duration: 5, tickInterval: 0.8, dmgMult: 0.5, color: 0x4ab0ff, root: true, status: 'wet' } },
      { id: 'water_4', name: 'Tsunami', tier: 3, desc: 'Ultime : un raz-de-marée colossal emporte tout devant vous.', mana: 88, cd: 34, type: 'aoe', params: { radius: 9, dmgMult: 8.0, color: 0x3aa0ff, target: 'aim', knockback: 8, stun: 1.5 } }
    ]
  },

  // ------------------------------------------------------------------ GLACE
  ice: {
    id: 'ice', name: 'Glace', color: 0x9fe8ff, css: '#9fe8ff', icon: '❄️',
    desc: "La magie du froid absolu. La glace ralentit, fige et brise les ennemis ; combinée à l’eau, elle produit un gel parfait.",
    strongAgainst: 'Efficace contre les créatures rapides et les dragons.',
    spells: [
      { id: 'ice_1', name: 'Projectile glacé', tier: 0, desc: 'Un éclat de glace qui ralentit sa cible.', mana: 11, cd: 0.65, type: 'projectile', params: { dmgMult: 1.25, speed: 32, radius: 0.4, pierce: 1, color: 0x9fe8ff, status: 'slow' } },
      { id: 'ice_2', name: 'Prison de glace', tier: 1, desc: 'Fige les ennemis dans la zone visée pendant 2 secondes.', mana: 26, cd: 2.4, type: 'aoe', params: { radius: 4.2, dmgMult: 2.0, color: 0x9fe8ff, target: 'aim', stun: 2.0 } },
      { id: 'ice_3', name: 'Tempête de neige', tier: 2, desc: 'Un blizzard mordant blesse et ralentit tous ceux qui s’y trouvent.', mana: 42, cd: 11, type: 'zone', params: { radius: 5, duration: 7, tickInterval: 0.6, dmgMult: 0.6, color: 0xbfefff, slow: 2 } },
      { id: 'ice_4', name: 'Lance de glace', tier: 3, desc: 'Ultime : une lance de glace gigantesque transperce tout et explose.', mana: 80, cd: 28, type: 'projectile', params: { dmgMult: 8.5, speed: 60, radius: 0.9, pierce: 12, explodeRadius: 3, color: 0xcff6ff } }
    ]
  },

  // ---------------------------------------------------------------- FOUDRE
  lightning: {
    id: 'lightning', name: 'Foudre', color: 0xffe066, css: '#ffe066', icon: '⚡',
    desc: "La magie de la fureur céleste. La foudre frappe instantanément et paralyse ; sur une cible mouillée, elle se déchaîne.",
    strongAgainst: 'Efficace contre les ennemis métalliques et les créatures aériennes.',
    spells: [
      { id: 'lightning_1', name: 'Éclair', tier: 0, desc: 'Un éclair s’abat instantanément sur la cible.', mana: 12, cd: 0.8, type: 'strike', params: { radius: 2.5, dmgMult: 1.4, count: 1, color: 0xffe066 } },
      { id: 'lightning_2', name: 'Chaîne électrique', tier: 1, desc: 'Trois éclairs frappent et étourdissent les ennemis autour de la cible.', mana: 28, cd: 2.4, type: 'strike', params: { radius: 5, dmgMult: 2.2, count: 3, color: 0xffe066, stun: 0.8 } },
      { id: 'lightning_3', name: 'Téléportation éclair', tier: 2, desc: 'Vous devenez foudre : foncez et foudroyez tout sur votre passage.', mana: 34, cd: 8, type: 'teleport', params: { dist: 12, dmgMult: 2.6, radius: 3.2, color: 0xffe066 } },
      { id: 'lightning_4', name: 'Orage', tier: 3, desc: 'Ultime : sept éclairs s’abattent en tempête sur la zone et paralysent les survivants.', mana: 90, cd: 36, type: 'strike', params: { radius: 7, dmgMult: 7.0, count: 7, color: 0xfff080, stun: 1.0 } }
    ]
  },

  // ------------------------------------------------------------------ VENT
  wind: {
    id: 'wind', name: 'Vent', color: 0x9affd0, css: '#9affd0', icon: '🌪️',
    desc: "La magie de la liberté et du mouvement. Le vent tranche, repousse et attise les flammes en véritables tempêtes.",
    strongAgainst: 'Efficace contre les ennemis légers et les archers.',
    spells: [
      { id: 'wind_1', name: 'Rafale', tier: 0, desc: 'Un croissant de vent rapide qui traverse les ennemis.', mana: 10, cd: 0.5, type: 'projectile', params: { dmgMult: 1.15, speed: 36, radius: 0.5, pierce: 2, color: 0x9affd0 } },
      { id: 'wind_2', name: 'Lame de vent', tier: 1, desc: 'Un tranchant d’air instantané fend tout devant vous.', mana: 24, cd: 2.0, type: 'beam', params: { length: 16, width: 1.8, dmgMult: 2.3, color: 0xa8ffd8 } },
      { id: 'wind_3', name: 'Tornade', tier: 2, desc: 'Une tornade aspire et déchire les ennemis proches.', mana: 40, cd: 12, type: 'vortex', params: { radius: 4.5, duration: 5, tickInterval: 0.5, dmgMult: 0.6, color: 0x9affd0, pull: 3 } },
      { id: 'wind_4', name: 'Tempête céleste', tier: 3, desc: 'Ultime : une tempête cyclonique aspire et broie tout dans la zone.', mana: 86, cd: 35, type: 'vortex', params: { radius: 8, duration: 8, tickInterval: 0.4, dmgMult: 1.0, color: 0xb8ffe0, pull: 5 } }
    ]
  },

  // ----------------------------------------------------------------- TERRE
  earth: {
    id: 'earth', name: 'Terre', color: 0xb08050, css: '#b08050', icon: '🪨',
    desc: "La magie de la solidité et des profondeurs. La terre écrase, étourdit et se transforme en lave au contact du feu.",
    strongAgainst: 'Efficace contre les ennemis de foudre et les créatures volantes.',
    spells: [
      { id: 'earth_1', name: 'Jet de roche', tier: 0, desc: 'Projette un bloc de pierre qui frappe avec force.', mana: 11, cd: 0.7, type: 'projectile', params: { dmgMult: 1.3, speed: 26, radius: 0.5, pierce: 1, color: 0xb08050 } },
      { id: 'earth_2', name: 'Séisme', tier: 1, desc: 'Le sol tremble autour de vous : les ennemis sont étourdis et projetés.', mana: 26, cd: 2.6, type: 'aoe', params: { radius: 5, dmgMult: 2.3, color: 0xb08050, target: 'self', stun: 1.4, knockback: 3 } },
      { id: 'earth_3', name: 'Mur de pierre', tier: 2, desc: 'Des pieux de pierre jaillissent à l’endroit visé et projettent les ennemis.', mana: 36, cd: 9, type: 'aoe', params: { radius: 5.5, dmgMult: 2.2, color: 0xc09868, target: 'aim', knockback: 6, stun: 0.8 } },
      { id: 'earth_4', name: 'Colosse de terre', tier: 3, desc: 'Ultime : un colosse de pierre s’écrase sur la zone et vous rend de la vie.', mana: 84, cd: 34, type: 'aoe', params: { radius: 7.5, dmgMult: 7.2, color: 0xb08050, target: 'aim', stun: 2.0, knockback: 5, healPercent: 0.25 } }
    ]
  },

  // ---------------------------------------------------------------- LUMIÈRE
  light: {
    id: 'light', name: 'Lumière', color: 0xfff0b0, css: '#fff0b0', icon: '✨',
    desc: "La magie sacrée qui purifie et protège. La lumière châtie les ténèbres et soigne ses alliés.",
    strongAgainst: 'Efficace contre les morts-vivants et les créatures des ténèbres.',
    spells: [
      { id: 'light_1', name: 'Orbe de lumière', tier: 0, desc: 'Un orbe radieux qui frappe instantanément sa cible.', mana: 11, cd: 0.6, type: 'projectile', params: { dmgMult: 1.25, speed: 34, radius: 0.4, pierce: 1, color: 0xfff0b0 } },
      { id: 'light_2', name: 'Colonne lumineuse', tier: 1, desc: 'Un pilier de lumière s’abat sur la zone visée.', mana: 26, cd: 2.2, type: 'strike', params: { radius: 3, dmgMult: 2.4, count: 1, color: 0xfff0b0 } },
      { id: 'light_3', name: 'Bénédiction', tier: 2, desc: 'Restaure 40 % de vos PV et crée un bouclier de lumière.', mana: 40, cd: 12, type: 'heal', params: { healPercent: 0.4, shieldPercent: 0.25 } },
      { id: 'light_4', name: 'Jugement céleste', tier: 3, desc: 'Ultime : cinq colonnes de lumière châtient la zone et étourdissent les ennemis.', mana: 88, cd: 36, type: 'strike', params: { radius: 6, dmgMult: 7.0, count: 5, color: 0xfff6c8, stun: 1.2 } }
    ]
  },

  // ---------------------------------------------------------------- TÉNÈBRES
  dark: {
    id: 'dark', name: 'Ténèbres', color: 0x9a5aff, css: '#9a5aff', icon: '🌑',
    desc: "La magie de l’ombre et du vide. Les ténèbres drainent la vie, invoquent des serviteurs et engloutissent leurs proies.",
    strongAgainst: 'Efficace contre les créatures de lumière et les boss.',
    spells: [
      { id: 'dark_1', name: "Projectile d'ombre", tier: 0, desc: 'Un trait d’ombre qui transperce les rangs ennemis.', mana: 12, cd: 0.7, type: 'projectile', params: { dmgMult: 1.3, speed: 28, radius: 0.45, pierce: 1, color: 0x9a5aff } },
      { id: 'dark_2', name: 'Drain de vie', tier: 1, desc: 'Draine la vitalité des ennemis proches de la cible et vous soigne.', mana: 26, cd: 2.2, type: 'aoe', params: { radius: 5, dmgMult: 2.2, color: 0x9a5aff, target: 'aim', lifesteal: 0.6 } },
      { id: 'dark_3', name: 'Invocation', tier: 2, desc: 'Invoque trois orbes spectraux qui poursuivent les ennemis pendant 10 secondes.', mana: 42, cd: 16, type: 'orbs', params: { count: 3, duration: 10, dmgMult: 0.85, color: 0x9a5aff, speed: 18 } },
      { id: 'dark_4', name: 'Explosion du vide', tier: 3, desc: 'Ultime : une singularité sombre attire les ennemis puis les déchire.', mana: 90, cd: 38, type: 'vortex', params: { radius: 6.5, duration: 2.5, tickInterval: 0.5, dmgMult: 2.4, color: 0x7a3aff, pull: 6 } }
    ]
  },

  // ----------------------------------------------------------------- NATURE
  nature: {
    id: 'nature', name: 'Nature', color: 0x6bd45a, css: '#6bd45a', icon: '🌿',
    desc: "La magie de la forêt vivante. Les ronces entravent les ennemis tandis que la sève régénère les blessures.",
    strongAgainst: 'Efficace contre les morts-vivants et les golems de pierre.',
    spells: [
      { id: 'nature_1', name: 'Dard végétal', tier: 0, desc: 'Un dard épineux ralentit la cible.', mana: 10, cd: 0.6, type: 'projectile', params: { dmgMult: 1.2, speed: 30, radius: 0.4, pierce: 1, color: 0x6bd45a, status: 'slow' } },
      { id: 'nature_2', name: 'Ronces', tier: 1, desc: 'Des ronces géantes enracinent les ennemis dans la zone.', mana: 24, cd: 2.4, type: 'zone', params: { radius: 3.8, duration: 5, tickInterval: 0.6, dmgMult: 0.55, color: 0x6bd45a, root: true } },
      { id: 'nature_3', name: 'Régénération', tier: 2, desc: 'Restaure 30 % de vos PV et continue de vous soigner pendant 8 secondes.', mana: 38, cd: 14, type: 'heal', params: { healPercent: 0.3, regen: 8 } },
      { id: 'nature_4', name: 'Jungle vivante', tier: 3, desc: 'Ultime : une jungle de lianes envahit la zone, enracine et blesse longuement.', mana: 84, cd: 36, type: 'zone', params: { radius: 8, duration: 8, tickInterval: 0.5, dmgMult: 1.4, color: 0x6bd45a, root: true } }
    ]
  },

  // ------------------------------------------------------------------- SANG
  blood: {
    id: 'blood', name: 'Sang', color: 0xe03050, css: '#e03050', icon: '🩸',
    desc: "La magie sanguine, interdite et vorace. Chaque sort vole la vie des ennemis pour nourrir le lanceur.",
    strongAgainst: 'Efficace contre les créatures vivantes et les boss à forte vitalité.',
    spells: [
      { id: 'blood_1', name: 'Lame de sang', tier: 0, desc: 'Un croissant de sang lacère les ennemis alignés.', mana: 11, cd: 0.6, type: 'projectile', params: { dmgMult: 1.3, speed: 32, radius: 0.42, pierce: 2, color: 0xe03050 } },
      { id: 'blood_2', name: 'Sangsue', tier: 1, desc: 'Explose en un nuage de sang qui vous rend 70 % des dégâts infligés.', mana: 26, cd: 2.2, type: 'aoe', params: { radius: 4.2, dmgMult: 2.1, color: 0xe03050, target: 'aim', lifesteal: 0.7 } },
      { id: 'blood_3', name: 'Tempête rouge', tier: 2, desc: 'Une pluie de sang ralentit et blesse tous les ennemis de la zone.', mana: 40, cd: 11, type: 'zone', params: { radius: 4.5, duration: 6, tickInterval: 0.5, dmgMult: 0.65, color: 0xe03050, slow: 2 } },
      { id: 'blood_4', name: 'Festin rouge', tier: 3, desc: 'Ultime : une hémorragie de masse draine 80 % des dégâts et vous soigne.', mana: 82, cd: 32, type: 'aoe', params: { radius: 7, dmgMult: 7.0, color: 0xe03050, target: 'self', lifesteal: 0.8, healPercent: 0.2 } }
    ]
  },

  // ----------------------------------------------------------------- ARCANE
  arcane: {
    id: 'arcane', name: 'Arcane', color: 0xc08aff, css: '#c08aff', icon: '🔮',
    desc: "La magie pure de l’énergie primordiale. L’arcane frappe droit, érige des barrières et fait pleuvoir les étoiles.",
    strongAgainst: 'Efficace contre les créatures magiques et les élémentaires.',
    spells: [
      { id: 'arcane_1', name: 'Trait arcanique', tier: 0, desc: 'Un projectile d’énergie pure rapide et fiable.', mana: 10, cd: 0.55, type: 'projectile', params: { dmgMult: 1.25, speed: 36, radius: 0.4, pierce: 1, color: 0xc08aff } },
      { id: 'arcane_2', name: 'Nova arcanique', tier: 1, desc: 'Une onde arcanique repousse les ennemis autour de vous.', mana: 26, cd: 2.2, type: 'aoe', params: { radius: 5, dmgMult: 2.4, color: 0xc08aff, target: 'self', knockback: 4 } },
      { id: 'arcane_3', name: 'Barrière runique', tier: 2, desc: 'Restaure un peu de vie et crée un solide bouclier arcanique.', mana: 38, cd: 12, type: 'heal', params: { healPercent: 0.15, shieldPercent: 0.55 } },
      { id: 'arcane_4', name: "Pluie d'étoiles", tier: 3, desc: 'Ultime : huit étoiles filantes s’abattent sur la zone visée.', mana: 90, cd: 36, type: 'meteor', params: { count: 8, radius: 3.2, dmgMult: 3.4, delay: 0.9, color: 0xd8a0ff } }
    ]
  },

  // ---------------------------------------------------------------- GRAVITÉ
  gravity: {
    id: 'gravity', name: 'Gravité', color: 0x7a8cff, css: '#7a8cff', icon: '🌀',
    desc: "La magie de la masse et de l’attraction. La gravité ralentit les ennemis, les écrase et ouvre des singularités.",
    strongAgainst: 'Efficace contre les ennemis blindés et les groupes serrés.',
    spells: [
      { id: 'gravity_1', name: 'Orbe pesant', tier: 0, desc: 'Un orbe dense et lent qui ralentit l’ennemi touché.', mana: 12, cd: 0.75, type: 'projectile', params: { dmgMult: 1.3, speed: 24, radius: 0.5, pierce: 1, color: 0x7a8cff, status: 'slow' } },
      { id: 'gravity_2', name: 'Champ gravitationnel', tier: 1, desc: 'Une zone où la gravité écrase et ralentit les ennemis.', mana: 26, cd: 2.6, type: 'zone', params: { radius: 4.2, duration: 4.5, tickInterval: 0.5, dmgMult: 0.55, color: 0x7a8cff, slow: 1.5 } },
      { id: 'gravity_3', name: 'Compression', tier: 2, desc: 'Le poids de la zone broie et projette les ennemis.', mana: 38, cd: 8, type: 'aoe', params: { radius: 4.5, dmgMult: 2.9, color: 0x8a9cff, target: 'aim', knockback: 6, stun: 1.2 } },
      { id: 'gravity_4', name: 'Singularité', tier: 3, desc: 'Ultime : un trou noir attire et broie tous les ennemis à portée.', mana: 92, cd: 38, type: 'vortex', params: { radius: 7, duration: 5, tickInterval: 0.4, dmgMult: 1.5, color: 0x6a7cff, pull: 7 } }
    ]
  }
};
