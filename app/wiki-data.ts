import type { CropSeason } from './crop-catalog';

export type GiftFacts = {
  name: string;
  birthday: string;
  loved: readonly string[];
  liked?: readonly string[];
  hated?: readonly string[];
  tip?: string;
};

// Selected gift preferences and birthdays from the linked Stardew Valley Wiki pages.
export const villagers = {
  abigail: { name: 'Abigail', birthday: 'Fall 13', loved: ['Amethyst', 'Pumpkin', 'Chocolate Cake', 'Pufferfish', 'Spicy Eel'], tip: 'Amethyst is available in the Mines.' },
  alex: { name: 'Alex', birthday: 'Summer 13', loved: ['Complete Breakfast', 'Salmon Dinner'], liked: ['Field Snack'] },
  elliott: { name: 'Elliott', birthday: 'Fall 5', loved: ['Duck Feather', 'Lobster', 'Pomegranate', 'Squid Ink', 'Tom Kha Soup'] },
  emily: { name: 'Emily', birthday: 'Spring 27', loved: ['Cloth', 'Wool', 'Amethyst', 'Aquamarine', 'Emerald', 'Jade', 'Ruby', 'Topaz'] },
  evelyn: { name: 'Evelyn', birthday: 'Winter 20', loved: ['Beet', 'Chocolate Cake', 'Diamond', 'Fairy Rose', 'Raisins', 'Stuffing', 'Tulip'] },
  haley: { name: 'Haley', birthday: 'Spring 14', loved: ['Coconut', 'Fruit Salad', 'Pink Cake', 'Sunflower'], liked: ['Daffodil'], hated: ['Prismatic Shard'] },
  harvey: { name: 'Harvey', birthday: 'Winter 14', loved: ['Coffee', 'Pickles', 'Super Meal', 'Truffle Oil', 'Wine'] },
  krobus: { name: 'Krobus', birthday: 'Winter 1', loved: ['Diamond', 'Iridium Bar', 'Pumpkin', 'Void Egg', 'Void Mayonnaise', 'Wild Horseradish'] },
  leah: { name: 'Leah', birthday: 'Winter 23', loved: ['Salad', 'Goat Cheese', 'Wine', 'Truffle', 'Vegetable Medley'], tip: 'You can buy Salad at the Stardrop Saloon.' },
  linus: { name: 'Linus', birthday: 'Winter 3', loved: ['Blueberry Tart', 'Cactus Fruit', 'Coconut', 'Dish O’ The Sea', 'Yam'], liked: ['Daffodil'] },
  maru: { name: 'Maru', birthday: 'Summer 10', loved: ['Battery Pack', 'Cauliflower', 'Cheese Cauliflower', 'Diamond', 'Gold Bar', 'Iridium Bar', 'Pepper Poppers', 'Rhubarb Pie', 'Strawberry'] },
  penny: { name: 'Penny', birthday: 'Fall 2', loved: ['Diamond', 'Emerald', 'Melon', 'Poppy'], hated: ['Rabbit’s Foot'] },
  robin: { name: 'Robin', birthday: 'Fall 21', loved: ['Goat Cheese', 'Peach', 'Spaghetti'], liked: ['Hardwood'] },
  sam: { name: 'Sam', birthday: 'Summer 17', loved: ['Cactus Fruit', 'Maple Bar', 'Pizza', 'Tigerseye'], liked: ['Joja Cola'] },
  sebastian: { name: 'Sebastian', birthday: 'Winter 10', loved: ['Frozen Tear', 'Obsidian', 'Pumpkin Soup', 'Sashimi', 'Void Egg'], tip: 'Look for Frozen Tears in the Mines.' },
  shane: { name: 'Shane', birthday: 'Spring 20', loved: ['Hot Pepper', 'Pizza', 'Pepper Poppers', 'Beer'], tip: 'You can buy Pizza at the Stardrop Saloon.' },
  willy: { name: 'Willy', birthday: 'Summer 24', loved: ['Catfish', 'Diamond', 'Gold Bar', 'Iridium Bar', 'Mead', 'Octopus', 'Pumpkin', 'Sea Cucumber', 'Sturgeon'] },
} satisfies Record<string, GiftFacts>;

export type FishingSpot = {
  location: string;
  seasons?: readonly CropSeason[];
  condition?: string;
};

export type FishFacts = {
  name: string;
  hours: string;
  weather: string;
  spots: readonly FishingSpot[];
};

const fishingDay = '6 AM to 7 PM';
const lateNight = '6 PM to 2 AM';
const anyWeather = 'any weather';
const rainy = 'rain';

// Standard fishing times and locations. Special bait and event exceptions are outside these tables.
export const fish = {
  catfish: { name: 'Catfish', hours: '6 AM to midnight', weather: rainy, spots: [
    { location: 'the Pelican Town or Cindersap Forest river', seasons: ['spring', 'fall'] },
    { location: 'the Secret Woods pond or Witch’s Swamp', seasons: ['spring', 'summer', 'fall'] },
    { location: 'the town or forest river, Secret Woods pond, or Witch’s Swamp', seasons: ['winter'], condition: 'Use a Rain Totem.' },
  ] },
  eel: { name: 'Eel', hours: '4 PM to 2 AM', weather: rainy, spots: [{ location: 'the Beach', seasons: ['spring', 'fall'] }] },
  ghostfish: { name: 'Ghostfish', hours: 'any time', weather: anyWeather, spots: [{ location: 'Mines floors 20 and 60' }] },
  'largemouth-bass': { name: 'Largemouth Bass', hours: fishingDay, weather: anyWeather, spots: [{ location: 'the Mountain Lake' }] },
  pufferfish: { name: 'Pufferfish', hours: 'noon to 4 PM', weather: 'sun', spots: [
    { location: 'the Beach or Beach Farm', seasons: ['summer'] },
    { location: 'Ginger Island West’s ocean, South, Southeast, or Pirate Cove' },
  ] },
  'rainbow-trout': { name: 'Rainbow Trout', hours: fishingDay, weather: 'sun', spots: [{ location: 'the river or Mountain Lake', seasons: ['summer'] }] },
  'red-snapper': { name: 'Red Snapper', hours: fishingDay, weather: rainy, spots: [
    { location: 'the Beach or Beach Farm', seasons: ['summer', 'fall'] },
    { location: 'the Beach or Beach Farm', seasons: ['winter'], condition: 'Use a Rain Totem.' },
  ] },
  sardine: { name: 'Sardine', hours: fishingDay, weather: anyWeather, spots: [{ location: 'the Beach', seasons: ['spring', 'fall', 'winter'] }] },
  'smallmouth-bass': { name: 'Smallmouth Bass', hours: 'any time', weather: anyWeather, spots: [{ location: 'the Pelican Town river or Cindersap Forest pond', seasons: ['spring', 'fall'] }] },
  squid: { name: 'Squid', hours: lateNight, weather: anyWeather, spots: [{ location: 'the Beach', seasons: ['winter'] }] },
  sturgeon: { name: 'Sturgeon', hours: fishingDay, weather: anyWeather, spots: [{ location: 'the Mountain Lake', seasons: ['summer', 'winter'] }] },
  sunfish: { name: 'Sunfish', hours: fishingDay, weather: 'sun or wind', spots: [{ location: 'the town or forest river', seasons: ['spring', 'summer'] }] },
  tuna: { name: 'Tuna', hours: fishingDay, weather: anyWeather, spots: [
    { location: 'the Beach', seasons: ['summer', 'winter'] },
    { location: 'the ocean around Ginger Island, except Island North' },
  ] },
  walleye: { name: 'Walleye', hours: 'noon to 2 AM', weather: rainy, spots: [
    { location: 'the river, Mountain Lake, or Cindersap Forest pond', seasons: ['fall'] },
    { location: 'the river, Mountain Lake, or Cindersap Forest pond', seasons: ['winter'], condition: 'Use a Rain Totem.' },
  ] },
  woodskip: { name: 'Woodskip', hours: 'any time', weather: anyWeather, spots: [{ location: 'the Secret Woods pond or Forest Farm' }] },
} satisfies Record<string, FishFacts>;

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
