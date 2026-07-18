import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function Markdown({ content }: { content: string }) {
  return (
    <div className="prose prose-neutral max-w-none text-[15px] leading-relaxed prose-headings:font-bold prose-h1:text-xl prose-h2:text-lg prose-h2:mt-6 prose-table:text-sm prose-pre:bg-neutral-900 prose-pre:text-neutral-100 prose-pre:rounded-xl">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
