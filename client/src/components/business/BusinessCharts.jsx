import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '../personal/formatters';

function BusinessChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-line bg-sunken px-3.5 py-2.5 shadow-xl ">
      <p className="num text-[0.75rem] text-muted">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-4 text-[0.8125rem]">
            <span style={{ color: item.color }}>{item.name}</span>
            <span className="num font-semibold text-ink">{formatINR(item.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BusinessCharts({ history = [] }) {
  // Directly render backend-returned weekly breakdown metrics (zero client math)
  const cashProfitSeries = history.map((entry) => ({
    label: `W${entry.week}`,
    remainingCash: entry.breakdown?.remainingCash ?? 0,
    profit: entry.breakdown?.profit ?? 0,
  }));

  const revExpSeries = history.map((entry) => ({
    label: `W${entry.week}`,
    revenue: entry.breakdown?.revenue ?? 0,
    expenses: entry.breakdown?.expenses ?? 0,
    marketingCost: entry.breakdown?.marketingCost ?? 0,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Cash Balance & Weekly Profit */}
      <section className="open-section">
        <div className="flex items-center gap-2.5">
          <div>
            <h3 className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
              Cash and Weekly Profit
            </h3>
            <p className="mt-0.5 text-[0.9375rem] text-muted">Cash in hand and profit each week</p>
          </div>
        </div>

        {cashProfitSeries.length === 0 ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-line bg-sunken px-4 text-center text-[0.8125rem] text-muted">
            Play Week 1 to see this chart.
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashProfitSeries} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                <defs>
                  <linearGradient id="bizCashGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2f7a4c" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2f7a4c" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="bizProfitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2f7a4c" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2f7a4c" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e4e2dc" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" stroke="#64615a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64615a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<BusinessChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="remainingCash"
                  name="Cash"
                  stroke="#2f7a4c"
                  strokeWidth={2}
                  fill="url(#bizCashGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  name="Weekly profit"
                  stroke="#2f7a4c"
                  strokeWidth={2}
                  fill="url(#bizProfitGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Revenue vs Expenses */}
      <section className="open-section">
        <div className="flex items-center gap-2.5">
          <div>
            <h3 className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
              Revenue and Costs Each Week
            </h3>
            <p className="mt-0.5 text-[0.9375rem] text-muted">Money in against money out</p>
          </div>
        </div>

        {revExpSeries.length === 0 ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-line bg-sunken px-4 text-center text-[0.8125rem] text-muted">
            Play Week 1 to see this chart.
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revExpSeries} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                <CartesianGrid stroke="#e4e2dc" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" stroke="#64615a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64615a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<BusinessChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="revenue" name="Revenue" fill="#2f7a4c" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Costs" fill="#e98a7f" radius={[4, 4, 0, 0]} />
                <Bar dataKey="marketingCost" name="Marketing" fill="#b9b5ad" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
