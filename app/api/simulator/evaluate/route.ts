import { NextResponse } from 'next/server';
import { search } from '@/lib/retrieval';
import { askDeepSeekJSON } from '@/lib/deepseek';
import fs from 'fs';
import path from 'path';

let scenariosCache: any[] | null = null;

function getScenarios() {
  if (!scenariosCache) {
    const dataPath = path.join(process.cwd(), 'data', 'scenarios.json');
    const content = fs.readFileSync(dataPath, 'utf-8');
    scenariosCache = JSON.parse(content);
  }
  return scenariosCache;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { scenarioId, chosenOptionId, reasoning } = body;

    if (!scenarioId || !chosenOptionId) {
      return NextResponse.json({ error: 'scenarioId and chosenOptionId are required' }, { status: 400 });
    }

    const scenarios = getScenarios();
    const scenario = scenarios!.find((s: any) => s.id === scenarioId);

    if (!scenario) {
      return NextResponse.json({ error: 'Scenario not found' }, { status: 404 });
    }

    const chosenOption = scenario.options.find((o: any) => o.id === chosenOptionId);
    if (!chosenOption) {
      return NextResponse.json({ error: 'Option not found' }, { status: 404 });
    }

    const searchQuery = `${scenario.description} ${scenario.topic_tag}`;
    const chunks = search(searchQuery, 3);

    let policyExcerpts = '';
    chunks.forEach(chunk => {
      policyExcerpts += `From ${chunk.document} — ${chunk.sectionTitle}:\n${chunk.text}\n\n`;
    });

    const systemPrompt = `You are a banking compliance evaluator grading an employee's decision in a fraud investigation training scenario. You are NOT a chatbot — respond with ONLY a JSON object matching this exact schema, no other text:
{
  "is_correct": boolean,
  "score": number (0-100),
  "verdict": string (1 sentence),
  "explanation": string (2-4 sentences, plain language, explain WHY this is risky or compliant),
  "regulatory_reference": string (which policy excerpt below applies),
  "what_to_do_instead": string (only meaningful if is_correct is false, otherwise empty string)
}

SCENARIO: ${scenario.description}
DETAILS: ${JSON.stringify(scenario.details)}
EMPLOYEE'S CHOSEN ACTION: ${chosenOption.label}
EMPLOYEE'S REASONING: ${reasoning || 'None provided'}

RELEVANT POLICY EXCERPTS:
${policyExcerpts}`;

    const messages: any = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Evaluate my decision based on the scenario and policies.' }
    ];

    const result = await askDeepSeekJSON(messages);

    if (!result) {
      return NextResponse.json({ error: 'We couldn\'t generate feedback right now. Please try again.' }, { status: 200 });
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Simulator Evaluate API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
