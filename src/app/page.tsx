'use client';

import { useState, useRef, useEffect } from 'react';

// Define our modes cleanly outside the component
const MODES = [
  { id: 'blueprint-maker', label: 'Blueprint', icon: '🏗️', description: 'Generate structured architecture plans' },
  { id: 'ai-architect', label: 'Architect', icon: '🧠', description: 'Deep technical system analysis' }
];

export default function Home() {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState(MODES[0]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Custom Dropdown State
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle clicking outside the custom dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: input, mode: mode.id }),
      });

      if (res.status === 401) {
        setMessages((prev) => [...prev, { role: 'assistant', content: '⚠️ Please login to generate blueprints.' }]);
        setIsLoading(false);
        return;
      }

      if (res.status === 402) {
        setMessages((prev) => [...prev, { role: 'assistant', content: '🚨 0 credits left. Upgrade to Pro.' }]);
        setIsLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) return;

      setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        
        setMessages((prev) => {
          const updated = [...prev];
          const lastMessage = updated[updated.length - 1];
          updated[updated.length - 1] = {
            ...lastMessage,
            content: lastMessage.content + chunk,
          };
          return updated;
        });
      }
    } catch (error) {
      console.error(error);
      setMessages((prev) => [...prev, { role: 'assistant', content: '❌ Error generating response. Please try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex flex-col h-screen bg-[#0d1117] text-[#e6edf3] font-mono selection:bg-[#388bfd]/30">
      {/* Embedded Styles for Custom Animations */}
      <style>{`
        @keyframes slideUpFade {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes dropdownPop {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-message {
          animation: slideUpFade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-dropdown {
          animation: dropdownPop 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        
        /* Custom Scrollbar for a cleaner look */
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #30363d; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #484f58; }
      `}</style>

      {/* Header - Added glassmorphism/backdrop blur */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-6 py-3.5 border-b border-[#30363d]/80 bg-[#161b22]/80 backdrop-blur-md transition-colors duration-300">
        <div className="flex items-center gap-3 cursor-pointer group">
          <div className="w-6 h-6 rounded bg-gradient-to-br from-[#e6edf3] to-[#8b949e] flex items-center justify-center text-[#0d1117] font-bold text-xs transition-transform duration-300 group-hover:scale-110 shadow-sm">
            V
          </div>
          <h1 className="text-sm font-semibold tracking-tight text-[#e6edf3] group-hover:text-white transition-colors duration-200">
            VelocityAI
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs font-medium px-3 py-1.5 rounded-full bg-[#161b22] border border-[#30363d] text-[#8b949e] hover:border-[#484f58] hover:text-[#c9d1d9] transition-all duration-300 cursor-default shadow-inner">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#3fb950] mr-2"></span>
            3 Credits
          </span>
          <button className="text-xs font-medium text-[#e6edf3] bg-[#21262d] border border-[#30363d] px-4 py-1.5 rounded-md hover:bg-[#30363d] hover:border-[#8b949e] active:scale-95 transition-all duration-200 shadow-sm">
            Sign in
          </button>
        </div>
      </header>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto scroll-smooth">
        <div className="max-w-3xl mx-auto py-10 space-y-8 px-4 pb-32">
          
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center animate-message mt-10">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#21262d] to-[#161b22] border border-[#30363d] flex items-center justify-center mb-6 shadow-xl shadow-black/40 ring-1 ring-white/5">
                <span className="text-[#e6edf3] font-bold text-2xl">V</span>
              </div>
              <h2 className="text-2xl font-semibold text-[#e6edf3] mb-3 tracking-tight">Welcome to VelocityAI</h2>
              <p className="text-sm text-[#8b949e] max-w-md leading-relaxed">
                Transform vague ideas into production-ready blueprints and architecture plans. Select your tool below and start typing.
              </p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-4 animate-message ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#e6edf3] to-[#8b949e] flex items-center justify-center text-[#0d1117] font-bold text-[11px] flex-shrink-0 shadow-sm mt-0.5">
                  V
                </div>
              )}
              <div className={`max-w-[85%] p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm transition-all duration-300 ${
                msg.role === 'user' 
                  ? 'bg-[#1f242c] border border-[#30363d] text-[#e6edf3] rounded-tr-sm' 
                  : 'bg-transparent text-[#c9d1d9]'
              }`}>
                {msg.content || (
                  <div className="flex items-center gap-1.5 h-5 px-1">
                    <span className="w-1.5 h-1.5 bg-[#8b949e] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-[#8b949e] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-[#8b949e] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Unified Input Command Bar - Fixed to bottom with gradient fade */}
      <div className="fixed bottom-0 left-0 right-0 p-4 pt-12 bg-gradient-to-t from-[#0d1117] via-[#0d1117] to-transparent">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto relative group">
          
          <div className={`relative flex items-center bg-[#161b22] border rounded-xl shadow-lg transition-all duration-300 ${
            isLoading ? 'border-[#30363d] opacity-70' : 'border-[#30363d] hover:border-[#484f58] focus-within:border-[#388bfd] focus-within:shadow-[0_0_0_3px_rgba(56,139,253,0.15)] focus-within:-translate-y-0.5'
          }`}>
            
            {/* Custom Professional Dropdown */}
            <div className="relative h-full flex items-center" ref={dropdownRef}>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={`flex items-center gap-2 px-4 py-4 text-xs font-medium border-r border-[#30363d] rounded-l-xl transition-colors outline-none
                  ${isLoading ? 'cursor-not-allowed text-[#484f58]' : 'text-[#c9d1d9] hover:bg-[#21262d] hover:text-[#e6edf3]'}
                `}
              >
                <span>{mode.icon}</span>
                <span className="hidden sm:inline-block">{mode.label}</span>
                <svg 
                  className={`w-3 h-3 text-[#8b949e] transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} 
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {isDropdownOpen && !isLoading && (
                <div className="absolute bottom-[calc(100%+8px)] left-0 w-64 p-1 bg-[#161b22] border border-[#30363d] rounded-xl shadow-2xl animate-dropdown z-50">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMode(m);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full flex items-start gap-3 p-3 rounded-lg text-left transition-colors
                        ${mode.id === m.id ? 'bg-[#21262d]' : 'hover:bg-[#21262d]/50'}
                      `}
                    >
                      <span className="text-base mt-0.5">{m.icon}</span>
                      <div className="flex flex-col">
                        <span className={`text-xs font-semibold ${mode.id === m.id ? 'text-[#e6edf3]' : 'text-[#c9d1d9]'}`}>
                          {m.label}
                        </span>
                        <span className="text-[10px] text-[#8b949e] mt-0.5 line-clamp-1">
                          {m.description}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Text Input */}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder={isLoading ? "Working on it..." : "Describe your software idea..."}
              className="flex-1 bg-transparent text-[#e6edf3] placeholder:text-[#8b949e] outline-none px-4 py-4 text-sm disabled:cursor-not-allowed"
            />

            {/* Submit Button */}
            <button 
              type="submit" 
              disabled={isLoading || !input.trim()}
              className="bg-[#238636] hover:bg-[#2ea043] disabled:bg-[#21262d] disabled:text-[#484f58] text-white p-2.5 m-2 rounded-lg transition-all duration-200 flex items-center justify-center group/btn active:scale-90"
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                className={`h-4 w-4 transition-transform duration-300 ${input.trim() && !isLoading ? 'group-hover/btn:-translate-y-0.5' : ''}`} 
                viewBox="0 0 20 20" 
                fill="currentColor"
              >
                <path fillRule="evenodd" d="M10 17a.75.75 0 01-.75-.75V5.612L5.29 9.77a.75.75 0 01-1.08-1.04l5.25-5.5a.75.75 0 011.08 0l5.25 5.5a.75.75 0 11-1.08 1.04l-3.96-4.158V16.25A.75.75 0 0110 17z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
          
          <p className="text-[11px] text-[#8b949e] text-center mt-3 mb-1">
            VelocityAI can make mistakes. Verify critical architecture decisions.
          </p>
        </form>
      </div>
    </main>
  );
}