import { NextResponse } from 'next/server';
import { listDocuments } from '@/lib/documentStore';

export async function GET() {
  return NextResponse.json(listDocuments());
}
