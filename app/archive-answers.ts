import type { ChatMessage } from './chat-message';
import type { WikiNote } from './wiki-reply';

// Keep common unlocks and upgrades available even when the model quota is exhausted.
export function progressionAnswer(question: string, notes: Pick<WikiNote, 'title' | 'text'>[]) {
  const query = question.trim().toLowerCase().replace(/[?!.]+$/, '');
  const section = (title: string) => notes.filter(note => note.title === title)
    .map(note => note.text).join(' ').replace(/\s+/g, ' ');

  if (/^how (?:do|can) i (?:get a bigger backpack|upgrade (?:my |the )?backpack)$/.test(query) &&
      /Pierre.*24 slots.*2,000g.*36 slots.*10,000g/.test(section('Inventory / Upgrades'))) {
    return 'At **Pierre’s General Store**, buy the Large Pack for **2,000g** to reach 24 slots. The next upgrade, the Deluxe Pack, costs **10,000g** and gives you 36 slots.';
  }
  if (/^(?:how (?:do|can) i get|where (?:do|can) i find) (?:a prismatic shard|prismatic shards)$/.test(query) &&
      /25% chance from a Mystic Stone.*Quarry/.test(section('Prismatic Shard / Locations'))) {
    return 'Break a **Mystic Stone** if you see one in the Quarry or on floor 100 or deeper in the Mines. Each one has a **25% chance** to drop a Prismatic Shard.';
  }
  if (/^(?:can i|how (?:do|can) i) move (?:my|the) (?:farm)?house$/.test(query) &&
      /1\.6 .*move the farmhouse/.test(section('Farmhouse / History'))) {
    return 'Yes, in **version 1.6 or later**. Visit Robin at the Carpenter’s Shop, choose Construct Farm Buildings, then use Move Buildings and select your farmhouse.';
  }
  if (/^how (?:do|can) i (?:unlock|get (?:in|into)) the sewers?$/.test(query) &&
      /Rusty Key.*60 items.*Museum/.test(section('The Sewers / Overview'))) {
    return 'Donate **60 different artifacts or minerals** to the Museum. Once you have the **Rusty Key**, use it on the sewer cover in southern Pelican Town or the grate in Cindersap Forest.';
  }
  if (/^how (?:do|can) i (?:get to|unlock|reach|visit) ginger island$/.test(query)) {
    const boat = section("Fish Shop / Willy's Boat");
    if (/Community Center.*Joja Warehouse.*1,000g/.test(boat) &&
        /Hardwood \(200\).*Iridium Bar \(5\).*Battery Pack \(5\)/.test(boat)) {
      return 'Finish the Community Center or Joja Warehouse route. When Willy invites you to the back room of the Fish Shop, bring **200 Hardwood, 5 Iridium Bars and 5 Battery Packs** to repair his boat. After the overnight repair scene, buy a **1,000g** ticket there. The return trip is included.';
    }
  }
}

// Read labeled columns together so upgrade costs cannot drift into the base building.
export function buildingAnswer(messages: ChatMessage[], notes: Pick<WikiNote, 'title' | 'text'>[]) {
  const questions = messages.filter(m => m.role === 'user').map(m => m.content.toLowerCase().trim().replace(/[.!?]+$/, ''));
  const latest = questions.at(-1) ?? '';
  const followUp = /^(?:how much (?:does it cost|is it)|what (?:materials )?do i need|what about the cost|what does it cost)$/.test(latest);
  const query = followUp ? questions.at(-2) : latest;
  if (!query) return;

  for (const { title, text } of notes) {
    if (!title.endsWith(' / Overview') || !text.includes('Robin') || !text.includes("Carpenter's Shop")) continue;
    const lines = text.split('\n');
    const names = lines[0].split(' | ');
    const horse = names[0] === 'Stable' && /\bhorse\b/.test(query) && text.includes('Horse included');
    const column = horse ? 0 : names.findLastIndex(name => query.endsWith(' ' + name.toLowerCase()) ||
      query.endsWith(' ' + name.toLowerCase() + ' cost'));
    if (column < 0) continue;
    const name = names[column];
    const intent = query.replace(horse ? 'horse' : name.toLowerCase(), 'BUILDING');
    if (!/^(?:how (?:do|can) i (?:get|build|buy|unlock)|how (?:much|expensive) (?:does|is)|what (?:do i need (?:for|to build)|does)|(?:cost|price|materials) (?:of|for)) (?:a |an |the )?BUILDING(?: cost| and how much does it cost)?$/.test(intent)) continue;
    const cell = (pattern: RegExp) => lines.find(line => pattern.test(line))?.split(' | ')[column + 1];
    const cost = cell(/^Build(?:ing)? cost \|/i);
    const materials = cell(/^Build(?:ing)? materials \|/i);
    const previous = cell(/^Upgrades From \|/);
    if (!cost || !/^[\d,]+g$/.test(cost) || !materials || !/^([\w ]+ \(\d+\) *)+$/.test(materials)) continue;
    const items = Array.from(materials.matchAll(/([\w ]+) \((\d+)\)/g), ([, item, count]) =>
      count + ' ' + item.trim() + (count !== '1' && item.endsWith(' Bar') ? 's' : ''));
    const action = previous && previous !== 'N/A'
      ? 'Upgrade your **' + previous + '** to a **' + name + '**'
      : 'Order a **' + name + '**';
    const intro = horse ? 'The horse is included. ' : '';
    return intro + action + ' at Robin’s Carpenter’s Shop. Bring ' +
      new Intl.ListFormat('en').format(['**' + cost + '**', ...items]) + '.';
  }
}
