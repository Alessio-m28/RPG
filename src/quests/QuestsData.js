// Arcane Realms — PNJ, quête principale, quêtes secondaires et contrats

export const NPCS = [
  {
    id: 'elder_mira', name: 'Ancienne Mira', title: 'Gardienne d’Aubéclat', region: 'aetheria', dx: 2.6, dz: -3.4, role: 'elder',
    appearance: { morphology: 'female', skin: '#e8c8a8', hair: '#d8d8e2', hairstyle: 1, eyes: '#3b7dd8', outfit: 2, outfitColor: '#4a3a7a' },
    greeting: "Approche, enfant. L'équilibre du royaume se fissure depuis que le portail astral s'est réveillé.",
  },
  {
    id: 'marchand_borin', name: 'Borin', title: 'Marchand ambulant', region: 'aetheria', dx: -5.6, dz: 6.6, role: 'merchant',
    appearance: { morphology: 'male', skin: '#d8a878', hair: '#6b4423', hairstyle: 0, eyes: '#3aa86a', outfit: 0, outfitColor: '#8a6a3a' },
    greeting: "Ah, un aventurier ! J'ai des potions fraîches et beaucoup de rumeurs à vendre... ou à offrir.",
  },
  {
    id: 'forgeron_thane', name: 'Thane', title: 'Forgeron', region: 'aetheria', dx: -8.2, dz: -8.4, role: 'smith',
    appearance: { morphology: 'male', skin: '#c98e62', hair: '#1c1a1a', hairstyle: 2, eyes: '#8a5a2a', outfit: 1, outfitColor: '#3a3a44' },
    greeting: "Le métal ne ment jamais. Apporte-moi du fer, et je t'aiderai à forger ta légende.",
  },
  {
    id: 'chasseur_lysa', name: 'Lysa', title: 'Chasseuse', region: 'aetheria', dx: 9.2, dz: -11.5, role: 'hunter',
    appearance: { morphology: 'female', skin: '#e8b98a', hair: '#a0703a', hairstyle: 3, eyes: '#3aa86a', outfit: 3, outfitColor: '#3a6a4a' },
    greeting: "Les loups deviennent agressifs depuis peu. Si tu les chasses, je saurai récompenser ton courage.",
  },
  {
    id: 'hermite_nolan', name: 'Nolan l’Hermite', title: 'Gardien des Racines', region: 'forest', dx: 2.6, dz: -3.4, role: 'hermit',
    appearance: { morphology: 'male', skin: '#c98e62', hair: '#6a6a5a', hairstyle: 1, eyes: '#3b7dd8', outfit: 0, outfitColor: '#3a5a3a' },
    greeting: "La forêt murmure ton nom, étranger. Ses racines saignent depuis que Sylvath a tourné le dos aux anciens serments.",
  },
  {
    id: 'forestière_aelys', name: 'Aelys la Forestière', title: 'Sentinelle sylvestre', region: 'forest', dx: -6.4, dz: 5.6, role: 'hunter',
    appearance: { morphology: 'female', skin: '#e8c8a8', hair: '#d9b36a', hairstyle: 1, eyes: '#3aa86a', outfit: 3, outfitColor: '#3a5c4a' },
    greeting: "Les cristaux de la forêt sont rares et précieux. Rapporte-m'en, et je te montrerai les sentiers secrets.",
  },
  {
    id: 'chasseur_brok', name: 'Brok le Trappeur', title: 'Éclaireur de Drakmor', region: 'drakmor', dx: 2.6, dz: -3.4, role: 'hunter',
    appearance: { morphology: 'male', skin: '#b98a62', hair: '#3a2a1a', hairstyle: 1, eyes: '#3b7dd8', outfit: 1, outfitColor: '#5a6a8a' },
    greeting: "Le vent du nord apporte les loups des neiges. Reste vigilant : leurs crocs gèlent le sang.",
  },
  {
    id: 'forgeronne_astrid', name: 'Astrid', title: 'Forgeronne des cimes', region: 'drakmor', dx: -6.0, dz: 6.0, role: 'smith',
    appearance: { morphology: 'female', skin: '#f2d2b0', hair: '#a83a3a', hairstyle: 3, eyes: '#3b7dd8', outfit: 1, outfitColor: '#5a3a3a' },
    greeting: "La glace éternelle forge les meilleures lames. Apporte-moi des éclats et je te récompenserai.",
  },
  {
    id: 'nomade_sahar', name: 'Sahar le Nomade', title: 'Guide du désert', region: 'solarys', dx: 2.6, dz: -3.4, role: 'nomad',
    appearance: { morphology: 'male', skin: '#9c6a44', hair: '#1c1a1a', hairstyle: 0, eyes: '#8a5a2a', outfit: 4, outfitColor: '#c9a15a' },
    greeting: "Le désert garde jalousement ses trésors dans des coffres oubliés. J'en connais quelques cachettes.",
  },
  {
    id: 'pretresse_nour', name: 'Nour la Prêtresse', title: 'Prêtresse du Soleil', region: 'solarys', dx: -6.0, dz: 6.2, role: 'priest',
    appearance: { morphology: 'female', skin: '#c98e62', hair: '#1c1a1a', hairstyle: 4, eyes: '#d8b03a', outfit: 2, outfitColor: '#c9a15a' },
    greeting: "Les momies errent près du temple de Khepri. Purifie-les, et la lumière du soleil t'en saura gré.",
  },
  {
    id: 'veilleur_kain', name: 'Kain le Veilleur', title: 'Chef des Veilleurs', region: 'cursed', dx: 2.6, dz: -3.4, role: 'guard',
    appearance: { morphology: 'male', skin: '#d9a88a', hair: '#1c1a1a', hairstyle: 0, eyes: '#c93a3a', outfit: 5, outfitColor: '#2a2f3a' },
    greeting: "Ces terres sont maudites. Chaque mort-vivant abattu est une victoire pour les vivants.",
  },
  {
    id: 'alchimiste_vega', name: 'Vega l’Alchimiste', title: 'Alchimiste exilée', region: 'cursed', dx: -6.2, dz: 6.0, role: 'merchant',
    appearance: { morphology: 'female', skin: '#b9a8d8', hair: '#6a3a9a', hairstyle: 4, eyes: '#9a4ad8', outfit: 2, outfitColor: '#5a4a7a' },
    greeting: "Les os anciens sont un ingrédient rare. Apporte-m'en et je te récompenserai généreusement.",
  },
  {
    id: 'capitaine_marin', name: 'Capitaine Marin', title: 'Capitaine du port', region: 'azur', dx: 2.6, dz: -3.4, role: 'guard',
    appearance: { morphology: 'male', skin: '#d8a878', hair: '#3a2a1a', hairstyle: 0, eyes: '#3b7dd8', outfit: 6, outfitColor: '#3a5c8a' },
    greeting: "Les pirates maudits pillent nos côtes. Abats-les, et Port-Azur se souviendra de ton nom.",
  },
  {
    id: 'pêcheur_lio', name: 'Lio le Pêcheur', title: 'Pêcheur de Port-Azur', region: 'azur', dx: -6.4, dz: 6.4, role: 'fisher',
    appearance: { morphology: 'neutral', skin: '#c98e62', hair: '#4aa88a', hairstyle: 2, eyes: '#3aa86a', outfit: 0, outfitColor: '#3a6a7a' },
    greeting: "Les coquillages nacrés brillent sur les plages à l'aube. J'en collectionne, si tu en trouves !",
  },
  {
    id: 'oracle_astral', name: 'L’Oracle Astral', title: 'Gardien du Sanctuaire Céleste', region: 'astral', dx: 2.4, dz: -3.2, role: 'oracle',
    appearance: { morphology: 'neutral', skin: '#b9a8d8', hair: '#e8e2d0', hairstyle: 4, eyes: '#9a4ad8', outfit: 7, outfitColor: '#6a5ab8' },
    greeting: "Tu as traversé les voiles du monde. Nyxar t'attend au centre de l'île. Prépare ton âme... et tes lames.",
  },
];

// ------------------------------------------------------------ QUÊTE PRINCIPALE
export const MAIN_QUEST = {
  id: 'main', name: "L'Écho du Vide", type: 'main',
  desc: "Le portail astral s'est réveillé. Pour rétablir l'équilibre, retrouvez les cinq gardiens des royaumes et affrontez Nyxar, l'Écho du Vide.",
  stages: [
    { text: "Parlez à l'Ancienne Mira à Aubéclat.", objective: { type: 'talk', target: 'elder_mira', desc: 'Parler à l’Ancienne Mira (Aubéclat)' } },
    { text: "Le Cœur de la Forêt", objective: { type: 'boss', target: 'sylvath', desc: 'Vaincre Sylvath, l’Arbre-Cœur (Forêt des Anciens)' }, rewards: { xp: 300, gold: 150, tickets: 1, resources: { cristal: 2 } } },
    { text: "Le Dragon des Cimes", objective: { type: 'boss', target: 'frostmar', desc: 'Vaincre Frostmar, Dragon des Cimes (Montagnes de Drakmor)' }, rewards: { xp: 700, gold: 300, tickets: 1, resources: { glace: 2 } } },
    { text: "Le Pharaon Oublié", objective: { type: 'boss', target: 'khepri', desc: 'Vaincre Khepri, Pharaon Oublié (Désert de Solarys)' }, rewards: { xp: 1200, gold: 450, tickets: 1, resources: { or_sable: 2 } } },
    { text: "Le Seigneur des Ombres", objective: { type: 'boss', target: 'malakar', desc: 'Vaincre Malakar, Seigneur des Ombres (Terres Maudites)' }, rewards: { xp: 1800, gold: 600, tickets: 1, resources: { os: 2 } } },
    { text: "Le Léviathan", objective: { type: 'boss', target: 'leviathan', desc: 'Vaincre le Léviathan des Abysses (Archipel d’Azur)' }, rewards: { xp: 2600, gold: 800, tickets: 2, resources: { coquillage: 2 } } },
    { text: "Le Portail Astral", objective: { type: 'reach', target: 'astral', desc: 'Traverser le Portail Astral (près du Château d’Aetheria)' }, rewards: { xp: 1500, gold: 500, tickets: 2 } },
    { text: "Nyxar, l'Écho du Vide", objective: { type: 'boss', target: 'nyxar', desc: 'Vaincre Nyxar, l’Écho du Vide (Royaume Astral)' }, rewards: { xp: 5000, gold: 2000, tickets: 5 } },
  ],
};

// ------------------------------------------------------------ QUÊTES SECONDAIRES
export const QUESTS = {
  loups_plaines: {
    id: 'loups_plaines', name: 'Les loups des plaines', type: 'side', giver: 'chasseur_lysa', region: 'aetheria',
    desc: "Les loups s'approchent trop près d'Aubéclat. Lysa veut que tu en élimines quelques-uns.",
    objectives: [{ type: 'kill', target: 'wolf', count: 5, desc: 'Tuer 5 loups des plaines' }],
    rewards: { xp: 140, gold: 60, items: [{ id: 'potion_hp', count: 2 }] },
  },
  herbes_medecine: {
    id: 'herbes_medecine', name: 'Herbes médicinales', type: 'side', giver: 'marchand_borin', region: 'aetheria',
    desc: "Borin a besoin d'herbes médicinales pour préparer ses remèdes.",
    objectives: [{ type: 'collect', resource: 'herbe', count: 4, desc: 'Récolter 4 herbes médicinales' }],
    rewards: { xp: 100, gold: 80, items: [{ id: 'potion_mp', count: 1 }] },
  },
  forge_epreuve: {
    id: 'forge_epreuve', name: "L'épreuve du forgeron", type: 'side', giver: 'forgeron_thane', region: 'aetheria',
    desc: "Thane veut voir si tu maîtrises la fabrication. Fabrique un objet au menu Artisanat (Inventaire).",
    objectives: [{ type: 'craft', count: 1, desc: 'Fabriquer 1 objet (Artisanat)' }],
    rewards: { xp: 140, gold: 70, equipment: { rarity: 2, boost: 0.3 } },
  },
  gardien_citadelle: {
    id: 'gardien_citadelle', name: 'Le Gardien de la Citadelle', type: 'side', giver: 'forgeron_thane', region: 'aetheria',
    desc: "Un colosse de pierre garde les ruines au nord-est d'Aubéclat. Thane veut qu'il soit détruit.",
    objectives: [{ type: 'boss', target: 'gardien', count: 1, desc: 'Vaincre le Gardien de la Citadelle' }],
    rewards: { xp: 260, gold: 150, tickets: 2, equipment: { rarity: 3, boost: 0.3 } },
  },
  coeur_foret: {
    id: 'coeur_foret', name: 'Les araignées du Refuge', type: 'side', giver: 'hermite_nolan', region: 'forest',
    desc: "Les araignées géantes envahissent les abords du Refuge des Racines.",
    objectives: [{ type: 'kill', target: 'spider', count: 6, desc: 'Tuer 6 araignées géantes' }],
    rewards: { xp: 320, gold: 120, items: [{ id: 'potion_hp', count: 2 }] },
  },
  cristaux_foret: {
    id: 'cristaux_foret', name: 'Cristaux de la forêt', type: 'side', giver: 'forestière_aelys', region: 'forest',
    desc: "Aelys a besoin de cristaux arcaniques pour renforcer les charmes du refuge.",
    objectives: [{ type: 'collect', resource: 'cristal', count: 3, desc: 'Récolter 3 cristaux arcaniques' }],
    rewards: { xp: 360, gold: 140, equipment: { rarity: 2, boost: 0.35 } },
  },
  loups_neige: {
    id: 'loups_neige', name: 'Les loups des neiges', type: 'side', giver: 'chasseur_brok', region: 'drakmor',
    desc: "Brok veut éclaircir les sentiers autour de Pierrail.",
    objectives: [{ type: 'kill', target: 'ice_wolf', count: 4, desc: 'Tuer 4 loups des neiges' }],
    rewards: { xp: 480, gold: 200, items: [{ id: 'potion_hp', count: 2 }] },
  },
  forge_glace: {
    id: 'forge_glace', name: "Le métal des cimes", type: 'side', giver: 'forgeronne_astrid', region: 'drakmor',
    desc: "Astrid cherche des éclats de glace pour forger une arme légendaire.",
    objectives: [{ type: 'collect', resource: 'glace', count: 4, desc: 'Récolter 4 éclats de glace' }],
    rewards: { xp: 500, gold: 220, equipment: { rarity: 3, boost: 0.35 } },
  },
  tresors_sables: {
    id: 'tresors_sables', name: 'Les coffres du désert', type: 'side', giver: 'nomade_sahar', region: 'solarys',
    desc: "Sahar affirme que des coffres oubliés dorment dans les ruines du désert.",
    objectives: [{ type: 'chest', count: 2, region: 'solarys', desc: 'Ouvrir 2 coffres dans le désert' }],
    rewards: { xp: 700, gold: 260, items: [{ id: 'elixir', count: 1 }] },
  },
  momies_temple: {
    id: 'momies_temple', name: 'Les momies du temple', type: 'side', giver: 'pretresse_nour', region: 'solarys',
    desc: "Les momies gardiennes rôdent près du temple de Khepri.",
    objectives: [{ type: 'kill', target: 'mummy', count: 4, desc: 'Tuer 4 momies gardiennes' }],
    rewards: { xp: 760, gold: 300, equipment: { rarity: 3, boost: 0.4 } },
  },
  lumiere_terres: {
    id: 'lumiere_terres', name: 'Lumière sur les Terres Maudites', type: 'side', giver: 'veilleur_kain', region: 'cursed',
    desc: "Kain et ses veilleurs contiennent tant bien que mal les morts-vivants.",
    objectives: [{ type: 'kill', target: 'skeleton', count: 5, desc: 'Détruire 5 squelettes' }],
    rewards: { xp: 950, gold: 360, items: [{ id: 'potion_hp', count: 3 }], tickets: 1 },
  },
  alchimie_os: {
    id: 'alchimie_os', name: 'Alchimie noire', type: 'side', giver: 'alchimiste_vega', region: 'cursed',
    desc: "Vega a besoin d'os anciens pour ses expériences... peu recommandables.",
    objectives: [{ type: 'collect', resource: 'os', count: 3, desc: 'Récolter 3 os anciens' }],
    rewards: { xp: 950, gold: 380, equipment: { rarity: 3, boost: 0.45 } },
  },
  pirates_azur: {
    id: 'pirates_azur', name: 'Les pirates maudits', type: 'side', giver: 'capitaine_marin', region: 'azur',
    desc: "Les pirates maudits menacent Port-Azur. Le capitaine Marin veut s'en débarrasser.",
    objectives: [{ type: 'kill', target: 'pirate', count: 4, desc: 'Vaincre 4 pirates maudits' }],
    rewards: { xp: 1400, gold: 500, equipment: { rarity: 4, boost: 0.4 }, tickets: 1 },
  },
  coquillages: {
    id: 'coquillages', name: 'Coquillages nacrés', type: 'side', giver: 'pêcheur_lio', region: 'azur',
    desc: "Lio collectionne les coquillages nacrés qui s'échouent sur les plages.",
    objectives: [{ type: 'collect', resource: 'coquillage', count: 4, desc: 'Récolter 4 coquillages nacrés' }],
    rewards: { xp: 1200, gold: 420, items: [{ id: 'elixir', count: 1 }] },
  },
  crypte_epreuve: {
    id: 'crypte_epreuve', name: "L'épreuve de la Crypte", type: 'side', giver: 'chasseur_lysa', region: 'aetheria',
    desc: "La Crypte d'Aubéclat regorge de goules. Lysa veut que tu nettoies le donjon.",
    objectives: [{ type: 'dungeon', target: 'aetheria', count: 1, desc: "Terminer le donjon Crypte d'Aubéclat" }],
    rewards: { xp: 280, gold: 160, tickets: 2, equipment: { rarity: 3, boost: 0.35 } },
  },
  sanctuaire_racines: {
    id: 'sanctuaire_racines', name: 'Le Sanctuaire des Racines', type: 'side', giver: 'hermite_nolan', region: 'forest',
    desc: "Le sanctuaire souterrain de la forêt est envahi par les esprits corrompus.",
    objectives: [{ type: 'dungeon', target: 'forest', count: 1, desc: 'Terminer le donjon Sanctuaire des Racines' }],
    rewards: { xp: 520, gold: 260, tickets: 2, equipment: { rarity: 3, boost: 0.4 } },
  },
};

export const QUEST_IDS = Object.keys(QUESTS);
