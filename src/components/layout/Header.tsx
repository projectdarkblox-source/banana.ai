import React from 'react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, LayoutGrid, Home } from 'lucide-react';
interface HeaderProps {
  children?: React.ReactNode;
}
export function Header({ children }: HeaderProps) {
  const location = useLocation();
  const isHome = location.pathname === '/';
  return (
    <header className="h-14 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-4 shrink-0 z-50">
      <div className="flex items-center gap-4">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg hidden sm:inline-block bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            Lumina Architect
          </span>
        </Link>
        <nav className="hidden md:flex items-center gap-1 ml-4">
          <Link to="/">
            <Button variant={isHome ? "secondary" : "ghost"} size="sm" className="gap-2">
              <LayoutGrid className="w-4 h-4" />
              Projects
            </Button>
          </Link>
        </nav>
      </div>
      <div className="flex items-center gap-2">
        {children}
        <div className="h-6 w-px bg-border mx-2 hidden md:block" />
        <ThemeToggle className="static" />
      </div>
    </header>
  );
}