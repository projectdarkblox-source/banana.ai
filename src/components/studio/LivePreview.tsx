import React, { useState, useEffect } from 'react';
import { LiveProvider, LiveError, LivePreview as ReactLivePreview } from 'react-live';
import { scope } from '@/lib/scope';
import { cn } from '@/lib/utils';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
interface LivePreviewProps {
  code: string;
  className?: string;
}
export function LivePreview({ code, className }: LivePreviewProps) {
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(0); // Used to force re-mount on error reset
  // Reset error when code changes
  useEffect(() => {
    setError(null);
  }, [code]);
  const handleReset = () => {
    setError(null);
    setKey(prev => prev + 1);
  };
  const handleError = (err: Error) => {
    console.error("LivePreview Error:", err);
    setError(err.message);
  };
  return (
    <div className={cn("h-full w-full overflow-hidden bg-background relative group", className)}>
      <LiveProvider
        key={key}
        code={code}
        scope={scope}
        noInline={true}
        theme={undefined}
      >
        <div className="h-full w-full overflow-auto p-4 md:p-8 flex items-center justify-center bg-slate-50/50 dark:bg-slate-950/50">
          <div className="w-full h-full min-h-[500px] relative">
            {error ? (
              <div className="flex flex-col items-center justify-center h-full text-destructive p-4 text-center">
                <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">Preview Error</h3>
                <p className="text-sm opacity-80 max-w-md mb-4">{error}</p>
                <Button variant="outline" onClick={handleReset}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Retry Preview
                </Button>
              </div>
            ) : (
              <ReactLivePreview className="w-full h-full" />
            )}
          </div>
        </div>
        {/* Controls Overlay */}
        <div className="absolute top-4 right-4 z-50 opacity-0 group-hover:opacity-100 transition-opacity">
           <Button 
             variant="secondary" 
             size="icon" 
             className="h-8 w-8 shadow-md bg-background/80 backdrop-blur-sm hover:bg-background"
             onClick={handleReset}
             title="Reload Preview"
           >
             <RotateCcw className="w-4 h-4" />
           </Button>
        </div>
        {/* Error Overlay (React Live's internal error catcher) */}
        <div className="absolute bottom-4 left-4 right-4 z-50 pointer-events-none">
          <LiveError
            className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm font-mono backdrop-blur-md shadow-lg pointer-events-auto max-h-[200px] overflow-auto"
          />
        </div>
      </LiveProvider>
    </div>
  );
}