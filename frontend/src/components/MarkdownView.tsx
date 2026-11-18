import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

import "highlight.js/styles/github-dark.css";

export function MarkdownView({ content }: { content: string }) {
  return (
    <div className="md-body prose prose-zinc dark:prose-invert max-w-none prose-headings:tracking-tight prose-a:text-primary">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
        {content || "（空）"}
      </ReactMarkdown>
    </div>
  );
}
