// Loved by everyone unless a villager's own list says otherwise.
export const universalLoves = ['Golden Pumpkin', 'Magic Rock Candy', 'Pearl', 'Prismatic Shard', "Rabbit's Foot", 'Stardrop Tea'];

// Show two concrete gifts with short labels. The full list stays in Preferences.
export function featuredGifts(person: { Love: string[] }) {
  return person.Love.slice(1)
    .filter(name => name !== 'All Books' && name.length <= 19)
    .slice(0, 2)
    .map(name => ({ name, icon: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }));
}

export function giftMatches(person: { Love: string[]; Like: string[] }, query: string) {
  const term = query.trim().toLowerCase();
  // Skip each tier's shared rule and any "(except …)" text, which lists gifts that don't count.
  const find = (items: string[]) => term.length < 3 ? [] : items.slice(1)
    .filter(item => item.replace(/ \(except .*\)/, '').toLowerCase().includes(term));
  return { loves: find(person.Love), likes: find(person.Like) };
}

export function searchVillagers<T extends { name: string; Love: string[]; Like: string[] }>(people: T[], query: string) {
  const term = query.trim().toLowerCase();
  // "Dwarf" should find the villager without everyone who loves a Dwarf Gadget.
  const exact = people.filter(person => person.name.toLowerCase() === term);
  if (exact.length) return exact;
  return people.filter(person => {
    const { loves, likes } = giftMatches(person, term);
    return person.name.toLowerCase().includes(term) || loves.length + likes.length > 0;
  });
}
