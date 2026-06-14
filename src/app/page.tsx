'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client'; // Add this

export default function LandingPage() {
  const supabase = createClient(); // Add this

  // If the user is already logged in, redirect them straight to the app
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        window.location.href = '/dashboard';
      }
    };
    checkUser();
  }, []);

    const handleLogin = async () => {
    // Redirect to the dedicated login page
    window.location.href = '/auth';
  };
    

  // Particles logic (remains exactly the same)
  const [particles, setParticles] = useState<{id: number, left: string, duration: string, delay: string, size: string}[]>([]);
  useEffect(() => {
    const generatedParticles = Array.from({ length: 30 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      duration: `${8 + Math.random() * 12}s`,
      delay: `${Math.random() * 10}s`,
      size: `${2 + Math.random() * 3}px`,
    }));
    setParticles(generatedParticles);
  }, []);

  return (
    <div className="bg-[#09090b] text-[#fafafa] min-h-screen font-sans relative overflow-hidden">
      
      {/* Animated Background Blobs */}
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>
      <div className="blob blob-3"></div>

      {/* Floating Particles */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {particles.map((p) => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* UI Content */}
      <div className="relative z-10">
        
        {/* Navbar */}
        <nav className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/50 max-w-7xl mx-auto backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-white flex items-center justify-center text-black font-black text-xs">V</div>
            <span className="font-semibold tracking-tight text-lg">VelocityAI</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
            <a href="#features" className="hover:text-white transition-colors duration-300">Features</a>
            <a href="#testimonials" className="hover:text-white transition-colors duration-300">Developers</a>
            <a href="#pricing" className="hover:text-white transition-colors duration-300">Pricing</a>
          </div>
          <button 
            onClick={handleLogin}
            className="bg-white text-black text-sm font-medium px-4 py-1.5 rounded-md hover:bg-zinc-200 hover:scale-105 active:scale-95 transition-all duration-300 shadow-lg shadow-white/10 hover:shadow-white/20"
          >
            Start Building
          </button>
        </nav>

        {/* Hero Section */}
        <main className="max-w-7xl mx-auto px-6 pt-24 pb-32 text-center">
          <div className="inline-flex items-center gap-2 border border-zinc-800 rounded-full px-4 py-1.5 mb-8 text-xs text-zinc-400 bg-zinc-900/50 backdrop-blur-sm hover:border-indigo-500/50 transition-all duration-300 cursor-default">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            Powered by Groq LPU — Sub-second Inference
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter leading-[1.1] mb-6">
            From Vague Idea to<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Production Blueprint.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-12 leading-relaxed">
            Stop spending hours planning. VelocityAI transforms your rough software ideas into architecture plans, tech stacks, and cost estimates in seconds. Not minutes. Seconds.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={handleLogin}
              className="bg-white text-black font-semibold px-8 py-3 rounded-lg hover:bg-zinc-100 hover:scale-105 active:scale-95 transition-all duration-300 text-base w-full sm:w-auto shadow-xl shadow-white/5 hover:shadow-[0_0_40px_rgba(255,255,255,0.2)]"
            >
              Get 3 Free Credits →
            </button>
            <button className="border border-zinc-700 text-zinc-300 font-semibold px-8 py-3 rounded-lg hover:border-indigo-500 hover:text-indigo-400 hover:scale-105 active:scale-95 transition-all duration-300 text-base w-full sm:w-auto backdrop-blur-sm hover:shadow-[0_0_30px_rgba(99,102,241,0.2)]">
              View Demo
            </button>
          </div>

          {/* Code Block Preview */}
          <div className="mt-20 border border-zinc-800/50 rounded-xl bg-[#0d1117]/80 backdrop-blur-md p-6 text-left max-w-3xl mx-auto shadow-2xl shadow-black/50 hover:border-zinc-700/50 transition-all duration-500">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-zinc-700"></div>
              <div className="w-3 h-3 rounded-full bg-zinc-700"></div>
              <div className="w-3 h-3 rounded-full bg-zinc-700"></div>
              <span className="text-xs text-zinc-600 ml-2 font-mono">velocity-architect</span>
            </div>
            <pre className="text-sm font-mono leading-relaxed text-zinc-400 overflow-x-auto">
              <code>
                <span className="text-green-400">const</span> {`idea`} = <span className="text-amber-300">"Uber for dog walking"</span>;<br/>
                <br/>
                <span className="text-zinc-600">// VelocityAI Output:</span><br/>
                <span className="text-blue-400">Tech Stack:</span> Next.js, Supabase, Stripe, Tailwind<br/>
                <span className="text-blue-400">Architecture:</span> Serverless BFF, Postgres RLS, Realtime WS<br/>
                <span className="text-blue-400">MVP Cost:</span> $0/mo (Free tiers)<br/>
                <span className="text-blue-400">Risk:</span> Real-time geo-location socket costs scale fast.
              </code>
            </pre>
          </div>
        </main>

        {/* Features Grid */}
        <section id="features" className="border-t border-zinc-800/50 py-24 bg-[#0d1117]/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-center mb-16">Built for engineers, not tourists.</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-zinc-800/50 rounded-xl p-8 bg-[#09090b]/80 backdrop-blur-sm hover:-translate-y-2 hover:border-indigo-500/50 hover:shadow-[0_0_40px_rgba(99,102,241,0.1)] transition-all duration-300 cursor-default">
                <div className="text-2xl mb-4">🏗️</div>
                <h3 className="text-xl font-semibold mb-2">Blueprint Maker</h3>
                <p className="text-zinc-400 leading-relaxed">Turn a 1-sentence idea into a full PRD. Features, architecture, and a prompt you can use to start coding immediately.</p>
              </div>
              
              <div className="border border-zinc-800/50 rounded-xl p-8 bg-[#09090b]/80 backdrop-blur-sm hover:-translate-y-2 hover:border-cyan-500/50 hover:shadow-[0_0_40px_rgba(6,182,212,0.1)] transition-all duration-300 cursor-default">
                <div className="text-2xl mb-4">🧠</div>
                <h3 className="text-xl font-semibold mb-2">AI Architect & Cost Analyst</h3>
                <p className="text-zinc-400 leading-relaxed">Get the exact tech stack, database schema, and a realistic cost breakdown from MVP to Scale. We always include free alternatives.</p>
              </div>

              <div className="border border-zinc-800/50 rounded-xl p-8 bg-[#09090b]/80 backdrop-blur-sm hover:-translate-y-2 hover:border-purple-500/50 hover:shadow-[0_0_40px_rgba(139,92,246,0.1)] transition-all duration-300 cursor-default">
                <div className="text-2xl mb-4">⚡</div>
                <h3 className="text-xl font-semibold mb-2">Groq-Powered Speed</h3>
                <p className="text-zinc-400 leading-relaxed">Forget the "typing..." lag. Our LPU inference engine generates complex blueprints faster than you can read them.</p>
              </div>

              <div className="border border-zinc-800/50 rounded-xl p-8 bg-[#09090b]/80 backdrop-blur-sm hover:-translate-y-2 hover:border-green-500/50 hover:shadow-[0_0_40px_rgba(16,185,129,0.1)] transition-all duration-300 cursor-default">
                <div className="text-2xl mb-4">🔒</div>
                <h3 className="text-xl font-semibold mb-2">Zero Vendor Lock-in</h3>
                <p className="text-zinc-400 leading-relaxed">Every plan suggests open-source or free-tier tools first. Keep your costs at $0 until you're ready to scale.</p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t border-zinc-800/50 py-24">
          <div className="max-w-3xl mx-auto px-6 text-center">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-6">Stop planning.<br/>Start shipping.</h2>
            <p className="text-zinc-400 mb-10 text-lg">3 free credits. No credit card required.</p>
            <button 
              onClick={handleLogin}
              className="bg-white text-black font-semibold px-10 py-4 rounded-lg hover:bg-zinc-100 hover:scale-110 active:scale-95 transition-all duration-300 text-lg shadow-xl shadow-white/5 hover:shadow-[0_0_60px_rgba(255,255,255,0.3)]"
            >
              Get Started for Free
            </button>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-zinc-800/50 py-8 bg-[#0d1117]/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between text-xs text-zinc-600">
            <div className="flex items-center gap-2 mb-4 md:mb-0">
              <div className="w-5 h-5 rounded bg-zinc-800 flex items-center justify-center text-zinc-500 font-bold text-[8px]">V</div>
              <span>© 2026 VelocityAI</span>
            </div>
            <div className="flex gap-6">
              <a href="#" className="hover:text-zinc-400 transition-colors duration-300">Terms</a>
              <a href="#" className="hover:text-zinc-400 transition-colors duration-300">Privacy</a>
              <a href="#" className="hover:text-zinc-400 transition-colors duration-300">GitHub</a>
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}