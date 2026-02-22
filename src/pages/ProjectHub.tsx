import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Search, Clock, Trash2, Layout, Loader2, ArrowRight, BookOpen, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Header } from '@/components/layout/Header';
import { api } from '@/lib/api';
import type { SessionInfo } from '../../worker/types';
import { toast } from 'sonner';
export function ProjectHub() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [showSetupTip, setShowSetupTip] = useState(true);
  useEffect(() => {
    loadSessions();
  }, []);
  const loadSessions = async () => {
    setIsLoading(true);
    const result = await api.sessions.list();
    if (result.success && result.data) {
      setSessions(result.data);
    } else {
      toast.error('Failed to load projects');
    }
    setIsLoading(false);
  };
  const handleCreateProject = async () => {
    setIsCreating(true);
    const result = await api.sessions.create();
    if (result.success && result.data) {
      navigate(`/project/${result.data.sessionId}`);
    } else {
      toast.error('Failed to create project');
    }
    setIsCreating(false);
  };
  const handleDeleteProject = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click
    const result = await api.sessions.delete(sessionId);
    if (result.success) {
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      toast.success('Project deleted');
    } else {
      toast.error('Failed to delete project');
    }
  };
  const filteredSessions = sessions.filter(session =>
    session.title.toLowerCase().includes(searchQuery.toLowerCase())
  );
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header>
        <Button onClick={handleCreateProject} disabled={isCreating} className="gap-2 btn-gradient">
          {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          New Project
        </Button>
      </Header>
      <main className="flex-1 container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your Projects</h1>
            <p className="text-muted-foreground mt-1">Manage and organize your AI-generated applications.</p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search projects..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        {/* Setup Tip Banner - Show if no sessions or explicitly enabled */}
        {showSetupTip && sessions.length === 0 && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-900 p-4 relative"
          >
            <div className="flex items-start gap-4">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900 dark:text-blue-100">New to banana.ai?</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  Confused about <strong>AI Gateway</strong> vs <strong>Workers</strong>? Check out our setup guide to understand how they work together.
                </p>
                <Link to="/docs">
                  <Button variant="link" className="px-0 text-blue-600 dark:text-blue-400 h-auto mt-2 font-semibold">
                    Read Setup Guide <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </Link>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-blue-500 hover:text-blue-700 dark:hover:text-blue-300"
                onClick={() => setShowSetupTip(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-xl bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : filteredSessions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSessions.map((session) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Card
                  className="group cursor-pointer hover:shadow-lg transition-all duration-300 border-border/50 hover:border-primary/50 overflow-hidden h-full flex flex-col"
                  onClick={() => navigate(`/project/${session.id}`)}
                >
                  <div className="h-32 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-800 relative overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center opacity-10 group-hover:opacity-20 transition-opacity">
                      <Layout className="w-16 h-16" />
                    </div>
                    {/* Decorative elements */}
                    <div className="absolute top-0 right-0 p-3">
                      <Badge variant="secondary" className="bg-background/50 backdrop-blur-sm">
                        React
                      </Badge>
                    </div>
                  </div>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg font-semibold line-clamp-1 group-hover:text-primary transition-colors">
                      {session.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="flex items-center text-xs text-muted-foreground gap-2">
                      <Clock className="w-3 h-3" />
                      <span>Last edited {new Date(session.lastActive).toLocaleDateString()}</span>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-0 flex justify-between items-center border-t bg-muted/10 p-4">
                    <Button variant="ghost" size="sm" className="text-xs gap-1 group-hover:translate-x-1 transition-transform">
                      Open Studio <ArrowRight className="w-3 h-3" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Project?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the project "{session.title}" and all its data.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={(e) => handleDeleteProject(session.id, e as any)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-24 h-24 rounded-full bg-muted/50 flex items-center justify-center mb-6">
              <Layout className="w-12 h-12 text-muted-foreground/50" />
            </div>
            <h2 className="text-2xl font-bold mb-2">No projects yet</h2>
            <p className="text-muted-foreground max-w-md mb-8">
              Start building your next big idea with Lumina Architect. Create a new project to get started.
            </p>
            <Button onClick={handleCreateProject} size="lg" className="gap-2 btn-gradient">
              <Plus className="w-5 h-5" />
              Create First Project
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}