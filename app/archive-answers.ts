import type { ChatMessage } from './chat-message';
import type { WikiNote } from './wiki-reply';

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
