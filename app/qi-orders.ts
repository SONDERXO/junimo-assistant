import type { ChatMessage } from './chat-message';
import fish from './fishing-guide/fish.json';
import { searchText } from './wiki-notes';
import { wikiPage } from './wiki-reply';
import type { WikiNote } from './wiki-reply';

// https://stardewvalleywiki.com/Quests#List_of_Mr._Qi.27s_Special_Orders
// https://stardewvalleywiki.com/Qi%27s_Walnut_Room
const orders = [
  { name: 'Extended Family', days: 3, gems: 20, goal: 'Catch all five relatives of the legendary fish while the quest is active.' },
  { name: "Qi's Crop", days: 28, gems: 100, goal: 'Grow and ship 500 Qi Fruit. Use the shipping bin so they count.' },
  { name: "Let's Play A Game", days: 7, gems: 20, goal: 'Score 50,000 points in Endless Mode in Junimo Kart.' },
  { name: 'Four Precious Stones', days: 28, gems: 40, goal: 'Collect four Prismatic Shards after accepting the order and put them in Mr. Qi’s collection box.' },
  { name: "Qi's Hungry Challenge", days: 7, gems: 25, goal: 'Reach floor 100 of Skull Cavern without eating or drinking inside.' },
  { name: "Qi's Cuisine", days: 14, gems: 25, goal: 'Ship 100,000g worth of food cooked after you accept the order.' },
  { name: "Qi's Kindness", days: 7, gems: 40, goal: 'Give villagers 50 loved gifts.' },
  { name: 'Danger in the Deep', days: 7, gems: 50, goal: 'Reach floor 120 of the Mines after the elevator resets and the monsters change.' },
  { name: 'Skull Cavern Invasion', days: 7, gems: 40, goal: 'Reach floor 100 of Skull Cavern while the stronger monsters are there.' },
  { name: "Qi's Prismatic Grange", days: 14, gems: 35, goal: 'Put 100 items of each color in Mr. Qi’s collection box. You need red, orange, yellow, green, blue and purple.' },
];

const unlock = 'Collect **100 Golden Walnuts** in total to unlock Mr. Qi’s Walnut Room on western Ginger Island. Check the special orders board inside. The board offers two orders every Monday.';
const family = fish.filter(item => item.group === 'Extended Family');
const spots = family.map(item => `- **${item.name}** (${item.spots[0].locations[0]}) — ${item.note}${item.level ? ` Fishing level ${item.level}+.` : ''}`).join('\n');
const fishing = 'You can catch them in any season and any weather during the order. You’ll need Fishing level 10 for Legend II, including any temporary buffs.';

function question(text: string) {
  return searchText(text).replace(/\bqis\b/g, 'qi').replace(/^(?:and|so|please|hey) /, '');
}

const followUps = [
  /^(?:how|where) (?:do|can|should) i (?:start|unlock|accept|finish|complete|catch|find|get) (?:it|them|this|that|the quest|(?:the|those|these) fish)$/,
  /^(?:what|which) (?:is |are )?(?:the |my )?(?:reward|deadline|time limit|fish|locations|level|requirements|ones)$/,
  /^(?:what do i get|how long (?:do i have|does it take)|how much time do i have|do i need rain|tell me more|where are they|where exactly|yes|sure|please)$/,
];

export function qiOrderFor(messages: ChatMessage[], archive: WikiNote[]) {
  const turns = messages.filter(message => message.role === 'user').map(message => question(message.content)).reverse();
  const query = turns[0];
  const subject = turns.find(turn => !followUps.some(pattern => pattern.test(turn)));
  if (!subject) return;
  const named = orders.filter(order => ` ${subject} `.includes(` ${searchText(order.name)} `));
  if (named.length !== 1) return;
  const [order] = named;
  const row = archive.filter(note => /Special Orders/.test(note.title))
    .flatMap(note => note.text.split('\n')).find(line => line.startsWith(order.name + ' | '))?.split(' | ');
  // Only read complete rows from the five-column Qi board.
  const complete = row?.length === 5 && /^\d+ days$/.test(row[2]) && /^\d+$/.test(row[4]);
  const days = complete ? parseInt(row[2], 10) : order.days;
  const gems = complete ? Number(row[4]) : order.gems;
  const isFamily = order.name === 'Extended Family';
  const summary = `**${order.name}** is a special order from Mr. Qi. ${order.goal} You have up to **${days} days** to earn **${gems} Qi Gems**.`;
  const detail = isFamily ? `${fishing}\n\n${spots}` : '';
  const notes = [{ id: 'qi-order', title: order.name, url: wikiPage("Qi's Walnut Room"),
    text: [summary, unlock, detail].filter(Boolean).join('\n') }];
  const intent = query.replace(searchText(order.name), 'ORDER');
  let answer: string | undefined;
  if (/\b(?:start|accept|unlock|where (?:do|can) i get)\b/.test(query)) {
    answer = `${unlock} Choose **${order.name}** when it appears.`;
  } else if (/\b(?:reward|deadline|time limit|what do i get|how long|how much time)\b/.test(query)) {
    answer = `Complete **${order.name}** within ${days} days for **${gems} Qi Gems**.`;
  } else if (isFamily && /\b(?:rain|weather|season|level|requirements)\b/.test(query)) {
    answer = fishing;
  } else if (isFamily && /\b(?:where|catch|fish|locations?|complete|finish|ones|tell me more|yes|sure|please)\b/.test(query)) {
    answer = `Catch these five fish while **Extended Family** is active.\n\n${spots}\n\n${fishing}`;
  } else if (/^(?:(?:what(?: is| s|s)?|explain|tell me about|what do i do for|how do i do) )?(?:the )?(?:quest |special order )?ORDER(?: quest| challenge| special order)?(?: in stardew valley)?$/.test(intent)) {
    answer = isFamily
      ? `${summary}\n\nYou’re looking for ${family.map(item => item.name).join(', ')}. ${fishing}\n\nCheck the special orders board in Qi’s Walnut Room on Ginger Island to accept it.`
      : `${summary}\n\n${unlock}`;
  }
  return { notes, answer };
}
