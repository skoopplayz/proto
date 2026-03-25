"use client";

import { useEffect, useRef, useState } from "react";
import { EXAMPLE_QUESTIONS, GRADES, SUBJECTS } from "@/lib/example-prompts";

type Message = {
  role: "system" | "user" | "assistant";
  content: string;
};

const starterMessage =
  "Hi! I’m your study coach. I can explain ideas, give hints, and help you think through the work, but I won’t hand over graded answers. Pick a subject, choose a grade, and ask your first question.";

export default function HomePage() {
  const [subject, setSubject] = useState<(typeof SUBJECTS)[number]>("Math");
  const [grade, setGrade] = useState<(typeof GRADES)[number]>("Middle School");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: starterMessage }
  ]);
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioRef.current) {
        if (audioRef.current.src.startsWith("blob:")) {
          URL.revokeObjectURL(audioRef.current.src);
        }
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  async function submitQuestion(nextPrompt?: string) {
    const content = (nextPrompt ?? prompt).trim();
    if (!content) {
      setStatus("Type a question or use dictation first.");
      return;
    }

    const nextMessages = [...messages, { role: "user", content } as Message];
    setMessages(nextMessages);
    setPrompt("");
    setStatus("Thinking through a coaching response...");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          subject,
          grade,
          messages: nextMessages
        })
      });

      const data = (await response.json()) as {
        content?: string;
        error?: string;
        guardrailTriggered?: boolean;
      };

      if (!response.ok || !data.content) {
        throw new Error(data.error || "The tutor could not respond.");
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: data.guardrailTriggered
          ? `${data.content}\n\nNote: I steered this into hints and coaching because it looked like a direct-answer request.`
          : data.content
      };

      setMessages((current) => [...current, assistantMessage]);
      setStatus("Ready for your next question.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown request failure.";
      setMessages((current) => [
        ...current,
        {
          role: "system",
          content: `Sorry, something went wrong: ${message}`
        }
      ]);
      setStatus("The request failed. Check your API keys and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function startRecording() {
    try {
      setStatus("Listening...");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const formData = new FormData();
        formData.append("file", blob, "student-question.webm");

        try {
          setStatus("Transcribing your question...");
          const response = await fetch("/api/transcribe", {
            method: "POST",
            body: formData
          });

          const data = (await response.json()) as { text?: string; error?: string };
          if (!response.ok) {
            throw new Error(data.error || "Transcription failed.");
          }

          setPrompt((current) => [current, data.text?.trim()].filter(Boolean).join(" ").trim());
          setStatus("Dictation added to the question box.");
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unknown transcription error.";
          setStatus(message);
        } finally {
          streamRef.current?.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          setIsRecording(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Microphone access failed.";
      setStatus(message);
      setIsRecording(false);
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setStatus("Wrapping up your recording...");
  }

  async function speakLatestAnswer() {
    const latestAssistantMessage = [...messages]
      .reverse()
      .find((message) => message.role === "assistant");

    if (!latestAssistantMessage) {
      setStatus("There is no tutor response to read yet.");
      return;
    }

    try {
      setIsSpeaking(true);
      setStatus("Generating audio...");

      const response = await fetch("/api/speak", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ input: latestAssistantMessage.content })
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || "Text-to-speech failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (audioRef.current) {
        audioRef.current.pause();
        if (audioRef.current.src.startsWith("blob:")) {
          URL.revokeObjectURL(audioRef.current.src);
        }
      }

      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setIsSpeaking(false);
        setStatus("Playback finished.");
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        setStatus("Audio playback failed.");
        URL.revokeObjectURL(url);
      };
      await audio.play();
      setStatus("Reading the tutor response out loud.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown speech error.";
      setStatus(message);
      setIsSpeaking(false);
    }
  }

  function resetChat() {
    setMessages([{ role: "assistant", content: starterMessage }]);
    setPrompt("");
    setStatus("New study session started.");
  }

  const examples = EXAMPLE_QUESTIONS[subject];

  return (
    <main className="page-shell">
      <section className="hero">
        <div className="hero-card">
          <span className="eyebrow">Guarded tutoring for schools and homework help</span>
          <h1>Study Coach AI</h1>
          <p>
            A student-friendly chatbot that uses Llama for coaching, Whisper for dictation,
            and spoken read-aloud responses. It is designed to teach, not to hand over final
            answers.
          </p>
          <div className="hero-grid">
            <div className="stat">
              <strong>Llama</strong>
              <span>Guided tutoring responses with refusal rails for answer-only requests.</span>
            </div>
            <div className="stat">
              <strong>Whisper</strong>
              <span>Dictate a question by voice and drop the transcript into the prompt box.</span>
            </div>
            <div className="stat">
              <strong>Speech</strong>
              <span>Read the latest coaching response aloud for accessibility and focus.</span>
            </div>
          </div>
        </div>

        <aside className="hero-card control-card">
          <div>
            <h2 className="section-title">Session setup</h2>
            <p className="subtle">
              Choose the subject and grade so the tutor stays age-appropriate and adjusts the
              explanation style.
            </p>
          </div>

          <div className="control-grid">
            <div className="field">
              <label htmlFor="subject">Subject</label>
              <select
                id="subject"
                className="select"
                value={subject}
                onChange={(event) => setSubject(event.target.value as (typeof SUBJECTS)[number])}
              >
                {SUBJECTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="grade">Grade</label>
              <select
                id="grade"
                className="select"
                value={grade}
                onChange={(event) => setGrade(event.target.value as (typeof GRADES)[number])}
              >
                {GRADES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="tips">
            <div className="tip">
              <strong>Guardrail behavior</strong>
              If a student asks for the answer outright, the app refuses briefly and pivots into
              hints, breakdowns, and coaching questions.
            </div>
            <div className="tip">
              <strong>Vercel-ready shape</strong>
              Everything runs through server routes, so secrets stay on the server and the app can
              deploy cleanly with environment variables.
            </div>
          </div>
        </aside>
      </section>

      <section className="examples">
        {examples.map((example) => (
          <button
            key={example}
            className="example-card"
            onClick={() => setPrompt(example)}
            type="button"
          >
            <strong>Example prompt</strong>
            <span>{example}</span>
          </button>
        ))}
      </section>

      <section className="workspace">
        <div className="panel">
          <h2 className="section-title">Ask a question</h2>
          <p className="subtle">
            Type or dictate a prompt. The tutor will help with steps, hints, and understanding
            rather than completing the assignment.
          </p>

          <div className="field" style={{ marginTop: 18 }}>
            <label htmlFor="question">Student question</label>
            <textarea
              id="question"
              className="textarea"
              placeholder="Example: Can you help me figure out the first step for solving 2x + 7 = 19?"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
            />
          </div>

          <div className="actions" style={{ marginTop: 16 }}>
            <button
              className="btn btn-primary"
              onClick={() => void submitQuestion()}
              disabled={isSubmitting}
              type="button"
            >
              {isSubmitting ? "Thinking..." : "Ask Study Coach"}
            </button>

            {!isRecording ? (
              <button className="btn btn-secondary" onClick={() => void startRecording()} type="button">
                Start Dictation
              </button>
            ) : (
              <button className="btn btn-secondary" onClick={stopRecording} type="button">
                Stop Dictation
              </button>
            )}

            <button
              className="btn btn-ghost"
              onClick={() => void speakLatestAnswer()}
              disabled={isSpeaking}
              type="button"
            >
              {isSpeaking ? "Playing Audio..." : "Read Aloud"}
            </button>

            <button className="btn btn-ghost" onClick={resetChat} type="button">
              New Session
            </button>
          </div>

          <p className={`status ${status.toLowerCase().includes("failed") ? "warning" : ""}`}>
            {status}
          </p>
        </div>

        <div className="panel">
          <h2 className="section-title">Tutor conversation</h2>
          <p className="subtle">
            The latest message can be spoken aloud. Use the examples above for safe starter prompts.
          </p>

          <div className="chat-log" style={{ marginTop: 18 }}>
            {messages.map((message, index) => (
              <article key={`${message.role}-${index}`} className={`message ${message.role}`}>
                <div className="message-header">
                  <strong>
                    {message.role === "assistant"
                      ? "Study Coach"
                      : message.role === "user"
                        ? "Student"
                        : "System"}
                  </strong>
                  <span>{subject} • {grade}</span>
                </div>
                <p>{message.content}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
