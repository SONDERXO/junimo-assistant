export type ChatMessage = { role: 'user' | 'assistant'; content: string; reference?: 'spring-crops' };

export const maxPromptLength = 4000;
export const maxContextMessages = 16;
