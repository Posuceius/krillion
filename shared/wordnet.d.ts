export type WordNetSynsets = Record<string, Partial<Record<'n' | 'v' | 'a' | 'r', string[][]>>>;
export type WordNetSenseCounts = Record<string, Partial<Record<'n' | 'v' | 'a' | 'r', number>>>;
export function isWholePhraseSynonym(left: string, right: string, synsets: WordNetSynsets, senseCounts: WordNetSenseCounts, primaryNounSynsets?: Record<string, string[]>): boolean;
