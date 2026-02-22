import { Agent } from 'agents';
import type { Env } from './core-utils';
import type { ChatState } from './types';
import { ChatHandler } from './chat';
import { API_RESPONSES } from './config';
import { createMessage, createStreamResponse, createEncoder } from './utils';
/**
 * ChatAgent - Main agent class using Cloudflare Agents SDK
 * 
 * This class extends the Agents SDK Agent class and handles all chat operations.
 */
export class ChatAgent extends Agent<Env, ChatState> {
  private chatHandler?: ChatHandler;
  // Initial state for new chat sessions
  initialState: ChatState = {
    messages: [],
    sessionId: crypto.randomUUID(),
    isProcessing: false,
    model: 'google-ai-studio/gemini-2.5-flash',
    currentCode: ''
  };
  /**
   * Initialize chat handler when agent starts
   */
  async onStart(): Promise<void> {
    if (!this.env.CF_AI_BASE_URL || !this.env.CF_AI_API_KEY) {
      throw new Error('AI Gateway environment variables (CF_AI_BASE_URL, CF_AI_API_KEY) are not configured.');
    }
    this.chatHandler = new ChatHandler(
      this.env.CF_AI_BASE_URL,
      this.env.CF_AI_API_KEY,
      this.state.model
    );
    console.log(`ChatAgent ${this.name} initialized with session ${this.state.sessionId}`);
  }
  /**
   * Handle incoming requests - clean routing with error handling
   */
  async onRequest(request: Request): Promise<Response> {
    try {
      const url = new URL(request.url);
      const method = request.method;
      // Route to appropriate handler
      if (method === 'GET' && url.pathname === '/messages') {
        return this.handleGetMessages();
      }
      if (method === 'POST' && url.pathname === '/chat') {
        return this.handleChatMessage(await request.json());
      }
      if (method === 'DELETE' && url.pathname === '/clear') {
        return this.handleClearMessages();
      }
      if (method === 'POST' && url.pathname === '/model') {
        return this.handleModelUpdate(await request.json());
      }
      if (method === 'PUT' && url.pathname === '/code') {
        return this.handleCodeUpdate(await request.json());
      }
      return Response.json({
        success: false,
        error: API_RESPONSES.NOT_FOUND
      }, { status: 404 });
    } catch (error) {
      console.error('Request handling error:', error);
      return Response.json({
        success: false,
        error: API_RESPONSES.INTERNAL_ERROR
      }, { status: 500 });
    }
  }
  /**
   * Get current conversation messages
   */
  private handleGetMessages(): Response {
    return Response.json({
      success: true,
      data: this.state
    });
  }
  /**
   * Update the current code directly (used for manual saves)
   */
  private handleCodeUpdate(body: { code: string }): Response {
    const { code } = body;
    if (typeof code !== 'string') {
        return Response.json({ success: false, error: 'Invalid code' }, { status: 400 });
    }
    this.setState({ ...this.state, currentCode: code });
    return Response.json({ success: true, data: { saved: true } });
  }
  /**
   * Process new chat message
   */
  private async handleChatMessage(body: { message: string; model?: string; stream?: boolean }): Promise<Response> {
    const { message, model, stream } = body;
    // Validate input
    if (!message?.trim()) {
      return Response.json({
        success: false,
        error: API_RESPONSES.MISSING_MESSAGE
      }, { status: 400 });
    }
    // Update model if provided
    if (model && model !== this.state.model) {
      this.setState({ ...this.state, model });
      this.chatHandler?.updateModel(model);
    }
    const userMessage = createMessage('user', message.trim());
    this.setState({
      ...this.state,
      messages: [...this.state.messages, userMessage],
      isProcessing: true
    });
    try {
      // Process message through chat handler
      if (!this.chatHandler) {
        throw new Error('Chat handler not initialized');
      }
      // Inject system prompt for code generation
      const systemPrompt = `You are Aurelia, an expert React/Tailwind Architect at banana.ai.
      Your goal is to generate production-ready, beautiful, and responsive React components based on user requests.
      RULES:
      1. ALWAYS use the provided Shadcn UI components. Assume they are imported from '@/components/ui/...'.
      2. Use 'lucide-react' for icons.
      3. Use Tailwind CSS for styling.
      4. When generating code, wrap it in a markdown block: \`\`\`jsx ... \`\`\`.
      5. The code MUST be a complete, functional component.
      6. Use 'export default function App() { ... }' or 'export default function Component() { ... }' pattern.
      7. At the end of the code, ALWAYS include a render statement: 'render(<App />);' or 'render(<Component />);'.
      8. Do NOT use 'import React from "react"'. React is already in scope. You can use hooks directly like 'const [x, setX] = React.useState()'.
      9. Available components in scope: Button, Card, Input, Label, Tabs, Switch, Slider, Badge, Avatar, Separator, Progress, ScrollArea, Alert, Accordion, Checkbox, RadioGroup, Select, Textarea, Tooltip, Dialog, Popover, HoverCard, Menubar.
      10. Be creative with design. Use gradients, shadows, and proper spacing (p-4, p-6, gap-4).
      If the user provides existing code, modify it according to their request.`;
      if (stream) {
        const { readable, writable } = new TransformStream();
        const writer = writable.getWriter();
        const encoder = createEncoder();
        // Start processing in background
        (async () => {
          try {
            this.setState({ ...this.state, streamingMessage: '' });
            const response = await this.chatHandler!.processMessage(
              message,
              this.state.messages,
              (chunk: string) => {
                try {
                  this.setState({
                    ...this.state,
                    streamingMessage: (this.state.streamingMessage || '') + chunk
                  });
                  writer.write(encoder.encode(chunk));
                } catch (writeError) {
                  console.error('Write error:', writeError);
                }
              },
              systemPrompt
            );
            const assistantMessage = createMessage('assistant', response.content, response.toolCalls);
            // Extract code if present and update state
            const codeBlockRegex = /```(?:jsx|tsx|javascript|react)?\s*([\s\S]*?)\s*```/;
            const match = response.content.match(codeBlockRegex);
            let currentCode = this.state.currentCode;
            if (match && match[1]) {
              currentCode = match[1].trim();
            }
            // Update state with final response
            this.setState({
              ...this.state,
              messages: [...this.state.messages, assistantMessage],
              isProcessing: false,
              streamingMessage: '',
              currentCode
            });
          } catch (error: any) {
            console.error('Streaming error:', error);
            // Determine error message
            let errorMessage: string = 'Sorry, I encountered an error processing your request.';
            if (error.message === API_RESPONSES.GATEWAY_CONFIG_ERROR || error.message.includes('2001')) {
              errorMessage = `⚠️ **AI Configuration Error**
I couldn't connect to the AI provider. This usually happens when the Cloudflare AI Gateway is not configured correctly.
**How to fix:**
1. Open \`wrangler.jsonc\` in your project.
2. Check \`CF_AI_BASE_URL\`. It should look like: \`https://gateway.ai.cloudflare.com/v1/{account_id}/{gateway_id}/openai\`
3. Check \`CF_AI_API_KEY\`. It should be your OpenAI API key (starting with \`sk-...\`).
*Temporary Fix:* You can try setting \`CF_AI_BASE_URL\` to \`https://api.openai.com/v1\` to bypass the gateway.`;
            } else if (error.message && error.message.includes('AI Provider Error')) {
              errorMessage = `System Error: ${error.message}`;
            }
            // Write error to stream
            try {
              writer.write(encoder.encode(errorMessage));
              const errorMsg = createMessage('assistant', errorMessage);
              this.setState({
                ...this.state,
                messages: [...this.state.messages, errorMsg],
                isProcessing: false,
                streamingMessage: ''
              });
            } catch (writeError) {
              console.error('Error writing error message:', writeError);
            }
          } finally {
            try {
              writer.close();
            } catch (closeError) {
              console.error('Error closing writer:', closeError);
            }
          }
        })();
        return createStreamResponse(readable);
      }
      // Non-streaming response
      const response = await this.chatHandler.processMessage(
        message,
        this.state.messages,
        undefined,
        systemPrompt
      );
      const assistantMessage = createMessage('assistant', response.content, response.toolCalls);
      // Extract code
      const codeBlockRegex = /```(?:jsx|tsx|javascript|react)?\s*([\s\S]*?)\s*```/;
      const match = response.content.match(codeBlockRegex);
      let currentCode = this.state.currentCode;
      if (match && match[1]) {
        currentCode = match[1].trim();
      }
      // Update state with response
      this.setState({
        ...this.state,
        messages: [...this.state.messages, assistantMessage],
        isProcessing: false,
        currentCode
      });
      return Response.json({
        success: true,
        data: this.state
      });
    } catch (error: any) {
      console.error('Chat processing error:', error);
      this.setState({ ...this.state, isProcessing: false });
      let errorMessage: string = API_RESPONSES.PROCESSING_ERROR;
      if (error.message === API_RESPONSES.GATEWAY_CONFIG_ERROR || error.message.includes('2001')) {
        errorMessage = API_RESPONSES.GATEWAY_CONFIG_ERROR;
      }
      return Response.json({
        success: false,
        error: errorMessage
      }, { status: 500 });
    }
  }
  /**
   * Clear conversation history
   */
  private handleClearMessages(): Response {
    this.setState({
      ...this.state,
      messages: [],
      currentCode: ''
    });
    return Response.json({
      success: true,
      data: this.state
    });
  }
  /**
   * Update selected AI model
   */
  private handleModelUpdate(body: { model: string }): Response {
    const { model } = body;
    this.setState({ ...this.state, model });
    this.chatHandler?.updateModel(model);
    return Response.json({
      success: true,
      data: this.state
    });
  }
}