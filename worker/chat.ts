import OpenAI from 'openai';
import type { Message, ToolCall } from './types';
import { getToolDefinitions, executeTool } from './tools';
import { ChatCompletionMessageFunctionToolCall } from 'openai/resources/index.mjs';
import { API_RESPONSES } from './config';
/**
 * ChatHandler - Handles all chat-related operations
 *
 * This class encapsulates the OpenAI integration and tool execution logic.
 * It specifically handles the URL construction for Cloudflare AI Gateway.
 */
export class ChatHandler {
  private client: OpenAI;
  private model: string;
  constructor(aiGatewayUrl: string, apiKey: string, model: string) {
    // Sanitize the AI Gateway URL
    // The OpenAI SDK automatically appends '/chat/completions' to the baseURL.
    // Cloudflare AI Gateway URLs typically look like:
    // https://gateway.ai.cloudflare.com/v1/{account}/{gateway}/{provider}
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
    // Common mistake: User pastes ".../my-gateway" but forgets "/openai"
    if (baseURL.includes('gateway.ai.cloudflare.com')) {
        // Check if it ends with a known provider (we assume openai for this template)
        // If it doesn't end with /openai, /azure-openai, /huggingface, etc., we warn or append.
        // For this specific template using OpenAI SDK, it MUST be the openai provider.
        if (!baseURL.endsWith('/openai')) {
            console.warn(`[ChatHandler] URL "${baseURL}" does not end with '/openai'. Appending it automatically.`);
            baseURL = `${baseURL}/openai`;
        }
    }
    console.log("[ChatHandler] Initializing OpenAI Client with Base URL:", baseURL);
    this.client = new OpenAI({
      baseURL: baseURL,
      apiKey: apiKey,
      defaultHeaders: {
        // Cloudflare AI Gateway specific headers can be added here if needed
        'cf-aig-metadata': JSON.stringify({ app: 'banana-ai' })
      }
    });
    this.model = model;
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
      if (onChunk) {
        // Use streaming with callback
        const stream = await this.client.chat.completions.create({
          model: this.model,
          messages,
          tools: toolDefinitions,
          tool_choice: 'auto',
          max_tokens: 2000, // Reduced to be safe with gateway limits
          stream: true,
        });
        return this.handleStreamResponse(stream, message, conversationHistory, onChunk);
      }
      // Non-streaming response
      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: toolDefinitions,
        tool_choice: 'auto',
        max_tokens: 2000,
        stream: false
      });
      return this.handleNonStreamResponse(completion, message, conversationHistory);
    } catch (error: any) {
      console.error('[ChatHandler] OpenAI API Error:', error);
      // Check for specific Cloudflare AI Gateway errors (Code 2001 = Invalid/Missing Provider)
      // The error object structure from OpenAI SDK might vary, so we check safely.
      const errorCode = error?.error?.code || error?.code;
      if (error?.status === 400 && (errorCode === 2001 || JSON.stringify(error).includes('2001'))) {
        console.error('[ChatHandler] Gateway Configuration Error. Please check if the AI Gateway URL includes the provider (e.g., /openai) at the end.');
        throw new Error(API_RESPONSES.GATEWAY_CONFIG_ERROR);
      }
      // Re-throw with a more descriptive message if possible
      if (error instanceof Error) {
        throw new Error(`AI Provider Error: ${error.message}`);
      }
      throw error;
    }
  }
  private async handleStreamResponse(
    stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>,
    message: string,
    conversationHistory: Message[],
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
        // Accumulate tool calls from streaming chunks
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
              // Append to existing tool call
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
      const finalResponse = await this.generateToolResponse(message, conversationHistory, accumulatedToolCalls, executedTools);
      return { content: finalResponse, toolCalls: executedTools };
    }
    return { content: fullContent };
  }
  private async handleNonStreamResponse(
    completion: OpenAI.Chat.Completions.ChatCompletion,
    message: string,
    conversationHistory: Message[]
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
      message,
      conversationHistory,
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
    userMessage: string,
    history: Message[],
    openAiToolCalls: OpenAI.Chat.Completions.ChatCompletionMessageToolCall[],
    toolResults: ToolCall[]
  ): Promise<string> {
    const followUpCompletion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: 'You are a helpful AI assistant. Respond naturally to the tool results.' },
        ...history.slice(-3).map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: userMessage },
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