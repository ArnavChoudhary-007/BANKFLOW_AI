"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import scenariosData from "@/data/scenarios.json";

export default function SimulatorPage() {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Load from session storage for simple state persistence within session
    const stored = sessionStorage.getItem("bankflow_completed");
    if (stored) {
      setCompleted(JSON.parse(stored));
    }
  }, []);

  return (
    <div className="p-4 pt-6">
      <header className="mb-6">
        <h1 className="font-serif text-2xl font-bold text-brand-dark mb-1">Investigation Simulator</h1>
        <p className="text-sm text-gray-600">Select a case to evaluate and practice applying compliance policies.</p>
      </header>

      <div className="space-y-4">
        {scenariosData.map((scenario: any) => {
          const isDone = completed[scenario.id];
          return (
            <Link
              key={scenario.id}
              href={`/simulator/${scenario.id}`}
              className="block bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:border-brand-sage/50 transition-colors relative overflow-hidden"
            >
              {isDone && (
                <div className="absolute top-0 right-0 bg-brand-sage text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg">
                  Completed ✓
                </div>
              )}
              <h2 className="font-serif text-lg font-semibold text-brand-dark pr-16">
                {scenario.title}
                {scenario.type === "sanctions-screening" && (
                  <span className="ml-2 inline-block bg-brand-amber/20 text-brand-amber text-[10px] px-2 py-0.5 rounded-full align-middle mb-1">
                    Interactive Matcher
                  </span>
                )}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1">
                {scenario.topic_tag.split(" ").slice(0, 3).map((tag: string, i: number) => (
                  <span key={i} className="inline-block bg-brand-sage/10 text-brand-dark text-[10px] px-2 py-0.5 rounded-full font-medium">
                    {tag}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-sm text-gray-600 line-clamp-2">{scenario.description}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
