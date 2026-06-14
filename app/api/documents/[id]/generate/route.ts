import { NextResponse } from 'next/server';
import { getDocument, setGenerated } from '@/lib/documentStore';
import { askDeepSeekJSON } from '@/lib/deepseek';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { contentType } = await request.json();
    const doc = getDocument(params.id);
    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const cached = doc.generated[contentType as keyof typeof doc.generated];
    if (cached) {
      return NextResponse.json(cached);
    }

    let systemPrompt = "You are creating training content for bank employees from the following compliance/policy document. Base your output ONLY on the provided text. Respond with ONLY a valid JSON object matching the schema below — no markdown, no commentary.";
    let maxTokens = 500;

    if (contentType === 'summary') {
      maxTokens = 400;
      systemPrompt += `\nSummarize this document in 150-250 words, plain language, highlighting the key rules, thresholds, and procedures a bank employee needs to know.\nSchema: { "summary": "..." }`;
    } else if (contentType === 'lessons') {
      maxTokens = 1500;
      systemPrompt += `\nBreak this document into 3-6 lessons, each covering one distinct topic or procedure. For each, give a short title and a 3-6 sentence plain-language explanation.\nSchema: { "lessons": [ { "title": "...", "content": "..." } ] }`;
    } else if (contentType === 'quiz') {
      maxTokens = 1500;
      systemPrompt += `\nCreate exactly 5 multiple-choice questions testing comprehension of this document. Each question has exactly 4 options, one correct answer, and a brief explanation of why it's correct.\nSchema: { "questions": [ { "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "..." } ] }`;
    } else if (contentType === 'flashcards') {
      maxTokens = 1200;
      systemPrompt += `\nCreate 8-10 flashcards covering key terms, thresholds, and procedures from this document — front is a term/question, back is a concise definition/answer.\nSchema: { "flashcards": [ { "front": "...", "back": "..." } ] }`;
    } else {
      return NextResponse.json({ error: 'Invalid content type' }, { status: 400 });
    }

    const messages: any = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `DOCUMENT TEXT:\n${doc.text}` }
    ];

    const result = await askDeepSeekJSON(messages, maxTokens);
    if (!result) {
      return NextResponse.json({ error: 'Could not generate this content. Please try again.' }, { status: 200 });
    }

    setGenerated(doc.id, contentType as any, result);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Generate Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
