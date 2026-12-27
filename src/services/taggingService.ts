/**
 * Offline auto-tagging. Keyword rules sort a transcript into themes; a note
 * can carry several tags, stored comma-separated, and users can correct them.
 */
export type Tag = 'idea' | 'todo' | 'worry';

export const TAG_META: Record<
  Tag,
  { label: string; plural: string; icon: string }
> = {
  todo: { label: 'To-do', plural: 'To-dos', icon: 'checkbox-marked-circle-outline' },
  idea: { label: 'Idea', plural: 'Ideas', icon: 'lightbulb-outline' },
  worry: { label: 'Worry', plural: 'Worries', icon: 'weather-cloudy' },
};

export const ALL_TAGS: Tag[] = ['todo', 'idea', 'worry'];

// English uses word boundaries and prefers phrases to single words: "I read a
// good book" is not a to-do. Devanagari keywords are plain substrings because
// \b doesn't work across Unicode scripts.
const RULES: { tag: Tag; en: RegExp; hi: string[] }[] = [
  {
    tag: 'todo',
    en: /\b((need|have|has|want) to (?!be\b)|must|(i|we) should|remember to|remind me|don'?t forget|deadline|to-?do|pick up|(call|text|email|message) (my|the|him|her|them|back|mom|mum|dad)|(buy|order|book|pay|renew|submit|schedule|fix) (a|an|the|my|some|more)|appointment|errands?)\b/i,
    hi: ['करना है', 'करनी है', 'करने है', 'करने हैं', 'याद रख', 'भूलना नहीं', 'खरीदना', 'भेजना', 'जमा', 'काम है'],
  },
  {
    tag: 'idea',
    en: /\b(ideas?|what if (we|i|there|you|the|a)|(maybe|perhaps) (i|we) (could|can)|imagine if|concept|invent|startup|(story|book|song|poem|app|game|film) (about|where|that)|plot|melody|lyrics)\b/i,
    hi: ['आइडिया', 'विचार', 'सोच रहा', 'सोच रही', 'बना सकते', 'कहानी'],
  },
  {
    tag: 'worry',
    en: /\b(worr(y|ied|ying|ies)|anxious|anxiety|scared|afraid|nervous|stress(ed|ful|ing)?|overwhelmed|can(no|')?t (stop thinking|sleep)|panic(king)?|upset|depressed|guilty?|regret|what if (it|they|he|she|i('m| am| fail| can't)))\b/i,
    hi: ['चिंता', 'डर', 'परेशान', 'टेंशन', 'घबरा', 'नींद नहीं', 'दुखी', 'उदास', 'दिक्कत', 'समस्या'],
  },
];

export function detectTags(text: string): Tag[] {
  if (!text) return [];
  const normalized = text.replace(/\u2019/g, "'");
  return RULES.filter(
    rule => rule.en.test(normalized) || rule.hi.some(k => text.includes(k)),
  ).map(rule => rule.tag);
}

/** Serialize for the notes.tags TEXT column, always in the same order. */
export function tagsToString(tags: Tag[]): string {
  return ALL_TAGS.filter(t => tags.includes(t)).join(',');
}

/** Parse the notes.tags TEXT column, dropping anything unknown. */
export function parseTags(tags: string | null | undefined): Tag[] {
  if (!tags) return [];
  return tags.split(',').filter((t): t is Tag => ALL_TAGS.includes(t as Tag));
}
