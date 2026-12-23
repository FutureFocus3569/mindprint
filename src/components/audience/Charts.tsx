import type { Row } from "@/lib/audience/data";

export const num = (n: number) => n.toLocaleString("en-NZ");
const pct = (n: number, of: number) => (of > 0 ? `${n / of < 0.01 ? "under 1" : Math.round((100 * n) / of)}%` : "");

/** Horizontal bars, one colour, every bar labelled with its number. */
export function Bars({ rows, of, label }: { rows: Row[]; of: number; label: string }) {
  const max = Math.max(...rows.map((r) => r.n), 1);
  return (
    <ul aria-label={label} className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.key} className="flex flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3 text-[15px]">
            <span>{r.label}</span>
            <span className="shrink-0 tabular-nums text-ink-quiet">
              {num(r.n)} <span className="text-sm text-ink-faint">{pct(r.n, of)}</span>
            </span>
          </span>
          <span aria-hidden="true" className="block h-2.5 rounded-r bg-[#b98a12]" style={{ width: `${Math.max((100 * r.n) / max, 0.75)}%` }} />
        </li>
      ))}
    </ul>
  );
}

export type Column = { key: string; label: string; short: string; n: number };

/** Upright columns over time. Hover or tab to a column for its number; the same numbers are in the table below. */
export function Columns({ data, what }: { data: Column[]; what: string }) {
  const max = Math.max(...data.map((d) => d.n), 1);
  return (
    <figure className="flex flex-col gap-2">
      <p className="text-xs text-ink-faint">Highest: {num(Math.max(...data.map((d) => d.n), 0))}</p>
      <div className="flex h-36 items-end gap-0.5 border-b border-line-strong">
        {data.map((d, i) => (
          <span key={d.key} tabIndex={0} aria-label={`${d.label}: ${num(d.n)} ${what}`} className="group relative flex h-full flex-1 items-end justify-center outline-offset-2">
            <span className="block w-full max-w-10 rounded-t bg-[#b98a12] group-hover:bg-ink group-focus:bg-ink" style={{ height: `${(100 * d.n) / max}%` }} />
            <span
              className={`pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs text-white group-hover:block group-focus:block ${i < data.length / 3 ? "left-0" : i > (2 * data.length) / 3 ? "right-0" : ""}`}
            >
              {d.label}: {num(d.n)}
            </span>
          </span>
        ))}
      </div>
      <p aria-hidden="true" className="flex justify-between text-xs text-ink-faint">
        <span>{data[0]?.short}</span>
        <span>{data.at(-1)?.short}</span>
      </p>
      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer content-center text-ink-quiet">See the numbers</summary>
        <table className="w-full max-w-sm text-left">
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-b border-line">
                <th scope="row" className="py-1.5 font-normal">{d.label}</th>
                <td className="py-1.5 text-right tabular-nums">{num(d.n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
