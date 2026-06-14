"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import scenariosData from "@/data/scenarios.json";
import Link from "next/link";
import SanctionsScreeningScenario from "@/components/SanctionsScreeningScenario";

export default function ScenarioPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [scenario, setScenario] = useState<any>(null);
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [reasoning, setReasoning] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    const found = scenariosData.find((s: any) => s.id === params.id);
    if (found) setScenario(found);
  }, [params.id]);

  const handleSubmit = async () => {
    if (!selectedOption) return;
    setLoading(true);

    try {
      const res = await fetch('/api/simulator/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioId: scenario.id,
          chosenOptionId: selectedOption,
          reasoning
        })
      });

      const data = await res.json();
      setResult(data);

      // Mark as completed in session storage
      const stored = sessionStorage.getItem("bankflow_completed");
      const completed = stored ? JSON.parse(stored) : {};
      completed[scenario.id] = true;
      sessionStorage.setItem("bankflow_completed", JSON.stringify(completed));
      
    } catch (error) {
      console.error(error);
      setResult({ error: "Failed to evaluate response. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  if (!scenario) return <div className="p-6">Loading case...</div>;

  return (
    <div className="min-h-screen flex flex-col relative pb-20">
      {/* Header */}
      <div className="bg-brand-dark text-white p-4 pt-6 sticky top-0 z-10">
        <Link href="/simulator" className="text-sm text-brand-sage flex items-center mb-2 hover:underline">
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Cases
        </Link>
        <h1 className="font-serif text-xl font-bold">{scenario.title}</h1>
      </div>

      {scenario.type === 'sanctions-screening' ? (
        <SanctionsScreeningScenario scenario={scenario} />
      ) : (
        <div className="p-4 space-y-6">
          {/* Case File Details */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Case File Details</h2>
          <p className="text-sm text-brand-dark mb-4">{scenario.description}</p>
          <div className="space-y-3">
            {scenario.details.map((detail: any, idx: number) => (
              <div key={idx} className="flex flex-col">
                <span className="text-[10px] font-semibold text-gray-500 uppercase">{detail.label}</span>
                <span className="text-sm text-gray-800">{detail.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Results View */}
        {result ? (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {result.error ? (
              <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 text-sm">
                {result.error}
              </div>
            ) : (
              <>
                <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 text-center">
                  <div className="mb-2 text-xs font-bold text-gray-400 uppercase">Evaluation Score</div>
                  <div className={`text-4xl font-black mb-2 ${
                    result.score >= 75 ? 'text-brand-sage' : result.score >= 50 ? 'text-brand-amber' : 'text-brand-red'
                  }`}>
                    {result.score}/100
                  </div>
                  <div className="font-serif font-semibold text-lg text-brand-dark">{result.verdict}</div>
                </div>

                <div className={`p-4 rounded-xl border text-sm leading-relaxed ${
                  result.is_correct ? 'bg-green-50 border-green-200 text-green-900' : 'bg-red-50 border-red-200 text-red-900'
                }`}>
                  <p className="mb-2 font-semibold">{result.is_correct ? 'Good Call.' : 'Needs Improvement.'}</p>
                  <p>{result.explanation}</p>
                  {!result.is_correct && result.what_to_do_instead && (
                    <p className="mt-3 font-medium text-brand-dark bg-white/50 p-2 rounded">
                      Instead: {result.what_to_do_instead}
                    </p>
                  )}
                </div>

                <div className="bg-brand-sage/10 border border-brand-sage/30 rounded-xl p-4">
                  <div className="text-xs font-bold text-brand-dark uppercase tracking-wider mb-2 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                    Regulatory Reference
                  </div>
                  <p className="text-xs text-brand-dark/80 italic">{result.regulatory_reference}</p>
                </div>

                <button
                  onClick={() => router.push('/simulator')}
                  className="w-full bg-brand-dark text-white py-3 rounded-full font-medium text-sm hover:bg-brand-dark/90 transition-colors mt-6"
                >
                  Next Case
                </button>
              </>
            )}
          </div>
        ) : (
          /* Action Selection */
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-brand-dark">Select Action:</h3>
            <div className="space-y-2">
              {scenario.options.map((opt: any) => (
                <button
                  key={opt.id}
                  onClick={() => setSelectedOption(opt.id)}
                  className={`w-full text-left p-3 rounded-xl border text-sm transition-all ${
                    selectedOption === opt.id
                      ? 'border-brand-sage bg-brand-sage/10 ring-1 ring-brand-sage'
                      : 'border-gray-200 bg-white hover:border-brand-sage/50'
                  }`}
                >
                  <div className="flex items-center">
                    <div className={`w-4 h-4 rounded-full border mr-3 flex items-center justify-center ${
                      selectedOption === opt.id ? 'border-brand-sage' : 'border-gray-300'
                    }`}>
                      {selectedOption === opt.id && <div className="w-2 h-2 rounded-full bg-brand-sage" />}
                    </div>
                    {opt.label}
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <label className="text-sm font-bold text-brand-dark block mb-2">Reasoning (optional):</label>
              <textarea
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                placeholder="Briefly explain your rationale..."
                className="w-full p-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage focus:border-transparent min-h-[80px]"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={!selectedOption || loading}
              className="w-full bg-brand-dark text-white py-3 rounded-full font-medium text-sm hover:bg-brand-dark/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-4 relative"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Evaluating...
                </div>
              ) : (
                "Submit Decision"
              )}
            </button>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
