import Anthropic from "@anthropic-ai/sdk";
import { FirecrawlAppV1 } from "@mendable/firecrawl-js";

const client = new Anthropic();

export async function POST(req: Request) {
  const { task } = await req.json();
  if (!task?.trim()) return new Response("Task required", { status: 400 });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));

      try {
        // Step 1: Plan search queries
        send("🔍 **Planning research strategy...**\n\n");
        const planMsg = await client.messages.create({
          model: "claude-sonnet-4-6",
          max_tokens: 300,
          messages: [{
            role: "user",
            content: `For this research task: "${task}", generate 3 specific search queries to find relevant information. Return ONLY a valid JSON array of strings with no other text: ["query1", "query2", "query3"]`
          }]
        });

        let queries: string[] = [];
        try {
          const raw = (planMsg.content[0] as { text: string }).text.trim();
          const jsonMatch = raw.match(/\[[\s\S]*\]/);
          queries = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
        } catch {
          queries = [task];
        }
        send(`Search queries: ${queries.map(q => `"${q}"`).join(", ")}\n\n`);

        // Step 2: Fetch content via Firecrawl
        const scrapedContent: string[] = [];
        const firecrawlKey = process.env.FIRECRAWL_API_KEY || "";
        const hasFirecrawl = firecrawlKey && firecrawlKey !== "placeholder_needs_real_key";

        if (hasFirecrawl) {
          const firecrawl = new FirecrawlAppV1({ apiKey: firecrawlKey });
          for (const query of queries.slice(0, 3)) {
            send(`🌐 **Searching:** ${query}\n`);
            try {
              const result = await firecrawl.search(query, { limit: 2 });
              if (result.data && result.data.length > 0) {
                result.data.forEach((item: { markdown?: string; title?: string; url?: string }) => {
                  if (item.markdown) {
                    scrapedContent.push(`### Source: ${item.title || query}\nURL: ${item.url || ""}\n\n${item.markdown.slice(0, 2500)}`);
                  }
                });
                send(`Found ${result.data.length} source(s)\n`);
              } else {
                send(`No results found\n`);
              }
            } catch {
              send(`Could not fetch results for this query\n`);
            }
          }
        } else {
          send(`⚠️ Firecrawl API key not configured — generating report from AI knowledge\n`);
          send(`*(Add FIRECRAWL_API_KEY to .env.local for live web search)*\n`);
        }

        // Step 3: Synthesize report
        send("\n\n📝 **Writing research report...**\n\n---\n\n");

        const contextNote = scrapedContent.length > 0
          ? `Web sources collected:\n\n${scrapedContent.join("\n\n---\n\n")}`
          : `No live web sources were available. Use your training knowledge to write the most accurate and up-to-date report possible.`;

        const synthStream = await client.messages.stream({
          model: "claude-sonnet-4-6",
          max_tokens: 1800,
          messages: [{
            role: "user",
            content: `Research task: "${task}"\n\n${contextNote}\n\nWrite a comprehensive, well-structured research report with these sections:\n# [Report Title]\n\n## Executive Summary\n\n## Key Findings\n\n## Detailed Analysis\n\n## Recommendations\n\n## Limitations & Caveats\n\nUse markdown formatting. Be specific with facts, names, and numbers where possible.`
          }]
        });

        for await (const chunk of synthStream) {
          if (chunk.type === "content_block_delta" && chunk.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(chunk.delta.text));
          }
        }
      } catch (e) {
        send(`\n\n**Error:** ${String(e)}`);
      }

      controller.close();
    }
  });

  return new Response(readable, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
