"use client";

import { useState } from "react";
import Link from "next/link";

const TABS = ["Summary", "Lessons", "Quiz", "Flashcards"];

export default function DocumentDetailPage({ params }: { params: { id: string } }) {
  const [activeTab, setActiveTab] = useState("Summary");
  const [content, setContent] = useState<any>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Quiz state
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Flashcards state
  const [cardIdx, setCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const generateContent = async (type: string) => {
    const key = type.toLowerCase();
    setLoading((prev: any) => ({ ...prev, [key]: true }));
    setErrors((prev: any) => ({ ...prev, [key]: "" }));
    try {
      const res = await fetch(`/api/documents/${params.id}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: key })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate");
      if (data.error) throw new Error(data.error);

      setContent((prev: any) => ({ ...prev, [key]: data }));
    } catch (err: any) {
      setErrors((prev: any) => ({ ...prev, [key]: err.message }));
    } finally {
      setLoading((prev: any) => ({ ...prev, [key]: false }));
    }
  };

  const currentData = content[activeTab.toLowerCase()];
  const currentLoading = loading[activeTab.toLowerCase()];
  const currentError = errors[activeTab.toLowerCase()];

  return (
    <div className="flex flex-col min-h-screen pb-20 bg-brand-light">
      <div className="bg-brand-dark text-white p-4 pt-6 sticky top-0 z-10 shadow-sm">
        <Link href="/library" className="text-sm text-brand-sage flex items-center mb-2 hover:underline w-max">
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Library
        </Link>
        <h1 className="font-serif text-xl font-bold line-clamp-1">Document Details</h1>
        <p className="text-[10px] text-gray-300 mt-1 italic">This document is now part of the AI Mentor&apos;s knowledge base — try asking about it in the Mentor tab.</p>
      </div>

      <div className="flex overflow-x-auto bg-white border-b border-gray-200 hide-scroll">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setIsFlipped(false); }}
            className={`flex-1 py-3 px-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab ? "border-brand-sage text-brand-dark" : "border-transparent text-gray-500 hover:bg-gray-50"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="p-4 flex-1">
        {currentError && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm mb-4 flex justify-between items-center">
            <span>{currentError}</span>
            <button onClick={() => generateContent(activeTab)} className="bg-red-100 px-3 py-1 rounded text-xs font-bold hover:bg-red-200">Try again</button>
          </div>
        )}

        {!currentData && !currentLoading && !currentError && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 bg-brand-sage/10 text-brand-sage rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <h2 className="font-serif text-lg font-bold text-brand-dark mb-2">Generate {activeTab}</h2>
            <p className="text-sm text-gray-500 mb-6 max-w-[250px]">Use AI to extract and structure {activeTab.toLowerCase()} from this document.</p>
            <button
              onClick={() => generateContent(activeTab)}
              className="bg-brand-dark text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-brand-dark/90 transition-all shadow-sm"
            >
              Generate Now
            </button>
          </div>
        )}

        {currentLoading && (
          <div className="py-12 flex flex-col items-center justify-center">
            <div className="w-8 h-8 border-4 border-brand-sage border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-sm text-brand-dark font-medium animate-pulse">Generating {activeTab}...</p>
          </div>
        )}

        {currentData && !currentLoading && (
          <div className="animate-in fade-in duration-500">
            {/* SUMMARY TAB */}
            {activeTab === "Summary" && (
              <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 text-sm leading-relaxed text-gray-800">
                {currentData.summary}
              </div>
            )}

            {/* LESSONS TAB */}
            {activeTab === "Lessons" && currentData.lessons && (
              <div className="space-y-4">
                {currentData.lessons.map((lesson: any, i: number) => (
                  <details key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 group overflow-hidden">
                    <summary className="font-bold text-brand-dark p-4 cursor-pointer select-none flex justify-between items-center bg-gray-50 group-open:bg-white group-open:border-b border-gray-100 transition-colors">
                      <span>{i + 1}. {lesson.title}</span>
                      <svg className="w-5 h-5 text-gray-400 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </summary>
                    <div className="p-4 text-sm text-gray-700 leading-relaxed">
                      {lesson.content}
                    </div>
                  </details>
                ))}
              </div>
            )}

            {/* QUIZ TAB */}
            {activeTab === "Quiz" && currentData.questions && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {quizFinished ? (
                  <div className="p-8 text-center">
                    <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Final Score</div>
                    <div className={`text-5xl font-black mb-4 ${score >= 4 ? 'text-brand-sage' : score >= 3 ? 'text-brand-amber' : 'text-brand-red'}`}>
                      {score} / {currentData.questions.length}
                    </div>
                    <button
                      onClick={() => { setQuizFinished(false); setCurrentQ(0); setScore(0); setSelectedAns(null); }}
                      className="bg-brand-dark text-white px-6 py-2.5 rounded-full text-sm font-medium mt-4"
                    >
                      Retake Quiz
                    </button>
                  </div>
                ) : (
                  <div className="p-5">
                    <div className="text-xs font-bold text-brand-sage mb-4">Question {currentQ + 1} of {currentData.questions.length}</div>
                    <h3 className="font-bold text-brand-dark mb-5 text-lg leading-snug">{currentData.questions[currentQ].question}</h3>
                    
                    <div className="space-y-2">
                      {currentData.questions[currentQ].options.map((opt: string, i: number) => {
                        const isCorrect = i === currentData.questions[currentQ].correctIndex;
                        const isSelected = selectedAns === i;
                        let btnClass = "border-gray-200 hover:border-brand-sage/50 text-gray-700";
                        if (selectedAns !== null) {
                          if (isCorrect) btnClass = "bg-green-50 border-green-500 text-green-900 font-medium";
                          else if (isSelected) btnClass = "bg-red-50 border-red-500 text-red-900";
                          else btnClass = "opacity-50 border-gray-200";
                        }
                        return (
                          <button
                            key={i}
                            disabled={selectedAns !== null}
                            onClick={() => {
                              setSelectedAns(i);
                              if (isCorrect) setScore(s => s + 1);
                            }}
                            className={`w-full text-left p-4 rounded-xl border text-sm transition-all ${btnClass}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {selectedAns !== null && (
                      <div className={`mt-5 p-4 rounded-xl border text-sm animate-in fade-in ${
                        selectedAns === currentData.questions[currentQ].correctIndex ? "bg-green-50 border-green-200 text-green-900" : "bg-red-50 border-red-200 text-red-900"
                      }`}>
                        <p className="font-bold mb-1">{selectedAns === currentData.questions[currentQ].correctIndex ? "Correct!" : "Incorrect."}</p>
                        <p>{currentData.questions[currentQ].explanation}</p>
                        
                        <button
                          onClick={() => {
                            if (currentQ < currentData.questions.length - 1) {
                              setCurrentQ(q => q + 1);
                              setSelectedAns(null);
                            } else {
                              setQuizFinished(true);
                            }
                          }}
                          className="mt-4 w-full bg-white border border-gray-300 text-brand-dark py-2 rounded-lg font-bold hover:bg-gray-50"
                        >
                          {currentQ < currentData.questions.length - 1 ? "Next Question" : "See Results"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* FLASHCARDS TAB */}
            {activeTab === "Flashcards" && currentData.flashcards && (
              <div className="flex flex-col items-center">
                <div className="w-full text-center text-xs font-bold text-gray-400 mb-4 tracking-wider">
                  CARD {cardIdx + 1} OF {currentData.flashcards.length}
                </div>
                
                <div 
                  className="w-full h-[300px] perspective-1000 cursor-pointer group"
                  onClick={() => setIsFlipped(!isFlipped)}
                >
                  <div className={`relative w-full h-full transition-transform duration-500 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                    {/* Front */}
                    <div className="absolute inset-0 backface-hidden bg-white border-2 border-brand-sage/20 rounded-2xl p-6 flex items-center justify-center shadow-md">
                      <div className="text-center">
                        <span className="text-[10px] uppercase font-bold text-brand-sage tracking-widest block mb-4">Term / Question</span>
                        <h3 className="font-serif text-xl font-bold text-brand-dark">{currentData.flashcards[cardIdx].front}</h3>
                      </div>
                    </div>
                    {/* Back */}
                    <div className="absolute inset-0 backface-hidden bg-brand-sage text-white rounded-2xl p-6 flex items-center justify-center shadow-md rotate-y-180">
                      <div className="text-center w-full">
                        <span className="text-[10px] uppercase font-bold text-white/70 tracking-widest block mb-4">Definition / Answer</span>
                        <p className="text-md font-medium leading-relaxed">{currentData.flashcards[cardIdx].back}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between w-full mt-8 px-4">
                  <button
                    disabled={cardIdx === 0}
                    onClick={() => { setCardIdx(c => c - 1); setIsFlipped(false); }}
                    className="p-3 bg-white rounded-full shadow border border-gray-200 disabled:opacity-30 hover:bg-gray-50 text-brand-dark"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <button className="text-xs font-bold text-gray-500 uppercase flex items-center" onClick={() => setIsFlipped(!isFlipped)}>
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    Flip
                  </button>
                  <button
                    disabled={cardIdx === currentData.flashcards.length - 1}
                    onClick={() => { setCardIdx(c => c + 1); setIsFlipped(false); }}
                    className="p-3 bg-white rounded-full shadow border border-gray-200 disabled:opacity-30 hover:bg-gray-50 text-brand-dark"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <style jsx global>{`
        .hide-scroll::-webkit-scrollbar { display: none; }
        .hide-scroll { -ms-overflow-style: none; scrollbar-width: none; }
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
}
