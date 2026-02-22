import React from 'react';
import { Button } from '@/components/ui/button';
import { Monitor, Tablet, Smartphone, Download, Save, ExternalLink } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
interface PreviewToolbarProps {
  viewport: 'desktop' | 'tablet' | 'mobile';
  setViewport: (viewport: 'desktop' | 'tablet' | 'mobile') => void;
  onExport: () => void;
  onSave: () => void;
  onMobilePreview: () => void;
  isSaving: boolean;
}
export function PreviewToolbar({
  viewport,
  setViewport,
  onExport,
  onSave,
  onMobilePreview,
  isSaving
}: PreviewToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="hidden md:flex items-center bg-muted/50 rounded-lg p-1 border border-border mr-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={viewport === 'desktop' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-7 w-7"
                onClick={() => setViewport('desktop')}
              >
                <Monitor className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Desktop View</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={viewport === 'tablet' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-7 w-7"
                onClick={() => setViewport('tablet')}
              >
                <Tablet className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Tablet View</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={viewport === 'mobile' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-7 w-7"
                onClick={() => setViewport('mobile')}
              >
                <Smartphone className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Mobile View</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <div className="h-6 w-px bg-border mx-2 hidden md:block" />
      <div className="flex items-center gap-2">
        {isSaving && <span className="text-xs text-muted-foreground animate-pulse mr-2">Saving...</span>}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={onMobilePreview} className="hidden sm:flex gap-2">
                <ExternalLink className="w-4 h-4" />
                <span className="hidden lg:inline">Mobile Window</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Open dedicated mobile preview modal</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <Button variant="outline" size="sm" onClick={onExport} className="gap-2">
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Export</span>
        </Button>
        <Button size="sm" className="gap-2 btn-gradient" onClick={onSave}>
          <Save className="w-4 h-4" />
          <span className="hidden sm:inline">Save</span>
        </Button>
      </div>
    </div>
  );
}