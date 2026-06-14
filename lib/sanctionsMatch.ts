export interface WatchlistEntry {
  id: string;
  name: string;
  aliases: string[];
  dob: string;
  nationality: string;
  listType: string;
  reason: string;
}

export interface ScreeningResult {
  entry: WatchlistEntry;
  overall: number;
  breakdown: {
    editSimilarity: number;
    phoneticMatch: boolean;
    tokenOverlap: number;
  };
  matchedName: string;
  dobMatch: boolean;
  nationalityMatch: boolean;
}

export function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          Math.min(
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1 // deletion
          )
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

export function editSimilarity(a: string, b: string): number {
  const al = a.toLowerCase();
  const bl = b.toLowerCase();
  const maxLen = Math.max(al.length, bl.length);
  if (maxLen === 0) return 1;
  const distance = levenshteinDistance(al, bl);
  return 1 - distance / maxLen;
}

export function soundex(s: string): string {
  if (!s) return "";
  const upper = s.toUpperCase().replace(/[^A-Z]/g, '');
  if (!upper) return "";

  const codes: Record<string, string> = {
    B: '1', F: '1', P: '1', V: '1',
    C: '2', G: '2', J: '2', K: '2', Q: '2', S: '2', X: '2', Z: '2',
    D: '3', T: '3',
    L: '4',
    M: '5', N: '5',
    R: '6'
  };

  let res = upper[0];
  let prevCode = codes[upper[0]] || '';

  for (let i = 1; i < upper.length; i++) {
    const char = upper[i];
    if (char === 'H' || char === 'W') continue;

    const code = codes[char];
    if (code) {
      if (code !== prevCode) {
        res += code;
      }
    }
    if (char !== 'H' && char !== 'W') {
      prevCode = code || '';
    }
    if (res.length === 4) break;
  }

  return (res + "000").substring(0, 4);
}

export function tokenOverlapScore(a: string, b: string): number {
  const tokensA = a.toLowerCase().split(/[\s\-]+/).filter(Boolean);
  const tokensB = b.toLowerCase().split(/[\s\-]+/).filter(Boolean);
  
  if (!tokensA.length && !tokensB.length) return 1;
  if (!tokensA.length || !tokensB.length) return 0;

  let matchedA = 0;
  for (const ta of tokensA) {
    let maxSim = 0;
    for (const tb of tokensB) {
      maxSim = Math.max(maxSim, editSimilarity(ta, tb));
    }
    if (maxSim > 0.7) matchedA++;
  }

  let matchedB = 0;
  for (const tb of tokensB) {
    let maxSim = 0;
    for (const ta of tokensA) {
      maxSim = Math.max(maxSim, editSimilarity(ta, tb));
    }
    if (maxSim > 0.7) matchedB++;
  }

  return (matchedA + matchedB) / (tokensA.length + tokensB.length);
}

export function nameMatchScore(subjectName: string, candidateName: string) {
  const es = editSimilarity(subjectName, candidateName);
  const s1 = soundex(subjectName);
  const s2 = soundex(candidateName);
  const sm = s1 === s2 && s1.length > 0;
  const to = tokenOverlapScore(subjectName, candidateName);

  const overall = Math.round((es * 0.5 + (sm ? 1 : 0) * 0.3 + to * 0.2) * 100);
  return { overall, breakdown: { editSimilarity: es, phoneticMatch: sm, tokenOverlap: to } };
}

export function screenWatchlist(
  subject: { name: string; dob: string; nationality: string },
  watchlist: WatchlistEntry[]
): ScreeningResult[] {
  const results: ScreeningResult[] = [];

  for (const entry of watchlist) {
    let bestScore = -1;
    let bestBreakdown: any = null;
    let matchedName = "";

    // Test primary name
    const primaryMatch = nameMatchScore(subject.name, entry.name);
    bestScore = primaryMatch.overall;
    bestBreakdown = primaryMatch.breakdown;
    matchedName = entry.name;

    // Test aliases
    for (const alias of entry.aliases) {
      const aliasMatch = nameMatchScore(subject.name, alias);
      if (aliasMatch.overall > bestScore) {
        bestScore = aliasMatch.overall;
        bestBreakdown = aliasMatch.breakdown;
        matchedName = alias;
      }
    }

    if (bestScore >= 40) {
      results.push({
        entry,
        overall: bestScore,
        breakdown: bestBreakdown,
        matchedName,
        dobMatch: subject.dob === entry.dob,
        nationalityMatch: subject.nationality === entry.nationality
      });
    }
  }

  // Sort descending
  return results.sort((a, b) => b.overall - a.overall).slice(0, 5);
}
