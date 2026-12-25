import type { StimulusBlock } from "@/lib/subject-module/types";
import { SubjectDiagramSvg } from "./SubjectDiagramSvg";

interface StimulusRendererProps {
  blocks: readonly StimulusBlock[];
  compact?: boolean;
}

export function StimulusRenderer({
  blocks,
  compact = false,
}: StimulusRendererProps) {
  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      {blocks.map((block, idx) => {
        switch (block.kind) {
          case "paragraph":
            return (
              <p
                key={idx}
                className="text-sm leading-relaxed text-foreground/90"
              >
                {block.text}
              </p>
            );

          case "bullets":
            return (
              <ul
                key={idx}
                className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/90"
              >
                {block.items.map((item, bIdx) => (
                  <li key={bIdx}>{item}</li>
                ))}
              </ul>
            );

          case "formula":
            return (
              <div
                key={idx}
                className="overflow-x-auto rounded-lg border border-border bg-background px-4 py-3 font-mono text-xs leading-relaxed text-foreground sm:text-sm"
              >
                {block.lines.map((line, fIdx) => (
                  <div key={fIdx} className="whitespace-pre-wrap">
                    {line}
                  </div>
                ))}
              </div>
            );

          case "code":
            return (
              <pre
                key={idx}
                className="overflow-x-auto rounded-lg border border-border-strong bg-surface-muted px-4 py-3 font-mono text-xs leading-relaxed text-foreground sm:text-sm"
              >
                <code>{block.lines.join("\n")}</code>
              </pre>
            );

          case "table":
            return (
              <div key={idx} className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead className="bg-surface-muted text-foreground">
                    <tr>
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="border-b border-border px-3 py-2 font-semibold"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-surface">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3 py-2 font-mono text-xs text-foreground sm:text-sm"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case "diagram":
            return <SubjectDiagramSvg key={idx} spec={block.spec} />;
        }
      })}
    </div>
  );
}
