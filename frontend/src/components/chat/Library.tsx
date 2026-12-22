"use client";

import { useEffect, useState } from "react";
import { FileText, ArrowUp, Trash2, UploadCloud, BookOpen } from "lucide-react";
import { libraryRequest } from "@/lib/api";

type Doc = {id: string, name: string, chunks: number};
type Answer = {answer: string, sources: {name: string, page: number, text: string}[]};

export function Library({title}: {title: string}) {
  const [files, setFiles] = useState<Doc[]>([]);
  const [semantic, setSemantic] = useState(false);
  const [available, setAvailable] = useState(false);
  const [generate, setGenerate] = useState(false);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Answer>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    const data = await libraryRequest("documents");
    setFiles(data.files);
    setSemantic(data.semantic);
    setAvailable(data.generation);
  }
  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    setResult(undefined);
    try { await task(); }
    catch (e) { setError(e instanceof Error ? e.message : "Please retry."); }
    finally { setBusy(false); }
  }
  useEffect(() => { void run(refresh); }, []);

  return <section className="mx-auto max-w-5xl text-slate-100 space-y-6">
    <header>
      <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-cyan-200">
        <BookOpen size={16}/> DOCUMENTS
      </div>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-slate-400">Search your files and check the original passages behind each answer.</p>
    </header>
    {error && <p role="alert" className="text-rose-300">{error} <a href="/login" className="underline">Sign in</a></p>}
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="space-y-5 min-w-0">
        <form className="rounded-xl bg-slate-900 border border-slate-700 p-5"
          onSubmit={e => {
            e.preventDefault();
            if (busy || !question.trim()) return;
            void run(async () => setResult(await libraryRequest("ask", {
              method: "POST", body: JSON.stringify({question, generate})
            })));
          }}>
          <label htmlFor="question" className="font-medium">Ask your library</label>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/70 p-2">
            <input id="question" maxLength={1000} value={question} onChange={e => {setQuestion(e.target.value); setResult(undefined);}}
              disabled={busy} placeholder="When is the next milestone?" className="w-full min-w-0 p-2 bg-transparent"/>
            <button aria-label="Search" disabled={busy || !files.length || !question.trim()} className="bg-cyan-500 text-slate-950 rounded-lg p-2 disabled:opacity-40"><ArrowUp/></button>
          </div>
          <div className="mt-3 text-xs leading-5 text-slate-300">{available ?
            <label><input type="checkbox" checked={generate} disabled={busy} onChange={e => setGenerate(e.target.checked)}/> Send my question and up to three excerpts to Gemini for a generated answer</label>
            : (semantic ? "MiniLM semantic search · Local to this server" : "Local keyword search")}</div>
        </form>
        <div aria-live="polite" className="space-y-3 break-words">
          {busy ? "Working…" : result ? <>
            <p className="whitespace-pre-wrap leading-7">{result.answer}</p>
            {result.sources.map((s,i) => <article key={i} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
              <h2 className="text-sm font-medium text-cyan-200">[{i+1}] {s.name} · Page {s.page}</h2>
              <p className="mt-3 leading-7 text-slate-200">{s.text}</p>
            </article>)}
          </> : <p className="text-sm text-slate-400">{files.length ? "Ask a question about your uploaded files." : "Upload a text-based document to get started."}</p>}
        </div>
      </div>
      <aside className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-4 min-w-0">
        <h2 className="font-semibold">My library <span className="text-slate-400">({files.length})</span></h2>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-slate-600 p-4 text-sm text-cyan-200 focus-within:ring">
          <UploadCloud/> Upload document
          <span className="text-xs text-slate-400">PDF, TXT, MD · 2 MB</span>
          <input type="file" className="sr-only" disabled={busy} accept=".pdf,.txt,.md" onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            void run(async () => {
              const body = new FormData();
              body.append("file", file);
              await libraryRequest("documents", {method:"POST", body});
              await refresh();
            });
          }}/>
        </label>
        {files.map(f => <div className="flex items-center gap-2 text-sm" key={f.id}>
          <FileText size={18} className="text-cyan-200 shrink-0"/>
          <div className="min-w-0 flex-1"><p className="truncate" title={f.name}>{f.name}</p>
            <p className="text-xs text-slate-400">{f.chunks} passages</p></div>
          <button aria-label={"Delete "+f.name} disabled={busy} className="p-1 hover:text-rose-300" onClick={() => {
            if (confirm("Delete "+f.name+" and its extracted text?")) void run(async () => {
              await libraryRequest("documents/"+f.id, {method:"DELETE"});
              await refresh();
            });
          }}><Trash2 size={16}/></button>
        </div>)}
        <p className="text-xs leading-5 text-slate-400">Extracted text stays in your account until deleted. Use non-sensitive files for this demo.</p>
      </aside>
    </div>
  </section>;
}


