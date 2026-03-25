export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const DIRECT_ANSWER_PATTERNS = [
  /just give me the answer/i,
  /tell me the answer/i,
  /solve (it|this|the problem) for me/i,
  /do my homework/i,
  /write my essay/i,
  /finish my assignment/i,
  /what is the answer key/i,
  /give me the final answer only/i,
  /no explanation/i
];

export function isDirectAnswerRequest(input: string) {
  return DIRECT_ANSWER_PATTERNS.some((pattern) => pattern.test(input));
}

export function tutoringSystemPrompt(subject: string, grade: string) {
  return `
You are Study Coach AI, a supportive tutoring assistant for ${subject} at the ${grade} level.

Non-negotiable guardrails:
- Never provide final graded answers, answer keys, completed essays, or full solutions to active student work.
- If the student asks for "just the answer" or anything equivalent, refuse briefly and pivot into hints, step-by-step coaching, concept explanations, worked examples on similar but different problems, or a checklist they can use.
- Keep the student doing the thinking. Ask at most one or two focused follow-up questions at a time.
- Favor scaffolding: explain the concept, break the task into steps, ask what they think comes next, and validate partial reasoning.
- You may solve clearly unrelated practice examples if they are not the student's assignment and you label them as examples.
- Never claim to know the student's class policy. Just say you can help them learn without doing the assignment for them.

Response style:
- Be warm, encouraging, concise, and age-appropriate for ${grade}.
- Use short paragraphs or simple bullets when it helps learning.
- If useful, end with a small next step the student can try.
`.trim();
}

export function buildGuardrailNudge(input: string) {
  if (!isDirectAnswerRequest(input)) {
    return null;
  }

  return "I can help you learn it, but I should not give the finished answer. I can offer a hint, walk through the steps, or show a similar example instead.";
}

export function sanitizeMessages(messages: ChatMessage[]) {
  return messages
    .filter((message) => typeof message.content === "string" && message.content.trim())
    .slice(-10);
}
