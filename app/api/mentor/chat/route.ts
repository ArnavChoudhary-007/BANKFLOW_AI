import { NextResponse } from 'next/server';
import { search } from '@/lib/retrieval';
import { askDeepSeek } from '@/lib/deepseek';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { question } = body;

    if (!question || typeof question !== 'string') {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    const chunks = search(question, 3);
    const sources = chunks.map(c => ({ document: c.document, sectionTitle: c.sectionTitle }));

    let policyExcerpts = '';
    chunks.forEach(chunk => {
      policyExcerpts += `From ${chunk.document} — ${chunk.sectionTitle}:\n${chunk.text}\n\n`;
    });

    const systemPrompt = `You are a banking compliance mentor for bank employees. Answer the employee's question using ONLY the policy excerpts provided below. If the excerpts don't fully cover the question, say so explicitly rather than guessing. Keep the answer concise (3-6 sentences) and practical. After your answer, do not add extra commentary — sources will be shown separately by the app.

POLICY EXCERPTS:
${policyExcerpts}`;

    const messages: any = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: question }
    ];

    const answer = await askDeepSeek(messages);

    return NextResponse.json({ answer, sources });
  } catch (error: any) {
    console.error('Mentor Chat API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
