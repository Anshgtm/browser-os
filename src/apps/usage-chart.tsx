export function UsageChart({ values, label, max }: { values: number[]; label: string; max: number }) {
  const scale = Math.max(1, max, ...values);
  return <div className="usage-chart" role="img" aria-label={label}>
    {values.map((value, index) => <i key={index} style={{ height: Math.max(2, value * 100 / scale) + '%' }} />)}
  </div>;
}
