export interface GeneratedPrompt {
  id: string;
  style: string;
  title: string;
  prompt: string;
  imageUrl: string | null;
  isGeneratingImage: boolean;
  isUpdating?: boolean;
  clickbaitVariations?: string[];
  error?: string;
}

export interface GeminiPromptResponse {
  prompts: {
    style: string;
    title: string;
    prompt: string;
  }[];
}