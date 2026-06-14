import { NextResponse } from 'next/server';
// @ts-ignore
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { addDocument, DocumentRecord, Chunk } from '@/lib/documentStore';
import { addChunksToIndex } from '@/lib/retrieval';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File exceeds 5MB limit' }, { status: 400 });
    }

    const name = file.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.txt') && !name.endsWith('.md')) {
      return NextResponse.json({ error: 'Invalid file type. Only PDF, TXT, and MD are supported.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let text = '';

    if (name.endsWith('.pdf')) {
      const data = await pdfParse(buffer);
      text = data.text;
    } else {
      text = buffer.toString('utf-8');
    }

    let truncated = false;
    if (text.length > 15000) {
      text = text.substring(0, 15000);
      truncated = true;
    }

    const chunks: Chunk[] = [];
    if (text.includes('## ')) {
      const parts = text.split(/^##\s+/m);
      // Preamble might be in parts[0], we skip it if it has no title
      for (let i = 1; i < parts.length; i++) {
        const part = parts[i].trim();
        if (!part) continue;
        const lines = part.split('\n');
        const sectionTitle = lines[0].trim();
        const chunkText = lines.slice(1).join('\n').trim();
        chunks.push({ document: file.name, sectionTitle, text: chunkText });
      }
    } else {
      const paragraphs = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
      let currentChunk = '';
      for (const p of paragraphs) {
        if (currentChunk.length + p.length > 800 && currentChunk.length > 0) {
          const sectionTitle = currentChunk.substring(0, 50).replace(/\s+/g, ' ').trim() + '...';
          chunks.push({ document: file.name, sectionTitle, text: currentChunk.trim() });
          currentChunk = p;
        } else {
          currentChunk += (currentChunk ? '\n\n' : '') + p;
        }
      }
      if (currentChunk) {
        const sectionTitle = currentChunk.substring(0, 50).replace(/\s+/g, ' ').trim() + '...';
        chunks.push({ document: file.name, sectionTitle, text: currentChunk.trim() });
      }
    }

    const id = crypto.randomUUID();
    const record: DocumentRecord = {
      id,
      filename: file.name,
      uploadedAt: new Date().toISOString(),
      text,
      chunks,
      generated: {}
    };

    addDocument(record);
    addChunksToIndex(chunks);

    return NextResponse.json({
      id,
      filename: file.name,
      preview: text.slice(0, 300),
      truncated
    });

  } catch (error: any) {
    console.error('Upload Error:', error);
    return NextResponse.json({ error: 'Failed to process document' }, { status: 500 });
  }
}
