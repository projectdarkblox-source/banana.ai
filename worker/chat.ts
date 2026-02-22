import OpenAI from 'openai';
import type { Message, ToolCall } from './types';
import { getToolDefinitions, executeTool } from './tools';
import { ChatCompletionMessageFunctionToolCall } from 'openai/resources/index.mjs';
import { API_RESPONSES } from './config';
/**
 * ChatHandler - Handles all chat-related operations
 *
 * This class encapsulates the OpenAI integration and tool execution logic.
 * It specifically handles the URL construction for Cloudflare AI Gateway and implements a fallback strategy.
 */
export class ChatHandler {
  private client: OpenAI;
  private model: string;
  private apiKey: string;
  private originalBaseUrl: string;
  constructor(aiGatewayUrl: string, apiKey: string, model: string) {
    this.apiKey = apiKey;
    this.model = model;
    // Sanitize the AI Gateway URL
    let baseURL = aiGatewayUrl.trim();
    // 1. Remove trailing slashes
    while (baseURL.endsWith('/')) {
      baseURL = baseURL.slice(0, -1);
    }
    // 2. Remove '/chat/completions' if the user accidentally pasted the full endpoint
    if (baseURL.endsWith('/chat/completions')) {
      baseURL = baseURL.replace('/chat/completions', '');
    }
    // 3. Remove trailing slash again just in case
    while (baseURL.endsWith('/')) {
      baseURL = baseURL.slice(0, -1);
    }
    // 4. Heuristic: If it's a Cloudflare Gateway URL, ensure it ends with a provider.
    if (baseURL.includes('gateway.ai.cloudflare.com')) {
        if (!baseURL.endsWith('/openai')) {
            console.warn(`[ChatHandler] URL "${baseURL}" does not end with '/openai'. Appending it automatically.`);
            baseURL = `${baseURL}/openai`;
        }
    }
    this.originalBaseUrl = baseURL;
    console.log("[ChatHandler] Initializing OpenAI Client with Base URL:", baseURL);
    this.client = new OpenAI({
      baseURL: baseURL,
      apiKey: apiKey,
      defaultHeaders: {
        'cf-aig-metadata': JSON.stringify({ app: 'banana-ai' })
      }
    });
  }
  /**
   * Process a user message and generate AI response with optional tool usage
   */
  async processMessage(
    message: string,
    conversationHistory: Message[],
    onChunk?: (chunk: string) => void,
    systemPrompt?: string
  ): Promise<{
    content: string;
    toolCalls?: ToolCall[];
  }> {
    const messages = this.buildConversationMessages(message, conversationHistory, systemPrompt);
    const toolDefinitions = await getToolDefinitions();
    try {
      return await this.attemptRequest(messages, toolDefinitions, onChunk);
    } catch (error: any) {
      // Check for specific Cloudflare AI Gateway errors (Code 2001 = Invalid/Missing Provider)
      const errorCode = error?.error?.code || error?.code;
      const isGatewayError = error?.status === 400 && (errorCode === 2001 || JSON.stringify(error).includes('2001'));
      // If it's a gateway error and we haven't tried fallback yet
      if (isGatewayError && this.originalBaseUrl.includes('gateway.ai.cloudflare.com')) {
        console.warn('[ChatHandler] AI Gateway failed (Code 2001). Attempting fallback to direct OpenAI API.');
        // Check if key looks like an OpenAI key
        if (this.apiKey.startsWith('sk-')) {
          try {
            // Create a temporary client for fallback
            const fallbackClient = new OpenAI({
              baseURL: 'https://api.openai.com/v1',
              apiKey: this.apiKey
            });
            // Swap client temporarily for this request (or permanently if you prefer, but let's keep it scoped)
            // Actually, let's just use the fallback client for this attempt
            this.client = fallbackClient; 
            return await this.attemptRequest(messages, toolDefinitions, onChunk);
          } catch (fallbackError: any) {
            console.error('[ChatHandler] Fallback to direct OpenAI API also failed:', fallbackError);
            // Throw the original error to guide user to fix config, or a combined error
            throw new Error(API_RESPONSES.GATEWAY_CONFIG_ERROR);
          }
        } else {
           console.warn('[ChatHandler] Cannot fallback: API key does not look like a standard OpenAI key (sk-...).');
        }
      }
      console.error('[ChatHandler] OpenAI API Error:', error);
      if (isGatewayError) {
        throw new Error(API_RESPONSES.GATEWAY_CONFIG_ERROR);
      }
      if (error instanceof Error) {
        throw new Error(`AI Provider Error: ${error.message}`);
      }
      throw error;
    }
  }
  private async attemptRequest(
    messages: any[], 
    toolDefinitions: any[], 
    onChunk?: (chunk: string) => void
  ) {
    if (onChunk) {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: toolDefinitions,
        tool_choice: 'auto',
        max_tokens: 2000,
        stream: true,
      });
      // We need to pass the original message and history for tool response generation context
      // But wait, handleStreamResponse needs the original message string and history array
      // We can extract them from the 'messages' array constructed earlier, or pass them through.
      // The 'messages' array has the system prompt and history.
      // Let's assume the last message is the user message.
      const userMsg = messages[messages.length - 1].content;
      // History is everything before the last message, excluding system prompt if we want strict history
      // But handleStreamResponse expects the raw Message[] history.
      // Let's reconstruct or pass it. 
      // Actually, handleStreamResponse uses history for the follow-up tool response generation.
      // We can just pass an empty array if we don't have it handy, or better, pass the messages array we built.
      // However, handleStreamResponse signature expects Message[].
      // Let's simplify: we will just pass the messages array as history for the tool response context.
      // It's a bit of a hack but works for the context.
      // BETTER: We have access to the original arguments in processMessage scope.
      // But we are inside attemptRequest helper now.
      // Let's just pass them to attemptRequest.
      // Refactoring attemptRequest to take the original args is cleaner.
      return this.handleStreamResponse(stream, messages, onChunk);
    }
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages,
      tools: toolDefinitions,
      tool_choice: 'auto',
      max_tokens: 2000,
      stream: false
    });
    return this.handleNonStreamResponse(completion, messages);
  }
  private async handleStreamResponse(
    stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>,
    contextMessages: any[],
    onChunk: (chunk: string) => void
  ) {
    let fullContent = '';
    const accumulatedToolCalls: ChatCompletionMessageFunctionToolCall[] = [];
    try {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          fullContent += delta.content;
          onChunk(delta.content);
        }
        if (delta?.tool_calls) {
          for (let i = 0; i < delta.tool_calls.length; i++) {
            const deltaToolCall = delta.tool_calls[i];
            if (!accumulatedToolCalls[i]) {
              accumulatedToolCalls[i] = {
                id: deltaToolCall.id || `tool_${Date.now()}_${i}`,
                type: 'function',
                function: {
                  name: deltaToolCall.function?.name || '',
                  arguments: deltaToolCall.function?.arguments || ''
                }
              };
            } else {
              if (deltaToolCall.function?.name && !accumulatedToolCalls[i].function.name) {
                accumulatedToolCalls[i].function.name = deltaToolCall.function.name;
              }
              if (deltaToolCall.function?.arguments) {
                accumulatedToolCalls[i].function.arguments += deltaToolCall.function.arguments;
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('[ChatHandler] Stream processing error:', error);
      throw new Error('Stream processing failed');
    }
    if (accumulatedToolCalls.length > 0) {
      const executedTools = await this.executeToolCalls(accumulatedToolCalls);
      const finalResponse = await this.generateToolResponse(contextMessages, accumulatedToolCalls, executedTools);
      return { content: finalResponse, toolCalls: executedTools };
    }
    return { content: fullContent };
  }
  private async handleNonStreamResponse(
    completion: OpenAI.Chat.Completions.ChatCompletion,
    contextMessages: any[]
  ) {
    const responseMessage = completion.choices[0]?.message;
    if (!responseMessage) {
      return { content: 'I apologize, but I encountered an issue processing your request.' };
    }
    if (!responseMessage.tool_calls) {
      return { 
        content: responseMessage.content || 'I apologize, but I encountered an issue.' 
      };
    }
    const toolCalls = await this.executeToolCalls(responseMessage.tool_calls as ChatCompletionMessageFunctionToolCall[]);
    const finalResponse = await this.generateToolResponse(
      contextMessages,
      responseMessage.tool_calls,
      toolCalls
    );
    return { content: finalResponse, toolCalls };
  }
  /**
   * Execute all tool calls from OpenAI response
   */
  private async executeToolCalls(openAiToolCalls: ChatCompletionMessageFunctionToolCall[]): Promise<ToolCall[]> {
    return Promise.all(
      openAiToolCalls.map(async (tc) => {
        try {
          const args = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
          const result = await executeTool(tc.function.name, args);
          return {
            id: tc.id,
            name: tc.function.name,
            arguments: args,
            result
          };
        } catch (error) {
          console.error(`[ChatHandler] Tool execution failed for ${tc.function.name}:`, error);
          return {
            id: tc.id,
            name: tc.function.name,
            arguments: {},
            result: { error: `Failed to execute ${tc.function.name}: ${error instanceof Error ? error.message : 'Unknown error'}` }
          };
        }
      })
    );
  }
  /**
   * Generate final response after tool execution
   */
  private async generateToolResponse(
    contextMessages: any[],
    openAiToolCalls: OpenAI.Chat.Completions.ChatCompletionMessageToolCall[],
    toolResults: ToolCall[]
  ): Promise<string> {
    const followUpCompletion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        ...contextMessages,
        {
          role: 'assistant',
          content: null,
          tool_calls: openAiToolCalls
        },
        ...toolResults.map((result, index) => ({
          role: 'tool' as const,
          content: JSON.stringify(result.result),
          tool_call_id: openAiToolCalls[index]?.id || result.id
        }))
      ],
      max_tokens: 2000
    });
    return followUpCompletion.choices[0]?.message?.content || 'Tool results processed successfully.';
  }
  /**
   * Build conversation messages for OpenAI API
   */
  private buildConversationMessages(userMessage: string, history: Message[], systemPrompt?: string) {
    const defaultSystemPrompt = 'You are a helpful AI assistant that helps users build and deploy web applications. You provide clear, concise guidance on development, deployment, and troubleshooting. Keep responses practical and actionable.';
    return [
      { 
        role: 'system' as const, 
        content: systemPrompt || defaultSystemPrompt 
      },
      ...history.slice(-5).map(m => ({
        role: m.role,
        content: m.content
      })),
      { role: 'user' as const, content: userMessage }
    ];
  }
  /**
   * Update the model for this chat handler
   */
  updateModel(newModel: string): void {
    this.model = newModel;
  }
}