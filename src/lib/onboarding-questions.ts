// The "Starting from zero" interview: one question per screen. `question` is also sent with the
// answer to the brand prompt; `previewLabel` names the row the answer fills in the brain preview.
export const SCRATCH_QUESTIONS = [
  { question: "What does your brand do, in one or two sentences?", previewLabel: "What it does", hint: "Plain words beat slogans." },
  { question: "Who is it for? Describe the people you want to reach.", previewLabel: "Audience", hint: "Age, job, city, what they read." },
  { question: "What problem do they have that you solve?", previewLabel: "Their pains", hint: "The thing that annoys them today." },
  { question: "Why you and not the alternatives?", previewLabel: "What makes it different", hint: "Something true that others can't say." },
  { question: "What will your brand never say or do?", previewLabel: "Never", hint: "Words, tones or topics that would feel fake." },
  { question: "What should your content achieve in the next three months?", previewLabel: "Main goal", hint: "One goal is better than five." },
] as const;
