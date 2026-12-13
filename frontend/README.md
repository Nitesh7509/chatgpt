# ⚡ Brain Bot — Modern AI Chat Interface (UI / UX)

A modern, responsive, real-time conversational AI UI built with **React 19**, **Vite**, **Socket.IO Client**, and **Marked**. Designed to seamlessly interface with the Express backend, Socket.IO server, BrainBot AI, and Pinecone vector database without touching backend code.

---

## 🎨 UI & UX Features

- **Obsidian Dark & Clean Light Themes**: Custom CSS design system with smooth theme transitions and persistent user preference.
- **Collapsible Responsive Sidebar**:
  - New Chat with keyboard shortcut (`⌘N` / `Ctrl+N`).
  - Search conversations filter.
  - Grouped history (Today, Yesterday, Previous 7 Days, Older).
  - Inline conversation renaming and deletion.
  - Live Socket.IO connection status indicator (Connected / Error / Standby).
  - User profile drawer with Sign In / Register and Sign Out actions.
- **Main Chat Workspace**:
  - **Hero Welcome Screen**: Featured suggestion cards with one-click prompt population.
  - **Message Stream**: Clear distinction between user questions and AI responses with timestamp, sender badge, and copy button.
  - **Full Markdown Rendering**: Formats headings, tables, blockquotes, lists, and code blocks with syntax styling.
  - **Animated Thinking Indicator**: Real-time pulsing feedback while BrainBot AI and Pinecone synthesize responses.
  - **Export to Markdown**: Download the entire conversation thread as a formatted `.md` document.
  - **Speech-to-Text Dictation**: Voice input using the browser's Web Speech API.
  - **Auto-expanding Input**: Clean textarea with `Enter` to send and `Shift + Enter` for new lines.
- **Authentication & Guest Mode**:
  - Sleek modal supporting both Sign In (`/user/login`) and Account Creation (`/user/register`).
  - Zero-barrier **Guest / Demo Mode** allowing full UI exploration even before backend is booted.
- **Vite Reverse Proxy**: Automatically proxies `/user`, `/chat`, and `/socket.io` to `http://localhost:3000` to prevent CORS issues and preserve HTTP-only authentication cookies.

---

## 🚀 How to Run the Frontend

1. Open your terminal in the `frontend` folder:
   ```bash
   cd frontend
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser at:
   ```
   http://localhost:5173
   ```
