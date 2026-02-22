import React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Server, Globe, Cpu, ArrowRight, AlertTriangle, HelpCircle } from 'lucide-react';
export function DocsPage() {
  return (
    <AppLayout container contentClassName="max-w-4xl">
      <div className="space-y-8">
        {/* Header Section */}
        <div className="space-y-4 text-center md:text-left">
          <h1 className="text-4xl font-bold tracking-tight">Documentation & Setup Guide</h1>
          <p className="text-xl text-muted-foreground max-w-2xl">
            Understanding how banana.ai works with Cloudflare Workers and AI Gateway.
          </p>
        </div>
        {/* The Big Question Answered */}
        <Alert className="border-primary/50 bg-primary/5">
          <HelpCircle className="h-5 w-5 text-primary" />
          <AlertTitle className="text-lg font-semibold mb-2">
            "I found AI Gateway, do I still need Workers & Pages?"
          </AlertTitle>
          <AlertDescription className="text-base leading-relaxed">
            <span className="font-bold text-primary">YES.</span> You absolutely need <strong>Workers & Pages</strong>.
            <br /><br />
            Think of it this way:
            <ul className="list-disc list-inside mt-2 space-y-1 ml-2">
              <li><strong>Workers & Pages</strong> is the <span className="underline decoration-wavy decoration-primary/50">house</span> where your application lives and runs.</li>
              <li><strong>AI Gateway</strong> is the <span className="underline decoration-wavy decoration-primary/50">phone line</span> your application uses to talk to AI brains (like OpenAI or Gemini).</li>
            </ul>
            <br />
            Without Workers, your app has nowhere to run. Without AI Gateway, your app can't talk to the AI efficiently. You need both!
          </AlertDescription>
        </Alert>
        {/* Architecture Diagram */}
        <Card>
          <CardHeader>
            <CardTitle>How It All Connects</CardTitle>
            <CardDescription>Visualizing the flow of data in your application</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-6 bg-muted/30 rounded-xl border border-dashed">
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                  <Globe className="w-8 h-8 text-blue-500" />
                </div>
                <span className="font-semibold text-sm">User (You)</span>
              </div>
              <ArrowRight className="w-6 h-6 text-muted-foreground rotate-90 md:rotate-0" />
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20 relative">
                  <Server className="w-8 h-8 text-orange-500" />
                  <Badge className="absolute -top-2 -right-2 text-[10px] px-1 py-0 h-4">Host</Badge>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm">Cloudflare Workers</span>
                  <span className="text-xs text-muted-foreground">App Logic & Hosting</span>
                </div>
              </div>
              <ArrowRight className="w-6 h-6 text-muted-foreground rotate-90 md:rotate-0" />
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20 relative">
                  <Cpu className="w-8 h-8 text-purple-500" />
                  <Badge className="absolute -top-2 -right-2 text-[10px] px-1 py-0 h-4">Proxy</Badge>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm">AI Gateway</span>
                  <span className="text-xs text-muted-foreground">Caching & Logs</span>
                </div>
              </div>
              <ArrowRight className="w-6 h-6 text-muted-foreground rotate-90 md:rotate-0" />
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center border border-green-500/20">
                  <div className="font-bold text-green-600">AI</div>
                </div>
                <span className="font-semibold text-sm">Provider</span>
                <span className="text-xs text-muted-foreground">(OpenAI/Gemini)</span>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Setup Guide */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight">Setup Guide</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="step-1">
              <AccordionTrigger>Step 1: Create an AI Gateway</AccordionTrigger>
              <AccordionContent className="space-y-4 text-muted-foreground">
                <p>
                  1. Go to your <a href="https://dash.cloudflare.com/" target="_blank" rel="noreferrer" className="text-primary underline">Cloudflare Dashboard</a>.
                </p>
                <p>
                  2. Navigate to <strong>AI</strong> {'>'} <strong>AI Gateway</strong> on the sidebar.
                </p>
                <p>
                  3. Click <strong>Create Gateway</strong>. Give it a name (e.g., <code>banana-ai-gateway</code>).
                </p>
                <p>
                  4. Once created, you will see a button labeled <strong>API Endpoints</strong> on the top right. Click it.
                </p>
                <p>
                  5. Copy the <strong>OpenAI</strong> endpoint URL. It looks like:
                  <br />
                  <code className="bg-muted px-2 py-1 rounded text-sm block mt-2">https://gateway.ai.cloudflare.com/v1/{'{account_id}'}/{'{gateway_id}'}/openai</code>
                </p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="step-2">
              <AccordionTrigger>Step 2: Get your AI Provider Key</AccordionTrigger>
              <AccordionContent className="space-y-4 text-muted-foreground">
                <p>
                  You need an API key from the actual AI provider (like OpenAI). The AI Gateway <em>uses</em> this key to talk to them on your behalf.
                </p>
                <p>
                  1. Go to <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-primary underline">OpenAI Platform</a>.
                </p>
                <p>
                  2. Create a new secret key (starts with <code>sk-...</code>).
                </p>
                <p>
                  3. Copy this key. <strong>Do not share it.</strong>
                </p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="step-3">
              <AccordionTrigger>Step 3: Configure Your Worker</AccordionTrigger>
              <AccordionContent className="space-y-4 text-muted-foreground">
                <p>
                  Now you need to tell your Worker where the Gateway is and what key to use.
                </p>
                <p>
                  1. Open the <code>wrangler.jsonc</code> file in your project root.
                </p>
                <p>
                  2. Find the <code>vars</code> section and update it:
                </p>
                <pre className="bg-slate-950 text-slate-50 p-4 rounded-lg overflow-x-auto text-sm">
{`"vars": {
  // Paste the Gateway URL from Step 1 here
  "CF_AI_BASE_URL": "https://gateway.ai.cloudflare.com/v1/YOUR_ACCOUNT/YOUR_GATEWAY/openai",
  // Paste your OpenAI key from Step 2 here
  "CF_AI_API_KEY": "sk-proj-..."
}`}
                </pre>
                <Alert variant="destructive" className="mt-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Important</AlertTitle>
                  <AlertDescription>
                    Ensure the URL ends with <code>/openai</code>. If you copy the generic gateway URL, append <code>/openai</code> to it manually.
                  </AlertDescription>
                </Alert>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="step-4">
              <AccordionTrigger>Step 4: Deploy</AccordionTrigger>
              <AccordionContent className="space-y-4 text-muted-foreground">
                <p>
                  Finally, push your code to Cloudflare Workers.
                </p>
                <pre className="bg-muted px-2 py-1 rounded text-sm inline-block">
                  bun run deploy
                </pre>
                <p>
                  This command builds your frontend and uploads the worker code to the "Workers & Pages" section of your dashboard.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
        {/* Troubleshooting */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight">Troubleshooting</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Error Code 2001</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                This usually means the AI Gateway URL is missing the provider suffix. Make sure your <code>CF_AI_BASE_URL</code> ends in <code>/openai</code>.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">"Invalid API Key"</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                You might have put your Cloudflare API Token instead of the OpenAI Key. <code>CF_AI_API_KEY</code> must be the key starting with <code>sk-...</code>.
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}