/**
 * Extracts code blocks from a markdown string.
 * Looks for ```jsx, ```tsx, ```javascript, ```js, ```react, ```typescript, or ```ts blocks.
 */
export function extractCode(markdown: string): string | null {
  // Enhanced regex to capture various language tags or even no tag if it looks like code
  const codeBlockRegex = /```(?:jsx|tsx|javascript|js|react|typescript|ts)?\s*([\s\S]*?)\s*```/;
  const match = markdown.match(codeBlockRegex);
  if (match && match[1]) {
    return match[1].trim();
  }
  return null;
}
/**
 * Simple formatter to ensure the code is wrapped in a renderable component or export default
 * For react-live, we usually want a functional component or just JSX.
 * However, react-live's `LiveProvider` expects code that can be evaluated.
 * If the code is `export default function App() { ... }`, we might need to transform it.
 *
 * For this implementation, we'll instruct the AI to output a component named `App` or `Component`.
 * react-live handles `render(<Component />)` automatically if `noInline` is false,
 * but for complex components with hooks, `noInline={true}` and calling `render(<App/>)` is safer.
 */
export function prepareCodeForPreview(code: string): string {
  // If the code contains 'export default', we might need to strip it for some live previewers,
  // but react-live with noInline={true} handles it if we render it manually.
  // A common pattern for react-live with noInline is:
  // const App = () => { ... }; render(<App />);
  // If the code doesn't have a render statement and is a component definition, add render.
  if (!code.includes('render(')) {
    // Check if there's a component named App or Component
    if (code.match(/function\s+App\s*\(/) || code.match(/const\s+App\s*=/)) {
      return `${code}\n\nrender(<App />);`;
    }
    if (code.match(/function\s+Component\s*\(/) || code.match(/const\s+Component\s*=/)) {
      return `${code}\n\nrender(<Component />);`;
    }
    // If it's just JSX (starts with <), wrap it in render
    if (code.trim().startsWith('<')) {
      return `render(${code});`;
    }
  }
  return code;
}
export const DEFAULT_CODE = `
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Sparkles } from 'lucide-react';
function App() {
  const [count, setCount] = useState(0);
  return (
    <div className="p-8 flex flex-col items-center justify-center min-h-[400px] bg-slate-50 dark:bg-slate-950 rounded-xl">
      <Card className="w-[350px] shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-500" />
            <span>Lumina Architect</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            Welcome to your new AI-powered design studio.
            Describe what you want to build in the chat!
          </p>
          <div className="flex justify-center p-4 bg-secondary/50 rounded-lg mb-4">
            <span className="text-4xl font-bold text-primary">{count}</span>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full"
            onClick={() => setCount(c => c + 1)}
          >
            Increment Counter
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
render(<App />);
`.trim();