import { toast } from "sonner";
/**
 * Generates a standalone HTML file content that wraps the provided React code.
 * It includes CDN links for React, ReactDOM, Babel (for JSX), and Tailwind CSS.
 */
export function generateStandaloneHtml(code: string): string {
  // We need to strip the 'import' statements and 'render' calls for the standalone version
  // because we'll use a script tag with type="text/babel" and a custom mount point.
  // 1. Remove imports (simple regex, might need refinement for complex cases)
  let cleanCode = code.replace(/import\s+.*?;/g, '');
  // 2. Remove the specific render(<App />) or render(<Component />) calls we added for react-live
  cleanCode = cleanCode.replace(/render\s*\(\s*<.*?>\s*\)\s*;?/g, '');
  // 3. Ensure there is a component to render. 
  // We assume the code defines 'App' or 'Component' as default export or just a function.
  // We will append a mount script at the end.
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Lumina Architect Export</title>
    <!-- Tailwind CSS -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        border: "hsl(var(--border))",
                        input: "hsl(var(--input))",
                        ring: "hsl(var(--ring))",
                        background: "hsl(var(--background))",
                        foreground: "hsl(var(--foreground))",
                        primary: {
                            DEFAULT: "hsl(var(--primary))",
                            foreground: "hsl(var(--primary-foreground))",
                        },
                        secondary: {
                            DEFAULT: "hsl(var(--secondary))",
                            foreground: "hsl(var(--secondary-foreground))",
                        },
                        destructive: {
                            DEFAULT: "hsl(var(--destructive))",
                            foreground: "hsl(var(--destructive-foreground))",
                        },
                        muted: {
                            DEFAULT: "hsl(var(--muted))",
                            foreground: "hsl(var(--muted-foreground))",
                        },
                        accent: {
                            DEFAULT: "hsl(var(--accent))",
                            foreground: "hsl(var(--accent-foreground))",
                        },
                        popover: {
                            DEFAULT: "hsl(var(--popover))",
                            foreground: "hsl(var(--popover-foreground))",
                        },
                        card: {
                            DEFAULT: "hsl(var(--card))",
                            foreground: "hsl(var(--card-foreground))",
                        },
                    },
                    borderRadius: {
                        lg: "var(--radius)",
                        md: "calc(var(--radius) - 2px)",
                        sm: "calc(var(--radius) - 4px)",
                    },
                }
            }
        }
    </script>
    <style>
        :root {
            --background: 0 0% 100%;
            --foreground: 222.2 84% 4.9%;
            --card: 0 0% 100%;
            --card-foreground: 222.2 84% 4.9%;
            --popover: 0 0% 100%;
            --popover-foreground: 222.2 84% 4.9%;
            --primary: 222.2 47.4% 11.2%;
            --primary-foreground: 210 40% 98%;
            --secondary: 210 40% 96.1%;
            --secondary-foreground: 222.2 47.4% 11.2%;
            --muted: 210 40% 96.1%;
            --muted-foreground: 215.4 16.3% 46.9%;
            --accent: 210 40% 96.1%;
            --accent-foreground: 222.2 47.4% 11.2%;
            --destructive: 0 84.2% 60.2%;
            --destructive-foreground: 210 40% 98%;
            --border: 214.3 31.8% 91.4%;
            --input: 214.3 31.8% 91.4%;
            --ring: 222.2 84% 4.9%;
            --radius: 0.5rem;
        }
        .dark {
            --background: 222.2 84% 4.9%;
            --foreground: 210 40% 98%;
            --card: 222.2 84% 4.9%;
            --card-foreground: 210 40% 98%;
            --popover: 222.2 84% 4.9%;
            --popover-foreground: 210 40% 98%;
            --primary: 210 40% 98%;
            --primary-foreground: 222.2 47.4% 11.2%;
            --secondary: 217.2 32.6% 17.5%;
            --secondary-foreground: 210 40% 98%;
            --muted: 217.2 32.6% 17.5%;
            --muted-foreground: 215 20.2% 65.1%;
            --accent: 217.2 32.6% 17.5%;
            --accent-foreground: 210 40% 98%;
            --destructive: 0 62.8% 30.6%;
            --destructive-foreground: 210 40% 98%;
            --border: 217.2 32.6% 17.5%;
            --input: 217.2 32.6% 17.5%;
            --ring: 212.7 26.8% 83.9%;
        }
        body {
            font-family: 'Inter', sans-serif;
        }
    </style>
    <!-- React & ReactDOM -->
    <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <!-- Babel for JSX -->
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <!-- Lucide Icons -->
    <script src="https://unpkg.com/lucide@latest"></script>
</head>
<body class="bg-background text-foreground min-h-screen">
    <div id="root"></div>
    <script type="text/babel">
        const { useState, useEffect, useRef, useMemo, useCallback } = React;
        // Mock Shadcn UI components for standalone export
        // In a real production app, you'd bundle these or link to a CDN that hosts them.
        // For this demo, we'll provide basic implementations or just pass-throughs with styles.
        const Button = ({ className, variant = "default", size = "default", ...props }) => {
            const variants = {
                default: "bg-primary text-primary-foreground hover:bg-primary/90",
                destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
                secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
                ghost: "hover:bg-accent hover:text-accent-foreground",
                link: "text-primary underline-offset-4 hover:underline",
            };
            const sizes = {
                default: "h-10 px-4 py-2",
                sm: "h-9 rounded-md px-3",
                lg: "h-11 rounded-md px-8",
                icon: "h-10 w-10",
            };
            return <button className={\`inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 \${variants[variant]} \${sizes[size]} \${className}\`} {...props} />;
        };
        const Card = ({ className, ...props }) => <div className={\`rounded-lg border bg-card text-card-foreground shadow-sm \${className}\`} {...props} />;
        const CardHeader = ({ className, ...props }) => <div className={\`flex flex-col space-y-1.5 p-6 \${className}\`} {...props} />;
        const CardTitle = ({ className, ...props }) => <h3 className={\`text-2xl font-semibold leading-none tracking-tight \${className}\`} {...props} />;
        const CardDescription = ({ className, ...props }) => <p className={\`text-sm text-muted-foreground \${className}\`} {...props} />;
        const CardContent = ({ className, ...props }) => <div className={\`p-6 pt-0 \${className}\`} {...props} />;
        const CardFooter = ({ className, ...props }) => <div className={\`flex items-center p-6 pt-0 \${className}\`} {...props} />;
        const Input = ({ className, ...props }) => <input className={\`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 \${className}\`} {...props} />;
        // Add more mock components as needed for the export to look decent
        const Badge = ({ className, variant = "default", ...props }) => {
             const variants = {
                default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
                secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
                destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
                outline: "text-foreground",
            };
            return <div className={\`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 \${variants[variant]} \${className}\`} {...props} />;
        };
        // Lucide Icons Wrapper
        const LucideIcon = ({ name, ...props }) => {
            // In standalone, we might need to use the global lucide object
            // But for React, we can try to find it if available or fallback
            return <i data-lucide={name} {...props}></i>;
        };
        // --- USER GENERATED CODE STARTS HERE ---
        ${cleanCode}
        // --- USER GENERATED CODE ENDS HERE ---
        // Mount logic
        const root = ReactDOM.createRoot(document.getElementById('root'));
        // Try to find the main component
        let MainComponent = null;
        if (typeof App !== 'undefined') MainComponent = App;
        else if (typeof Component !== 'undefined') MainComponent = Component;
        if (MainComponent) {
            root.render(<MainComponent />);
        } else {
            root.render(<div className="p-4 text-red-500">Could not find App or Component to render.</div>);
        }
        // Initialize Lucide icons after render
        setTimeout(() => {
            if (window.lucide) window.lucide.createIcons();
        }, 100);
    </script>
</body>
</html>`;
}
export function downloadProject(code: string, filename = "index.html") {
  try {
    const htmlContent = generateStandaloneHtml(code);
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Project exported successfully!");
  } catch (error) {
    console.error("Export failed:", error);
    toast.error("Failed to export project.");
  }
}