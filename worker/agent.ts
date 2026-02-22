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
    this.chatHandler = new ChatHandler(
      this.env.CF_AI_BASE_URL ,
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
      const systemPrompt = `You are Lumina, an expert React/Tailwind Architect.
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
      // We need to modify how messages are passed to include the system prompt
      // Since ChatHandler builds messages internally, we'll prepend this to the user message or handle it in ChatHandler
      // For now, let's prepend it to the first message context if it's not there, or rely on ChatHandler's default system prompt being overridden.
      // Actually, ChatHandler has a hardcoded system prompt. We should update ChatHandler to accept a custom system prompt or modify it here.
      // Since we can't easily modify ChatHandler without rewriting it, we'll prepend the instructions to the user message for the first turn,
      // or we can update ChatHandler. Let's update ChatHandler in a separate step if needed, but for now, let's try to guide it via the user message context.
      // Better approach: We will modify ChatHandler in the next file update to accept system prompt override.
      // For this file, we'll assume ChatHandler is updated or we pass it in a way that works.
      // Let's actually update ChatHandler in worker/chat.ts to be more flexible.
      // For now, let's just proceed with the standard flow, but we'll update ChatHandler in the next step.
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
              systemPrompt // We will update ChatHandler to accept this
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
          } catch (error) {
            console.error('Streaming error:', error);
            // Write error to stream
            try {
              const errorMessage = 'Sorry, I encountered an error processing your request.';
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
    } catch (error) {
      console.error('Chat processing error:', error);
      this.setState({ ...this.state, isProcessing: false });
      return Response.json({
        success: false,
        error: API_RESPONSES.PROCESSING_ERROR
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