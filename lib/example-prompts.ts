export const SUBJECTS = [
  "Math",
  "Science",
  "English",
  "History",
  "Computer Science"
] as const;

export const GRADES = [
  "3rd Grade",
  "4th Grade",
  "5th Grade",
  "Middle School",
  "High School",
  "College Intro"
] as const;

export const EXAMPLE_QUESTIONS: Record<string, string[]> = {
  Math: [
    "Can you help me set up this fraction word problem without solving it for me?",
    "What steps should I use to check whether my algebra answer makes sense?",
    "Give me a hint for finding the area of a triangle."
  ],
  Science: [
    "Can you explain photosynthesis in a way a 5th grader would understand?",
    "Ask me questions so I can figure out Newton's laws myself.",
    "Help me compare physical and chemical changes."
  ],
  English: [
    "Can you help me build a thesis statement from my notes?",
    "What should I look for when identifying the theme of a story?",
    "Quiz me on parts of speech with one question at a time."
  ],
  History: [
    "Help me understand the causes of the American Revolution without giving me my homework answer.",
    "Can you coach me through how to compare two historical sources?",
    "What questions should I ask when studying a major historical event?"
  ],
  "Computer Science": [
    "Can you explain loops with a simple example and then let me try one?",
    "Help me debug my pseudocode by asking guiding questions.",
    "Teach me the difference between a variable and a constant."
  ]
};
