import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../../utils/cn.js';

/**
 * AI 답변처럼 마크다운으로 오는 텍스트를 미리보기 형태로 보여 줍니다.
 * - 원문 HTML은 실행하지 않고 글자로만 표시합니다 (dangerouslySetInnerHTML 사용 안 함)
 * - 링크는 http(s)/mailto만 허용하고 새 탭에서 열며, 이미지는 불러오지 않고 설명 글자만 보여 줍니다
 * - 한 줄 바꿈(\n)은 그대로 줄바꿈으로 보여 줍니다
 * - 페이지 제목(h1)은 이미 있으므로 마크다운 제목은 h3·h4로 낮춰 그립니다
 *
 * 사용 예: <MarkdownContent>{message.text}</MarkdownContent>
 */
const isBlockCode = (className, children) => /language-/.test(className ?? '') || String(children).includes('\n');

const components = {
  h1: ({ children }) => <h3 className="text-button-lg font-bold">{children}</h3>,
  h2: ({ children }) => <h3 className="text-button-lg font-semibold">{children}</h3>,
  h3: ({ children }) => <h4 className="text-body font-semibold">{children}</h4>,
  h4: ({ children }) => <h4 className="text-body font-semibold">{children}</h4>,
  h5: ({ children }) => <h4 className="text-body font-semibold">{children}</h4>,
  h6: ({ children }) => <h4 className="text-body font-semibold">{children}</h4>,
  p: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ start, children }) => <ol start={start} className="list-decimal space-y-1 pl-5">{children}</ol>,
  li: ({ children }) => <li className="whitespace-pre-line">{children}</li>,
  a: ({ href, children }) =>
    href ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline underline-offset-2 hover:text-primary-strong"
      >
        {children}
      </a>
    ) : (
      <span>{children}</span> // 허용되지 않은 주소(javascript: 등)는 링크로 만들지 않음
    ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-primary-disabled pl-3 text-fg-muted">{children}</blockquote>
  ),
  hr: () => <hr className="border-border" />,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-label">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-border bg-surface px-2 py-1.5 text-left font-semibold">{children}</th>,
  td: ({ children }) => <td className="border border-border px-2 py-1.5 align-top">{children}</td>,
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-control bg-surface p-3 text-label leading-normal">{children}</pre>
  ),
  code: ({ className, children }) =>
    isBlockCode(className, children) ? (
      <code className={cn('font-mono', className)}>{children}</code>
    ) : (
      <code className="rounded-tag bg-surface px-1 py-0.5 font-mono text-label">{children}</code>
    ),
  img: ({ alt }) => (alt ? <span>{alt}</span> : null),
};

export default function MarkdownContent({ children, className }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
