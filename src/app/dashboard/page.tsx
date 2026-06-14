'use client';

import { useEffect, useRef, useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import { createClient } from '@/lib/supabase/client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    SendIcon,
    LoaderIcon,
    Command,
    LayoutTemplate,
    Brain,
    ChevronDown,
    LogOut,
    PlusIcon,
    Copy,
    Check,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import React from "react";

// --- CONSTANTS (Moved outside component to fix React Hook dependency warnings) ---
const COMMAND_SUGGESTIONS = [
    { icon: <LayoutTemplate className="w-4 h-4" />, label: "Blueprint", description: "Full dev plan & features", prefix: "/blueprint", mode: "blueprint-maker" as const },
    { icon: <Brain className="w-4 h-4" />, label: "Architect", description: "System design & costs", prefix: "/architect", mode: "ai-architect" as const },
];

// --- AUTO-RESIZE HOOK ---
interface UseAutoResizeTextareaProps { minHeight: number; maxHeight?: number; }
function useAutoResizeTextarea({ minHeight, maxHeight }: UseAutoResizeTextareaProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const adjustHeight = useCallback((reset?: boolean) => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        if (reset) { textarea.style.height = `${minHeight}px`; return; }
        textarea.style.height = `${minHeight}px`;
        const newHeight = Math.max(minHeight, Math.min(textarea.scrollHeight, maxHeight ?? Number.POSITIVE_INFINITY));
        textarea.style.height = `${newHeight}px`;
    }, [minHeight, maxHeight]);
    useEffect(() => { const textarea = textareaRef.current; if (textarea) textarea.style.height = `${minHeight}px`; }, [minHeight]);
    return { textareaRef, adjustHeight };
}

// --- TEXTAREA COMPONENT ---
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> { containerClassName?: string; showRing?: boolean; }
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, containerClassName, showRing = true, ...props }, ref) => {
        const [isFocused, setIsFocused] = React.useState(false);
        return (
            <div className={cn("relative", containerClassName)}>
                <textarea className={cn("flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm", "transition-all duration-200 ease-in-out placeholder:text-muted-foreground", "disabled:cursor-not-allowed disabled:opacity-50", showRing ? "focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0" : "", className)} ref={ref} onFocus={() => setIsFocused(true)} onBlur={() => setIsFocused(false)} {...props} />
                {showRing && isFocused && ( <motion.span className="absolute inset-0 rounded-md pointer-events-none ring-2 ring-offset-0 ring-violet-500/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} /> )}
            </div>
        )
    }
)
Textarea.displayName = "Textarea"

// --- TYPES ---
interface Blueprint { id: string; idea: string; mode: string; result: string; }
interface Message { role: string; content: string; }

// --- MAIN DASHBOARD LAYOUT ---
export default function Dashboard() {
    const supabase = createClient();
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [credits, setCredits] = useState<number | null>(null);
    const [blueprints, setBlueprints] = useState<Blueprint[]>([]);
    const [currentBlueprintId, setCurrentBlueprintId] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUserEmail(user.email ?? null);
                const { data: profile } = await supabase.from('profiles').select('credits_remaining').eq('id', user.id).single();
                if (profile) setCredits(profile.credits_remaining);
                const { data: userBlueprints } = await supabase.from('blueprints').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
                if (userBlueprints) setBlueprints(userBlueprints);
            }
        };
        fetchData();
    }, []);

    const handleLogout = async () => { await supabase.auth.signOut(); window.location.href = '/'; };
    const handleNewBlueprint = () => { setCurrentBlueprintId(null); setMessages([]); };
    const handleSelectBlueprint = (blueprint: Blueprint) => { setCurrentBlueprintId(blueprint.id); setMessages([{ role: 'user', content: blueprint.idea }, { role: 'assistant', content: blueprint.result }]); };

    const handleGenerateAndSave = async (prompt: string, mode: string, streamResult: string) => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            setCredits(prev => prev !== null ? prev - 1 : null); // Instant UI update
            const { data: newBlueprint, error } = await supabase.from('blueprints').insert({
                user_id: user.id, idea: prompt, mode: mode, result: streamResult
            }).select().single();
            if (error) { console.error("Save error:", error); }
            else if (newBlueprint) {
                setCurrentBlueprintId(newBlueprint.id);
                setBlueprints(prev => [newBlueprint, ...prev]);
            }
        } catch (err) { console.error(err); }
    };

    return (
        <div className="flex h-screen bg-[#050505] text-zinc-300 font-sans antialiased">
            <Sidebar blueprints={blueprints} currentBlueprintId={currentBlueprintId} onSelectBlueprint={handleSelectBlueprint} onNewBlueprint={handleNewBlueprint} userEmail={userEmail} credits={credits} onLogout={handleLogout} />
            <ChatArea messages={messages} setMessages={setMessages} isLoading={isLoading} setIsLoading={setIsLoading} onGenerateAndSave={handleGenerateAndSave} />
        </div>
    );
}

// --- PROFESSIONAL SIDEBAR ---
function Sidebar({ blueprints, currentBlueprintId, onSelectBlueprint, onNewBlueprint, userEmail, credits, onLogout }: { blueprints: Blueprint[], currentBlueprintId: string | null, onSelectBlueprint: (b: Blueprint) => void, onNewBlueprint: () => void, userEmail: string | null, credits: number | null, onLogout: () => void }) {
    const [isHistoryOpen, setIsHistoryOpen] = useState(true);
    const avatarLetter = userEmail ? userEmail[0].toUpperCase() : '?';

    return (
        <div className="w-64 h-screen bg-[#050505] border-r border-white/5 flex flex-col">
            <div className="p-4 border-b border-white/5">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="w-5 h-5 bg-white rounded-sm flex items-center justify-center text-black font-bold text-[10px]">V</div>
                        <span className="font-medium text-zinc-200 text-sm tracking-tight">VelocityAI</span>
                    </div>
                </div>
                <button onClick={onNewBlueprint} className="w-full flex items-center justify-center gap-2 text-xs font-medium text-zinc-400 bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:text-zinc-200 py-2 rounded-md transition-colors active:scale-[0.98]">
                    <PlusIcon className="w-3 h-3" /> New Blueprint
                </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
                <button onClick={() => setIsHistoryOpen(!isHistoryOpen)} className="w-full flex items-center justify-between px-3 pt-3 pb-2 group cursor-pointer">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600 group-hover:text-zinc-400 transition-colors">Recent</span>
                    <motion.div animate={{ rotate: isHistoryOpen ? 0 : -90 }} transition={{ duration: 0.2 }}><ChevronDown className="w-3 h-3 text-zinc-600 group-hover:text-zinc-400 transition-colors" /></motion.div>
                </button>
                <AnimatePresence initial={false}>
                    {isHistoryOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: "easeInOut" }} className="overflow-hidden space-y-0.5">
                            {blueprints.length === 0 && <p className="px-3 py-4 text-xs text-zinc-700 text-center">No blueprints yet.</p>}
                            {blueprints.map((item) => (
                                <button key={item.id} onClick={() => onSelectBlueprint(item)} className={cn("w-full text-left px-3 py-2 rounded-md transition-colors group flex items-center gap-2", currentBlueprintId === item.id ? "bg-white/[0.06] text-zinc-200" : "hover:bg-white/[0.03] text-zinc-500")}>
                                    <span className="text-[10px] text-zinc-600 group-hover:text-zinc-400 transition-colors">{item.mode === 'blueprint-maker' ? '◯' : '◇'}</span>
                                    <span className="text-sm truncate group-hover:text-zinc-300 transition-colors">{item.idea}</span>
                                </button>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            <div className="p-3 border-t border-white/5">
                <div className="flex items-center gap-3 p-2 rounded-md hover:bg-white/[0.03] transition-colors">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center text-white font-medium text-xs flex-shrink-0">{avatarLetter}</div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-zinc-300 truncate">{userEmail || 'Loading...'}</p>
                        <p className="text-[10px] text-zinc-600">{credits !== null ? `${credits} Credits · Free` : 'Loading...'}</p>
                    </div>
                    <button onClick={onLogout} className="text-zinc-600 hover:text-zinc-300 transition-colors p-1 rounded-md hover:bg-white/5"><LogOut className="w-4 h-4" /></button>
                </div>
            </div>
        </div>
    );
}

// --- CODE BLOCK COMPONENT (Distinct Container) ---
function CodeBlock({ children, className }: { children: React.ReactNode; className?: string }) {
    const [copied, setCopied] = useState(false);
    const codeText = String(children).replace(/\n$/, '');

    const handleCopy = () => {
        navigator.clipboard.writeText(codeText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="my-6 rounded-xl border border-white/10 bg-[#0d1117] overflow-hidden shadow-lg">
            <div className="flex items-center justify-between bg-white/5 px-4 py-2.5 border-b border-white/10">
                <span className="text-xs text-zinc-500 font-mono">Code</span>
                <button onClick={handleCopy} className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-white transition-colors">
                    {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'Copied!' : 'Copy Code'}
                </button>
            </div>
            <div className="p-4 overflow-x-auto text-sm font-mono leading-relaxed text-zinc-300">
                <code className={className}>{children}</code>
            </div>
        </div>
    );
}

// --- AI MESSAGE RENDERER (With MD Preview & Segregated Containers) ---
const AIMessage = React.memo(({ content, isLoading }: { content: string; isLoading: boolean }) => {
    const [copiedAll, setCopiedAll] = useState(false);

    const handleCopyAll = () => {
        navigator.clipboard.writeText(content);
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2000);
    };

    return (
        <div className="relative group bg-black/20 border border-white/5 rounded-lg backdrop-blur-sm overflow-hidden">
            {content.length > 0 && (
                <div className="sticky top-0 z-10 flex justify-end p-2 bg-black/40 backdrop-blur-md border-b border-white/5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={handleCopyAll} className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded-md transition-colors">
                        {copiedAll ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                        {copiedAll ? 'Copied Raw!' : 'Copy Raw MD'}
                    </button>
                </div>
            )}

            <div className="p-6 md:p-8 max-w-none text-zinc-300">
                {isLoading && content === '' ? <TypingDots /> : (
                    <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                            pre: ({ children }) => <>{children}</>,
                            code: ({ className, children }) => {
                                const isBlock = className?.includes('language-');
                                if (isBlock) return <CodeBlock className={className}>{children}</CodeBlock>;
                                return <code className="bg-white/10 px-1.5 py-0.5 rounded text-violet-300 text-xs">{children}</code>;
                            },
                            table: ({ children }) => (
                                <div className="my-6 rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden shadow-lg">
                                    <div className="overflow-x-auto"><table className="min-w-full text-left border-collapse">{children}</table></div>
                                </div>
                            ),
                            thead: ({ children }) => <thead className="bg-white/5 border-b border-white/10">{children}</thead>,
                            th: ({ children }) => <th className="px-4 py-3 text-xs font-semibold text-white">{children}</th>,
                            td: ({ children }) => <td className="px-4 py-3 text-sm border-b border-white/5">{children}</td>,
                            h3: ({ children }) => <h3 className="text-xl font-semibold text-white mt-8 mb-4 pb-3 border-b border-white/10">{children}</h3>,
                            p: ({ children }) => <p className="mb-5 leading-relaxed text-sm">{children}</p>,
                            ul: ({ children }) => <ul className="my-4 space-y-2">{children}</ul>,
                            ol: ({ children }) => <ol className="my-4 space-y-2 list-decimal list-inside">{children}</ol>,
                            li: ({ children }) => <li className="text-sm flex items-start gap-2"><span className="text-violet-400 mt-1">•</span><span>{children}</span></li>,
                            strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                            a: ({ children, href }) => <a href={href} className="text-cyan-400 hover:underline" target="_blank">{children}</a>,
                        }}
                    >
                        {content}
                    </ReactMarkdown>
                )}
            </div>
        </div>
    );
});

// --- ANIMATED CHAT AREA ---
const ChatArea = React.memo(({ messages, setMessages, isLoading, setIsLoading, onGenerateAndSave }: { messages: Message[], setMessages: React.Dispatch<React.SetStateAction<Message[]>>, isLoading: boolean, setIsLoading: React.Dispatch<React.SetStateAction<boolean>>, onGenerateAndSave: (p: string, m: string, r: string) => Promise<void> }) => {
    const [value, setValue] = useState("");
    const [mode, setMode] = useState<'blueprint-maker' | 'ai-architect'>('blueprint-maker');
    const [activeSuggestion, setActiveSuggestion] = useState<number>(-1);
    const [showCommandPalette, setShowCommandPalette] = useState(false);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const [inputFocused, setInputFocused] = useState(false);
    
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({ minHeight: 60, maxHeight: 200 });
    const commandPaletteRef = useRef<HTMLDivElement>(null);
    
    // Throttle Stream Buffer
    const streamBufferRef = useRef("");
    const lastUpdateTimeRef = useRef(Date.now());
    const UPDATE_INTERVAL = 250; 

    useEffect(() => {
        if (value.startsWith('/') && !value.includes(' ')) {
            setShowCommandPalette(true);
            setActiveSuggestion(COMMAND_SUGGESTIONS.findIndex((cmd) => cmd.prefix.startsWith(value)));
        } else { setShowCommandPalette(false); }
    }, [value]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => setMousePosition({ x: e.clientX, y: e.clientY });
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const commandButton = document.querySelector('[data-command-button]');
            if (commandPaletteRef.current && !commandPaletteRef.current.contains(target) && !commandButton?.contains(target)) setShowCommandPalette(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (showCommandPalette) {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActiveSuggestion(prev => prev < COMMAND_SUGGESTIONS.length - 1 ? prev + 1 : 0); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveSuggestion(prev => prev > 0 ? prev - 1 : COMMAND_SUGGESTIONS.length - 1); }
            else if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); if (activeSuggestion >= 0) selectCommandSuggestion(activeSuggestion); }
            else if (e.key === 'Escape') { e.preventDefault(); setShowCommandPalette(false); }
        } else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (value.trim()) handleSendMessage(); }
    };

    const selectCommandSuggestion = (index: number) => {
        setMode(COMMAND_SUGGESTIONS[index].mode);
        setValue(""); 
        setShowCommandPalette(false);
        textareaRef.current?.focus();
    };

    const handleSendMessage = async () => {
        if (!value.trim() || isLoading) return;
        const userMessage = { role: 'user', content: value };
        setMessages((prev) => [...prev, userMessage]);
        const promptValue = value;
        setValue("");
        adjustHeight(true);
        setIsLoading(true);
        streamBufferRef.current = "";

        try {
            const res = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: promptValue, mode }),
            });

            if (res.status === 401 || res.status === 402) {
                const data = await res.json();
                setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${data.error}` }]);
                setIsLoading(false);
                return;
            }

            const reader = res.body?.getReader();
            const decoder = new TextDecoder();
            if (!reader) return;

            setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

            while (true) {
                // FIX: Renamed 'value' to 'streamValue' to prevent shadowing the React state 'value'
                const { done, value: streamValue } = await reader.read();
                if (done) break;
                
                const chunk = decoder.decode(streamValue);
                streamBufferRef.current += chunk; 
                
                const now = Date.now();
                if (now - lastUpdateTimeRef.current > UPDATE_INTERVAL) {
                    setMessages((prev) => {
                        const updated = [...prev];
                        updated[updated.length - 1] = { ...updated[updated.length - 1], content: streamBufferRef.current };
                        return updated;
                    });
                    lastUpdateTimeRef.current = now;
                }
            }
            
            setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...updated[updated.length - 1], content: streamBufferRef.current };
                return updated;
            });

            await onGenerateAndSave(promptValue, mode, streamBufferRef.current);

        } catch (error) {
            setMessages((prev) => [...prev, { role: 'assistant', content: 'Error generating response.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex-1 flex flex-col h-screen bg-[#050505] relative overflow-hidden">
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] bg-violet-600/20 rounded-full blur-[150px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-5%] w-[700px] h-[700px] bg-fuchsia-600/15 rounded-full blur-[150px] animate-pulse delay-1000" />
            </div>

            {inputFocused && ( <motion.div className="fixed w-[50rem] h-[50rem] rounded-full pointer-events-none z-0 opacity-[0.05] bg-gradient-to-r from-violet-500 via-fuchsia-500 to-indigo-500 blur-[96px]" animate={{ x: mousePosition.x - 400, y: mousePosition.y - 400 }} transition={{ type: "spring", damping: 25, stiffness: 150, mass: 0.5 }} /> )}

            {/* Top Bar with Mode Toggle */}
            <div className="h-12 border-b border-white/5 flex items-center justify-between px-6 bg-[#050505]/80 backdrop-blur-md z-10 relative">
                <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-zinc-300">{messages.length > 0 ? messages[0].content.substring(0, 30) + '...' : 'New Blueprint'}</span>
                    
                    <div className="flex items-center bg-white/[0.03] border border-white/[0.08] rounded-md p-0.5">
                        <button 
                            onClick={() => setMode('blueprint-maker')} 
                            className={cn(
                                "px-3 py-1 text-[11px] font-semibold rounded-sm transition-all duration-200",
                                mode === 'blueprint-maker' ? 'bg-violet-500/20 text-violet-300 shadow-sm' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                            )}
                        >
                            🏗️ Blueprint
                        </button>
                        <button 
                            onClick={() => setMode('ai-architect')} 
                            className={cn(
                                "px-3 py-1 text-[11px] font-semibold rounded-sm transition-all duration-200",
                                mode === 'ai-architect' ? 'bg-fuchsia-500/20 text-fuchsia-300 shadow-sm' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                            )}
                        >
                            🧠 Architect
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto z-10 relative">
                <div className="max-w-3xl mx-auto py-16 space-y-8 px-4">
                    {messages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-[50vh] text-center">
                            <h2 className="text-3xl font-medium tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white/90 to-white/40 pb-1">VelocityAI</h2>
                            <p className="text-sm text-white/30 mt-2">Type / to select a mode, or just start typing</p>
                        </div>
                    )}
                    {messages.map((msg, i: number) => (
                        <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'assistant' && <div className="w-5 h-5 bg-gradient-to-br from-violet-500 to-indigo-500 rounded-sm flex items-center justify-center text-white font-bold text-[8px] flex-shrink-0 mt-1">V</div>}
                            
                            {msg.role === 'user' ? (
                                <div className="max-w-[85%] p-4 rounded-lg text-sm leading-relaxed whitespace-pre-wrap border bg-white/[0.03] border-white/5 text-zinc-200">
                                    {msg.content}
                                </div>
                            ) : (
                                <div className="max-w-[90%] w-full">
                                    <AIMessage content={msg.content} isLoading={isLoading && msg.content === ''} />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="p-4 z-10 relative">
                <div className="max-w-3xl mx-auto">
                    <motion.div className="relative backdrop-blur-2xl bg-white/[0.02] rounded-2xl border border-white/[0.05] shadow-2xl" initial={{ scale: 0.98 }} animate={{ scale: 1 }}>
                        <AnimatePresence>
                            {showCommandPalette && (
                                <motion.div ref={commandPaletteRef} className="absolute left-4 right-4 bottom-full mb-2 backdrop-blur-xl bg-black/90 rounded-lg z-50 shadow-lg border border-white/10 overflow-hidden" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }}>
                                    <div className="py-1 bg-black/95">
                                        {COMMAND_SUGGESTIONS.map((suggestion, index) => (
                                            <motion.div key={suggestion.prefix} className={cn("flex items-center gap-3 px-3 py-2 text-xs transition-colors cursor-pointer", activeSuggestion === index ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5")} onClick={() => selectCommandSuggestion(index)}>
                                                <div className="w-5 h-5 flex items-center justify-center text-white/60">{suggestion.icon}</div>
                                                <div><span className="font-medium">{suggestion.label}</span><span className="text-white/40 ml-2">{suggestion.prefix}</span></div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="p-4">
                            <Textarea ref={textareaRef} value={value} onChange={(e) => { setValue(e.target.value); adjustHeight(); }} onKeyDown={handleKeyDown} onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)} placeholder="Describe your software idea... (type / for modes)" containerClassName="w-full" className={cn("w-full px-2 py-1 resize-none bg-transparent border-none text-white/90 text-sm overflow-y-auto", "focus:outline-none placeholder:text-white/20 min-h-[40px]")} showRing={false} />
                        </div>

                        <div className="p-4 border-t border-white/[0.05] flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <motion.button type="button" data-command-button onClick={() => setShowCommandPalette(prev => !prev)} whileTap={{ scale: 0.94 }} className={cn("p-2 text-white/40 hover:text-white/90 rounded-lg transition-colors relative group", showCommandPalette && "bg-white/10 text-white/90")}>
                                    <Command className="w-4 h-4" />
                                </motion.button>
                            </div>
                            
                            <motion.button type="button" onClick={handleSendMessage} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} disabled={isLoading || !value.trim()} className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2", value.trim() ? "bg-white text-[#0A0A0B] shadow-lg shadow-white/10" : "bg-white/[0.05] text-white/40")}>
                                {isLoading ? <LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" /> : <SendIcon className="w-4 h-4" />}
                                <span>Generate</span>
                            </motion.button>
                        </div>
                    </motion.div>
                    <p className="text-[10px] text-zinc-700 text-center mt-2">VelocityAI can make mistakes. Verify critical information.</p>
                </div>
            </div>
        </div>
    );
});

// --- TYPING DOTS ---
function TypingDots() {
    return (
        <div className="flex items-center gap-1.5 h-5">
            {[1, 2, 3].map((dot) => (
                <motion.div key={dot} className="w-1.5 h-1.5 bg-violet-500 rounded-full" initial={{ opacity: 0.3 }} animate={{ opacity: [0.3, 0.9, 0.3], scale: [0.85, 1.1, 0.85] }} transition={{ duration: 1.2, repeat: Infinity, delay: dot * 0.15, ease: "easeInOut" }} style={{ boxShadow: "0 0 6px rgba(139, 92, 246, 0.5)" }} />
            ))}
        </div>
    );
}