import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Sparkles, Loader2, Code2, Terminal, ArrowRight, AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { chatService } from '@/lib/chat';
import { extractCode, prepareCodeForPreview } from '@/lib/code-utils';
import type { ChatState, Message } from '../../../worker/types';
interface ChatPanelProps {
  onCodeGenerated: (code: string) => void;
  currentCode: string;
}
export function ChatPanel({ onCodeGenerated, currentCode }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatState, setChatState] = useState<ChatState>({
    messages: [],
    sessionId: chatService.getSessionId(),
    isProcessing: false,
    model: 'google-ai-studio/gemini-2.5-flash',
    streamingMessage: ''
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatState.messages, chatState.streamingMessage]);
  // Initial greeting
  useEffect(() => {
    if (chatState.messages.length === 0) {
      setChatState(prev => ({
        ...prev,
        messages: [{
          id: 'welcome',
          role: 'assistant',
          content: "Hello! I'm Aurelia, your AI Architect at banana.ai. Describe the UI you want to build, and I'll generate the React code for you.",
          timestamp: Date.now()
        }]
      }));
    }
  }, [chatState.messages.length]);
  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    const message = input.trim();
    setInput('');
    setIsLoading(true);
    // Optimistic update
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
      timestamp: Date.now()
    };
    setChatState(prev => ({
      ...prev,
      messages: [...prev.messages, userMsg],
      streamingMessage: ''
    }));
    try {
      // Send current code context if it's a refinement request
      const promptWithContext = chatState.messages.length > 1
        ? `Current code:\n\`\`\`jsx\n${currentCode}\n\`\`\`\n\nUser request: ${message}`
        : message;
      await chatService.sendMessage(promptWithContext, chatState.model, (chunk) => {
        setChatState(prev => ({
          ...prev,
          streamingMessage: (prev.streamingMessage || '') + chunk
        }));
      });
      // After streaming is done, fetch full state
      const response = await chatService.getMessages();
      if (response.success && response.data) {
        const finalState = response.data;
        setChatState(prev => ({
          ...prev,
          messages: finalState.messages,
          streamingMessage: '',
          isProcessing: false
        }));
        // Check the last message for code
        const lastMsg = finalState.messages[finalState.messages.length - 1];
        if (lastMsg && lastMsg.role === 'assistant') {
          const extracted = extractCode(lastMsg.content);
          if (extracted) {
            const prepared = prepareCodeForPreview(extracted);
            onCodeGenerated(prepared);
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsLoading(false);
      // Refocus input
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };
  const isSystemError = (content: string) => {
    return content.startsWith('System Error:') || content.includes('AI Gateway not configured');
  };
  return (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border flex items-center justify-between bg-sidebar/50 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-sm">banana.ai</h2>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-muted-foreground">Online</span>
            </div>
          </div>
        </div>
        <Badge variant="outline" className="text-[10px] font-mono">v1.0</Badge>
      </div>
      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-6 max-w-3xl mx-auto">
          <AnimatePresence initial={false}>
            {chatState.messages.map((msg) => {
              const isError = isSystemError(msg.content);
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex gap-3",
                    msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border shadow-sm",
                    msg.role === 'user'
                      ? "bg-primary text-primary-foreground border-primary"
                      : isError 
                        ? "bg-destructive/10 border-destructive/20 text-destructive"
                        : "bg-background border-border"
                  )}>
                    {msg.role === 'user' ? <User className="w-4 h-4" /> : isError ? <AlertTriangle className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div className={cn(
                    "flex flex-col gap-1 max-w-[85%]",
                    msg.role === 'user' ? "items-end" : "items-start"
                  )}>
                    <div className={cn(
                      "p-3 rounded-2xl text-sm shadow-sm",
                      msg.role === 'user'
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : isError
                          ? "bg-destructive/10 border-destructive/20 text-destructive rounded-tl-sm"
                          : "bg-card border border-border rounded-tl-sm"
                    )}>
                      <div className="whitespace-pre-wrap leading-relaxed">
                        {isError ? (
                          <div className="flex flex-col gap-2">
                            <span className="font-semibold">Error</span>
                            {msg.content.replace('System Error:', '').trim()}
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="self-start mt-2 h-7 text-xs border-destructive/30 hover:bg-destructive/10"
                              onClick={() => setInput(chatState.messages[chatState.messages.length - 2]?.content || '')}
                            >
                              <RotateCcw className="w-3 h-3 mr-1" /> Retry
                            </Button>
                          </div>
                        ) : (
                          msg.content
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-muted-foreground px-1 opacity-50">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </motion.div>
              );
            })}
            {/* Streaming Message */}
            {chatState.streamingMessage && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center shrink-0 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-1 max-w-[85%] items-start">
                  <div className="p-3 rounded-2xl rounded-tl-sm bg-card border border-border text-sm shadow-sm">
                    <div className="whitespace-pre-wrap leading-relaxed">
                      {chatState.streamingMessage}
                      <span className="inline-block w-1.5 h-3 ml-1 bg-primary animate-pulse align-middle" />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            {/* Loading Indicator */}
            {isLoading && !chatState.streamingMessage && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-1 h-10 px-3 bg-card border border-border rounded-2xl rounded-tl-sm">
                  <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Empty State / Suggestions */}
          {chatState.messages.length <= 1 && !isLoading && (
             <div className="mt-8 grid grid-cols-1 gap-2">
               <p className="text-xs text-muted-foreground mb-2 font-medium">Try asking:</p>
               {[
                 "Landing page for a coffee shop",
                 "Modern dashboard with charts",
                 "Portfolio for a photographer",
                 "Login form with glassmorphism"
               ].map((suggestion) => (
                 <button
                   key={suggestion}
                   onClick={() => setInput(suggestion)}
                   className="text-left text-sm p-3 rounded-lg border border-border bg-card hover:bg-accent hover:text-accent-foreground transition-colors flex items-center justify-between group"
                 >
                   {suggestion}
                   <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                 </button>
               ))}
             </div>
          )}
        </div>
      </ScrollArea>
      {/* Input Area */}
      <div className="p-4 bg-background border-t border-border">
        <div className="relative max-w-3xl mx-auto">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your UI component..."
            className="min-h-[50px] max-h-[200px] pr-12 resize-none py-3 px-4 rounded-xl border-input focus-visible:ring-1 focus-visible:ring-primary shadow-sm"
            disabled={isLoading}
          />
          <Button
            size="icon"
            className="absolute right-2 bottom-2 h-8 w-8 rounded-lg transition-all hover:scale-105 active:scale-95"
            onClick={() => handleSubmit()}
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
        <div className="mt-2 flex justify-center gap-4 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1"><Terminal className="w-3 h-3" /> React + Tailwind</span>
          <span className="flex items-center gap-1"><Code2 className="w-3 h-3" /> Shadcn UI</span>
        </div>
      </div>
    </div>
  );
}