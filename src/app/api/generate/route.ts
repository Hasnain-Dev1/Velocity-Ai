import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPTS: Record<string, string> = {
  'blueprint-maker': 'You are an AI Product Architect. Transform the user\'s vague software idea into a complete, production-ready development plan. Include: Idea Interpretation, Feature Expansion, System Architecture, Tech Stack Recommendation, and a Final AI Prompt they can use to build it.',
  'ai-architect': 'You are a Senior System Architect and Cost Analyst. Design the backend infrastructure, system architecture, and logic for the user\'s idea. You MUST also include a detailed Cost Estimation (MVP, Growth, Scale) and provide FREE alternatives for every paid tool. Format architecture in mermaid.js syntax and costs in markdown tables.',
};

export async function POST(req: NextRequest) {
  try {
    // Await the client for Next.js 15 async cookies()
    const supabase = await createClient(); 
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { prompt, mode } = await req.json();
    if (!prompt || !mode) {
      return NextResponse.json({ error: 'Prompt and mode are required' }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('plan, credits_remaining')
      .eq('id', user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    if (profile.plan === 'free' && profile.credits_remaining <= 0) {
      return NextResponse.json(
        { error: '0 credits left. Upgrade to Pro.', code: 'INSUFFICIENT_CREDITS' }, 
        { status: 402 }
      );
    }

    if (profile.plan === 'free') {
      await supabase
        .from('profiles')
        .update({ credits_remaining: profile.credits_remaining - 1 })
        .eq('id', user.id);
    }

    const systemPrompt = SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS['blueprint-maker'];
    
    const stream = await groq.chat.completions.create({
      model: 'llama3-70b-8192',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      stream: true,
    });

    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content || '';
          if (content) {
            controller.enqueue(encoder.encode(content));
          }
        }
        controller.close();
      },
    });

    return new Response(readableStream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });

  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}