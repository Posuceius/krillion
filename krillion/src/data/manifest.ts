import general from '../../content/general.json';
import geography from '../../content/geography.json';
import movies from '../../content/movies.json';
import sports from '../../content/sports.json';
import words from '../../content/words.json';
import type { PromptCategory, PromptMeta, ThemedPack } from '../domain/types';

export interface AuthoredPrompt {
  id: string;
  text: string;
  tiers: string[][];
  lexicalOnly?: boolean;
}

export const CONTENT: Record<PromptCategory, AuthoredPrompt[]> = {
  general, geography, movies, sports, words,
};

export const PROMPT_MANIFEST: PromptMeta[] = Object.entries(CONTENT).flatMap(([category, prompts]) =>
  prompts.map((prompt) => ({
    id: prompt.id,
    text: prompt.text,
    category: category as PromptCategory,
    answerCount: prompt.tiers.reduce((sum, tier) => sum + tier.length, 0),
    formLevel: 1 as const,
    lexicalOnly: prompt.lexicalOnly,
  }))
);

export const TOTAL_ANSWER_COUNT = PROMPT_MANIFEST.reduce((sum, prompt) => sum + prompt.answerCount, 0);
export const YEAR_COVERAGE_DAYS = Math.floor(PROMPT_MANIFEST.length / 7);

const packDetails: Array<Pick<ThemedPack, 'id' | 'title' | 'subtitle' | 'unitLabel' | 'accentColor'>> = [
  { id: 'words', title: 'Words', subtitle: 'Explore language and wordplay.', unitLabel: 'chapters', accentColor: '#e8a4e9' },
  { id: 'movies', title: 'Movies', subtitle: 'Explore films and filmmaking.', unitLabel: 'chapters', accentColor: '#ffb67c' },
  { id: 'sports', title: 'Sports', subtitle: 'Explore sports and competition.', unitLabel: 'chapters', accentColor: '#9fe29a' },
  { id: 'geography', title: 'Geography', subtitle: 'Explore places around the world.', unitLabel: 'chapters', accentColor: '#8cd9ed' },
];

const chapterDetails: Record<ThemedPack['id'], Array<[string, string]>> = {
  movies: [
    ['Cinema Visit', 'Snacks, seats and screenings'],
    ['Film Production', 'Equipment, costumes and lighting'],
    ['Characters and Props', 'Disguises, vehicles and adventures'],
    ['Story Worlds', 'Fantasy, westerns and space'],
    ['Watching a Film', 'Sound, credits and the screen'],
  ],
  sports: [
    ['Team Play', 'Positions, passes and prizes'],
    ['On the Water', 'Swimming, boats and pools'],
    ['Racing', 'Events, places and starts'],
    ['Winter Sports', 'Snow, ice and gear'],
    ['Racket Games', 'Courts, shots and scoring'],
  ],
  words: [
    ['Animal Language', 'Calls, homes and collective nouns'],
    ['Food Words', 'Food names from several languages'],
    ['Language Mechanics', 'Punctuation, rhymes and grammar'],
    ['Names and Signals', 'Names, colours and mythology'],
    ['Idioms', 'Familiar turns of phrase'],
  ],
  geography: [
    ['Capital Clues', 'Letters, harbours and old walls'],
    ['Along the Water', 'Rivers, canals and waterfalls'],
    ['Coast and Islands', 'Sea lanes and island cities'],
    ['Landmark Trail', 'Old cities, towers and palaces'],
    ['Borders and Bearings', 'Crossings, coasts and lines'],
  ],
};

export const THEMED_PACKS: ThemedPack[] = packDetails.map((pack) => ({
  ...pack,
  chapters: Array.from({ length: 5 }, (_, index) => ({
    id: `${pack.id}-${index + 1}`,
    title: chapterDetails[pack.id][index][0],
    subtitle: chapterDetails[pack.id][index][1],
    promptIds: CONTENT[pack.id].slice(index * 5, index * 5 + 5).map((prompt) => prompt.id),
  })),
}));
