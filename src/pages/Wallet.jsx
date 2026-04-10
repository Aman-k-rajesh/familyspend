import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function Wallet() {
  const [topups, setTopups] = useState([])
  const [expenses, setExpenses] = useState([])
  const [members, setMembers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1)
  const [filterYear, setFilterYear] = useState(new Date().getFullYear())
  const [loading, setLoading] = useState(true)

  const [form, setForm] = useState({
    from_member_id: '', to_member_id: '', amount: '',
    note: '', date: format(new Date(), 'yyyy-MM-dd'),
  })

  useEffect(() => { fetchData() }, [filterMonth, filterYear])

  async function fetchData() {
    setLoading(true)
    const start = `${filterYear}-${String(filterMonth).padStart(2, '0')}-01`
    const endDate = new Date(filterYear, filterMonth, 0)
    const end = format(endDate, 'yyyy-MM-dd')

    try {
      const [{ data: membersData }, { data: topupsData }, { data: expData }] = await Promise.all([
        supabase.from('members').select('*').order('name'),
        supabase.from('wallet_topups').select('*, from:from_member_id(name,avatar_color), to:to_member_id(name,avatar_color)')
          .gte('date', start).lte('date', end).order('date', { ascending: false }),
        supabase.from('expenses').select('amount,member_id').gte('date', start).lte('date', end),
      ])

      setMembers(membersData || [])
      setTopups(topupsData || [])
      setExpenses(expData || [])
    } finally {
      setLoading(false)
    }
  }

  async function handleAdd() {
    if (!form.to_member_id || !form.amount) return alert('Select recipient and amount')
    await supabase.from('wallet_topups').insert({
      from_member_id: form.from_member_id || null,
      to_member_id: form.to_member_id,
      amount: parseFloat(form.amount),
      note: form.note,
      date: form.date,
    })
    setShowModal(false)
    setForm({ from_member_id: '', to_member_id: '', amount: '', note: '', date: format(new Date(), 'yyyy-MM-dd') })
    fetchData()
  }

  async function deleteTopup(id) {
    if (!confirm('Delete this entry?')) return
    await supabase.from('wallet_topups').delete().eq('id', id)
    fetchData()
  }

  const totalIn = topups.reduce((s, t) => s + Number(t.amount), 0)
  const totalOut = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const balance = totalIn - totalOut

  // Per member wallet
  const memberWallet = members.map(m => {
    const received = topups.filter(t => t.to_member_id === m.id).reduce((s, t) => s + Number(t.amount), 0)
    const spent = expenses.filter(e => e.member_id === m.id).reduce((s, e) => s + Number(e.amount), 0)
    return { ...m, received, spent, balance: received - spent }
  }).filter(m => m.received > 0 || m.spent > 0)

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <div className="page-title">Wallet</div>
            <div className="page-sub">Track money received and balance</div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Money</button>
        </div>
      </div>

      {/* Month filter */}
      <div className="card mb-4">
        <div className="flex items-center gap-3">
          <select className="form-select" style={{ width: 'auto' }} value={filterMonth} onChange={e => setFilterMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={filterYear} onChange={e => setFilterYear(Number(e.target.value))}>
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid mb-4">
        <div className="stat-card green">
          <div className="stat-icon">⬆</div>
          <div className="stat-label">Total Received</div>
          <div className="stat-value" style={{ color: 'var(--accent3)' }}>₹{totalIn.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon">⬇</div>
          <div className="stat-label">Total Spent</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>₹{totalOut.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon">◈</div>
          <div className="stat-label">Net Balance</div>
          <div className="stat-value" style={{ color: balance >= 0 ? 'var(--accent3)' : 'var(--danger)' }}>
            {balance < 0 ? '−' : ''}₹{Math.abs(balance).toLocaleString('en-IN')}
          </div>
          <div className="stat-sub">{balance < 0 ? 'Overspent this month' : 'Remaining'}</div>
        </div>
      </div>

      {/* Per-member wallet */}
      {memberWallet.length > 0 && (
        <div className="card mb-4">
          <div className="section-title">Member Wallets</div>
          <div className="flex-col gap-3">
            {memberWallet.map(m => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="expense-avatar" style={{ background: m.avatar_color }}>
                  {m.name[0].toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>
                    Received: <span style={{ color: 'var(--accent3)' }}>₹{m.received.toLocaleString('en-IN')}</span>
                    {' · '}
                    Spent: <span style={{ color: 'var(--danger)' }}>₹{m.spent.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 16, color: m.balance >= 0 ? 'var(--accent3)' : 'var(--danger)' }}>
                  {m.balance < 0 ? '−' : '+'}₹{Math.abs(m.balance).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Topup history */}
      <div className="card">
        <div className="section-title">Money Received Log</div>
        {loading ? (
          <div className="empty-state"><div className="spin" style={{ fontSize: 24 }}>◌</div></div>
        ) : topups.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">💸</div>
            <div className="empty-state-text">No money received this month</div>
          </div>
        ) : (
          <div className="expense-list">
            {topups.map(t => (
              <div key={t.id} className="expense-row">
                <div className="expense-avatar" style={{ background: t.to?.avatar_color || '#4ade80', color: '#000' }}>
                  {(t.to?.name || '?')[0].toUpperCase()}
                </div>
                <div className="expense-info">
                  <div className="expense-title">
                    {t.from ? `${t.from.name} → ${t.to?.name}` : `Added to ${t.to?.name}'s wallet`}
                  </div>
                  <div className="expense-meta">
                    {format(parseISO(t.date), 'd MMM yyyy')}
                    {t.note && ` · ${t.note}`}
                  </div>
                </div>
                <div className="expense-amount income">+₹{Number(t.amount).toLocaleString('en-IN')}</div>
                <button className="btn-icon" style={{ fontSize: 13 }} onClick={() => deleteTopup(t.id)}>🗑</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-title">Add Money to Wallet</div>

            <div className="form-group">
              <label className="form-label">Given By (optional)</label>
              <select className="form-select" value={form.from_member_id} onChange={e => setForm(f => ({ ...f, from_member_id: e.target.value }))}>
                <option value="">External / Unknown</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <div className="text-xs text-muted mt-2">e.g. select your father if he gave you money</div>
            </div>

            <div className="form-group">
              <label className="form-label">Received By *</label>
              <select className="form-select" value={form.to_member_id} onChange={e => setForm(f => ({ ...f, to_member_id: e.target.value }))}>
                <option value="">Select member</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Amount (₹) *</label>
                <input className="form-input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Note</label>
              <input className="form-input" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="e.g. Monthly allowance from Dad" />
            </div>

            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Add to Wallet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
