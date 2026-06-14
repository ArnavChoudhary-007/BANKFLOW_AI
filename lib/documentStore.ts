export interface Chunk { 
  document: string; 
  sectionTitle: string; 
  text: string; 
}

export interface QuizQuestion { 
  question: string; 
  options: string[]; 
  correctIndex: number; 
  explanation: string; 
}

export interface Lesson { 
  title: string; 
  content: string; 
}

export interface Flashcard { 
  front: string; 
  back: string; 
}

export interface DocumentRecord {
  id: string;
  filename: string;
  uploadedAt: string;
  text: string;
  chunks: Chunk[];
  generated: {
    summary?: string;
    lessons?: Lesson[];
    quiz?: QuizQuestion[];
    flashcards?: Flashcard[];
  };
}

const store = new Map<string, DocumentRecord>();

export function addDocument(doc: DocumentRecord) {
  store.set(doc.id, doc);
}

export function getDocument(id: string): DocumentRecord | undefined {
  return store.get(id);
}

export function listDocuments() {
  return Array.from(store.values())
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .map(doc => ({
      id: doc.id,
      filename: doc.filename,
      uploadedAt: doc.uploadedAt,
      preview: doc.text.slice(0, 300),
      generated: {
        summary: !!doc.generated.summary,
        lessons: !!doc.generated.lessons,
        quiz: !!doc.generated.quiz,
        flashcards: !!doc.generated.flashcards,
      }
    }));
}

export function setGenerated(id: string, key: keyof DocumentRecord['generated'], value: any) {
  const doc = store.get(id);
  if (doc) {
    doc.generated[key] = value as any;
  }
}
