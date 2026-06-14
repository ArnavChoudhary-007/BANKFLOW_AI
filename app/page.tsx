import Link from "next/link";

export default function Home() {
  return (
    <main className="p-6 min-h-screen flex flex-col">
      <header className="mb-8 pt-4">
        <h1 className="font-serif text-3xl font-bold text-brand-dark mb-2">BankFlow AI</h1>
        <p className="text-gray-600">Banking compliance training</p>
      </header>

      <section className="space-y-6 flex-1">
        <Link href="/mentor" className="block bg-white rounded-2xl p-6 shadow-sm border border-brand-sage/30 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-brand-sage/20 rounded-full flex items-center justify-center mb-4 text-brand-dark">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
          </div>
          <h2 className="font-serif text-xl font-semibold mb-2">AI Mentor</h2>
          <p className="text-sm text-gray-600">Ask policy questions and get cited answers instantly.</p>
        </Link>

        <Link href="/simulator" className="block bg-white rounded-2xl p-6 shadow-sm border border-brand-sage/30 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-brand-sage/20 rounded-full flex items-center justify-center mb-4 text-brand-dark">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
          </div>
          <h2 className="font-serif text-xl font-semibold mb-2">Fraud Simulator</h2>
          <p className="text-sm text-gray-600">Practice your investigation skills with AI-graded scenarios.</p>
        </Link>
      </section>
    </main>
  );
}
