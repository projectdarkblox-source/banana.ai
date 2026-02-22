import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChatPanel } from '@/components/studio/ChatPanel';
import { CodeEditor } from '@/components/studio/CodeEditor';
import { LivePreview } from '@/components/studio/LivePreview';
import { PreviewToolbar } from '@/components/studio/PreviewToolbar';
import { MobilePreviewModal } from '@/components/modals/MobilePreviewModal';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Header } from '@/components/layout/Header';
import { Eye, Code, Loader2 } from 'lucide-react';
import { DEFAULT_CODE } from '@/lib/code-utils';
import { chatService } from '@/lib/chat';
import { api } from '@/lib/api';
import { downloadProject } from '@/lib/export-utils';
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
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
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
    downloadProject(code, 'lumina-export.html');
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
        <PreviewToolbar 
          viewport={viewport}
          setViewport={setViewport}
          onExport={handleExport}
          onSave={saveCode}
          onMobilePreview={() => setIsMobileModalOpen(true)}
          isSaving={isSaving}
        />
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
      {/* Mobile Preview Modal */}
      <MobilePreviewModal 
        isOpen={isMobileModalOpen} 
        onClose={() => setIsMobileModalOpen(false)} 
        code={code} 
      />
    </div>
  );
}