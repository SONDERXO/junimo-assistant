import type { CropSeason } from './crops';
import type { WikiReference } from './wiki-notes';

export type ChatReference = CropSeason | 'spring-crops' | WikiReference;
export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  reference?: ChatReference;
  references?: ChatReference[];
};

export const maxPromptLength = 4000;
export const maxContextMessages = 16;

export function isCompoundQuestion(question: string) {
  return /\?\s*\S|\b(?:also|and then)\b|\band\s+(?:what|how|where|when|why|tell me|give me)\b/i.test(question);
}
