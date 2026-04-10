import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { format, startOfMonth, endOfMonth, isToday, parseISO } from 'date-fns'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'

const CATEGORY_COLORS = {
  Food: '#fbbf24', Transport: '#60a5fa', Shopping: '#a78bfa',
  Medical: '#f87171', Entertainment: '#34d399', Utilities: '#fb923c',
  Education: '#818cf8', Other: '#94a3b8',
}

export default function Dashboard() {
  const [stats, setStats] = useState({ budget: 0, spent: 0, income: 0, todaySpent: 0 })
  const [dailyData, setDailyData] = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [recentExpenses, setRecentExpenses] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  const now = new Date()
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    try {
      const [{ data: membersData }, { data: expenses }, { data: topups }, { data: budgetData }] =
        await Promise.all([
          supabase.from('members').select('*'),
          supabase.from('expenses').select('*, members(name,avatar_color)')
            .gte('date', format(monthStart, 'yyyy-MM-dd'))
            .lte('date', format(monthEnd, 'yyyy-MM-dd'))
            .order('date', { ascending: false }),
          supabase.from('wallet_topups').select('*')
            .gte('date', format(monthStart, 'yyyy-MM-dd'))
            .lte('date', format(monthEnd, 'yyyy-MM-dd')),
          supabase.from('budgets').select('*').eq('month', now.getMonth() + 1).eq('year', now.getFullYear()).single(),
        ])

      const totalSpent = (expenses || []).reduce((s, e) => s + Number(e.amount), 0)
      const totalIncome = (topups || []).reduce((s, t) => s + Number(t.amount), 0)
      const todaySpent = (expenses || [])
        .filter(e => isToday(parseISO(e.date)))
        .reduce((s, e) => s + Number(e.amount), 0)

      setStats({
        budget: budgetData?.amount || 0,
        spent: totalSpent,
        income: totalIncome,
        todaySpent,
      })
      setMembers(membersData || [])
      setRecentExpenses((expenses || []).slice(0, 6))

      // Daily chart data (last 14 days of month)
      const byDay = {}
      ;(expenses || []).forEach(e => {
        const d = e.date
        byDay[d] = (byDay[d] || 0) + Number(e.amount)
      })
      const sorted = Object.entries(byDay).sort(([a], [b]) => a.localeCompare(b)).slice(-14)
      setDailyData(sorted.map(([date, amount]) => ({
        day: format(parseISO(date), 'd MMM'),
        amount: Number(amount.toFixed(2)),
      })))

      // Category pie
      const byCat = {}
      ;(expenses || []).forEach(e => {
        byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount)
      })
      setCategoryData(Object.entries(byCat).map(([name, value]) => ({ name, value: Number(value.toFixed(2)) })))
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const remaining = stats.income - stats.spent
  const budgetPct = stats.budget ? Math.min((stats.spent / stats.budget) * 100, 100) : 0

  // Per member spend
  const memberSpend = members.map(m => {
    const spent = recentExpenses.filter(e => e.member_id === m.id).reduce((s, e) => s + Number(e.amount), 0)
    return { ...m, spent }
  }).filter(m => m.spent > 0).sort((a, b) => b.spent - a.spent)

  if (loading) return <div className="empty-state"><div className="spin" style={{fontSize:30}}>◌</div><div className="empty-state-text mt-2">Loading dashboard…</div></div>

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <div className="page-title">Dashboard</div>
            <div className="page-sub">{format(now, 'MMMM yyyy')} overview</div>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text2)', background: 'var(--bg3)', padding: '6px 14px', borderRadius: 100, border: '1px solid var(--border)' }}>
            Today: <strong style={{ color: 'var(--danger)' }}>₹{stats.todaySpent.toLocaleString('en-IN')}</strong> spent
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card amber">
          <div className="stat-icon">💰</div>
          <div className="stat-label">Monthly Budget</div>
          <div className="stat-value">₹{stats.budget.toLocaleString('en-IN')}</div>
          {stats.budget > 0 && (
            <div className="mt-2">
              <div className="progress-bar mt-2"><div className="progress-fill" style={{ width: `${budgetPct}%`, background: budgetPct > 80 ? 'var(--danger)' : 'var(--accent)' }} /></div>
              <div className="stat-sub">{budgetPct.toFixed(1)}% used</div>
            </div>
          )}
        </div>
        <div className="stat-card green">
          <div className="stat-icon">⬆</div>
          <div className="stat-label">Total Received</div>
          <div className="stat-value" style={{ color: 'var(--accent3)' }}>₹{stats.income.toLocaleString('en-IN')}</div>
          <div className="stat-sub">in your wallet this month</div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon">⬇</div>
          <div className="stat-label">Total Spent</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>₹{stats.spent.toLocaleString('en-IN')}</div>
          <div className="stat-sub">across all categories</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon">◈</div>
          <div className="stat-label">Remaining</div>
          <div className="stat-value" style={{ color: remaining >= 0 ? 'var(--accent3)' : 'var(--danger)' }}>
            ₹{Math.abs(remaining).toLocaleString('en-IN')}
          </div>
          <div className="stat-sub">{remaining >= 0 ? 'balance in wallet' : 'overspent!'}</div>
        </div>
      </div>

      <div className="grid-2 mb-6">
        <div className="card">
          <div className="section-title">Daily Spending (This Month)</div>
          {dailyData.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📈</div><div className="empty-state-text">No expenses yet</div></div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={dailyData}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f5a623" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f5a623" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2f" />
                <XAxis dataKey="day" tick={{ fill: '#5a5860', fontSize: 11 }} />
                <YAxis tick={{ fill: '#5a5860', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1c1c20', border: '1px solid #2a2a2f', borderRadius: 8, color: '#f0ede8' }} formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, 'Spent']} />
                <Area type="monotone" dataKey="amount" stroke="#f5a623" strokeWidth={2} fill="url(#areaGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div className="section-title">Spend by Category</div>
          {categoryData.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">🥧</div><div className="empty-state-text">No data yet</div></div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1c1c20', border: '1px solid #2a2a2f', borderRadius: 8, color: '#f0ede8' }} formatter={(v) => [`₹${v.toLocaleString('en-IN')}`]} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#9994a0' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="section-title">Recent Expenses</div>
          {recentExpenses.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">🧾</div><div className="empty-state-text">No expenses this month</div></div>
          ) : (
            <div className="expense-list">
              {recentExpenses.map(e => (
                <div key={e.id} className="expense-row">
                  <div className="expense-avatar" style={{ background: e.members?.avatar_color || '#6366f1' }}>
                    {(e.members?.name || '?')[0].toUpperCase()}
                  </div>
                  <div className="expense-info">
                    <div className="expense-title">{e.title}</div>
                    <div className="expense-meta">{e.members?.name} · {format(parseISO(e.date), 'd MMM')}</div>
                  </div>
                  <div className="expense-amount">−₹{Number(e.amount).toLocaleString('en-IN')}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-title">Member Spending</div>
          {memberSpend.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">👨‍👩‍👧</div><div className="empty-state-text">No member data</div></div>
          ) : (
            <div className="flex-col gap-3">
              {memberSpend.map(m => (
                <div key={m.id}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="expense-avatar" style={{ background: m.avatar_color, width: 30, height: 30, fontSize: 12 }}>
                        {m.name[0].toUpperCase()}
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{m.name}</span>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--danger)' }}>₹{m.spent.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${(m.spent / stats.spent) * 100}%`, background: m.avatar_color }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
