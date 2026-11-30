export function isWholePhraseSynonym(left, right, synsets, senseCounts, primaryNounSynsets) {
  return (!primaryNounSynsets || (primaryNounSynsets[left]?.includes(right) && primaryNounSynsets[right]?.includes(left))) &&
    left !== right && !senseCounts[left]?.a && !senseCounts[left]?.r &&
    (senseCounts[left]?.n === 1 || senseCounts[right]?.n === 1) &&
    (synsets[left]?.n ?? []).some(sense => sense.includes(right));
}
