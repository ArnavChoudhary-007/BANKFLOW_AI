"use client";

import { useState, useRef, useEffect } from "react";

interface Source {
  document: string;
  sectionTitle: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  error?: boolean;
}

const SUGGESTIONS = [
  "When should an STR be filed?",
  "What documents satisfy KYC for a new account?",
  "What are red flags for a wire transfer?"
];

export default function MentorPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your BankFlow AI compliance mentor. How can I help you today?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    
    const newMsg: Message = { role: 'user', content: text };
    setMessages(prev => [...prev, newMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/mentor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get response');
      }

      setMessages(prev => [...prev, { role: 'assistant', content: data.answer, sources: data.sources }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}. Please try again.`, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <header className="p-4 bg-white border-b border-gray-200 shrink-0">
        <h1 className="font-serif text-xl font-bold text-brand-dark">AI Mentor</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
              msg.role === 'user' 
                ? 'bg-brand-sage text-white rounded-br-none' 
                : msg.error 
                  ? 'bg-red-50 text-red-700 border border-red-200 rounded-bl-none'
                  : 'bg-white border border-gray-200 text-brand-dark rounded-bl-none shadow-sm'
            }`}>
              <p className="text-sm leading-relaxed">{msg.content}</p>
              
              {msg.sources && msg.sources.length > 0 && (
                <details className="mt-3 pt-2 border-t border-gray-100">
                  <summary className="text-xs font-medium text-brand-sage cursor-pointer select-none">
                    View Sources ({msg.sources.length})
                  </summary>
                  <ul className="mt-2 space-y-1">
                    {msg.sources.map((src, sIdx) => (
                      <li key={sIdx} className="text-[10px] text-gray-500 flex items-start">
                        <span className="mr-1">•</span>
                        <span>{src.document} — {src.sectionTitle}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-4 py-3 flex space-x-1 items-center shadow-sm h-10">
              <div className="w-2 h-2 bg-brand-sage rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-brand-sage rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-brand-sage rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-gray-200 shrink-0">
        <div className="flex overflow-x-auto pb-3 gap-2 no-scrollbar hide-scroll">
          {SUGGESTIONS.map((s, i) => (
            <button
              key={i}
              onClick={() => sendMessage(s)}
              className="whitespace-nowrap px-3 py-1.5 bg-gray-50 hover:bg-brand-sage/10 border border-gray-200 rounded-full text-xs text-brand-dark transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
        
        <form onSubmit={e => { e.preventDefault(); sendMessage(input); }} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask a compliance question..."
            className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage focus:border-transparent"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-brand-dark text-white rounded-full p-2 w-10 h-10 flex items-center justify-center disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
          </button>
        </form>
      </div>

      <style jsx global>{`
        .hide-scroll::-webkit-scrollbar { display: none; }
        .hide-scroll { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
