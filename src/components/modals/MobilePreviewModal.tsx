import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { LivePreview } from '@/components/studio/LivePreview';
import { Smartphone } from 'lucide-react';
interface MobilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  code: string;
}
export function MobilePreviewModal({ isOpen, onClose, code }: MobilePreviewModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md h-[90vh] flex flex-col p-0 gap-0 bg-slate-100 dark:bg-slate-900 border-none overflow-hidden">
        <DialogHeader className="p-4 bg-background border-b shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Mobile Preview
          </DialogTitle>
          <DialogDescription>
            Testing responsiveness on a simulated mobile viewport (375px width).
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-hidden flex items-center justify-center p-4 bg-slate-200/50 dark:bg-slate-950/50">
          {/* Mobile Frame */}
          <div className="w-[375px] h-[667px] bg-background rounded-[3rem] border-[8px] border-slate-800 shadow-2xl overflow-hidden relative ring-4 ring-slate-900/10">
            {/* Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-800 rounded-b-xl z-20" />
            {/* Screen Content */}
            <div className="w-full h-full overflow-y-auto bg-background pt-6">
               <LivePreview code={code} className="h-full" />
            </div>
            {/* Home Indicator */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-1 bg-slate-800/20 rounded-full z-20" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}