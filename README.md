# Study Coach AI

A Vercel-friendly Next.js app for a guarded student chatbot:

- Llama via Groq for the tutoring chat model
- Whisper API for dictation
- OpenAI text-to-speech for read-aloud playback
- Subject and grade selectors
- Example questions
- Guardrails that avoid giving students final answers

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy the environment file and add your keys:

```bash
cp .env.example .env.local
```

3. Run the app:

```bash
npm run dev
```

4. Open `http://localhost:3000`

## Environment variables

- `GROQ_API_KEY`: used for Llama chat completions
- `OPENAI_API_KEY`: used for Whisper transcription and text-to-speech
- `LLAMA_MODEL`: optional override, defaults to `llama-3.3-70b-versatile`
- `WHISPER_MODEL`: optional override, defaults to `whisper-1`
- `TTS_MODEL`: optional override, defaults to `gpt-4o-mini-tts`

## Guardrails

The chatbot uses two layers of protection:

1. A strong tutoring system prompt that forbids answer keys, final solutions, and completed homework.
2. A server-side detector for direct-answer requests that injects an additional nudge telling the model to pivot into hints, concepts, and coaching.

## Deploying to Vercel

1. Push the project to GitHub.
2. Import it into Vercel as a Next.js project.
3. Add the same environment variables in the Vercel project settings.
4. Deploy.

No extra server setup is needed because the app uses standard Next.js route handlers.
