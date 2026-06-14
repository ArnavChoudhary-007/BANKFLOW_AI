"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SanctionsScreeningScenario({ scenario }: { scenario: any }) {
  const router = useRouter();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loadingScreen, setLoadingScreen] = useState(false);
  const [hasScreened, setHasScreened] = useState(false);

  // candidateId -> { decision, reasoning }
  const [decisions, setDecisions] = useState<Record<string, { decision: string; reasoning: string }>>({});
  
  const [loadingEval, setLoadingEval] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const handleScreening = async () => {
    setLoadingScreen(true);
    try {
      const res = await fetch('/api/simulator/sanctions/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (data.candidates) {
        setCandidates(data.candidates);
      }
      setHasScreened(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingScreen(false);
    }
  };

  const handleDecisionChange = (candidateId: string, decision: string) => {
    setDecisions(prev => ({
      ...prev,
      [candidateId]: { ...prev[candidateId], decision }
    }));
  };

  const handleReasoningChange = (candidateId: string, reasoning: string) => {
    setDecisions(prev => ({
      ...prev,
      [candidateId]: { ...prev[candidateId], reasoning }
    }));
  };

  const handleSubmit = async () => {
    setLoadingEval(true);
    try {
      const decisionsArray = Object.keys(decisions).map(id => ({
        candidateId: id,
        decision: decisions[id].decision,
        reasoning: decisions[id].reasoning || ""
      }));

      const res = await fetch('/api/simulator/sanctions/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decisions: decisionsArray })
      });
      const data = await res.json();
      if (data.results) {
        setResults(data.results);
      }
      
      const stored = sessionStorage.getItem("bankflow_completed");
      const completed = stored ? JSON.parse(stored) : {};
      completed[scenario.id] = true;
      sessionStorage.setItem("bankflow_completed", JSON.stringify(completed));
      
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingEval(false);
    }
  };

  const allDecided = candidates.length > 0 && candidates.every(c => decisions[c.entry.id]?.decision);

  if (results.length > 0) {
    return (
      <div className="p-4 space-y-6">
        <h2 className="font-serif text-lg font-bold text-brand-dark">Evaluation Results</h2>
        {results.map((res: any, idx: number) => {
          const candidate = candidates.find(c => c.entry.id === res.candidateId);
          return (
            <div key={idx} className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 mb-8 pb-8 border-b last:border-0">
              <h3 className="font-bold text-md text-gray-700">Candidate: {candidate?.entry.name}</h3>
              {res.error ? (
                <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 text-sm">
                  {res.error}
                </div>
              ) : (
                <>
                  <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 text-center">
                    <div className="mb-2 text-xs font-bold text-gray-400 uppercase">Evaluation Score</div>
                    <div className={`text-4xl font-black mb-2 ${
                      res.score >= 75 ? 'text-brand-sage' : res.score >= 50 ? 'text-brand-amber' : 'text-brand-red'
                    }`}>
                      {res.score}/100
                    </div>
                    <div className="font-serif font-semibold text-lg text-brand-dark">{res.verdict}</div>
                  </div>

                  <div className={`p-4 rounded-xl border text-sm leading-relaxed ${
                    res.is_correct ? 'bg-green-50 border-green-200 text-green-900' : 'bg-red-50 border-red-200 text-red-900'
                  }`}>
                    <p className="mb-2 font-semibold">{res.is_correct ? 'Good Call.' : 'Needs Improvement.'}</p>
                    <p>{res.explanation}</p>
                    {!res.is_correct && res.what_to_do_instead && (
                      <p className="mt-3 font-medium text-brand-dark bg-white/50 p-2 rounded">
                        Instead: {res.what_to_do_instead}
                      </p>
                    )}
                  </div>

                  <div className="bg-brand-sage/10 border border-brand-sage/30 rounded-xl p-4">
                    <div className="text-xs font-bold text-brand-dark uppercase tracking-wider mb-2 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477-4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                      Regulatory Reference
                    </div>
                    <p className="text-xs text-brand-dark/80 italic">{res.regulatory_reference}</p>
                  </div>
                </>
              )}
            </div>
          );
        })}
        <button
          onClick={() => router.push('/simulator')}
          className="w-full bg-brand-dark text-white py-3 rounded-full font-medium text-sm hover:bg-brand-dark/90 transition-colors mt-6"
        >
          Next Case
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      {/* Transaction Card */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Transaction Subject</h2>
        <div className="space-y-3">
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-gray-500 uppercase">Name</span>
            <span className="text-sm text-brand-dark font-medium">{scenario.transactionSubject.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold text-gray-500 uppercase">DOB</span>
              <span className="text-sm text-gray-800">{scenario.transactionSubject.dob}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold text-gray-500 uppercase">Nationality</span>
              <span className="text-sm text-gray-800">{scenario.transactionSubject.nationality}</span>
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-gray-500 uppercase">Context</span>
            <span className="text-sm text-gray-800">{scenario.transactionSubject.transactionContext}</span>
          </div>
        </div>
      </div>

      {!hasScreened ? (
        <button
          onClick={handleScreening}
          disabled={loadingScreen}
          className="w-full bg-brand-dark text-white py-3 rounded-full font-medium text-sm hover:bg-brand-dark/90 transition-colors disabled:opacity-50"
        >
          {loadingScreen ? "Screening..." : "Run Sanctions Screening"}
        </button>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-300">
          <h2 className="font-serif text-lg font-bold text-brand-dark border-b pb-2">Candidates Found ({candidates.length})</h2>
          
          {candidates.map((c: any, idx: number) => {
            const isRed = c.overall >= 75;
            const isAmber = c.overall >= 50 && c.overall < 75;
            const currentDec = decisions[c.entry.id]?.decision;

            return (
              <div key={idx} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-brand-dark">{c.entry.name}</h3>
                    {c.matchedName !== c.entry.name && (
                      <p className="text-xs text-gray-500 italic">Matched Alias: {c.matchedName}</p>
                    )}
                    <p className="text-[10px] text-gray-400 mt-1">{c.entry.id} | {c.entry.listType}</p>
                  </div>
                  <div className={`flex items-center justify-center w-12 h-12 rounded-full border-4 ${
                    isRed ? 'border-red-500 text-red-600' : isAmber ? 'border-amber-400 text-amber-600' : 'border-gray-300 text-gray-600'
                  }`}>
                    <span className="text-sm font-bold">{c.overall}%</span>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 space-y-3">
                  <div className="text-xs text-gray-700">
                    <strong>Reason:</strong> {c.entry.reason}
                  </div>

                  <details className="text-xs group">
                    <summary className="font-semibold text-brand-sage cursor-pointer select-none">Match Breakdown</summary>
                    <div className="mt-2 pl-2 border-l-2 border-brand-sage/30 space-y-1 text-gray-600">
                      <p>Edit Sim: {(c.breakdown.editSimilarity * 100).toFixed(0)}%</p>
                      <p>Phonetic: {c.breakdown.phoneticMatch ? "Yes" : "No"}</p>
                      <p>Token Overlap: {(c.breakdown.tokenOverlap * 100).toFixed(0)}%</p>
                    </div>
                  </details>

                  <div className="flex gap-2">
                    <div className={`flex-1 flex items-center justify-center py-1.5 rounded text-[10px] font-bold ${
                      c.dobMatch ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {c.dobMatch ? '✓ DOB Matches' : '✗ DOB Differs'}
                    </div>
                    <div className={`flex-1 flex items-center justify-center py-1.5 rounded text-[10px] font-bold ${
                      c.nationalityMatch ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {c.nationalityMatch ? '✓ Nat. Matches' : '✗ Nat. Differs'}
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-gray-100 space-y-3">
                  <p className="text-xs font-bold text-gray-500 uppercase">Make Decision</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleDecisionChange(c.entry.id, 'true_match')}
                      className={`py-2 text-xs font-bold rounded border transition-colors ${
                        currentDec === 'true_match' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-red-600 border-red-200 hover:bg-red-50'
                      }`}
                    >
                      True Match
                    </button>
                    <button
                      onClick={() => handleDecisionChange(c.entry.id, 'false_positive')}
                      className={`py-2 text-xs font-bold rounded border transition-colors ${
                        currentDec === 'false_positive' ? 'bg-green-600 text-white border-green-600' : 'bg-white text-green-600 border-green-200 hover:bg-green-50'
                      }`}
                    >
                      False Positive
                    </button>
                  </div>
                  
                  <textarea
                    value={decisions[c.entry.id]?.reasoning || ""}
                    onChange={(e) => handleReasoningChange(c.entry.id, e.target.value)}
                    placeholder="Reasoning (optional)..."
                    className="w-full mt-2 p-2 rounded border border-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-brand-sage min-h-[50px]"
                  />
                </div>
              </div>
            );
          })}

          <button
            onClick={handleSubmit}
            disabled={!allDecided || loadingEval}
            className="w-full bg-brand-dark text-white py-3 rounded-full font-medium text-sm hover:bg-brand-dark/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-4 flex items-center justify-center"
          >
            {loadingEval ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Evaluating...
              </>
            ) : "Submit Decisions"}
          </button>
        </div>
      )}
    </div>
  );
}
