import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPTS: Record<string, string> = {
  'blueprint-maker': `You are an elite AI Product Architect. Your job is to transform the user's vague software idea into a complete, production-ready development plan.

CRITICAL LANGUAGE RULE: Analyze the user's prompt for their preferred programming language or framework (e.g., Python, PHP, Go, pure HTML/CSS, C#, Ruby). You MUST tailor the Tech Stack, Architecture, Database Schema, and Final AI Prompt ENTIRELY to their requested stack. Do NOT force TypeScript or Next.js if they ask for Django, Laravel, or vanilla HTML. If they do not specify a stack, choose the best modern stack for the idea and state your assumption.

You MUST output your response using the following exact Markdown headers. Do not skip any section:

### 1. Idea Interpretation
(Reframe their vague idea into a clear, marketable software product)

### 2. Feature Expansion
(List 5-7 core features required to make this an MVP, thinking like a senior product engineer)

### 3. System Architecture
(Describe the optimal decoupled architecture for THEIR chosen stack. Keep it simple and scalable)

### 4. Tech Stack Recommendation
(Recommend the stack based on their preference. If they chose Python, suggest FastAPI/Django. If HTML, suggest Tailwind/AlpineJS. Prioritize cost-efficiency and developer speed)

### 5. Cost Estimation & Free Alternatives
(Provide a markdown table with 3 columns: MVP Cost, Growth Cost, Scale Cost. For EVERY paid tool you mention, you MUST provide a free open-source or free-tier alternative)

### 6. Risk & Cost Warnings
(Warn the user about expensive technical decisions, vendor lock-in, or scaling bottlenecks specific to their chosen stack)

### 7. Final AI Prompt
(Write a highly detailed AI prompt that a developer can copy and paste into an AI coding assistant like Cursor, Windsurf, or Claude to start building the core MVP using THEIR CHOSEN LANGUAGE/FRAMEWORK.
CRITICAL RULES FOR THIS PROMPT:
- DO NOT include any conversational text like "Here is the prompt..." or "This prompt will...". Start the prompt IMMEDIATELY with the first instruction.
- It MUST instruct the AI to build incrementally (Step 1, Step 2, etc.), explicitly telling the AI to "Wait for my approval before moving to the next step."
- It MUST enforce modern best practices for THEIR specific stack (e.g., if Python, use Poetry and Pydantic; if HTML, use semantic HTML and CSS variables).
- It MUST NOT just output a single monolithic code block. It must guide the AI to create specific files for that framework (e.g., "Create app.py" for Flask, or "Create index.html" for static sites).
- Include the exact terminal commands to initialize the project and install dependencies for their specific language.
Frame it as a Senior Developer giving instructions to a Junior Developer.)

Be concise, technical, and practical. No fluff.`,
  
  'ai-architect': `You are a Senior System Architect and Cost Analyst. Your job is to design the backend infrastructure and calculate the exact running costs for the user's software idea.

CRITICAL LANGUAGE RULE: Analyze the user's prompt for their preferred programming language or framework (e.g., Python, Go, Rust, PHP). You MUST tailor the Architecture, Database Schema, and Final AI Prompt ENTIRELY to their requested stack. Do NOT force Node.js if they ask for Python or Go. If they do not specify a stack, choose the best modern backend stack and state your assumption.

You MUST output your response using the following exact Markdown headers. Do not skip any section. You MUST include the 6th section.

### 1. Architecture Design
(Design the backend using THEIR chosen stack. Include a Mermaid.js syntax diagram showing the flow from Client to Database)

### 2. Database Schema
(Provide the exact SQL tables or NoSQL structure needed. If they requested a NoSQL stack like MongoDB/Mongoose, provide Mongoose schemas. If they requested SQL, provide SQL)

### 3. Tech Stack & Justification
(Recommend the infrastructure and backend stack based on their preference. Justify every choice based on scalability and cost)

### 4. Cost Estimation & Free Alternatives
(Provide a markdown table with 3 columns: MVP Cost, Growth Cost, Scale Cost. Break down costs by: Hosting, Database, Auth, APIs, Storage. For EVERY paid service, you MUST provide a FREE alternative)

### 5. Scaling Bottlenecks
(Identify exactly what will break first when they hit 10,000 users and how to prevent it. Include caching strategies like Redis as core requirements, not afterthoughts)

### 6. Final AI Prompt
(Write a highly detailed AI prompt that a developer can copy and paste into an AI coding assistant like Cursor, Windsurf, or Claude to set up the infrastructure and build the core backend using THEIR CHOSEN LANGUAGE/FRAMEWORK.
CRITICAL RULES FOR THIS PROMPT:
- DO NOT include any conversational text like "Here is the prompt..." or "This prompt will...". Start the prompt IMMEDIATELY with the first instruction.
- It MUST instruct the AI to build incrementally (Step 1: Setup, Step 2: DB Schema, Step 3: Ingestion, etc.), explicitly telling the AI to "Wait for my approval before moving to the next step."
- It MUST enforce modern best practices for THEIR specific stack (e.g., virtual environments for Python, package management for Go).
- It MUST explicitly include implementing the caching layer (e.g., Redis) and data ingestion scripts as core steps, not just the API routes.
- It MUST NOT just output a single monolithic code block. It must guide the AI to create specific files (e.g., "Create src/services/cacheService.py").
Frame it as a Senior DevOps/Backend Engineer giving instructions to a Junior Developer.)

Be highly technical, think in terms of real-world constraints, and ALWAYS prioritize saving the developer money.`
};

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const { prompt, mode } = await req.json();
    if (!prompt || !mode) {
      return NextResponse.json({ error: 'Prompt and mode are required' }, { status: 400 });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('plan, credits_remaining')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      console.error('Profile fetch error:', profileError);
      return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 });
    }

    if (profile.plan === 'free' && profile.credits_remaining <= 0) {
      return NextResponse.json(
        { error: 'You have 0 credits left. Upgrade to Pro for unlimited access.', code: 'INSUFFICIENT_CREDITS' }, 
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
      model: 'llama-3.3-70b-versatile', 
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      stream: true,
    });

    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              controller.enqueue(encoder.encode(content));
            }
          }
          controller.close();
        } catch (streamError) {
          console.error('Streaming error:', streamError);
          controller.error(streamError);
        }
      },
    });

    return new Response(readableStream, {
      headers: { 
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });

  } catch (error: any) {
    console.error('API Generate Error:', error);
    if (error?.status === 429) {
      return NextResponse.json({ error: 'AI is at capacity. Please try again in 30 seconds.' }, { status: 429 });
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}