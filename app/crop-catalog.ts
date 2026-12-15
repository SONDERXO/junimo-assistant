export type CropSeason = 'spring' | 'summer' | 'fall' | 'winter';

export type CropSeed = {
  name: string;
  seedName?: string;
  seasons: readonly CropSeason[];
  seedPrice: number | null;
  growthDays: number | null;
  salePrice: number | null;
  regrowth?: number;
  yield?: number;
  seller?: string;
  note?: string;
  source?: string;
};

const spring = ['spring'] as const;
const summer = ['summer'] as const;
const fall = ['fall'] as const;
const winter = ['winter'] as const;
const warmSeasons = ['spring', 'summer', 'fall'] as const;
const summerFall = ['summer', 'fall'] as const;
const allSeasons = ['spring', 'summer', 'fall', 'winter'] as const;

export const cropCatalog: readonly CropSeed[] = [
  { name: 'Blue Jazz', seedName: 'Jazz Seeds', seasons: spring, seedPrice: 30, growthDays: 7, salePrice: 50 },
  { name: 'Carrot', seasons: spring, seedPrice: null, growthDays: 3, salePrice: 35, note: 'Available in Stardew Valley 1.6 and later.' },
  { name: 'Cauliflower', seasons: spring, seedPrice: 80, growthDays: 12, salePrice: 175 },
  { name: 'Coffee Bean', seedName: 'Coffee Bean', seasons: ['spring', 'summer'], seedPrice: 2500, growthDays: 10, salePrice: 15, regrowth: 2, yield: 4, seller: 'Traveling Cart' },
  { name: 'Garlic', seasons: spring, seedPrice: 40, growthDays: 4, salePrice: 60, seller: 'Pierre’s from Year 2' },
  { name: 'Green Bean', seedName: 'Bean Starter', seasons: spring, seedPrice: 60, growthDays: 10, salePrice: 40, regrowth: 3, note: 'Leave a path to reach the trellis.' },
  { name: 'Kale', seasons: spring, seedPrice: 70, growthDays: 6, salePrice: 110 },
  { name: 'Parsnip', seasons: spring, seedPrice: 20, growthDays: 4, salePrice: 35 },
  { name: 'Potato', seasons: spring, seedPrice: 50, growthDays: 6, salePrice: 80, note: 'Extra potatoes are possible. The estimate counts one per harvest.' },
  { name: 'Rhubarb', seasons: spring, seedPrice: 100, growthDays: 13, salePrice: 220, seller: 'Oasis' },
  { name: 'Strawberry', seasons: spring, seedPrice: 100, growthDays: 8, salePrice: 120, regrowth: 4, seller: 'Egg Festival (Spring 13)' },
  { name: 'Tulip', seedName: 'Tulip Bulb', seasons: spring, seedPrice: 20, growthDays: 6, salePrice: 30 },
  { name: 'Unmilled Rice', seedName: 'Rice Shoot', seasons: spring, seedPrice: 40, growthDays: 8, salePrice: 30, seller: 'Pierre’s from Year 2', note: 'Irrigated shoots can mature in 6 days. This estimate uses dry-field timing.' },
  { name: 'Blueberry', seasons: summer, seedPrice: 80, growthDays: 13, salePrice: 50, regrowth: 4, yield: 3 },
  { name: 'Corn', seasons: summerFall, seedPrice: 150, growthDays: 14, salePrice: 50, regrowth: 4 },
  { name: 'Hops', seedName: 'Hops Starter', seasons: summer, seedPrice: 60, growthDays: 11, salePrice: 25, regrowth: 1, note: 'Leave a path to reach the trellis.' },
  { name: 'Hot Pepper', seedName: 'Pepper Seeds', seasons: summer, seedPrice: 40, growthDays: 5, salePrice: 40, regrowth: 3 },
  { name: 'Melon', seasons: summer, seedPrice: 80, growthDays: 12, salePrice: 250 },
  { name: 'Poppy', seasons: summer, seedPrice: 100, growthDays: 7, salePrice: 140 },
  { name: 'Radish', seasons: summer, seedPrice: 40, growthDays: 6, salePrice: 90 },
  { name: 'Red Cabbage', seasons: summer, seedPrice: 100, growthDays: 9, salePrice: 260, seller: 'Pierre’s from Year 2' },
  { name: 'Starfruit', seasons: summer, seedPrice: 400, growthDays: 13, salePrice: 750, seller: 'Oasis' },
  { name: 'Summer Spangle', seedName: 'Spangle Seeds', seasons: summer, seedPrice: 50, growthDays: 8, salePrice: 90 },
  { name: 'Summer Squash', seasons: summer, seedPrice: null, growthDays: 6, salePrice: 45, regrowth: 3, note: 'Available in Stardew Valley 1.6 and later.' },
  { name: 'Sunflower', seasons: summerFall, seedPrice: 200, growthDays: 8, salePrice: 80, note: 'This estimate uses Pierre’s price and excludes extra seeds.' },
  { name: 'Tomato', seasons: summer, seedPrice: 50, growthDays: 11, salePrice: 60, regrowth: 4 },
  { name: 'Wheat', seasons: summerFall, seedPrice: 10, growthDays: 4, salePrice: 25 },
  { name: 'Amaranth', seasons: fall, seedPrice: 70, growthDays: 7, salePrice: 150 },
  { name: 'Artichoke', seasons: fall, seedPrice: 30, growthDays: 8, salePrice: 160, seller: 'Pierre’s from Year 2' },
  { name: 'Beet', seasons: fall, seedPrice: 20, growthDays: 6, salePrice: 100, seller: 'Oasis' },
  { name: 'Bok Choy', seasons: fall, seedPrice: 50, growthDays: 4, salePrice: 80 },
  { name: 'Broccoli', seasons: fall, seedPrice: null, growthDays: 8, salePrice: 70, regrowth: 4, note: 'Available in Stardew Valley 1.6 and later.' },
  { name: 'Cranberries', seedName: 'Cranberry Seeds', seasons: fall, seedPrice: 240, growthDays: 7, salePrice: 75, regrowth: 5, yield: 2 },
  { name: 'Eggplant', seasons: fall, seedPrice: 20, growthDays: 5, salePrice: 60, regrowth: 5 },
  { name: 'Fairy Rose', seedName: 'Fairy Seeds', seasons: fall, seedPrice: 200, growthDays: 12, salePrice: 290 },
  { name: 'Grape', seedName: 'Grape Starter', seasons: fall, seedPrice: 60, growthDays: 10, salePrice: 80, regrowth: 3, note: 'Leave a path to reach the trellis.' },
  { name: 'Pumpkin', seasons: fall, seedPrice: 100, growthDays: 13, salePrice: 320 },
  { name: 'Yam', seasons: fall, seedPrice: 60, growthDays: 10, salePrice: 160 },
  { name: 'Powdermelon', seasons: winter, seedPrice: null, growthDays: 7, salePrice: 60, note: 'Look for seeds in winter Seed Spots. Available in Stardew Valley 1.6 and later.' },
  { name: 'Spring Seeds', seedName: 'Spring Seeds', seasons: spring, seedPrice: null, growthDays: 7, salePrice: 30, note: 'Mixed forage. Sale estimates use the cheapest possible result.' },
  { name: 'Summer Seeds', seedName: 'Summer Seeds', seasons: summer, seedPrice: null, growthDays: 7, salePrice: 50, note: 'Mixed forage. Sale estimates use the cheapest possible result.' },
  { name: 'Fall Seeds', seedName: 'Fall Seeds', seasons: fall, seedPrice: null, growthDays: 7, salePrice: 20, note: 'Mixed forage. Sale estimates use the cheapest possible result.' },
  { name: 'Winter Seeds', seedName: 'Winter Seeds', seasons: winter, seedPrice: null, growthDays: 7, salePrice: 60, note: 'Mixed forage. Sale estimates use the cheapest possible result.' },
  { name: 'Fiber', seasons: allSeasons, seedPrice: null, growthDays: 7, salePrice: 1, yield: 4, note: 'No watering needed. The estimate counts the minimum of four Fiber per plant.' },
  { name: 'Ancient Fruit', seedName: 'Ancient Seeds', seasons: warmSeasons, seedPrice: null, growthDays: 28, salePrice: 550, regrowth: 7, note: 'Survives Spring through Fall, so the first harvest can fall in a later season.' },
  { name: 'Pineapple', seasons: summer, seedPrice: null, growthDays: 14, salePrice: 300, regrowth: 7 },
  { name: 'Taro Root', seedName: 'Taro Tuber', seasons: summer, seedPrice: null, growthDays: 10, salePrice: 100, note: 'Irrigated taro can mature in 7 days. This estimate uses dry-field timing.' },
  { name: 'Sweet Gem Berry', seedName: 'Rare Seed', seasons: fall, seedPrice: 1000, growthDays: 24, salePrice: 3000, seller: 'Traveling Cart', note: 'The cart does not stock this seed every day. The estimate uses the regular price.' },
  { name: 'Mixed Seeds', seedName: 'Mixed Seeds', seasons: warmSeasons, seedPrice: null, growthDays: null, salePrice: null, note: 'Growth time and sale price depend on the crop that sprouts.' },
  { name: 'Mixed Flower Seeds', seedName: 'Mixed Flower Seeds', seasons: warmSeasons, seedPrice: null, growthDays: null, salePrice: null, note: 'Growth time and sale price depend on the flower that sprouts.' },
  { name: 'Qi Fruit', seedName: 'Qi Bean', seasons: allSeasons, seedPrice: null, growthDays: 4, salePrice: null, note: 'A crop for the Qi’s Crop special order. Seeds and fruit disappear when the quest ends.' },
];
