import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, AlertTriangle } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
export function NotFoundPage() {
  return (
    <AppLayout>
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
        <div className="w-24 h-24 rounded-full bg-muted/50 flex items-center justify-center mb-6 animate-pulse">
          <AlertTriangle className="w-12 h-12 text-muted-foreground" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-2">Page Not Found</h1>
        <p className="text-muted-foreground max-w-md mb-8 text-lg">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <Link to="/">
          <Button size="lg" className="gap-2 btn-gradient">
            <Home className="w-5 h-5" />
            Back to Project Hub
          </Button>
        </Link>
      </div>
    </AppLayout>
  );
}