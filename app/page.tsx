"use client";
import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const EXAMPLES = [
  "Compare top 5 AI coding assistants",
  "Best tools for remote teams",
  "EV market trends 2024",
  "Top JS frameworks compared",
  "Best practices for SaaS from scratch",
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
    .replace(/^(?!<[h|l|p])(.+)$/gm, '<p class="mb-2 text-gray-700">$1</p>');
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
        if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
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
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-2">
          <span>🔍</span>
          <span className="text-lg font-semibold text-gray-900">Web Research AI</span>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Web Research AI</h1>
          <p className="text-gray-500 mt-1">AI agent that researches any topic and writes a structured report</p>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <textarea
              className="w-full border rounded-md p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="e.g. Compare the top 5 AI coding assistants for professional developers"
              value={task}
              onChange={e => setTask(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) runResearch(); }}
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">⌘+Enter to run</span>
              <Button onClick={() => runResearch()} disabled={!task.trim() || streaming}>
                {streaming ? "Researching..." : "Start Research"}
              </Button>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-2">Try an example:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map(ex => (
                  <button
                    key={ex}
                    onClick={() => runResearch(ex)}
                    disabled={streaming}
                    className="text-xs text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-full transition-colors border border-gray-200 disabled:opacity-50"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {!output && !streaming && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: "🧠", title: "Plans queries", desc: "Breaks your task into targeted search queries" },
              { icon: "🌐", title: "Fetches sources", desc: "Uses Firecrawl to pull live web content" },
              { icon: "📝", title: "Writes report", desc: "Synthesizes findings into a structured report" },
            ].map(s => (
              <Card key={s.title}>
                <CardContent className="pt-5 text-center">
                  <div className="text-2xl mb-2">{s.icon}</div>
                  <div className="text-sm font-semibold text-gray-800 mb-1">{s.title}</div>
                  <div className="text-xs text-gray-500">{s.desc}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {(output || streaming) && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base">Research Report</CardTitle>
                  {streaming && (
                    <Badge variant="outline" className="text-xs text-red-600 border-red-300 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse inline-block" />
                      Live
                    </Badge>
                  )}
                  {done && <span className="text-xs text-green-600 font-medium">✓ Complete</span>}
                </div>
                {done && (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={copyReport}>
                      {copied ? "Copied!" : "Copy"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={downloadReport}>
                      Download .md
                    </Button>
                    <Button size="sm" onClick={() => { setOutput(""); setDone(false); setTask(""); }}>
                      New Research
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div
                ref={outputRef}
                className="max-h-[600px] overflow-y-auto text-sm text-gray-700 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(output) }}
              />
              {streaming && <span className="inline-block w-2 h-4 bg-gray-400 ml-0.5 animate-pulse align-middle" />}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
