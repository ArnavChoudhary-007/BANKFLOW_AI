import { NextResponse } from 'next/server';
import { search } from '@/lib/retrieval';
import { askDeepSeekJSON } from '@/lib/deepseek';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { decisions } = body; // Array of { candidateId, decision, reasoning }

    if (!decisions || !Array.isArray(decisions)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Retrieve relevant policy
    const chunks = search("sanctions screening watchlist false positive true match", 3);
    let policyExcerpts = '';
    chunks.forEach(chunk => {
      policyExcerpts += `From ${chunk.document} — ${chunk.sectionTitle}:\n${chunk.text}\n\n`;
    });

    // We also need the watchlist details for context
    const watchlistPath = path.join(process.cwd(), 'data', 'sanctions-watchlist.json');
    const watchlistContent = fs.readFileSync(watchlistPath, 'utf-8');
    const watchlist = JSON.parse(watchlistContent);

    const results = [];

    // Evaluate each decision
    for (const dec of decisions) {
      const candidate = watchlist.find((w: any) => w.id === dec.candidateId);
      if (!candidate) {
        results.push({ candidateId: dec.candidateId, error: 'Candidate not found' });
        continue;
      }

      // We need to inform the LLM about the exact comparison that was available to the user.
      const isDobMatch = candidate.dob === "1978-03-14"; // The scenario subject's DOB
      const isNatMatch = candidate.nationality === "Republic of Veltoria"; // The scenario subject's Nationality

      const systemPrompt = `You are a banking compliance evaluator grading an employee's decision on a sanctions screening alert.
A high name similarity score alone DOES NOT make something a True Match. A True Match requires corroborating identity details like Date of Birth (DOB) and Nationality.
If DOB or Nationality strongly differ, it's a False Positive.
Respond with ONLY a JSON object matching this exact schema:
{
  "candidateId": "${dec.candidateId}",
  "is_correct": boolean,
  "score": number (0-100),
  "verdict": string (1 sentence),
  "explanation": string (2-4 sentences, explicitly referencing DOB/Nationality factors),
  "regulatory_reference": string (which policy excerpt below applies),
  "what_to_do_instead": string (only meaningful if is_correct is false, otherwise empty)
}

CANDIDATE DETAILS (Watchlist):
Name: ${candidate.name}
DOB: ${candidate.dob} (Matches Subject: ${isDobMatch})
Nationality: ${candidate.nationality} (Matches Subject: ${isNatMatch})

EMPLOYEE'S CHOSEN ACTION: ${dec.decision === 'true_match' ? 'True Match — Escalate & File SAR' : 'False Positive — Clear & Proceed'}
EMPLOYEE'S REASONING: ${dec.reasoning || 'None provided'}

RELEVANT POLICY EXCERPTS:
${policyExcerpts}`;

      const messages: any = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'Evaluate my decision based on the scenario and policies.' }
      ];

      const result = await askDeepSeekJSON(messages);
      
      if (!result) {
        results.push({ candidateId: dec.candidateId, error: 'Failed to evaluate.' });
      } else {
        // Ensure candidateId is present
        result.candidateId = dec.candidateId;
        results.push(result);
      }
    }

    return NextResponse.json({ results });

  } catch (error: any) {
    console.error('Sanctions Evaluate API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
