"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, Briefcase, CalendarDays, FileText, Check } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const modules = [
  {name:"Document search", icon:BookOpen, href:"/assistant", title:"When do field trials start?", label:"Research notes.pdf · Page 2", body:"Orchid field trials start on Friday. The team will review results on Monday.", action:"Search your notes"},
  {name:"Resume review", icon:FileText, href:"/resume", title:"3 of 4 skills mentioned", label:"Resume.pdf · Page 1", body:"Python, SQL and PyTorch appear in the resume. Docker is listed in the job description only.", action:"Review a resume"},
  {name:"Planner", icon:CalendarDays, href:"/lifeos", title:"Prepare for the field trials", label:"Friday · High priority", body:"Check the sample data, prepare the test checklist and share the plan with the team.", action:"Open planner"},
  {name:"Career", icon:Briefcase, href:"/career", title:"Machine learning engineer", label:"Skill profile · Python", body:"Practise model evaluation and document the results of your next experiment.", action:"View skills"}
];

const plans = [
  {name:"Explorer",price:"0",credits:"50",detail:"Explore the document library and planner."},
  {name:"Plus",price:"249",credits:"300",detail:"For regular research and resume reviews."},
  {name:"Pro",price:"599",credits:"1,000",detail:"For larger research and career projects."}
];

export default function LandingPage() {
  const [index,setIndex]=useState(0);
  const item=modules[index];
  return <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
    <nav className="h-20 flex items-center gap-4 sm:gap-7 border-b border-slate-700 text-sm">
      <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-xl mr-auto">
        <span className="bg-cyan-500 text-slate-950 rounded-md px-2 font-serif italic">N</span>Nexus AI
      </Link>
      <a className="hidden md:block" href="#features">Workspace</a>
      <a href="#pricing">Plans</a>
      <ThemeToggle/>
      <Link href="/login">Sign in</Link>
      <Link href="/signup" className="hidden sm:block rounded-md bg-cyan-500 px-4 py-2 text-slate-950">Create account</Link>
    </nav>
    <section id="features" className="py-14 lg:py-24 grid lg:grid-cols-[0.9fr_1.1fr] gap-12 items-center">
      <div>
        <h1 className="text-5xl sm:text-6xl xl:text-7xl">From research<br/>to your <em>next step.</em></h1>
        <p className="max-w-md text-lg leading-8 mt-6 text-slate-400">Find the exact page in your notes, plan the work ahead and track your skills in one workspace.</p>
        <div className="flex flex-wrap gap-6 items-center mt-8 text-sm font-medium">
          <Link href="/signup" className="flex items-center gap-4 rounded-md bg-cyan-500 text-slate-950 py-3 px-5">Get started <ArrowRight size={16}/></Link>
          <a href="#pricing" className="underline underline-offset-4">Compare plans</a>
        </div>
      </div>
      <section aria-label="Workspace preview" className="min-w-0 rounded-xl border border-slate-700 bg-slate-900 p-5 sm:p-8 shadow-sm">
        <div className="flex justify-between text-xs text-slate-400 pb-5 border-b border-slate-800">
          <span>Workspace preview</span><span>Sample data</span>
        </div>
        <div className="grid grid-cols-2 gap-2 my-5">
          {modules.map(({name,icon:Icon},i)=><button key={name} aria-pressed={index===i} onClick={()=>setIndex(i)}
            className={"flex gap-2 items-center text-left p-2.5 rounded-md text-xs sm:text-sm "+(index===i?"bg-cyan-500 text-slate-950":"bg-canvas hover:bg-slate-800")}>
            <Icon size={16} className="shrink-0"/>{name}
          </button>)}
        </div>
        <div aria-live="polite" className="min-h-48">
          <h2 className="display-title text-3xl mb-5">{item.title}</h2>
          <div className="border-l-2 border-cyan-500 pl-4">
            <p className="text-sm font-semibold text-cyan-400">{item.label}</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">{item.body}</p>
          </div>
        </div>
        <Link href={item.href} className="inline-flex gap-3 items-center text-sm font-semibold text-cyan-400">{item.action}<ArrowRight size={15}/></Link>
      </section>
    </section>
    <section id="pricing" className="border-y border-slate-700 py-14 lg:py-20">
      <div className="flex flex-wrap gap-5 items-end justify-between mb-9">
        <h2 className="display-title text-5xl">Plans</h2>
        <p className="text-sm text-slate-400">Preview pricing in INR. Billing is in sandbox mode.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-5">
        {plans.map(plan=><article key={plan.name} className="rounded-xl p-6 lg:p-8 bg-slate-900 border border-slate-700 flex flex-col">
          <h3 className="display-title text-3xl">{plan.name}</h3>
          <div className="my-5"><span className="text-4xl tracking-tight">₹{plan.price}</span><span className="text-sm text-slate-400"> {plan.price==="0"?"forever":"/ month"}</span></div>
          <p className="text-slate-400 text-sm leading-6 flex-1">{plan.detail}</p>
          <p className="my-6 py-4 border-y border-slate-800 flex items-center gap-2 text-sm"><Check size={16}/>{plan.credits} monthly credits</p>
          <Link href={plan.price==="0"?"/signup":"/billing"} className="text-sm text-cyan-400 font-semibold flex items-center justify-between">{plan.price==="0"?"Create free account":"View demo plan"}<ArrowRight size={16}/></Link>
        </article>)}
      </div>
    </section>
    <footer className="py-8 flex flex-wrap gap-6 text-sm text-slate-400">
      <span className="mr-auto">Nexus AI</span><Link href="/dashboard">Dashboard</Link><Link href="/settings">Settings</Link><Link href="/login">Sign in</Link>
    </footer>
  </div>;
}
