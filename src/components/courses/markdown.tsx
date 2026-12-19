import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renderiza o conteúdo das aulas (markdown com tabelas). Links externos abrem em nova aba. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose prose-slate max-w-none prose-headings:font-display prose-headings:text-navy-900 prose-h2:text-xl prose-h4:text-base prose-a:text-brand-600 prose-strong:text-navy-900 prose-table:text-sm prose-th:bg-navy-50 prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2 prose-img:rounded-2xl">
      <ReactMarkdown remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">{children}</a>,
          table: ({ children }) => <div className="not-prose my-6 overflow-x-auto rounded-xl ring-1 ring-slate-200"><table className="w-full text-sm [&_td]:border-t [&_td]:border-slate-100 [&_td]:px-3 [&_td]:py-2 [&_th]:bg-navy-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold [&_th]:text-navy-800">{children}</table></div>,
        }}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
