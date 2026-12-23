import catalog from './fishing-guide/fish.json';
import { hours } from './fishing-guide/rules';
import type { Spot } from './fishing-guide/rules';
import directory from './gift-tracker/villagers.json';

const tips: Record<string, string> = {
  Abigail: 'Amethyst is available in the Mines.',
  Leah: 'You can buy Salad at the Stardrop Saloon.',
  Sebastian: 'Look for Frozen Tears in the Mines.',
  Shane: 'You can buy Pizza at the Stardrop Saloon.',
};

// The first entry in each tier describes shared tastes and exceptions.
export const villagers = Object.fromEntries(directory.map(person => [
  person.name.toLowerCase(), {
    name: person.name,
    birthday: person.season + ' ' + person.day,
    loved: person.Love.slice(1),
    liked: person.Like.slice(1),
    hated: person.Hate.slice(1),
    disliked: person.Dislike.slice(1),
    neutral: person.Neutral.slice(1),
    tip: tips[person.name],
  },
]));
export type GiftFacts = typeof villagers[string];

const chatFish = [
  'Catfish', 'Eel', 'Ghostfish', 'Largemouth Bass', 'Pufferfish', 'Rainbow Trout', 'Red Snapper', 'Sardine',
  'Smallmouth Bass', 'Squid', 'Sturgeon', 'Sunfish', 'Tuna', 'Walleye', 'Woodskip',
];

// Fish with quick answers. The archive covers the rest.
export const fish = Object.fromEntries(catalog.filter(({ name }) => chatFish.includes(name)).map(({ name, spots }) => [
  name.toLowerCase().replaceAll(' ', '-'), {
    name,
    spots: spots.map((spot: Spot) => ({
      location: spot.locations.join(', ').replace(/\bIsland /g, 'Ginger Island ').replace('Pirate Cove', 'Pirate Cove on Ginger Island'),
      seasons: spot.seasons.map(season => season.toLowerCase()),
      hours: hours(spot).replace('Any time', 'any time'),
      weather: { Any: 'any weather', Dry: 'dry weather', Rain: 'rain' }[spot.weather],
      event: spot.days && `${spot.event} (${spot.seasons[0]} ${spot.days[0]}–${spot.days.at(-1)})`,
    })),
  },
]));
export type FishFacts = typeof fish[string];

export const guides = {
  'getting-started': {
    title: 'Getting Started', page: 'Getting_Started', terms: 'beginner beginners gameplay activities overview',
    text: 'You choose how to spend your days in Stardew Valley. You can grow crops and raise animals, go fishing, forage, or explore the mines. In town, you can make friends, take on quests, and help restore the Community Center.',
    firstDay: 'For a simple first day, take care of your farm in the morning, then head into town to meet your neighbors.',
    firstSteps: 'If you started with Parsnip Seeds, use your hoe to till a small patch, then plant and water the seeds. On Meadowlands Farm, start by putting hay on the feeding bench for your chickens.',
    moreIdeas: 'Try donating a find to the Museum, cooking a meal, or crafting something for your farm.',
  },
  'linus-friendship': {
    title: 'Linus', page: 'Linus', terms: 'linus hearts sashimi wild bait',
    text: 'Linus mails you the Sashimi recipe at three hearts. His four-heart event teaches you to craft Wild Bait. He likes Daffodils.',
  },
  'caroline-friendship': {
    title: 'Caroline', page: 'Caroline', terms: 'caroline hearts tea sapling',
    text: 'Caroline mails you the Tea Sapling recipe after you see her two-heart event. She likes Daffodils.',
  },
  friendship: {
    title: 'Friendship and gifts', page: 'Friendship#Gifts', terms: 'friendship gifts gifting villagers hearts birthday weekly limit',
    text: 'Most villagers accept one gift per day and two per week. The gifting week starts on Sunday. A birthday allows an extra gift after the weekly limit. Check the Social tab for the villager’s Gift Log.',
  },
  fish: {
    title: 'Fish by season and location', page: 'Fish#Fishing_Pole_Fish', terms: 'fish fishing where spots catch weather location season',
    text: 'Fishing varies by location, time, season, and weather. Ask for the missing detail when it changes what players can catch.',
  },
  'training-rod': {
    title: 'Training Rod', page: 'Training_Rod', terms: 'training rod beginner easier green bar willy bait tackle fishing trouble',
    text: 'Willy sells the Training Rod for 25g. Below fishing level 5, it makes the green bar the same size as at level 5. It catches fish with difficulty below 50 and cannot use bait or tackle.',
  },
  mines: {
    title: 'The Mines', page: 'The_Mines', terms: 'mines mining elevator floors checkpoints unlock open',
    text: 'The Mines open on Spring 5 of Year 1. Their elevator saves progress at every fifth floor you reach.',
  },
  'farm-maps': {
    title: 'Farm Maps', page: 'Farm_Maps', terms: 'farm maps layouts',
    text: [
      'The base game has these eight farm layouts in version 1.6. Players pick one when creating a save.',
      'Standard Farm has the most tillable land and is a flexible first choice for crops and animals.',
      'Riverland Farm lets players fish for river fish on the farm, with less land for crops. A Fish Smoker is included from version 1.6 onward.',
      'Forest Farm has seasonal forage and renewable hardwood stumps, with less room for crops than Standard Farm.',
      'Hill-top Farm has a small quarry. Cliffs and water break up the planting space.',
      'Wilderness Farm has monsters at night by default.',
      'Four Corners Farm divides the land into four areas with different features, making it easy to share space in co-op. It was added in 1.4.',
      'Beach Farm suits fishing and foraging. Sprinklers work only on non-sandy tiles. It was added in 1.5.',
      'Meadowlands Farm comes with a coop, two chickens, and blue grass. It was added in 1.6.',
    ].join('\n'),
  },
} as const;
