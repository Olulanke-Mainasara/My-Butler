import React, { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "next-view-transitions";
import { cn } from "@/lib/utils";

const components: Partial<Components> = {
  // react-markdown v10 no longer says whether code is inline, so the block
  // styles live on <pre> and reset the inline ones for the <code> inside.
  pre: ({ children }) => (
    <pre className="my-3 overflow-x-auto rounded-xl border bg-lightSurface p-4 text-[13px] leading-6 dark:bg-darkSurface [&>code]:rounded-none [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-inherit">
      {children}
    </pre>
  ),
  code: ({ className, children }) => (
    <code
      className={cn(
        "rounded-md bg-neutral-200/70 px-1.5 py-0.5 font-mono text-[0.875em] dark:bg-neutral-800",
        className,
      )}
    >
      {children}
    </code>
  ),
  p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0">{children}</p>,
  ol: ({ children }) => (
    <ol className="my-3 ml-5 list-decimal marker:text-neutral-400 first:mt-0 last:mb-0 [&_ol]:list-[lower-alpha]">
      {children}
    </ol>
  ),
  ul: ({ children }) => (
    <ul className="my-3 ml-5 list-disc marker:text-neutral-400 first:mt-0 last:mb-0 [&_ul]:list-[circle]">
      {children}
    </ul>
  ),
  li: ({ children }) => <li className="my-1 pl-1">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  a: ({ href = "", children }) => {
    const className =
      "font-medium text-brandLight underline decoration-brandLight/40 underline-offset-4 transition-colors hover:decoration-current dark:text-brandDark dark:decoration-brandDark/40";

    // Links into Drape stay in the tab; anything else opens a new one.
    if (href.startsWith("/")) {
      return (
        <Link href={href} className={className}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  },
  h1: ({ children }) => (
    <h1 className="mt-6 mb-2 text-xl font-semibold tracking-tight first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-6 mb-2 text-lg font-semibold tracking-tight first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-5 mb-1.5 text-base font-semibold first:mt-0">{children}</h3>
  ),
  h4: ({ children }) => <h4 className="mt-4 mb-1 font-semibold first:mt-0">{children}</h4>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-neutral-300 pl-4 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-xl border">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b px-3 py-2 text-left font-medium">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border-b px-3 py-2 align-top last:border-r-0">{children}</td>
  ),
  hr: () => <hr className="my-6" />,
};

// --- Streaming fade -------------------------------------------------------
//
// While a reply streams, every word is wrapped in a span that fades in when
// it mounts (.stream-word in globals.css). React keeps the spans it already
// rendered, so only words that just arrived animate; the rest stay put.
// Once the reply finishes it renders without the spans.

type HastNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const NO_FADE = new Set(["code", "pre"]);

function wrapWords(node: HastNode) {
  if (!node.children) return;
  if (node.type === "element" && NO_FADE.has(node.tagName ?? "")) return;

  node.children = node.children.flatMap((child): HastNode[] => {
    if (child.type === "text" && child.value) {
      return child.value
        .split(/(\s+)/)
        .filter(Boolean)
        .map((piece) =>
          /^\s+$/.test(piece)
            ? { type: "text", value: piece }
            : {
                type: "element",
                tagName: "span",
                properties: { className: ["stream-word"] },
                children: [{ type: "text", value: piece }],
              },
        );
    }
    wrapWords(child);
    return [child];
  });
}

function rehypeStreamFade() {
  return (tree: HastNode) => wrapWords(tree);
}

const remarkPlugins = [remarkGfm];
const streamingRehypePlugins = [rehypeStreamFade];

function NonMemoizedMarkdown({
  children,
  streaming = false,
}: {
  children: string;
  streaming?: boolean;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={remarkPlugins}
      rehypePlugins={streaming ? streamingRehypePlugins : undefined}
      components={components}
    >
      {children}
    </ReactMarkdown>
  );
}

export const Markdown = memo(
  NonMemoizedMarkdown,
  (prev, next) =>
    prev.children === next.children && prev.streaming === next.streaming,
);
