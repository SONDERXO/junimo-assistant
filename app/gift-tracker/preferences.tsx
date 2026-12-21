import type villagers from './villagers.json';
import styles from './tracker.module.css';

// Stardew Valley 1.6, English wiki archive (October 2026).
// https://stardewvalleywiki.com/Friendship#Universal_Gifts
// villagers.json uses the Gifts tables at https://stardewvalleywiki.com/{name}#Gifts
// cross-checked against https://stardewvalleywiki.com/List_of_All_Gifts.
const shared = {
  Love: "Golden Pumpkin, Magic Rock Candy, Pearl, Prismatic Shard, Rabbit's Foot, Stardrop Tea",
  Like: 'Artisan goods except Oil and Void Mayonnaise · Cooking except Bread, Fried Egg, Seafoam Pudding and Strange Bun · Flowers except Poppy · Foraged minerals except Quartz · Fruit tree fruit · Gems except Prismatic Shard · Vegetables except Hops, Tea Leaves, Unmilled Rice and Wheat · Life Elixir, Maple Syrup, Piña Colada, Rainbow Shell, Treasure Chest',
  Neutral: 'Books except Price Catalogue · Bread, Coral, Duck Feather, Fried Egg, Hops, Mystic Syrup, Nautilus Shell, Roe, Squid Ink, Sweet Gem Berry, Tea Leaves, Truffle, Wheat, Wool',
  Dislike: 'Building materials, artifacts, bombs, floors, paths, fences, fertilizer, geode minerals, geodes, seeds, saplings, sprinklers, tackle, trinkets, fireworks · Fish except Carp and Snail · Bone Fragment, Cinder Shard, Coal, Copper Bar, Gold Bar, Gold Ore, Iridium Bar, Iridium Ore, Iron Bar, Refined Quartz, Cave Carrot, Driftwood, Field Snack, Jack-O-Lantern, Oak Resin, Oil, Pine Tar, Price Catalogue, Qi Fruit, Rice, Solar Essence, Spring Onion, Tea Set, Unmilled Rice, Vinegar, Void Egg, Void Essence, Wheat Flour',
  Hate: 'Bait, fossils, monster loot except Solar Essence and Void Essence, trash except Driftwood · Artifact Trove, Blue Grass Starter, Bug Steak, Butterfly Powder, Carp, Cookout Kit, Copper Ore, Crab Pot, Dragon Tooth, Drum Block, Energy Tonic, Error Item, Explosive Ammo, Fairy Dust, Flute Block, Golden Bobber, Golden Coconut, Golden Mystery Box, Golden Tag, Grass Starter, Green Algae, Hay, Iron Ore, Journal Scrap, Monster Musk, Muscle Remedy, Mystery Box, Oil of Garlic, Poppy, Qi Seasoning, Radioactive Bar, Radioactive Ore, Rain Totem, Red Mushroom, Sap, Sea Urchin, Seafoam Pudding, Seaweed, Secret Note, Slime Egg, Snail, Strange Bun, Sugar, Tent Kit, Torch, Void Mayonnaise, Warp Totems, White Algae',
};

const tiers = Object.keys(shared) as (keyof typeof shared)[];

export function Preferences({ person }: { person: typeof villagers[number] }) {
  const personal = new Set(tiers.flatMap(tier => person[tier].slice(1)));
  return (
    <details className={styles.preferences}>
      <summary>Gift preferences</summary>
      <p>Named gifts take priority over categories. Personal tastes override shared ones.</p>
      {tiers.map(tier => {
        const [rule, ...items] = person[tier];
        return (
          <section key={tier} data-tier={tier}>
            <h3>{tier}</h3>
            {items.length > 0 && <p>{items.join(' · ')}</p>}
            <details>
              <summary>{rule}</summary>
              <p>{shared[tier].split(' · ').map(group =>
                group.split(', ').filter(item => !personal.has(item)).join(', ')
              ).filter(Boolean).join(' · ')}</p>
            </details>
          </section>
        );
      })}
      <p>Fruit tree fruit covers Apple, Apricot, Cherry, Orange, Peach and Pomegranate.
        Banana and Mango count as other fruit. Dinosaur, Frog and Parrot Eggs are outside the egg category.</p>
    </details>
  );
}
