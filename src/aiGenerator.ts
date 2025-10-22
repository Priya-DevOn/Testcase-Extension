/**
 * AI Generator
 * Handles AI model integration for test generation
 */

import axios from 'axios';
import { ConfigurationManager } from './configurationManager';
import { SupportedLanguage } from './types';

export class AIGenerator {
  private configManager: ConfigurationManager;

  constructor(configManager: ConfigurationManager) {
    this.configManager = configManager;
  }

  /**
   * Generate test code using AI
   */
  async generateTest(prompt: string, language: SupportedLanguage, framework: string): Promise<string | null> {
    const config = this.configManager.getConfig();

    if (config.aiProvider === 'openai') {
      return this.generateWithOpenAI(prompt);
    } else if (config.aiProvider === 'gemini') {
      return this.generateWithGemini(prompt);
    } else {
      return this.generateWithLocalModel(prompt);
    }
  }

  /**
   * Generate test using OpenAI API
   */
  private async generateWithOpenAI(prompt: string): Promise<string | null> {
    const config = this.configManager.getConfig();

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: config.openaiModel,
          messages: [
            {
              role: 'system',
              content: 'You are an expert software test engineer who writes comprehensive, well-structured test cases.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.3,
          max_tokens: 2000,
        },
        {
          headers: {
            'Authorization': `Bearer ${config.openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      const generatedText = response.data.choices[0]?.message?.content;
      
      if (!generatedText) {
        return null;
      }

      // Extract code from markdown if wrapped
      return this.extractCode(generatedText);
    } catch (error) {
      console.error('OpenAI API error:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error('Invalid OpenAI API key. Please check your API key in settings.');
        } else if (error.response?.status === 404) {
          throw new Error(`Model not found: "${config.openaiModel}". Please check the model name in settings. Valid models: gpt-4, gpt-4-turbo, gpt-3.5-turbo`);
        } else if (error.response?.status === 429) {
          throw new Error('OpenAI API rate limit exceeded. Please try again later.');
        } else if (error.response) {
          throw new Error(`OpenAI API error (${error.response.status}): ${error.response.data?.error?.message || error.message}`);
        } else {
          throw new Error(`OpenAI API error: ${error.message}`);
        }
      }
      
      throw error;
    }
  }

  /**
   * Generate test using Google Gemini
   */
  private async generateWithGemini(prompt: string): Promise<string | null> {
    const config = this.configManager.getConfig();
    const model = config.geminiModel || 'gemini-2.0-flash-exp';

    try {
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.geminiApiKey}`,
        {
          contents: [{
            parts: [{
              text: `You are an expert software test engineer who writes comprehensive, well-structured test cases.\n\n${prompt}`
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 8192,
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!generatedText) {
        return null;
      }

      // Extract code from markdown if wrapped
      return this.extractCode(generatedText);
    } catch (error) {
      console.error('Gemini API error:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401 || error.response?.status === 403) {
          throw new Error('Invalid Gemini API key. Please check your API key in settings.');
        } else if (error.response?.status === 429) {
          throw new Error('Gemini API rate limit exceeded. Please try again later.');
        } else if (error.response) {
          throw new Error(`Gemini API error (${error.response.status}): ${error.response.data?.error?.message || error.message}`);
        } else {
          throw new Error(`Gemini API error: ${error.message}`);
        }
      }
      
      throw error;
    }
  }

  /**
   * Generate test using local model (e.g., Ollama)
   * Supports: deepseek-coder, qwen2.5-coder, codellama, and others
   */
  private async generateWithLocalModel(prompt: string): Promise<string | null> {
    const config = this.configManager.getConfig();
    const modelName = config.localModelName || 'deepseek-coder:6.7b';

    try {
      // First, check if Ollama is running
      await axios.get(`${config.localModelEndpoint}/api/tags`, { timeout: 5000 });

      const response = await axios.post(
        `${config.localModelEndpoint}/api/generate`,
        {
          model: modelName,
          prompt: prompt,
          stream: false,
          options: {
            temperature: 0.3,
            top_p: 0.9,
            top_k: 40,
            num_predict: 3000,
          },
        },
        {
          timeout: 120000, // 2 minutes for local models
        }
      );

      const generatedText = response.data.response;
      
      if (!generatedText) {
        return null;
      }

      return this.extractCode(generatedText);
    } catch (error) {
      console.error('Local model error:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNREFUSED') {
          throw new Error(
            `Cannot connect to Ollama at ${config.localModelEndpoint}.\n\n` +
            `Please install and start Ollama:\n` +
            `1. Download from https://ollama.ai\n` +
            `2. Install Ollama\n` +
            `3. Open terminal and run: ollama pull ${modelName}\n` +
            `4. Ollama will start automatically\n\n` +
            `Recommended models:\n` +
            `- deepseek-coder:6.7b (Best for code, 4GB RAM)\n` +
            `- qwen2.5-coder:7b (Excellent, 4.5GB RAM)\n` +
            `- codellama:7b (Good, 3.8GB RAM)`
          );
        } else if (error.response?.status === 404) {
          throw new Error(
            `Model "${modelName}" not found.\n\n` +
            `To install this model, run in terminal:\n` +
            `ollama pull ${modelName}\n\n` +
            `Or change to an installed model in settings.`
          );
        } else {
          throw new Error(`Local model error: ${error.message}`);
        }
      }
      
      throw error;
    }
  }

  /**
   * Extract code from markdown code blocks
   */
  private extractCode(text: string): string {
    // Check if wrapped in markdown code blocks
    const codeBlockRegex = /```(?:\w+)?\n([\s\S]*?)```/;
    const match = text.match(codeBlockRegex);
    
    if (match) {
      return match[1].trim();
    }

    // Return as-is if no code blocks found
    return text.trim();
  }

  /**
   * Generate suggestions using AI
   */
  async generateSuggestion(context: string): Promise<string> {
    const prompt = `Based on the following coverage analysis, suggest specific test cases that should be added:\n\n${context}\n\nProvide 3-5 concrete test case suggestions with brief descriptions.`;
    
    const result = await this.generateWithOpenAI(prompt);
    return result || 'No suggestions available';
  }
}
