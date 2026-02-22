# Lumina Architect - AI Powered Web Builder

[aureliabutton]

**Lumina Architect** is a sophisticated, dual-mode web development platform that merges the power of Generative AI with granular manual control. It allows users to generate complete, responsive, and visually stunning single-page websites simply by describing them in natural language.

The application features a split-screen interface: on the left, an intelligent AI chat assistant (powered by Cloudflare Agents and Gemini/OpenAI) that understands design intent and generates React/Tailwind code; on the right, a live, interactive preview of the generated website alongside a fully functional code editor for manual refinements.

## Key Features

- **AI Architect Agent:** A specialized agent that interprets user prompts and outputs valid, renderable React component code.
- **Live Preview Engine:** A sandboxed environment that instantly renders generated code, allowing users to see changes in real-time.
- **Code Studio:** An integrated Monaco Editor with syntax highlighting for direct code manipulation.
- **Version History:** Automatically saves versions of the website as you iterate, allowing rollback to previous designs.
- **Responsive Design Testing:** Built-in tools to view the site in mobile, tablet, and desktop viewports.
- **Persistent State:** Leverages Cloudflare Durable Objects to persist conversation context and project state.

## Technology Stack

- **Frontend:** React, Vite, Tailwind CSS, Framer Motion
- **UI Components:** Shadcn/UI, Radix UI, Lucide React
- **Editor & Preview:** `@monaco-editor/react`, `react-live`
- **Backend/AI:** Cloudflare Workers, Cloudflare Agents SDK (Durable Objects), OpenAI/Gemini Integration
- **State Management:** Zustand, Immer
- **Protocol:** Model Context Protocol (MCP) for server integration

## Prerequisites

- [Bun](https://bun.sh/) (v1.0.0 or higher)
- [Cloudflare Account](https://dash.cloudflare.com/) (for deployment and AI Gateway)

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/your-username/lumina-architect.git
   cd lumina-architect
   ```

2. **Install dependencies**

   ```bash
   bun install
   ```

3. **Configure Environment Variables**

   Update `wrangler.jsonc` with your Cloudflare AI Gateway credentials:

   ```jsonc
   "vars": {
     "CF_AI_BASE_URL": "https://gateway.ai.cloudflare.com/v1/YOUR_ACCOUNT_ID/YOUR_GATEWAY_ID/openai",
     "CF_AI_API_KEY": "your-cloudflare-api-key"
   }
   ```

4. **Start Development Server**

   ```bash
   bun run dev
   ```

   This will start the Vite development server. The backend worker logic is proxied automatically.

## Deployment

To deploy the application to Cloudflare Workers:

[aureliabutton]

Or manually via the command line:

```bash
bun run deploy
```

This command builds the frontend assets and deploys the Worker with the configured Durable Objects.

## Architecture Overview

The application follows a `Frontend -> API -> Worker -> Agent` flow:

1.  **User Input:** User sends a prompt via the Chat Interface.
2.  **Agent Processing:** The `ChatAgent` (Durable Object) receives the message and uses the LLM to generate React code.
3.  **State Update:** The Agent stores the new code string in its state.
4.  **Frontend Sync:** The frontend receives the response and parses the code block.
5.  **Rendering:** The frontend injects this code into the Live Previewer or updates the Monaco Editor model.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.