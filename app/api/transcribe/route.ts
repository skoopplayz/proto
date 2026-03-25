import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY environment variable." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const audio = formData.get("file");

    if (!(audio instanceof File)) {
      return NextResponse.json({ error: "No audio file was uploaded." }, { status: 400 });
    }

    const upstreamForm = new FormData();
    upstreamForm.append("file", audio, audio.name || "recording.webm");
    upstreamForm.append("model", process.env.WHISPER_MODEL || "whisper-1");

    const upstream = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: upstreamForm
    });

    if (!upstream.ok) {
      const errorText = await upstream.text();
      return NextResponse.json(
        { error: `Whisper request failed: ${errorText}` },
        { status: upstream.status }
      );
    }

    const data = (await upstream.json()) as { text?: string };
    return NextResponse.json({ text: data.text || "" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
