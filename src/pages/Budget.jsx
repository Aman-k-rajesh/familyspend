import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { format, startOfMonth, endOfMonth } from 'date-fns'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function Budget() {
  const [budgets, setBudgets] = useState([])
  const [monthlySpend, setMonthlySpend] = useState({})
  const [editing, setEditing] = useState(null) // { month, year }
  const [inputAmount, setInputAmount] = useState('')
  const [loading, setLoading] = useState(true)
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => { fetchData() }, [year])

  async function fetchData() {
    setLoading(true)
    try {
      const [{ data: budgetData }, { data: expData }] = await Promise.all([
        supabase.from('budgets').select('*').eq('year', year).order('month'),
        supabase.from('expenses').select('amount,date')
          .gte('date', `${year}-01-01`)
          .lte('date', `${year}-12-31`),
      ])

      setBudgets(budgetData || [])

      // Group spend by month
      const byMonth = {}
      ;(expData || []).forEach(e => {
        const m = parseInt(e.date.split('-')[1])
        byMonth[m] = (byMonth[m] || 0) + Number(e.amount)
      })
      setMonthlySpend(byMonth)
    } finally {
      setLoading(false)
    }
  }

  async function saveBudget(month, year, amount) {
    await supabase.from('budgets').upsert({ month, year, amount: parseFloat(amount) }, { onConflict: 'month,year' })
    setEditing(null)
    fetchData()
  }

  async function deleteBudget(month, year) {
    if (!confirm('Remove budget for this month?')) return
    await supabase.from('budgets').delete().eq('month', month).eq('year', year)
    fetchData()
  }

  const totalBudget = budgets.reduce((s, b) => s + Number(b.amount), 0)
  const totalSpent = Object.values(monthlySpend).reduce((s, v) => s + v, 0)

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <div className="page-title">Budget</div>
            <div className="page-sub">Set monthly spending limits</div>
          </div>
          <select className="form-select" style={{ width: 'auto' }} value={year} onChange={e => setYear(Number(e.target.value))}>
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="stats-grid mb-4">
        <div className="stat-card amber">
          <div className="stat-label">Total Budgeted ({year})</div>
          <div className="stat-value">₹{totalBudget.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Total Spent ({year})</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>₹{totalSpent.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">Surplus / Deficit</div>
          <div className="stat-value" style={{ color: totalBudget - totalSpent >= 0 ? 'var(--accent3)' : 'var(--danger)' }}>
            ₹{Math.abs(totalBudget - totalSpent).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state"><div className="spin" style={{ fontSize: 24 }}>◌</div></div>
        ) : (
          <div className="flex-col gap-3">
            {MONTHS.map((monthName, idx) => {
              const month = idx + 1
              const budget = budgets.find(b => b.month === month)
              const spent = monthlySpend[month] || 0
              const pct = budget ? Math.min((spent / budget.amount) * 100, 100) : 0
              const over = budget && spent > budget.amount
              const isEditing = editing?.month === month && editing?.year === year
              const isCurrentMonth = month === new Date().getMonth() + 1 && year === new Date().getFullYear()

              return (
                <div key={month} style={{ padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span style={{ fontWeight: 600, fontSize: 14, color: isCurrentMonth ? 'var(--accent)' : 'var(--text)' }}>
                        {monthName} {isCurrentMonth && '← Now'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span style={{ fontSize: 13, color: 'var(--text2)' }}>
                        Spent: <strong style={{ color: 'var(--danger)' }}>₹{spent.toLocaleString('en-IN')}</strong>
                      </span>
                      {budget && (
                        <span style={{ fontSize: 13, color: 'var(--text2)' }}>
                          Budget: <strong style={{ color: 'var(--accent)' }}>₹{Number(budget.amount).toLocaleString('en-IN')}</strong>
                        </span>
                      )}
                      {isEditing ? (
                        <div className="flex gap-2 items-center">
                          <input
                            className="form-input" type="number" value={inputAmount}
                            onChange={e => setInputAmount(e.target.value)}
                            style={{ width: 120 }} placeholder="₹ amount"
                            autoFocus
                          />
                          <button className="btn btn-primary btn-sm" onClick={() => saveBudget(month, year, inputAmount)}>Save</button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>✕</button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button className="btn btn-secondary btn-sm" onClick={() => { setEditing({ month, year }); setInputAmount(budget?.amount || '') }}>
                            {budget ? 'Edit' : 'Set Budget'}
                          </button>
                          {budget && <button className="btn btn-danger btn-sm" onClick={() => deleteBudget(month, year)}>✕</button>}
                        </div>
                      )}
                    </div>
                  </div>

                  {budget ? (
                    <>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{
                          width: `${pct}%`,
                          background: over ? 'var(--danger)' : pct > 75 ? 'var(--accent)' : 'var(--accent3)'
                        }} />
                      </div>
                      <div className="flex justify-between mt-2">
                        <span style={{ fontSize: 11, color: 'var(--text3)' }}>{pct.toFixed(1)}% used</span>
                        {over ? (
                          <span style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 600 }}>
                            ⚠ Over by ₹{(spent - budget.amount).toLocaleString('en-IN')}
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--accent3)' }}>
                            ₹{(budget.amount - spent).toLocaleString('en-IN')} remaining
                          </span>
                        )}
                      </div>
                    </>
                  ) : spent > 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>No budget set — ₹{spent.toLocaleString('en-IN')} spent</div>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>No budget or spending</div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
