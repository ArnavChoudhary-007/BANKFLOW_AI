import fs from 'fs';
import path from 'path';

export interface Chunk {
  document: string;
  sectionTitle: string;
  text: string;
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'of', 'to', 'and', 'or', 'in', 'on', 'for', 'this', 'that', 'it', 'with', 'as', 'by', 'be', 'not', 'have', 'has', 'from', 'at'
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 0 && !STOPWORDS.has(token));
}

let baseChunks: Chunk[] = [];
let dynamicChunks: Chunk[] = [];
let chunkTokens: string[][] = [];
let documentFrequencies: Map<string, number> = new Map();
let isInitialized = false;

function buildIndex() {
  const allChunks = [...baseChunks, ...dynamicChunks];
  chunkTokens = [];
  documentFrequencies = new Map();

  for (const chunk of allChunks) {
    const tokens = tokenize(chunk.sectionTitle + ' ' + chunk.text);
    chunkTokens.push(tokens);

    const uniqueTokens = new Set(tokens);
    for (const token of Array.from(uniqueTokens)) {
      documentFrequencies.set(token, (documentFrequencies.get(token) || 0) + 1);
    }
  }
}

function initialize() {
  if (isInitialized) return;
  isInitialized = true;

  const policiesDir = path.join(process.cwd(), 'data', 'policies');
  const files = fs.readdirSync(policiesDir).filter(f => f.endsWith('.md'));

  for (const file of files) {
    const content = fs.readFileSync(path.join(policiesDir, file), 'utf-8');
    const parts = content.split(/^##\s+/m);
    
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i].trim();
      if (!part) continue;

      const lines = part.split('\n');
      const sectionTitle = lines[0].trim();
      const text = lines.slice(1).join('\n').trim();

      baseChunks.push({
        document: file,
        sectionTitle,
        text
      });
    }
  }
  buildIndex();
}

export function addChunksToIndex(chunks: Chunk[]): void {
  initialize(); // Ensure base is loaded first
  dynamicChunks.push(...chunks);
  buildIndex(); // Rebuild with new chunks
}

export function search(query: string, topK: number = 3): Chunk[] {
  initialize();

  const queryTokens = tokenize(query);
  const allChunks = [...baseChunks, ...dynamicChunks];
  const totalChunks = allChunks.length;

  const scores = allChunks.map((chunk, i) => {
    const tokens = chunkTokens[i];
    let score = 0;

    for (const qToken of queryTokens) {
      let tf = 0;
      for (const token of tokens) {
        if (token === qToken) tf++;
      }

      if (tf > 0) {
        const df = documentFrequencies.get(qToken) || 1;
        const idf = Math.log(totalChunks / df);
        score += tf * idf;
      }
    }

    return { chunk, score };
  });

  return scores
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(s => s.chunk);
}
