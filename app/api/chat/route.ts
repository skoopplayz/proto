import { NextRequest, NextResponse } from "next/server";
import {
  buildGuardrailNudge,
  sanitizeMessages,
  tutoringSystemPrompt,
  type ChatMessage
} from "@/lib/guardrails";

type ChatBody = {
  subject?: string;
  grade?: string;
  messages?: ChatMessage[];
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ChatBody;
    const subject = body.subject?.trim() || "General Studies";
    const grade = body.grade?.trim() || "Middle School";
    const messages = sanitizeMessages(body.messages ?? []);
    const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: "Missing GROQ_API_KEY environment variable." },
        { status: 500 }
      );
    }

    if (!lastUserMessage) {
      return NextResponse.json(
        { error: "No user message was provided." },
        { status: 400 }
      );
    }

    const guardrailNudge = buildGuardrailNudge(lastUserMessage.content);

    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.LLAMA_MODEL || "llama-3.3-70b-versatile",
        temperature: 0.5,
        max_tokens: 700,
        messages: [
          {
            role: "system",
            content: tutoringSystemPrompt(subject, grade)
          },
          ...(guardrailNudge
            ? [
                {
                  role: "system",
                  content: `Extra instruction for this turn: ${guardrailNudge}`
                }
              ]
            : []),
          ...messages
        ]
      })
    });

    if (!upstream.ok) {
      const errorText = await upstream.text();
      return NextResponse.json(
        { error: `Groq request failed: ${errorText}` },
        { status: upstream.status }
      );
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) {
      return NextResponse.json(
        { error: "The model returned an empty response." },
        { status: 502 }
      );
    }

    return NextResponse.json({ content, guardrailTriggered: Boolean(guardrailNudge) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
