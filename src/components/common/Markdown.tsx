import ReactMarkdown from "react-markdown";

export function Markdown({ text }: { text: string }) {
  return (
    <div
      className="text-sm leading-relaxed text-text
        [&_p]:mb-2 [&_p:last-child]:mb-0
        [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5
        [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5
        [&_a]:text-primary-ink [&_a]:underline
        [&_code]:rounded [&_code]:bg-sidebar [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[13px]
        [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-[var(--radius-control)] [&_pre]:bg-sidebar [&_pre]:p-3
        [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold
        [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted"
    >
      <ReactMarkdown>{text}</ReactMarkdown>
    </div>
  );
}
