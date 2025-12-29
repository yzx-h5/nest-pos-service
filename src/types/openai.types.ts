export interface OpenAICompletionsResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

