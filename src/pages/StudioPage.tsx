import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChatPanel } from '@/components/studio/ChatPanel';
import { CodeEditor } from '@/components/studio/CodeEditor';
import { LivePreview } from '@/components/studio/LivePreview';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/layout/Header';
import { Eye, Code, Download, Share2, Smartphone, Tablet, Monitor, Save, Loader2 } from 'lucide-react';
import { DEFAULT_CODE } from '@/lib/code-utils';
import { chatService } from '@/lib/chat';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { useDebounce } from 'react-use';
export function StudioPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [code, setCode] = useState(DEFAULT_CODE);
  const [activeTab, setActiveTab] = useState('preview');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  // Initialize session
  useEffect(() => {
    if (sessionId) {
      chatService.switchSession(sessionId);
      loadSessionData(sessionId);
    } else {
      // If no session ID, create one and redirect
      api.sessions.create().then(res => {
        if (res.success && res.data) {
          navigate(`/project/${res.data.sessionId}`, { replace: true });
        }
      });
    }
  }, [sessionId, navigate]);
  const loadSessionData = async (id: string) => {
    setIsLoading(true);
    const result = await api.sessions.get(id);
    if (result.success && result.data) {
      if (result.data.currentCode) {
        setCode(result.data.currentCode);
      }
    } else {
      toast.error('Failed to load project data');
    }
    setIsLoading(false);
  };
  // Auto-save code changes
  useDebounce(
    () => {
      if (sessionId && code !== DEFAULT_CODE) {
        saveCode();
      }
    },
    2000,
    [code, sessionId]
  );
  const saveCode = async () => {
    if (!sessionId) return;
    setIsSaving(true);
    await api.sessions.saveCode(sessionId, code);
    setIsSaving(false);
  };
  const handleCodeGenerated = (newCode: string) => {
    setCode(newCode);
    setActiveTab('preview');
    toast.success('Code generated successfully!');
  };
  const handleCodeChange = (value: string | undefined) => {
    if (value) setCode(value);
  };
  const handleExport = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'App.tsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Code exported to App.tsx');
  };
  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading Studio...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="h-screen w-full bg-background overflow-hidden flex flex-col">
      <Header>
        <div className="hidden md:flex items-center bg-muted/50 rounded-lg p-1 border border-border">
          <Button
            variant={viewport === 'desktop' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewport('desktop')}
            title="Desktop View"
          >
            <Monitor className="w-4 h-4" />
          </Button>
          <Button
            variant={viewport === 'tablet' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewport('tablet')}
            title="Tablet View"
          >
            <Tablet className="w-4 h-4" />
          </Button>
          <Button
            variant={viewport === 'mobile' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewport('mobile')}
            title="Mobile View"
          >
            <Smartphone className="w-4 h-4" />
          </Button>
        </div>
        <div className="h-6 w-px bg-border mx-2 hidden md:block" />
        <div className="flex items-center gap-2">
          {isSaving && <span className="text-xs text-muted-foreground animate-pulse mr-2">Saving...</span>}
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export</span>
          </Button>
          <Button size="sm" className="gap-2 btn-gradient" onClick={() => saveCode()}>
            <Save className="w-4 h-4" />
            <span className="hidden sm:inline">Save</span>
          </Button>
        </div>
      </Header>
      {/* Main Workspace */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {/* Left Panel: Chat */}
          <ResizablePanel defaultSize={30} minSize={20} maxSize={45} className="bg-sidebar">
            <ChatPanel onCodeGenerated={handleCodeGenerated} currentCode={code} />
          </ResizablePanel>
          <ResizableHandle withHandle />
          {/* Right Panel: Preview/Code */}
          <ResizablePanel defaultSize={70}>
            <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-950">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
                <div className="border-b border-border bg-background px-4 flex items-center justify-between h-12 shrink-0">
                  <TabsList className="h-9">
                    <TabsTrigger value="preview" className="gap-2">
                      <Eye className="w-4 h-4" /> Preview
                    </TabsTrigger>
                    <TabsTrigger value="code" className="gap-2">
                      <Code className="w-4 h-4" /> Code
                    </TabsTrigger>
                  </TabsList>
                  <div className="text-xs text-muted-foreground">
                    {activeTab === 'preview' ? 'Live React Preview' : 'Monaco Editor'}
                  </div>
                </div>
                <TabsContent value="preview" className="flex-1 m-0 p-0 relative overflow-hidden data-[state=active]:flex flex-col">
                  <div className={`flex-1 transition-all duration-300 mx-auto my-auto shadow-2xl border border-border bg-background overflow-hidden
                    ${viewport === 'mobile' ? 'w-[375px] h-[667px] rounded-3xl my-8 border-8 border-slate-800' : ''}
                    ${viewport === 'tablet' ? 'w-[768px] h-[1024px] rounded-xl my-8 border-4 border-slate-800' : ''}
                    ${viewport === 'desktop' ? 'w-full h-full' : ''}
                  `}>
                    <LivePreview code={code} />
                  </div>
                </TabsContent>
                <TabsContent value="code" className="flex-1 m-0 p-0 overflow-hidden data-[state=active]:block">
                  <CodeEditor code={code} onChange={handleCodeChange} />
                </TabsContent>
              </Tabs>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}