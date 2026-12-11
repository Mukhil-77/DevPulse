type Day = { date: string; count: number };

export function Heat({ days }: { days: Day[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const pad = new Date(days[0].date).getUTCDay();
  return (
    <div className="heat" role="img" aria-label="Contribution heatmap">
      {Array.from({ length: pad }, (_, i) => <i key={"p" + i} style={{ visibility: "hidden" }} />)}
      {days.map((d) => <i key={d.date} title={`${d.count} on ${d.date}`} style={{ opacity: d.count ? 0.25 + (0.75 * d.count) / max : 0.1 }} />)}
    </div>
  );
}

export function Stack({ rows, colors }: { rows: { l: string; v: number[] }[]; colors: string[] }) {
  const W = 520, H = 210, L = 26, B = 24;
  const max = Math.max(1, ...rows.map((r) => r.v.reduce((a, b) => a + b, 0)));
  const bw = (W - L) / rows.length;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart">
      {[0, Math.round(max / 2), max].map((t) => {
        const y = H - B - (t / max) * (H - B - 8);
        return <g key={t}><line x1={L} x2={W} y1={y} y2={y} /><text x={0} y={y + 4}>{t}</text></g>;
      })}
      {rows.map((r, i) => {
        let y = H - B; const x = L + i * bw + bw * 0.2, w = bw * 0.6;
        return (
          <g key={r.l}>
            {r.v.map((v, k) => { const h = (v / max) * (H - B - 8); y -= h; return <rect key={k} x={x} y={y} width={w} height={Math.max(h, 0)} rx={2} fill={colors[k]}><title>{`${r.l}: ${v}`}</title></rect>; })}
            <text x={x + w / 2} y={H - 7} textAnchor="middle">{r.l}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Line({ pts }: { pts: { x: string; y: number }[] }) {
  const W = 520, H = 210, L = 40, B = 24;
  const ys = pts.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys, lo + 1);
  const X = (i: number) => L + (i / (pts.length - 1)) * (W - L - 8);
  const Y = (v: number) => H - B - ((v - lo) / (hi - lo)) * (H - B - 12);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trend over time">
      {[lo, hi].map((t) => <g key={t}><line x1={L} x2={W} y1={Y(t)} y2={Y(t)} /><text x={0} y={Y(t) + 4}>{t}</text></g>)}
      <polyline fill="none" stroke="var(--acc)" strokeWidth="2.5" strokeLinejoin="round" points={pts.map((p, i) => `${X(i)},${Y(p.y)}`).join(" ")} />
      {pts.map((p, i) => <circle key={i} cx={X(i)} cy={Y(p.y)} r="3.5" fill="var(--acc)"><title>{`${p.x}: ${p.y}`}</title></circle>)}
      <text x={L} y={H - 6}>{pts[0].x}</text><text x={W - 8} y={H - 6} textAnchor="end">{pts[pts.length - 1].x}</text>
    </svg>
  );
}
