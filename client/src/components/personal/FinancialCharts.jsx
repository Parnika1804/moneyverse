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
import { formatINR } from './formatters';

function BalanceTooltip({ active, payload, label }) {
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

export default function FinancialCharts({ history = [] }) {
  // Map exact backend response values directly without frontend financial recalculation
  const balanceSeries = history.map((entry) => ({
    label: `M${entry.month}`,
    wallet: entry.breakdown?.endingWallet ?? 0,
    savings: entry.breakdown?.endingSavings ?? 0,
    debt: entry.breakdown?.endingDebt ?? 0,
  }));

  const expenseSeries = history.map((entry) => ({
    label: `M${entry.month}`,
    spending: entry.breakdown?.spendingBudget ?? 0,
    eventCost: entry.breakdown?.eventCost ?? 0,
    rentAdjustment: entry.breakdown?.priorRentAdjustmentPaid ?? 0,
    interest: entry.breakdown?.interestAccrued ?? 0,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Wallet, savings and debt Trajectory */}
      <section className="open-section">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div>
              <h3 className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
                Wallet, Savings and Debt
              </h3>
              <p className="mt-0.5 text-[0.9375rem] text-muted">Balances at the end of each month</p>
            </div>
          </div>
        </div>

        {balanceSeries.length === 0 ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-line bg-sunken px-4 text-center text-[0.8125rem] text-muted">
            Play Month 1 to see this chart.
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={balanceSeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="pfWalletGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2f7a4c" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2f7a4c" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="pfSavingsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2f7a4c" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2f7a4c" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="pfDebtGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a0311a" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a0311a" stopOpacity={0.02} />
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
                <Tooltip content={<BalanceTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="wallet"
                  name="Wallet"
                  stroke="#16181a"
                  strokeWidth={2}
                  fill="url(#pfWalletGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="savings"
                  name="Savings"
                  stroke="#2f7a4c"
                  strokeWidth={2}
                  fill="url(#pfSavingsGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="debt"
                  name="Debt"
                  stroke="#a0311a"
                  strokeWidth={2}
                  fill="url(#pfDebtGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Monthly costs Breakdown */}
      <section className="open-section">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div>
              <h3 className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">Monthly Costs</h3>
              <p className="mt-0.5 text-[0.9375rem] text-muted">
                Where Each Month’s Money Went
              </p>
            </div>
          </div>
        </div>

        {expenseSeries.length === 0 ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-line bg-sunken px-4 text-center text-[0.8125rem] text-muted">
            Play Month 1 to see where it went.
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseSeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid stroke="#e4e2dc" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" stroke="#64615a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64615a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<BalanceTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="spending" name="Spending" stackId="exp" fill="#d9d6cf" radius={[0, 0, 0, 0]} />
                <Bar dataKey="eventCost" name="Surprises" stackId="exp" fill="#a0311a" />
                <Bar dataKey="rentAdjustment" name="Rent hike" stackId="exp" fill="#e98a7f" />
                <Bar dataKey="interest" name="Loan interest" stackId="exp" fill="#6b2416" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
