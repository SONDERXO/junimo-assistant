// Show two concrete gifts with short labels. The full list stays in Preferences.
export function featuredGifts(person: { Love: string[] }) {
  return person.Love.slice(1)
    .filter(name => name !== 'All Books' && name.length <= 19)
    .slice(0, 2)
    .map(name => ({ name, icon: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }));
}
