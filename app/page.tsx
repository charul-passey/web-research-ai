"use client";

import { useState, useRef } from "react";

const EXAMPLES = [
  "Compare the top 5 AI coding assistants in 2024",
  "Best productivity apps for remote teams",
  "Electric vehicle market analysis and top models",
  "Top JavaScript frameworks compared: React vs Vue vs Svelte",
  "Best practices for building a SaaS product from scratch",
];

function renderMarkdown(text: string) {
  return text
    .replace(/^### (.+)$/gm, '<h3 class="text-base font-bold text-gray-800 mt-4 mb-1">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-lg font-bold text-gray-900 mt-5 mb-2 border-b pb-1">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-xl font-bold text-gray-900 mt-4 mb-2">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-gray-700">$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li class="ml-4 list-decimal text-gray-700">$1</li>')
    .replace(/^---$/gm, '<hr class="my-4 border-gray-200"/>')
    .replace(/\n\n/g, '</p><p class="mb-2 text-gray-700">')
    .replace(/^(?!<[h|l|h|p])(.+)$/gm, '<p class="mb-2 text-gray-700">$1</p>');
}

export default function WebResearchAI() {
  const [task, setTask] = useState("");
  const [output, setOutput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  async function runResearch(t = task) {
    if (!t.trim() || streaming) return;
    setTask(t);
    setOutput("");
    setDone(false);
    setStreaming(true);

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: t }),
      });

      if (!res.body) throw new Error("No response body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done: d, value } = await reader.read();
        if (d) break;
        const chunk = decoder.decode(value, { stream: true });
        setOutput(prev => prev + chunk);
        if (outputRef.current) {
          outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
      }
    } catch (e) {
      setOutput(prev => prev + `\n\nError: ${String(e)}`);
    }

    setStreaming(false);
    setDone(true);
  }

  function copyReport() {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadReport() {
    const blob = new Blob([output], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white text-lg">🔬</div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Web Research AI</h1>
              <p className="text-xs text-gray-500">AI agent that researches any topic and writes a structured report</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Input card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
          <label className="block text-sm font-semibold text-gray-700 mb-2">Research task</label>
          <textarea
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
            placeholder="e.g. Compare the top 5 AI coding assistants for professional developers"
            value={task}
            onChange={e => setTask(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) runResearch(); }}
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-400">⌘+Enter to run</span>
            <button
              onClick={() => runResearch()}
              disabled={!task.trim() || streaming}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold px-5 py-2 rounded-lg text-sm transition-colors"
            >
              {streaming ? "Researching..." : "Start Research"}
            </button>
          </div>

          {/* Example chips */}
          <div className="mt-4">
            <p className="text-xs text-gray-400 mb-2">Try an example:</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map(ex => (
                <button
                  key={ex}
                  onClick={() => runResearch(ex)}
                  disabled={streaming}
                  className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full border border-blue-200 transition-colors disabled:opacity-50"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Output panel */}
        {(output || streaming) && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-700">Research Report</span>
                {streaming && (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-blue-600">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                    LIVE
                  </span>
                )}
                {done && <span className="text-xs text-green-600 font-medium">✓ Complete</span>}
              </div>
              {done && (
                <div className="flex gap-2">
                  <button onClick={copyReport}
                    className="text-xs bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 px-3 py-1.5 rounded-lg transition-colors">
                    {copied ? "Copied!" : "Copy"}
                  </button>
                  <button onClick={downloadReport}
                    className="text-xs bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 px-3 py-1.5 rounded-lg transition-colors">
                    Download .md
                  </button>
                  <button onClick={() => { setOutput(""); setDone(false); setTask(""); }}
                    className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors">
                    New Research
                  </button>
                </div>
              )}
            </div>
            <div
              ref={outputRef}
              className="p-6 max-h-[600px] overflow-y-auto font-mono text-sm text-gray-700 whitespace-pre-wrap leading-relaxed"
            >
              {output}
              {streaming && <span className="inline-block w-2 h-4 bg-blue-500 ml-0.5 animate-pulse" />}
            </div>
          </div>
        )}

        {/* How it works */}
        {!output && !streaming && (
          <div className="grid grid-cols-3 gap-4 mt-4">
            {[
              { icon: "🧠", title: "Plans queries", desc: "Breaks your task into targeted search queries" },
              { icon: "🌐", title: "Fetches sources", desc: "Uses Firecrawl to pull live web content" },
              { icon: "📝", title: "Writes report", desc: "Synthesizes findings into a structured report" },
            ].map(s => (
              <div key={s.title} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <div className="text-2xl mb-2">{s.icon}</div>
                <div className="text-sm font-semibold text-gray-800 mb-1">{s.title}</div>
                <div className="text-xs text-gray-500">{s.desc}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
