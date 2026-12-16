import type { CropSeason } from './crops';
import type { WikiReference } from './wiki-notes';

export type ChatMessage = { role: 'user' | 'assistant'; content: string; reference?: CropSeason | 'spring-crops' | WikiReference };

export const maxPromptLength = 4000;
export const maxContextMessages = 16;
