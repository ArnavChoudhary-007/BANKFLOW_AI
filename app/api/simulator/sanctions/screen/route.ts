import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { screenWatchlist } from '@/lib/sanctionsMatch';
import scenariosData from '@/data/scenarios.json';

export async function POST(request: Request) {
  try {
    const scenario = scenariosData.find((s: any) => s.id === "sanctions-entity-match");
    if (!scenario || !scenario.transactionSubject) {
      return NextResponse.json({ error: "Scenario not found or invalid" }, { status: 404 });
    }

    const watchlistPath = path.join(process.cwd(), 'data', 'sanctions-watchlist.json');
    const watchlistContent = fs.readFileSync(watchlistPath, 'utf-8');
    const watchlist = JSON.parse(watchlistContent);

    const candidates = screenWatchlist(scenario.transactionSubject, watchlist);

    return NextResponse.json({
      subject: scenario.transactionSubject,
      candidates
    });

  } catch (error: any) {
    console.error('Sanctions Screen API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
