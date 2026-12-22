"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { API_BASE, loginUser } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Sparkles, ArrowRight, ShieldCheck, AlertCircle, UserPlus } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [providers,setProviders] = useState<string[]>([]);
  useEffect(()=>{
    const root = API_BASE + "/oauth";
    const ticket = new URLSearchParams(location.hash.slice(1)).get("ticket");
    const status = new URLSearchParams(location.search).get("signin");
    if (status) setError(status==="existing" ? "Use your original sign-in method for this email." : "Sign-in failed. Please retry.");
    if (ticket) {
      history.replaceState(null,"","/login");
      const verifier = sessionStorage.getItem("signinVerifier");
      sessionStorage.removeItem("signinVerifier");
      setLoading(true);
      fetch(root+"/exchange", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ticket,verifier})})
        .then(async r=>{
          if(!r.ok) throw new Error();
          login(await r.json());
          router.replace("/dashboard");
        }).catch(()=>setError("Sign-in expired. Please try again.")).finally(()=>setLoading(false));
    }
    fetch(root+"/providers").then(r=>r.json()).then(list=>{
      if(Array.isArray(list)) setProviders(list.filter(p=>p==="github"||p==="google"));
    }).catch(()=>setProviders([]));
  },[]);

  async function social(provider:string) {
    const verifier=crypto.randomUUID()+crypto.randomUUID();
    sessionStorage.setItem("signinVerifier",verifier);
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
    const challenge=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
    location.assign(API_BASE+"/oauth/"+provider+"/start?challenge="+challenge);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in both email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await loginUser(email, password);
      login(data);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to log in. Please verify your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-4 sm:p-6 selection:bg-cyan-500 selection:text-slate-950">
      {/* Background glow */}


      <div className="w-full max-w-md space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-3 mb-5 text-xl font-semibold tracking-tight">
            <span className="bg-cyan-500 text-slate-950 rounded-md px-2 font-serif italic">N</span>Nexus AI
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            Welcome back
          </h1>
          <p className="text-xs text-slate-400">
            Sign in to your workspace.
          </p>
        </div>

        {/* Login Form */}
        <div className="p-6 sm:p-8 rounded-xl border border-slate-800 bg-slate-950/80 backdrop-blur-xl ">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <Input
              id="email"
              label="Email Address"
              type="email"
              placeholder="alex@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              id="password"
              label="Password"
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              loading={loading}
              className="w-full text-xs font-semibold py-2.5 mt-2"
            >
              Sign In to Workspace
            </Button>
          </form>
          {providers.map(p=><button key={p} disabled={loading} onClick={()=>social(p)}
            className="mt-3 w-full rounded-lg border border-slate-700 py-3 text-sm">
            Continue with {p==="github"?"GitHub":"Google"}
          </button>)}

          <div className="mt-6 pt-4 border-t border-slate-800/80 text-center text-xs text-slate-400">
            Don&apos;t have an account yet?{" "}
            <Link href="/signup" className="text-cyan-400 hover:text-cyan-300 font-medium">
              Create an account
            </Link>
          </div>
        </div>

        {/* Privacy Note */}
        <p className="text-center text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>Sign in to access your personal workspace.</span>
        </p>
      </div>
    </div>
  );
}

