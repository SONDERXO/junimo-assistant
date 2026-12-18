export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export const maxPromptLength = 4000;
export const maxContextMessages = 16;

export function isCompoundQuestion(question: string) {
  const text = question.replace(/\?\s*\\+\s*$/, '?');
  return /\?\s*\S|\b(?:also|and then)\b|\band\s+(?:what|how|where|when|why|tell me|give me)\b/i.test(text);
}
