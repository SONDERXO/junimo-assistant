import type { ChatMessage } from './chat-message';
import { guides } from './wiki-data';
import { searchText } from './wiki-notes';
import { wikiPage } from './wiki-reply';
import type { WikiNote } from './wiki-reply';

type Activity = {
  terms: string;
  steps: [page: string, advice: string][];
};

// Each step can stand alone, so a follow-up can continue without repeating the introduction.
const activities: Activity[] = [
  {
    terms: 'crops crop grow growing plant plants planting harvest harvesting seeds farming farm',
    steps: [
      ['Crops', 'Start with a patch small enough to water every morning. Till it with your hoe, plant seeds for the current season, and water the soil. Most crops skip a day of growth if the soil stays dry.'],
      ['Crops', 'Before buying more seeds, check that you can harvest before the season changes. Count from the day **after** planting. A five-day crop planted on day 1 is ready on day 6 if watered daily.'],
      ['Sprinkler', 'Once you reach Farming level 2, try a **Sprinkler**. Put tilled plots above, below, left, and right of it. It waters those four tiles each morning.'],
      ['Farming', 'Harvest your mature crops to gain Farming experience. Higher Farming levels make your hoe and watering can use less energy.'],
    ],
  },
  {
    terms: 'money gold income earn earning profit profits profitable rich cash selling',
    steps: [
      ['Getting Started', 'For early income, keep a small crop patch going and spend some of the time between harvests fishing. That gives you something to sell while you wait.'],
      ['Shipping', 'Ship spare produce overnight. If you need gold for seeds today, sell directly to a shop that buys what you have.'],
      ['Preserves Jar', 'At Farming level 4, try putting regular-quality fruit in a **Preserves Jar**. The fruit’s quality doesn’t raise the jelly’s value, so save your higher-quality fruit for other uses.'],
    ],
  },
  {
    terms: 'fish fishing catch catching',
    steps: [
      ['Fishing', 'Use short taps to keep the fish inside the green bar. Hold the button to climb quickly, then release a little early so you don’t overshoot.'],
      ['Training Rod', 'If you’re below Fishing level 5, try Willy’s **Training Rod** for 25g. It gives you a bigger bar while you practice, but limits you to easier fish.'],
      ['Fish', 'If you’re after a particular fish, check the season, location, time, and weather before spending the day casting. Which fish are you trying to catch?'],
    ],
  },
  {
    terms: 'mining mine mines',
    steps: [
      ['The Mines', 'Aim for **five floors per trip** in the Mines. The elevator lets you return to every fifth floor you’ve reached, so you can pick up there next time.'],
      ['The Mines', 'Break rocks and defeat monsters to find ladders. On infested floors, clear all the enemies to open the way down.'],
      ['Energy', 'Pack food that restores energy and eat before you run out. Recovering energy after exhaustion still leaves you exhausted for the day.'],
    ],
  },
  {
    terms: 'energy stamina exhausted exhaustion',
    steps: [
      ['Energy', 'Check the energy value on food and eat something with a positive value before you run out. Waiting until you’re exhausted can leave you short on energy the next morning.'],
      ['Farming', 'Keep your fields manageable while you build Farming skill. Each level reduces the energy you spend using your hoe and watering can.'],
      ['Energy', 'Once you have access to the Spa, stand still in the water to recover energy without using food.'],
    ],
  },
  {
    terms: 'friend friends friendship friendships befriend befriending relationships hearts villagers npcs gifting gifts',
    steps: [
      ['Friendship', 'Pick one villager you pass often. Talk to them each day and give them something they like or love.'],
      ['Friendship', 'Check the Gift Log in the Social tab before choosing a gift. Most villagers accept one per day and two per week.'],
      ['Friendship', 'Save a loved gift for their birthday. You can still give a birthday gift after reaching the weekly limit. Who are you getting to know?'],
    ],
  },
  {
    terms: 'animal animals livestock chickens cows ranching',
    steps: [
      ['Animals', 'Pet your barn and coop animals each day and make sure they can eat. Let them graze on fresh grass when possible and have hay ready when they stay inside.'],
      ['Animals', 'Check the Animals tab to see which ones you’ve already petted.'],
      ['Animals', 'Stock up on hay before winter. Your animals stay indoors then, so they can’t graze outside.'],
    ],
  },
  {
    terms: 'forage foraging',
    steps: [
      ['Foraging', 'Pick up wild items on the way to town and vary your route as the seasons change. Chopping down trees also builds Foraging skill.'],
      ['Foraging', 'On Spring 15–18, look for bushes with Salmonberries and shake them to collect the berries.'],
      ['Foraging', 'If you enjoy growing things, plant seasonal Wild Seeds. Harvesting them builds Foraging skill too.'],
    ],
  },
  {
    terms: 'cook cooking kitchen',
    steps: [
      ['Cooking', 'The first farmhouse upgrade adds a kitchen. Try the stove with an egg to make a **Fried Egg**, a recipe you already know.'],
      ['Cooking', 'Store ingredients in your fridge so the stove can use them when you cook.'],
      ['Cooking', 'Check the recipe icons. A grey recipe is one you know but lack ingredients for. A silhouette means you still need to learn it.'],
    ],
  },
  {
    terms: 'craft crafting',
    steps: [
      ['Crafting', 'Open the crafting menu and pick one recipe you know. Gather the listed materials, then select its icon to craft the item.'],
      ['Crafting', 'If a recipe is missing, try leveling up skills or completing special orders to learn more recipes.'],
    ],
  },
  {
    terms: 'community center centre bundles',
    steps: [
      ['Bundles', 'Once you can read the bundles in the Community Center, pick one bundle and check what it needs before selling your harvest.'],
      ['Bundles', 'Set aside the requested items and donate them through the golden scroll for that room.'],
      ['Bundles', 'Count the empty slots first. Some bundles list more choices than you need to donate.'],
    ],
  },
  {
    terms: 'tools',
    steps: [
      ['Tools', 'Upgrade a tool you use often at the Blacksmith. Bring gold and the right metal bars, and use the tool before handing it over.'],
      ['Tools', 'Upgrades take two days. Plan a different activity for the full day in between while the tool is unavailable.'],
    ],
  },
];

const beginner: Activity = {
  terms: '',
  steps: [
    ['Getting Started', guides['getting-started'].firstSteps],
    ['Getting Started', 'After your morning chores, choose one goal for the rest of the day. Try meeting your neighbors or gathering wild items on your way into town.'],
    ['Getting Started', guides['getting-started'].moreIdeas],
  ],
};

const continuation = /^(?:and|then|and then|more|what else|anything else|go on|continue|tell me more|what next|what should i do next|any more tips)$/;
const adviceRequest = /\b(?:tips?|advice|guide|strateg(?:y|ies)|ways?|best|better|help|begin\w*|new player|improve|efficient\w*|prioriti[sz]e|focus|recommend\w*|start\w*|progress|easier|struggling|walk me through|how (?:about|do|can|should|to)|what (?:about|should|can|to do))\b/;
const framing = new Set((
  'a an the this that my your i im we me you can could would do does should to of for as about at on in with from up out ' +
  'hi hey hello junimo please thanks whats what how is are there some any give tell show through walk help need want ' +
  'stardew valley game early new player players beginner beginners just first starting started start getting get into ' +
  'advice guide tips tip strategy strategies way ways good best better more most effective efficiently efficient easier easy ' +
  'improve focus prioritize prioritise progress keep keeping running happy faster fast make making approach learn ' +
  'and balance begin here today now next go recommend recommendations basics fun take care tricks'
).split(' '));

function stepNote([page, text]: Activity['steps'][number]): WikiNote {
  return { id: 'advice-' + searchText(page).replaceAll(' ', '-'), title: page, url: wikiPage(page), text };
}

export function adviceFor(messages: ChatMessage[]) {
  const questions = messages.filter(({ role }) => role === 'user').map(({ content }) => searchText(content)).reverse();
  const turn = Math.max(0, questions.findIndex((question) => !continuation.test(question)));
  const query = (questions[turn] ?? '').replace(/\b(?:i have )?no idea what to do\b/, 'beginner help')
    .replace(/\bupgrad(?:e|ing) (?:my )?tools\b/, 'tools')
    .replace(/^where (?:should i|do i|to) (?:begin|start)\b/, 'beginner help');
  if (/\b(?:how (?:do i|can i|to) get to|how many|how much|where (?:is|can)|when (?:is|can))\b/.test(query)) return undefined;
  const words = new Set(query.split(' ').filter((word) => !framing.has(word)));
  const matches = activities.filter(({ terms }) => terms.split(' ').some((term) => words.has(term)));
  const openEnded = !words.size && /\b(?:new|next|what do i do|tricks)\b/.test(query);
  if (!openEnded && !adviceRequest.test(query) && !(matches.length && words.size === 1)) return undefined;

  // Keep unfamiliar words for archive search. A named item, constraint or place
  // can change the answer, even when the player asks for general tips.
  const subjects = [...words].join(' ');
  for (const { terms } of matches) {
    for (const term of terms.split(' ')) words.delete(term);
  }
  if (!subjects) matches.push(beginner);
  if (words.size) return { subjects, more: turn > 0, notes: [], answer: undefined };
  const selected = matches.flatMap(({ steps }) => {
    const count = matches.length > 1 || steps.length === 2 ? 1 : 2;
    const start = turn ? count + turn - 1 : 0;
    return steps.slice(start, start + (turn ? 1 : count));
  }).map(stepNote);
  const answer = selected.length && matches.length <= 2
    ? selected.map(({ text }) => text).join('\n\n') : undefined;
  return { subjects, answer, notes: selected, more: turn > 0 };
}
