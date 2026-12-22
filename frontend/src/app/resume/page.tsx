"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { libraryRequest } from "@/lib/api";

type Review = {
  total:number, missing:string[], sections:string[],
  evidence:{skill:string, text:string, page:number}[]
};

export default function Resume() {
  const [files,setFiles]=useState<{id:string,name:string}[]>([]);
  const [id,select]=useState("");
  const [description,write]=useState("");
  const [review,show]=useState<Review>();
  const [error,report]=useState("");
  const [busy,setBusy]=useState(false);
  async function refresh() {
    setFiles((await libraryRequest("documents")).files);
  }
  useEffect(()=>{refresh().catch(e=>report(e.message));},[]);
  async function run(work:()=>Promise<void>) {
    setBusy(true);
    show(undefined);
    report("");
    try { await work(); } catch(e) { report(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <DashboardShell>
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-4xl tracking-tight">Resume review</h1>
      <p className="text-slate-400">Compare a job description with your resume. Each matched skill links back to a page. This checks wording, not hiring probability.</p>
      <fieldset disabled={busy} className="space-y-5 p-6 bg-slate-900 rounded-xl border border-slate-700">
        <label className="block">Resume from your library
          <select className="block mt-2 w-full bg-slate-950 p-3 rounded-lg" value={id} onChange={e=>{select(e.target.value);show(undefined);}}>
            <option value="">Choose a file</option>
            {files.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
        <label className="block text-sm text-cyan-200">Or add a PDF, TXT or Markdown file to your library
          <input className="block mt-2 max-w-full" type="file" accept=".pdf,.txt,.md" onChange={e=>{
            const file=e.target.files?.[0];
            if(!file)return;
            void run(async()=>{
              const body=new FormData();
              body.append("file",file);
              const doc=await libraryRequest("documents",{method:"POST",body});
              await refresh();
              select(doc.id);
            });
          }}/>
        </label>
        <label className="block">Job description
          <textarea value={description} onChange={e=>{write(e.target.value);show(undefined);}} maxLength={12000} rows={5}
            className="mt-2 w-full bg-slate-950 p-3 rounded-lg" placeholder="Paste the role and technical requirements here" />
        </label>
        <button className="rounded-md bg-cyan-500 text-slate-950 px-5 py-2 disabled:opacity-50" disabled={!id||description.trim().length<10}
          onClick={()=>run(async()=>show(await libraryRequest("resume",{method:"POST",body:JSON.stringify({document_id:id,description})})))}>
          {busy?"Working…":"Compare skills"}
        </button>
      </fieldset>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {review && <article className="space-y-4 break-words pb-8">
        <h2 className="text-2xl">{review.total ? review.evidence.length+" of "+review.total+" recognized skills mentioned" : "No matching terms in the supported skills list"}</h2>
        {review.missing.length>0 && <p>Missing terms · {review.missing.join(", ")}. Add only skills you can demonstrate.</p>}
        {review.sections.length>0 && <p className="text-slate-400">Check section headings · {review.sections.join(", ")}</p>}
        {review.evidence.map(m=><div key={m.skill} className="border-l-2 border-cyan-300 pl-4"><h3 className="text-cyan-200">{m.skill} · Page {m.page}</h3><p>{m.text}</p></div>)}
        <button className="underline" onClick={()=>window.print()}>Print or save review as PDF</button>
      </article>}
    </div>
  </DashboardShell>;
}
