import { Pie, PieChart, Tooltip } from 'recharts'

export default function EnergyChart({ data, label, formatPercent }: {
  data: { name: string; value: number; fill: string }[]
  label: string
  formatPercent: (value: number) => string
}) {
  return <PieChart width={170} height={170} title={label} accessibilityLayer={false}>
    <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={80}
      stroke="var(--surface)" isAnimationActive={false} />
    <Tooltip formatter={value => typeof value === 'number' ? formatPercent(value) : undefined}
      contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      itemStyle={{ color: 'var(--ink)' }} />
  </PieChart>
}
