"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function LibraryPage() {
  const [docs, setDocs] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const loadDocs = async () => {
    try {
      const res = await fetch("/api/documents");
      const data = await res.json();
      setDocs(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { loadDocs(); }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/documents/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      loadDocs();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (e.target) e.target.value = "";
    }
  };

  return (
    <div className="p-4 pt-6 pb-20 min-h-screen">
      <header className="mb-6">
        <h1 className="font-serif text-2xl font-bold text-brand-dark mb-1">Knowledge Library</h1>
        <p className="text-sm text-gray-600">Upload policies to extract training material and quizzes.</p>
      </header>

      <div className="bg-white rounded-xl p-5 shadow-sm border border-brand-sage/30 mb-6 flex flex-col items-center justify-center border-dashed">
        <label className="cursor-pointer">
          <span className="bg-brand-sage text-white px-5 py-2.5 rounded-full text-sm font-medium shadow-sm hover:bg-brand-sage/90 transition-colors">
            Upload Document
          </span>
          <input type="file" className="hidden" accept=".pdf,.txt,.md" onChange={handleUpload} disabled={uploading} />
        </label>
        {uploading && <p className="text-xs text-center mt-3 text-brand-sage flex items-center"><span className="w-3 h-3 border-2 border-brand-sage border-t-transparent rounded-full animate-spin mr-2"></span> Processing...</p>}
        {error && <p className="text-xs text-center mt-3 text-red-500 bg-red-50 px-3 py-1 rounded">{error}</p>}
        <p className="text-[10px] text-gray-400 text-center mt-4">Supports .pdf, .txt, .md (Max 5MB)</p>
      </div>

      <div className="space-y-4">
        {docs.length === 0 && !uploading && (
          <p className="text-sm text-center text-gray-500 py-10">No documents uploaded yet.</p>
        )}
        {docs.map(doc => (
          <Link key={doc.id} href={`/library/${doc.id}`} className="block bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:border-brand-sage/50 transition-colors">
            <h3 className="font-bold text-brand-dark truncate pr-4">{doc.filename}</h3>
            <p className="text-[10px] text-gray-400 mb-2">{new Date(doc.uploadedAt).toLocaleString()}</p>
            <p className="text-xs text-gray-600 line-clamp-2 italic leading-relaxed">&quot;{doc.preview}...&quot;</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
