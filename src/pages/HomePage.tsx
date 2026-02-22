import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ChatPanel } from '@/components/studio/ChatPanel';
import { CodeEditor } from '@/components/studio/CodeEditor';
import { LivePreview } from '@/components/studio/LivePreview';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Eye, Code, Download, Share2, Smartphone, Tablet, Monitor } from 'lucide-react';
import { DEFAULT_CODE } from '@/lib/code-utils';
import { Toaster, toast } from 'sonner';
export function HomePage() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [activeTab, setActiveTab] = useState('preview');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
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
  return (
    <div className="h-screen w-full bg-background overflow-hidden flex flex-col">
      {/* Top Bar */}
      <header className="h-14 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-4 shrink-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <span className="text-white font-bold text-lg">L</span>
          </div>
          <span className="font-bold text-lg hidden sm:inline-block">Lumina Architect</span>
        </div>
        <div className="flex items-center gap-2">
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
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export</span>
          </Button>
          <Button size="sm" className="gap-2 btn-gradient">
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Publish</span>
          </Button>
          <div className="ml-2">
            <ThemeToggle className="static" />
          </div>
        </div>
      </header>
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
      <Toaster richColors position="top-center" />
    </div>
  );
}