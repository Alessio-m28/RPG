// Arcane Realms — Données des 20 styles de combat
// Chaque style possède ses statistiques, ses combos, ses 4 compétences et son ultime.

export const STYLE_IDS = [
  'katana', 'daggers', 'longsword', 'greatsword', 'spear', 'axe', 'hammer', 'rapier',
  'dualswords', 'scythe', 'gauntlets', 'bow', 'crossbow', 'pistols', 'grimoire', 'staff',
  'holylance', 'whip', 'swordshield', 'fans'
];

export const STYLES = {
  // 1 ---------------------------------------------------------------- KATANA
  katana: {
    id: 'katana', name: 'Katana', weaponName: 'Katana',
    desc: "Un sabre léger et tranchant. Enchaîne des frappes rapides et punis les ouvertures avec des contre-attaques fulgurantes.",
    type: 'melee', swing: 'slash',
    range: 3.2, arc: 1.9, speed: 1.35, dmgMult: 1.0, critBonus: 0.08,
    combo: [0.85, 0.9, 1.0, 1.35], staminaCost: 7, color: 0x9fe8ff,
    projectile: null, blockReduction: 0.55,
    traits: ['Vitesse d’attaque élevée', 'Contre-attaques puissantes', 'Portée moyenne'],
    passive: { critMultBonus: 0.25, dodgeIvs: 0.05 },
    skills: [
      { name: 'Tranche Éclair', desc: 'Traverse les ennemis en un éclair de lame.', lvl: 1, cd: 5, cost: { stamina: 18 }, type: 'dash_slash', params: { dist: 8, radius: 2.4, dmgMult: 2.2, color: 0x9fe8ff } },
      { name: 'Contre du Samouraï', desc: 'Renforce vos contre-attaques pendant 5 secondes.', lvl: 3, cd: 14, cost: { stamina: 15 }, type: 'buff', params: { stat: 'counter', value: 2.2, duration: 5, name: 'Contre du Samouraï' } },
      { name: 'Pluie de Lames', desc: 'Deux croissants d’acier frappent tous les ennemis proches.', lvl: 5, cd: 10, cost: { stamina: 28 }, type: 'aoe', params: { radius: 5.5, dmgMult: 2.8, hits: 2, color: 0xbfefff } },
      { name: 'Coupe du Crépuscule', desc: 'Un croissant de lune spectral tranche tous les ennemis proches.', lvl: 7, cd: 16, cost: { stamina: 30 }, type: 'aoe', params: { radius: 5, dmgMult: 3.4, knockback: 2, color: 0xbfefff } }
    ],
    ult: { name: 'Déferlante', desc: 'Ultime : une rafale de trois tranches éclair déchire le champ de bataille.', cd: 38, cost: { stamina: 40 }, type: 'dash_slash', params: { dist: 14, radius: 3.2, dmgMult: 2.6, hits: 3, color: 0x8fe6ff } }
  },

  // 2 --------------------------------------------------------------- DAGUES
  daggers: {
    id: 'daggers', name: 'Doubles Dagues', weaponName: 'Dagues jumelles',
    desc: "Deux lames courtes pour danser autour de l’ennemi. Les attaques dans le dos infligent des dégâts dévastateurs.",
    type: 'melee', swing: 'dual',
    range: 2.4, arc: 1.7, speed: 1.8, dmgMult: 0.78, critBonus: 0.15,
    combo: [0.7, 0.75, 0.8, 0.85, 1.2], staminaCost: 5, color: 0x7dffb0,
    projectile: null, blockReduction: 0.35,
    traits: ['Vitesse extrême', 'Bonus dans le dos', 'Dégâts par coup faibles'],
    passive: { backstab: 1.6, moveSpeed: 0.08 },
    skills: [
      { name: 'Ombre Vive', desc: 'Se téléporte dans le dos de la cible la plus proche.', lvl: 1, cd: 6, cost: { stamina: 16 }, type: 'dash', params: { dist: 7, invuln: 0.35, behind: true, color: 0x7dffb0 } },
      { name: 'Lame Empoisonnée', desc: 'Entaille une zone ; les ennemis touchés sont ralentis.', lvl: 3, cd: 12, cost: { stamina: 20 }, type: 'aoe', params: { radius: 3.4, dmgMult: 2.0, slow: 3, color: 0x7dffb0 } },
      { name: 'Cent Taillades', desc: 'Une tornade de coups rapides autour de vous.', lvl: 5, cd: 9, cost: { stamina: 24 }, type: 'aoe', params: { radius: 2.8, dmgMult: 2.4, hits: 3, color: 0x9affc4 } },
      { name: 'Pluie de Dagues', desc: 'Lance six dagues empoisonnées en éventail.', lvl: 7, cd: 14, cost: { stamina: 28 }, type: 'projectile', params: { count: 6, spread: 0.8, speed: 36, dmgMult: 1.1, pierce: 2, radius: 0.3, color: 0x7dffb0 } }
    ],
    ult: { name: 'Mille Coupures', desc: 'Ultime : lacère tous les ennemis proches de quatre coups croisés.', cd: 36, cost: { stamina: 36 }, type: 'aoe', params: { radius: 4.5, dmgMult: 1.9, hits: 4, color: 0x7dffb0 } }
  },

  // 3 ------------------------------------------------------------- ÉPÉE LONGUE
  longsword: {
    id: 'longsword', name: 'Épée Longue', weaponName: 'Épée longue',
    desc: "L’arme polyvalente par excellence : un bon équilibre entre puissance, vitesse et allonge.",
    type: 'melee', swing: 'slash',
    range: 3.4, arc: 1.9, speed: 1.05, dmgMult: 1.0, critBonus: 0.05,
    combo: [0.9, 1.0, 1.25], staminaCost: 8, color: 0xffe08a,
    projectile: null, blockReduction: 0.65,
    traits: ['Polyvalente', 'Bonne garde', 'Sans faiblesse majeure'],
    passive: { chargeBonus: 0.2 },
    skills: [
      { name: 'Frappe Héroïque', desc: 'Un coup large qui repousse les ennemis.', lvl: 1, cd: 6, cost: { stamina: 16 }, type: 'aoe', params: { radius: 3.4, dmgMult: 2.0, knockback: 3, color: 0xffe08a } },
      { name: 'Garde Solide', desc: 'Augmente votre défense de 35 % pendant 6 secondes.', lvl: 3, cd: 16, cost: { stamina: 12 }, type: 'buff', params: { stat: 'def', value: 0.35, duration: 6, name: 'Garde solide' } },
      { name: 'Grande Lame', desc: 'Un arc d’énergie balaie une vaste zone.', lvl: 5, cd: 9, cost: { stamina: 24 }, type: 'aoe', params: { radius: 5, dmgMult: 2.8, knockback: 4, color: 0xffd27a } },
      { name: 'Vague Dorée', desc: 'Un faisceau d’or traverse tous les ennemis alignés.', lvl: 7, cd: 15, cost: { stamina: 28 }, type: 'beam', params: { length: 12, width: 2, dmgMult: 3.2, color: 0xffe08a } }
    ],
    ult: { name: 'Jugement de l’Épée', desc: 'Ultime : un cercle d’or frappe et étourdit tous les ennemis autour de vous.', cd: 40, cost: { stamina: 36 }, type: 'aoe', params: { radius: 6.5, dmgMult: 5.2, stun: 1.2, knockback: 5, color: 0xffe08a } }
  },

  // 4 ---------------------------------------------------------------- ESPADON
  greatsword: {
    id: 'greatsword', name: 'Espadon', weaponName: 'Espadon colosse',
    desc: "Une lame immense qui broie tout sur son passage. Lente, mais chaque coup fend l’armure et ravage les groupes.",
    type: 'melee', swing: 'smash',
    range: 4.2, arc: 2.5, speed: 0.75, dmgMult: 1.5, critBonus: 0.02,
    combo: [1.0, 1.1, 1.6], staminaCost: 13, color: 0xff9a5a,
    projectile: null, blockReduction: 0.6,
    traits: ['Dégâts énormes', 'Frappe en zone', 'Très lent'],
    passive: { aoe: true, guardBreak: 0.5, chargeBonus: 0.25 },
    skills: [
      { name: 'Brise-Terre', desc: 'Écrase le sol et étourdit les ennemis proches.', lvl: 1, cd: 7, cost: { stamina: 24 }, type: 'aoe', params: { radius: 4.5, dmgMult: 2.4, stun: 1, knockback: 4, color: 0xff9a5a } },
      { name: 'Cri de Guerre', desc: 'Augmente vos dégâts de 30 % pendant 8 secondes.', lvl: 3, cd: 18, cost: { stamina: 15 }, type: 'buff', params: { stat: 'dmg', value: 0.3, duration: 8, name: 'Cri de guerre' } },
      { name: 'Fauchage Titanesque', desc: 'Un moulinet dévastateur projette les ennemis.', lvl: 5, cd: 10, cost: { stamina: 32 }, type: 'aoe', params: { radius: 6, dmgMult: 3.0, knockback: 5, color: 0xffb27a } },
      { name: 'Fendoir Céleste', desc: 'Foncez en fauchant tout sur votre passage.', lvl: 7, cd: 18, cost: { stamina: 38 }, type: 'dash_slash', params: { dist: 8, radius: 3, dmgMult: 3.6, color: 0xff9a5a } }
    ],
    ult: { name: 'Jugement du Colosse', desc: 'Ultime : un impact titanesque écrase toute la zone.', cd: 44, cost: { stamina: 45 }, type: 'aoe', params: { radius: 7.5, dmgMult: 6.0, stun: 1.8, knockback: 6, color: 0xff8a3a } }
  },

  // 5 ------------------------------------------------------------------ LANCE
  spear: {
    id: 'spear', name: 'Lance', weaponName: 'Lance de guerre',
    desc: "La reine de l’allonge. Perce les ennemis à bonne distance avec des estocs précis et des charges perforantes.",
    type: 'melee', swing: 'thrust',
    range: 5.0, arc: 0.8, speed: 1.15, dmgMult: 1.05, critBonus: 0.1,
    combo: [0.9, 0.95, 1.05, 1.35], staminaCost: 8, color: 0xa8d8ff,
    projectile: null, blockReduction: 0.5,
    traits: ['Très grande portée', 'Coups précis', 'Angle de frappe étroit'],
    passive: {},
    skills: [
      { name: 'Charge Perçante', desc: 'Foncez droit devant en transperçant les ennemis.', lvl: 1, cd: 6, cost: { stamina: 18 }, type: 'dash_slash', params: { dist: 10, radius: 1.6, dmgMult: 2.0, color: 0xa8d8ff } },
      { name: 'Piqûre du Dragon', desc: 'Un estoc d’énergie transperce tout sur une longue ligne.', lvl: 3, cd: 9, cost: { stamina: 20 }, type: 'beam', params: { length: 9, width: 1.4, dmgMult: 2.6, color: 0xcfeaff } },
      { name: 'Cercle de Lances', desc: 'Une pluie de lances jaillit autour de vous.', lvl: 5, cd: 11, cost: { stamina: 26 }, type: 'aoe', params: { radius: 4.5, dmgMult: 2.6, color: 0xa8d8ff } },
      { name: 'Pluie de Lances', desc: 'Une volée de lances spectrales s’abat autour de vous.', lvl: 7, cd: 16, cost: { stamina: 32 }, type: 'aoe', params: { radius: 5, dmgMult: 3.4, stun: 0.6, color: 0xa8d8ff } }
    ],
    ult: { name: 'Jugement de la Lance', desc: 'Ultime : trois charges successives balaient le terrain.', cd: 38, cost: { stamina: 38 }, type: 'dash_slash', params: { dist: 16, radius: 2.4, dmgMult: 2.4, hits: 3, color: 0x9fd0ff } }
  },

  // 6 ------------------------------------------------------------------- HACHE
  axe: {
    id: 'axe', name: 'Hache', weaponName: 'Hache de bataille',
    desc: "Un tranchant brutal qui ignore les gardes. Chaque coup entame l’armure et peut déchaîner une soif de sang.",
    type: 'melee', swing: 'slash',
    range: 3.2, arc: 2.2, speed: 0.85, dmgMult: 1.3, critBonus: 0.05,
    combo: [1.0, 1.05, 1.45], staminaCost: 11, color: 0xff7a5a,
    projectile: null, blockReduction: 0.55,
    traits: ['Brise-gardes puissantes', 'Gros dégâts', 'Vitesse moyenne-faible'],
    passive: { guardBreak: 0.75 },
    skills: [
      { name: 'Brise-Garde', desc: 'Un coup violent qui étourdit et repousse.', lvl: 1, cd: 6, cost: { stamina: 20 }, type: 'aoe', params: { radius: 3.4, dmgMult: 2.2, stun: 0.6, knockback: 3, color: 0xff7a5a } },
      { name: 'Frénésie Sanguinaire', desc: 'Vole 25 % des dégâts infligés pendant 7 secondes.', lvl: 3, cd: 16, cost: { stamina: 16 }, type: 'buff', params: { stat: 'lifesteal', value: 0.25, duration: 7, name: 'Frénésie sanguinaire' } },
      { name: 'Hache Tournoyante', desc: 'Un large moulinet tranche tout autour de vous.', lvl: 5, cd: 10, cost: { stamina: 28 }, type: 'aoe', params: { radius: 5, dmgMult: 2.9, color: 0xff9470 } },
      { name: 'Coup de Grâce', desc: 'Un coup ciblé qui étourdit la cible et fend sa garde.', lvl: 7, cd: 16, cost: { stamina: 30 }, type: 'aoe', params: { radius: 3.5, dmgMult: 4.0, stun: 0.6, color: 0xff7a5a } }
    ],
    ult: { name: 'Décapitation', desc: 'Ultime : un coup monumental décapite la zone.', cd: 40, cost: { stamina: 40 }, type: 'aoe', params: { radius: 5.5, dmgMult: 5.6, knockback: 4, color: 0xff6a4a } }
  },

  // 7 ------------------------------------------------------------------ MARTEAU
  hammer: {
    id: 'hammer', name: 'Marteau', weaponName: 'Marteau de guerre',
    desc: "Une masse colossale qui fait trembler la terre. Idéal pour contrôler les groupes et assommer les ennemis coriaces.",
    type: 'melee', swing: 'smash',
    range: 3.6, arc: 2.3, speed: 0.7, dmgMult: 1.4, critBonus: 0.0,
    combo: [0.95, 1.05, 1.5], staminaCost: 12, color: 0xd8b07a,
    projectile: null, blockReduction: 0.65,
    traits: ['Contrôle par étourdissement', 'Frappes lourdes', 'Très lent'],
    passive: { guardBreak: 0.6 },
    skills: [
      { name: 'Coup Assommant', desc: 'Un coup qui étourdit longtemps l’ennemi.', lvl: 1, cd: 6, cost: { stamina: 22 }, type: 'aoe', params: { radius: 3.2, dmgMult: 2.0, stun: 1.8, color: 0xd8b07a } },
      { name: 'Marteau de la Terre', desc: 'Frappe le sol et projette les ennemis.', lvl: 3, cd: 9, cost: { stamina: 24 }, type: 'aoe', params: { radius: 4.5, dmgMult: 2.6, stun: 1.0, knockback: 4, color: 0xd8b07a } },
      { name: 'Onde de Choc', desc: 'Une onde sismique étourdit tous les ennemis proches.', lvl: 5, cd: 12, cost: { stamina: 28 }, type: 'aoe', params: { radius: 6.5, dmgMult: 2.6, stun: 1.2, knockback: 6, color: 0xf0c88a } },
      { name: 'Écrasement Absolu', desc: 'Abat le marteau avec une force qui étourdit tous les ennemis proches.', lvl: 7, cd: 18, cost: { stamina: 36 }, type: 'aoe', params: { radius: 4.5, dmgMult: 3.8, stun: 1.5, color: 0xd8b07a } }
    ],
    ult: { name: 'Colère du Titan', desc: 'Ultime : un impact cataclysmique étourdit toute la zone.', cd: 42, cost: { stamina: 45 }, type: 'aoe', params: { radius: 7.5, dmgMult: 5.4, stun: 2.5, knockback: 7, color: 0xe0b070 } }
  },

  // 8 ----------------------------------------------------------------- RAPIÈRE
  rapier: {
    id: 'rapier', name: 'Rapière', weaponName: 'Rapière ciselée',
    desc: "Une lame fine qui cherche les points faibles. Critiques fréquents, esquives améliorées et estocs précis.",
    type: 'melee', swing: 'thrust',
    range: 3.4, arc: 1.2, speed: 1.4, dmgMult: 0.95, critBonus: 0.25,
    combo: [0.8, 0.85, 0.9, 1.15, 1.5], staminaCost: 6, color: 0xffd6e8,
    projectile: null, blockReduction: 0.45,
    traits: ['Critiques très fréquents', 'Esquive renforcée', 'Faible en zone'],
    passive: { critMultBonus: 0.3, dodgeIvs: 0.08 },
    skills: [
      { name: 'Estoc Royal', desc: 'Un bond précis qui transperce la cible.', lvl: 1, cd: 5, cost: { stamina: 14 }, type: 'dash_slash', params: { dist: 6, radius: 1.6, dmgMult: 2.0, color: 0xffd6e8 } },
      { name: 'Esquive Parfaite', desc: 'Augmente vos chances d’esquive de 35 % pendant 5 secondes.', lvl: 3, cd: 14, cost: { stamina: 12 }, type: 'buff', params: { stat: 'evade', value: 0.35, duration: 5, name: 'Esquive parfaite' } },
      { name: 'Pluie d’Estocs', desc: 'Deux estocs rapides percent les ennemis proches.', lvl: 5, cd: 9, cost: { stamina: 22 }, type: 'aoe', params: { radius: 3.2, dmgMult: 2.0, hits: 2, color: 0xffe4f0 } },
      { name: 'Estoc Lumineux', desc: 'Un estoc d’énergie pure transperce tout sur une ligne.', lvl: 7, cd: 15, cost: { stamina: 26 }, type: 'beam', params: { length: 10, width: 1.2, dmgMult: 3.6, color: 0xffd6e8 } }
    ],
    ult: { name: 'Jugement de la Reine', desc: 'Ultime : une rafale d’estocs critiques frappe toute la zone.', cd: 38, cost: { stamina: 36 }, type: 'aoe', params: { radius: 6, dmgMult: 5.6, knockback: 2, color: 0xffd6e8 } }
  },

  // 9 ----------------------------------------------------------- DOUBLES ÉPÉES
  dualswords: {
    id: 'dualswords', name: 'Doubles Épées', weaponName: 'Épées jumelles',
    desc: "Deux lames de même longueur pour des combos rapides et continus, parfaits pour harceler un adversaire.",
    type: 'melee', swing: 'dual',
    range: 3.0, arc: 1.9, speed: 1.5, dmgMult: 0.85, critBonus: 0.08,
    combo: [0.78, 0.8, 0.85, 0.9, 1.3], staminaCost: 6, color: 0x9ad0ff,
    projectile: null, blockReduction: 0.45,
    traits: ['Combos très rapides', 'Bonne mobilité', 'Dégâts unitaires modestes'],
    passive: {},
    skills: [
      { name: 'Croix d’Acier', desc: 'Croisez les lames pour trancher en croix.', lvl: 1, cd: 5, cost: { stamina: 16 }, type: 'aoe', params: { radius: 3.2, dmgMult: 2.2, color: 0x9ad0ff } },
      { name: 'Tourbillon Jumeau', desc: 'Deux tours complets qui frappent deux fois.', lvl: 3, cd: 8, cost: { stamina: 22 }, type: 'aoe', params: { radius: 4.2, dmgMult: 2.4, hits: 2, color: 0xb0dcff } },
      { name: 'Lames Jumelles', desc: 'Lance deux croissants d’énergie vers l’avant.', lvl: 5, cd: 10, cost: { stamina: 26 }, type: 'projectile', params: { count: 2, spread: 0.5, speed: 32, dmgMult: 1.6, pierce: 1, radius: 0.5, color: 0x9ad0ff } },
      { name: 'Lames Croisées', desc: 'Un croisement double de lames d’énergie frappe tous les ennemis proches.', lvl: 7, cd: 14, cost: { stamina: 28 }, type: 'aoe', params: { radius: 4.2, dmgMult: 3.4, color: 0x9ad0ff } }
    ],
    ult: { name: 'Symphonie d’Acier', desc: 'Ultime : quatre frappes tournantes ravagent la zone.', cd: 38, cost: { stamina: 38 }, type: 'aoe', params: { radius: 5.5, dmgMult: 1.9, hits: 4, color: 0x8ac8ff } }
  },

  // 10 ------------------------------------------------------------------- FAUX
  scythe: {
    id: 'scythe', name: 'Faux', weaponName: 'Faux funeste',
    desc: "Une lame en croissant qui moissonne les âmes. Ses attaques circulaires drainent la vitalité de ses victimes.",
    type: 'melee', swing: 'spin',
    range: 3.8, arc: 3.14, speed: 0.95, dmgMult: 1.2, critBonus: 0.05,
    combo: [0.95, 1.05, 1.2, 1.5], staminaCost: 9, color: 0xc06bff,
    projectile: null, blockReduction: 0.4,
    traits: ['Frappe à 360°', 'Vol de vie intégré', 'Garde faible'],
    passive: { lifesteal: 0.15 },
    skills: [
      { name: 'Faux Ensanglantée', desc: 'Un cercle mortel qui rend une partie des dégâts en vie.', lvl: 1, cd: 6, cost: { stamina: 18 }, type: 'aoe', params: { radius: 4, dmgMult: 2.2, lifesteal: 0.5, color: 0xc06bff } },
      { name: 'Moisson d’Âmes', desc: 'Moissonne les ennemis proches et draine leur vie.', lvl: 3, cd: 10, cost: { stamina: 24 }, type: 'aoe', params: { radius: 5, dmgMult: 2.4, lifesteal: 0.8, color: 0xb06bff } },
      { name: 'Cercle Mortel', desc: 'Un large cercle spectral frappe tous les ennemis.', lvl: 5, cd: 12, cost: { stamina: 28 }, type: 'aoe', params: { radius: 6, dmgMult: 2.9, lifesteal: 0.4, color: 0xd08bff } },
      { name: 'Fauchage Spectral', desc: 'Attire les âmes proches vers vous et les meurtrit.', lvl: 7, cd: 16, cost: { stamina: 24 }, type: 'pull', params: { radius: 7, dmgMult: 2.4, color: 0xc06bff } }
    ],
    ult: { name: 'Danse des Faucheurs', desc: 'Ultime : trois cercles de mort successifs drainent la zone.', cd: 42, cost: { stamina: 40 }, type: 'aoe', params: { radius: 6.5, dmgMult: 2.2, hits: 3, lifesteal: 0.5, color: 0xd89bff } }
  },

  // 11 --------------------------------------------------------------- GANTELETS
  gauntlets: {
    id: 'gauntlets', name: 'Gantelets', weaponName: 'Gantelets runiques',
    desc: "Le combat au corps à corps à l’état pur. Des enchaînements de coups rapides et des impacts qui projettent l’ennemi.",
    type: 'melee', swing: 'punch',
    range: 2.2, arc: 1.6, speed: 1.9, dmgMult: 0.8, critBonus: 0.1,
    combo: [0.7, 0.72, 0.78, 0.85, 1.25], staminaCost: 5, color: 0xffb35a,
    projectile: null, blockReduction: 0.45,
    traits: ['Cadence maximale', 'Projections puissantes', 'Portée très courte'],
    passive: { moveSpeed: 0.05 },
    skills: [
      { name: 'Poing Céleste', desc: 'Une frappe ascendante projette l’ennemi.', lvl: 1, cd: 5, cost: { stamina: 14 }, type: 'aoe', params: { radius: 2.6, dmgMult: 1.9, knockback: 5, color: 0xffb35a } },
      { name: 'Rafale de Coups', desc: 'Quatre coups rapides frappent les ennemis au contact.', lvl: 3, cd: 8, cost: { stamina: 20 }, type: 'aoe', params: { radius: 2.4, dmgMult: 1.7, hits: 4, color: 0xffc87a } },
      { name: 'Impact Sismique', desc: 'Un coup au sol étourdit et repousse les ennemis.', lvl: 5, cd: 10, cost: { stamina: 24 }, type: 'aoe', params: { radius: 4.5, dmgMult: 2.8, stun: 1.2, knockback: 6, color: 0xffb35a } },
      { name: 'Poing du Dragon', desc: 'Foncez en avant, poing tendu, en percutant les ennemis.', lvl: 7, cd: 14, cost: { stamina: 24 }, type: 'dash_slash', params: { dist: 6, radius: 2.2, dmgMult: 3.2, color: 0xffb35a } }
    ],
    ult: { name: 'Cent Poings Célestes', desc: 'Ultime : une pluie de cinq coups assomme la zone.', cd: 38, cost: { stamina: 40 }, type: 'aoe', params: { radius: 4.2, dmgMult: 1.8, hits: 5, knockback: 4, color: 0xffd08a } }
  },

  // 12 -------------------------------------------------------------------- ARC
  bow: {
    id: 'bow', name: 'Arc', weaponName: 'Arc des murmures',
    desc: "Un arc léger et précis. Tirez à distance, visez avec le clic droit et décochez des volées de flèches.",
    type: 'ranged', swing: 'shoot',
    range: 2, arc: 0, speed: 1.15, dmgMult: 0.95, critBonus: 0.12,
    combo: [0.85, 0.9, 0.95, 1.2], staminaCost: 7, color: 0xa8ff9a,
    projectile: { speed: 38, dmgMult: 1.1, count: 1, spread: 0, pierce: 1, size: 0.16, color: 0xa8ff9a, life: 2.0 },
    blockReduction: 0,
    traits: ['Attaque à distance', 'Tirs chargés puissants', 'Fragile au corps à corps'],
    passive: { chargeBonus: 0.35 },
    skills: [
      { name: 'Tir Multiple', desc: 'Décoche trois flèches en éventail.', lvl: 1, cd: 6, cost: { stamina: 18 }, type: 'projectile', params: { count: 3, spread: 0.45, speed: 36, dmgMult: 0.9, pierce: 1, radius: 0.25, color: 0xa8ff9a } },
      { name: 'Flèche Perforante', desc: 'Un trait rapide qui transperce plusieurs ennemis.', lvl: 3, cd: 8, cost: { stamina: 20 }, type: 'projectile', params: { count: 1, spread: 0, speed: 52, dmgMult: 2.6, pierce: 5, radius: 0.35, color: 0xd0ffb0 } },
      { name: 'Pluie de Flèches', desc: 'Une volée de sept flèches s’abat vers l’avant.', lvl: 5, cd: 14, cost: { stamina: 28 }, type: 'projectile', params: { count: 7, spread: 0.9, speed: 30, dmgMult: 1.1, pierce: 1, radius: 0.35, color: 0xa8ff9a } },
      { name: 'Flèche Céleste', desc: 'Une flèche surpuissante qui transperce puis explose à l’impact.', lvl: 7, cd: 16, cost: { stamina: 26 }, type: 'projectile', params: { count: 1, spread: 0, speed: 60, dmgMult: 4.0, pierce: 4, explodeRadius: 3, radius: 0.5, color: 0xa8ff9a } }
    ],
    ult: { name: 'Tempête de Flèches', desc: 'Ultime : douze flèches percent tout sur leur passage.', cd: 36, cost: { stamina: 42 }, type: 'projectile', params: { count: 12, spread: 1.2, speed: 34, dmgMult: 1.6, pierce: 2, radius: 0.4, color: 0xc8ffa8 } }
  },

  // 13 --------------------------------------------------------------- ARBALÈTE
  crossbow: {
    id: 'crossbow', name: 'Arbalète', weaponName: 'Arbalète lourde',
    desc: "Une arme mécanique lente mais dévastatrice. Ses carreaux lourds traversent les armures et explosent à l’impact.",
    type: 'ranged', swing: 'shoot',
    range: 2, arc: 0, speed: 0.85, dmgMult: 1.25, critBonus: 0.08,
    combo: [1.0, 1.05, 1.2], staminaCost: 9, color: 0xffc06a,
    projectile: { speed: 55, dmgMult: 1.35, count: 1, spread: 0, pierce: 2, size: 0.18, color: 0xffc06a, life: 2.2 },
    blockReduction: 0,
    traits: ['Tirs très puissants', 'Carreaux perforants', 'Cadence lente'],
    passive: { chargeBonus: 0.25, guardBreak: 0.5 },
    skills: [
      { name: 'Carreau Perforant', desc: 'Un carreau ultra-rapide transperce tous les ennemis alignés.', lvl: 1, cd: 6, cost: { stamina: 18 }, type: 'projectile', params: { count: 1, spread: 0, speed: 70, dmgMult: 2.4, pierce: 8, radius: 0.3, color: 0xffd28a } },
      { name: 'Boulon Explosif', desc: 'Un carreau qui explose à l’impact.', lvl: 3, cd: 10, cost: { stamina: 24 }, type: 'projectile', params: { count: 1, spread: 0, speed: 42, dmgMult: 2.2, pierce: 1, explodeRadius: 3.5, radius: 0.4, color: 0xffa04a } },
      { name: 'Salve Lourde', desc: 'Cinq carreaux lourds partent en éventail.', lvl: 5, cd: 14, cost: { stamina: 30 }, type: 'projectile', params: { count: 5, spread: 0.6, speed: 46, dmgMult: 1.5, pierce: 2, radius: 0.35, color: 0xffc06a } },
      { name: 'Tir de Couverture', desc: 'Trois carreaux lourds perforants partent en éventail.', lvl: 7, cd: 16, cost: { stamina: 28 }, type: 'projectile', params: { count: 3, spread: 0.35, speed: 50, dmgMult: 2.0, pierce: 3, radius: 0.35, color: 0xffc06a } }
    ],
    ult: { name: 'Arbalète du Destin', desc: 'Ultime : un carreau gigantesque explose et traverse tout.', cd: 40, cost: { stamina: 44 }, type: 'projectile', params: { count: 1, spread: 0, speed: 80, dmgMult: 9.0, pierce: 10, explodeRadius: 4.5, radius: 0.6, color: 0xffb04a } }
  },

  // 14 ------------------------------------------------------------- PISTOLETS
  pistols: {
    id: 'pistols', name: 'Pistolets Magiques', weaponName: 'Pistolets arcaniques',
    desc: "Deux pistolets alimentés par la mana. Tirs rapides, mobilité excellente et barrage de projectiles arcaniques.",
    type: 'ranged', swing: 'shoot',
    range: 2, arc: 0, speed: 1.6, dmgMult: 0.9, critBonus: 0.1,
    combo: [0.8, 0.85, 0.9, 1.1], staminaCost: 6, color: 0x8ad8ff,
    projectile: { speed: 48, dmgMult: 0.95, count: 1, spread: 0.03, pierce: 1, size: 0.14, color: 0x8ad8ff, life: 1.8, element: 'arcane' },
    blockReduction: 0,
    traits: ['Cadence de tir rapide', 'Grande mobilité', 'Dégâts par tir faibles'],
    passive: { moveSpeed: 0.08 },
    skills: [
      { name: 'Double Tir', desc: 'Tire deux balles arcaniques en simultané.', lvl: 1, cd: 4, cost: { stamina: 14 }, type: 'projectile', params: { count: 2, spread: 0.08, speed: 50, dmgMult: 1.1, pierce: 1, radius: 0.22, color: 0x8ad8ff } },
      { name: 'Pas Fantôme', desc: 'Bondissez dans une direction en devenant invulnérable un instant.', lvl: 3, cd: 10, cost: { stamina: 14 }, type: 'dash', params: { dist: 6, invuln: 0.3, color: 0x8ad8ff } },
      { name: 'Barrage Arcanique', desc: 'Dix balles arcaniques arrosent l’avant.', lvl: 5, cd: 10, cost: { stamina: 26 }, type: 'projectile', params: { count: 10, spread: 0.5, speed: 52, dmgMult: 0.9, pierce: 1, radius: 0.22, color: 0xa8e4ff } },
      { name: 'Tir Croisé', desc: 'Six balles arcaniques rapides partent en éventail.', lvl: 7, cd: 12, cost: { stamina: 24 }, type: 'projectile', params: { count: 6, spread: 0.25, speed: 52, dmgMult: 1.3, pierce: 1, radius: 0.25, color: 0x8ad8ff } }
    ],
    ult: { name: 'Déluge de Balles', desc: 'Ultime : vingt-quatre balles balaient le champ de bataille.', cd: 36, cost: { stamina: 42 }, type: 'projectile', params: { count: 24, spread: 0.9, speed: 56, dmgMult: 1.0, pierce: 1, radius: 0.25, color: 0xb8ecff } }
  },

  // 15 --------------------------------------------------------------- GRIMOIRE
  grimoire: {
    id: 'grimoire', name: 'Grimoire', weaponName: 'Grimoire ancien',
    desc: "Un livre de sorts qui amplifie la magie. Lance des runes offensives et renforce toutes vos magies.",
    type: 'ranged', swing: 'cast',
    range: 2, arc: 0, speed: 1.0, dmgMult: 0.9, critBonus: 0.08,
    combo: [0.9, 0.95, 1.0, 1.2], staminaCost: 5, color: 0xc08aff,
    projectile: { speed: 30, dmgMult: 1.1, count: 1, spread: 0, pierce: 1, size: 0.3, color: 0xc08aff, life: 2.2, element: 'arcane' },
    blockReduction: 0,
    traits: ['+25 % de puissance magique', 'Runes offensives', 'Faible au corps à corps'],
    passive: { spellBonus: 0.25, manaCostReduction: 0.1 },
    skills: [
      { name: 'Rune de Feu', desc: 'Une rune enflammée explose à l’impact.', lvl: 1, cd: 5, cost: { mana: 14 }, type: 'projectile', params: { count: 1, spread: 0, speed: 30, dmgMult: 1.8, pierce: 2, explodeRadius: 2.6, radius: 0.35, color: 0xff7a3a, element: 'fire' } },
      { name: 'Rune de Protection', desc: 'Restaure un peu de vie et crée un bouclier.', lvl: 3, cd: 16, cost: { mana: 20 }, type: 'heal', params: { healPercent: 0.1, shieldPercent: 0.3 } },
      { name: 'Explosion Arcanique', desc: 'Une déflagration magique repousse les ennemis.', lvl: 5, cd: 10, cost: { mana: 26 }, type: 'aoe', params: { radius: 5, dmgMult: 2.8, knockback: 3, color: 0xc08aff, element: 'arcane' } },
      { name: 'Chaînes Runiques', desc: 'Trois runes explosives fusent vers l’avant.', lvl: 7, cd: 16, cost: { mana: 30 }, type: 'projectile', params: { count: 3, spread: 0.4, speed: 32, dmgMult: 2.0, pierce: 2, explodeRadius: 2, radius: 0.35, color: 0xc08aff, element: 'arcane' } }
    ],
    ult: { name: 'Apocalypse Arcanique', desc: 'Ultime : une tempête de runes ravage et étourdit la zone.', cd: 42, cost: { mana: 45 }, type: 'aoe', params: { radius: 8, dmgMult: 5.8, stun: 1.2, color: 0xd8a0ff, element: 'arcane' } }
  },

  // 16 -------------------------------------------------------------- BÂTON MAGIQUE
  staff: {
    id: 'staff', name: 'Bâton Magique', weaponName: 'Bâton élémentaire',
    desc: "Un catalyseur élémentaire qui réduit le coût des sorts. Lance des novae glacées ou foudroyantes à distance.",
    type: 'ranged', swing: 'cast',
    range: 2, arc: 0, speed: 1.1, dmgMult: 1.0, critBonus: 0.05,
    combo: [0.9, 0.95, 1.05, 1.3], staminaCost: 6, color: 0x7ad8ff,
    projectile: { speed: 28, dmgMult: 1.15, count: 1, spread: 0, pierce: 1, size: 0.3, color: 0x7ad8ff, life: 2.2, element: 'arcane' },
    blockReduction: 0,
    traits: ['Coût des sorts réduit', 'Novae élémentaires', 'Boucliers de mana'],
    passive: { manaCostReduction: 0.2, spellBonus: 0.1 },
    skills: [
      { name: 'Nova Élémentaire', desc: 'Un orbe de glace explose à l’impact.', lvl: 1, cd: 5, cost: { mana: 12 }, type: 'projectile', params: { count: 1, spread: 0, speed: 30, dmgMult: 1.8, pierce: 1, explodeRadius: 2.4, radius: 0.35, color: 0x7ad8ff, element: 'ice' } },
      { name: 'Barrière de Mana', desc: 'Crée un bouclier et restaure un peu de mana.', lvl: 3, cd: 16, cost: { mana: 18 }, type: 'heal', params: { shieldPercent: 0.35, manaPercent: 0.15 } },
      { name: 'Colère Élémentaire', desc: 'La foudre s’abat autour de vous.', lvl: 5, cd: 12, cost: { mana: 28 }, type: 'aoe', params: { radius: 5.5, dmgMult: 3.0, color: 0x9ae0ff, element: 'lightning' } },
      { name: 'Éclat Élémentaire', desc: 'Un orbe de glace rapide qui explose à l’impact.', lvl: 7, cd: 15, cost: { mana: 30 }, type: 'projectile', params: { count: 1, spread: 0, speed: 36, dmgMult: 3.4, pierce: 2, explodeRadius: 3, radius: 0.45, color: 0x7ad8ff, element: 'ice' } }
    ],
    ult: { name: 'Surcharge Élémentaire', desc: 'Ultime : une tempête de foudre frappe et étourdit la zone.', cd: 42, cost: { mana: 48 }, type: 'aoe', params: { radius: 8, dmgMult: 5.6, stun: 1.0, color: 0xa0e8ff, element: 'lightning' } }
  },

  // 17 ----------------------------------------------------------- LANCE SACRÉE
  holylance: {
    id: 'holylance', name: 'Lance Sacrée', weaponName: 'Lance bénie',
    desc: "Une arme hybride qui marie la portée de la lance à la magie de lumière. Chaque coup rend un peu de vie.",
    type: 'melee', swing: 'thrust',
    range: 4.0, arc: 1.0, speed: 1.05, dmgMult: 1.1, critBonus: 0.06,
    combo: [0.9, 1.0, 1.15, 1.4], staminaCost: 8, color: 0xffe9a8,
    projectile: null, blockReduction: 0.6,
    traits: ['Hybride mêlée/magie', 'Soins en frappant', 'Bonne garde'],
    passive: { healOnHit: 0.06 },
    skills: [
      { name: 'Lumière Percutante', desc: 'Un rayon de lumière perce tout sur sa trajectoire.', lvl: 1, cd: 6, cost: { mana: 12 }, type: 'beam', params: { length: 14, width: 1.6, dmgMult: 2.0, color: 0xffe9a8, element: 'light' } },
      { name: 'Bénédiction', desc: 'Restaure 25 % des PV et crée un petit bouclier.', lvl: 3, cd: 16, cost: { mana: 20 }, type: 'heal', params: { healPercent: 0.25, shieldPercent: 0.15 } },
      { name: 'Jugement Céleste', desc: 'Une onde de lumière étourdit les ennemis proches.', lvl: 5, cd: 12, cost: { mana: 26 }, type: 'aoe', params: { radius: 5, dmgMult: 2.8, stun: 1.0, color: 0xffe9a8, element: 'light' } },
      { name: 'Joute Sacrée', desc: 'Foncez en brandissant la lance, auréolé de lumière.', lvl: 7, cd: 16, cost: { mana: 26 }, type: 'dash_slash', params: { dist: 10, radius: 2, dmgMult: 2.8, color: 0xffe9a8 } }
    ],
    ult: { name: 'Colère du Ciel', desc: 'Ultime : un faisceau céleste gigantesque étourdit tout sur son passage.', cd: 44, cost: { mana: 46 }, type: 'beam', params: { length: 20, width: 3.0, dmgMult: 6.5, stun: 1.5, color: 0xfff2c0, element: 'light' } }
  },

  // 18 ------------------------------------------------------------------- FOUET
  whip: {
    id: 'whip', name: 'Fouet', weaponName: 'Fouet tressé',
    desc: "Une arme souple à moyenne portée. Contrôlez les adversaires en les attirant, en les ralentissant ou en les étourdissant.",
    type: 'melee', swing: 'whip',
    range: 4.5, arc: 1.4, speed: 1.25, dmgMult: 0.9, critBonus: 0.05,
    combo: [0.8, 0.85, 0.95, 1.25], staminaCost: 6, color: 0xff8ac8,
    projectile: null, blockReduction: 0.4,
    traits: ['Contrôle à moyenne portée', 'Attire les ennemis', 'Dégâts moyens'],
    passive: { moveSpeed: 0.05 },
    skills: [
      { name: 'Lacet', desc: 'Attire tous les ennemis proches vers vous.', lvl: 1, cd: 5, cost: { stamina: 14 }, type: 'pull', params: { radius: 9, dmgMult: 1.8, color: 0xff8ac8 } },
      { name: 'Entrave', desc: 'Enchaîne et étourdit les ennemis dans une large zone.', lvl: 3, cd: 10, cost: { stamina: 18 }, type: 'aoe', params: { radius: 6, dmgMult: 1.8, stun: 2.0, slow: 3, color: 0xff8ac8 } },
      { name: 'Fouet Cinglant', desc: 'Un claquement circulaire ralentit les ennemis.', lvl: 5, cd: 8, cost: { stamina: 22 }, type: 'aoe', params: { radius: 5, dmgMult: 2.6, slow: 2, color: 0xffa0d0 } },
      { name: 'Liane Cinglante', desc: 'Un coup de fouet chargé d’énergie étourdit les ennemis alignés.', lvl: 7, cd: 14, cost: { stamina: 26 }, type: 'beam', params: { length: 9, width: 1.5, dmgMult: 3.2, stun: 1.5, color: 0xff8ac8 } }
    ],
    ult: { name: 'Danse des Mille Lanières', desc: 'Ultime : un déluge de lanières étourdit toute la zone.', cd: 38, cost: { stamina: 38 }, type: 'aoe', params: { radius: 6.5, dmgMult: 2.4, stun: 1.6, color: 0xff9ad8 } }
  },

  // 19 -------------------------------------------------------- BOUCLIER ET ÉPÉE
  swordshield: {
    id: 'swordshield', name: 'Bouclier et Épée', weaponName: 'Épée et bouclier',
    desc: "Le combattant ultime de la défense. Pare la majorité des dégâts, repousse les assauts et contre-attaque avec aplomb.",
    type: 'melee', swing: 'shield',
    range: 3.2, arc: 2.0, speed: 0.95, dmgMult: 1.0, critBonus: 0.05,
    combo: [0.85, 0.95, 1.2], staminaCost: 8, color: 0x9ac8ff,
    projectile: null, blockReduction: 0.8,
    traits: ['Meilleure garde du jeu', 'Contre-attaques solides', 'Dégâts modestes'],
    passive: { shieldBlock: true, blockBonus: 0.1 },
    skills: [
      { name: 'Bouclier Céleste', desc: 'Une onde de choc repousse et étourdit les ennemis.', lvl: 1, cd: 6, cost: { stamina: 16 }, type: 'aoe', params: { radius: 3.5, dmgMult: 2.0, stun: 0.8, knockback: 4, color: 0x9ac8ff } },
      { name: 'Rempart', desc: 'Crée un bouclier protecteur pendant 6 secondes.', lvl: 3, cd: 16, cost: { stamina: 12 }, type: 'buff', params: { stat: 'shield', value: 0.4, duration: 6, name: 'Rempart' } },
      { name: 'Charge du Bouclier', desc: 'Foncez bouclier en avant en renversant les ennemis.', lvl: 5, cd: 9, cost: { stamina: 22 }, type: 'dash_slash', params: { dist: 9, radius: 2.2, dmgMult: 2.6, color: 0x9ac8ff } },
      { name: 'Frappe du Bastion', desc: 'Une charge au bouclier qui projette tous les ennemis proches.', lvl: 7, cd: 16, cost: { stamina: 30 }, type: 'aoe', params: { radius: 4.5, dmgMult: 3.4, knockback: 6, color: 0x9ac8ff } }
    ],
    ult: { name: 'Serment du Gardien', desc: 'Ultime : une explosion de lumière étourdit toute la zone.', cd: 42, cost: { stamina: 42 }, type: 'aoe', params: { radius: 6, dmgMult: 5.2, stun: 1.6, knockback: 5, color: 0xb8dcff } }
  },

  // 20 ---------------------------------------------------------- DOUBLES ÉVENTAILS
  fans: {
    id: 'fans', name: 'Doubles Éventails', weaponName: 'Éventails de guerre',
    desc: "Des éventails d’acier qui tranchent et déchaînent le vent. Attaques élégantes, lames d’air à distance et contrôle des foules.",
    type: 'ranged', swing: 'slash_h',
    range: 2, arc: 0, speed: 1.3, dmgMult: 0.9, critBonus: 0.1,
    combo: [0.8, 0.85, 0.9, 1.15], staminaCost: 6, color: 0xa8ffd8,
    projectile: { speed: 36, dmgMult: 0.95, count: 1, spread: 0.06, pierce: 2, size: 0.3, color: 0xa8ffd8, life: 1.8, element: 'wind' },
    blockReduction: 0,
    traits: ['Lames de vent à distance', 'Bonne mobilité', 'Contrôle par le vent'],
    passive: { moveSpeed: 0.1 },
    skills: [
      { name: 'Éventail de Lames', desc: 'Cinq lames de vent partent en éventail.', lvl: 1, cd: 5, cost: { stamina: 16 }, type: 'projectile', params: { count: 5, spread: 0.9, speed: 34, dmgMult: 0.9, pierce: 2, radius: 0.3, color: 0xa8ffd8 } },
      { name: 'Bourrasque', desc: 'Une rafale repousse et ralentit les ennemis.', lvl: 3, cd: 9, cost: { stamina: 20 }, type: 'aoe', params: { radius: 5, dmgMult: 2.0, knockback: 5, slow: 2, color: 0xa8ffd8 } },
      { name: 'Danse du Vent', desc: 'Trois entailles circulaires tailladent les ennemis proches.', lvl: 5, cd: 10, cost: { stamina: 24 }, type: 'aoe', params: { radius: 4.5, dmgMult: 2.2, hits: 3, color: 0xb8ffe0 } },
      { name: 'Valse des Éventails', desc: 'Deux tourbillons d’acier et de vent frappent tous les ennemis proches.', lvl: 7, cd: 15, cost: { stamina: 28 }, type: 'aoe', params: { radius: 4.5, dmgMult: 3.0, hits: 2, color: 0xa8ffd8 } }
    ],
    ult: { name: 'Ouragan des Cieux', desc: 'Ultime : douze lames de vent balaient tout devant vous.', cd: 38, cost: { stamina: 38 }, type: 'projectile', params: { count: 12, spread: 1.4, speed: 38, dmgMult: 1.7, pierce: 3, radius: 0.4, color: 0xc8ffe8 } }
  }
};

export function getStyle(id) {
  return STYLES[id] || STYLES.longsword;
}
