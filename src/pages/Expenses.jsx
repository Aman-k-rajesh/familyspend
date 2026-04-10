import React, { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { scanBillWithAI } from '../lib/billScanner'
import { format, parseISO } from 'date-fns'

const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Medical', 'Entertainment', 'Utilities', 'Education', 'Other']

const BADGE_MAP = {
  Food: 'badge-food', Transport: 'badge-transport', Shopping: 'badge-shopping',
  Medical: 'badge-medical', Entertainment: 'badge-entertainment', Utilities: 'badge-utilities',
  Education: 'badge-education', Other: 'badge-other',
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function Expenses() {
  const [expenses, setExpenses] = useState([])
  const [members, setMembers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [previewImg, setPreviewImg] = useState(null)
  const [filterMember, setFilterMember] = useState('')
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1)
  const [filterYear, setFilterYear] = useState(new Date().getFullYear())
  const fileRef = useRef()

  const [form, setForm] = useState({
    member_id: '', title: '', amount: '', category: 'Food',
    date: format(new Date(), 'yyyy-MM-dd'), note: '', billFile: null, billPreview: null,
  })

  useEffect(() => { fetchData() }, [filterMember, filterMonth, filterYear])

  async function fetchData() {
    setLoading(true)
    try {
      const [{ data: membersData }, { data: expData }] = await Promise.all([
        supabase.from('members').select('*').order('name'),
        buildQuery(),
      ])
      setMembers(membersData || [])
      setExpenses(expData || [])
    } finally {
      setLoading(false)
    }
  }

  function buildQuery() {
    let q = supabase.from('expenses').select('*, members(name,avatar_color)')
      .order('date', { ascending: false }).order('created_at', { ascending: false })
    const start = `${filterYear}-${String(filterMonth).padStart(2, '0')}-01`
    const end = new Date(filterYear, filterMonth, 0)
    q = q.gte('date', start).lte('date', format(end, 'yyyy-MM-dd'))
    if (filterMember) q = q.eq('member_id', filterMember)
    return q
  }

  async function handleBillUpload(file) {
    if (!file) return
    const preview = URL.createObjectURL(file)
    setForm(f => ({ ...f, billFile: file, billPreview: preview }))

    setScanning(true)
    try {
      const result = await scanBillWithAI(file)
      setForm(f => ({
        ...f,
        title: result.title || f.title,
        amount: result.amount ? String(result.amount) : f.amount,
        category: CATEGORIES.includes(result.category) ? result.category : f.category,
        date: result.date || f.date,
        note: result.note || f.note,
      }))
    } catch (e) {
      console.error('Bill scan failed:', e)
    } finally {
      setScanning(false)
    }
  }

  async function handleSubmit() {
    if (!form.member_id || !form.title || !form.amount) return alert('Please fill required fields')

    let bill_image_url = null
    if (form.billFile) {
      const ext = form.billFile.name.split('.').pop()
      const path = `${Date.now()}.${ext}`
      const { error } = await supabase.storage.from('bills').upload(path, form.billFile)
      if (!error) {
        const { data: urlData } = supabase.storage.from('bills').getPublicUrl(path)
        bill_image_url = urlData.publicUrl
      }
    }

    await supabase.from('expenses').insert({
      member_id: form.member_id,
      title: form.title,
      amount: parseFloat(form.amount),
      category: form.category,
      date: form.date,
      note: form.note,
      bill_image_url,
    })

    setShowModal(false)
    resetForm()
    fetchData()
  }

  async function deleteExpense(id) {
    if (!confirm('Delete this expense?')) return
    await supabase.from('expenses').delete().eq('id', id)
    fetchData()
  }

  function resetForm() {
    setForm({ member_id: '', title: '', amount: '', category: 'Food', date: format(new Date(), 'yyyy-MM-dd'), note: '', billFile: null, billPreview: null })
  }

  const totalFiltered = expenses.reduce((s, e) => s + Number(e.amount), 0)

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <div className="page-title">Expenses</div>
            <div className="page-sub">Track every rupee spent</div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Expense
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <select className="form-select" style={{ width: 'auto' }} value={filterMonth} onChange={e => setFilterMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={filterYear} onChange={e => setFilterYear(Number(e.target.value))}>
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={filterMember} onChange={e => setFilterMember(e.target.value)}>
            <option value="">All Members</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <div style={{ marginLeft: 'auto', fontFamily: 'var(--font-head)', fontSize: 18, fontWeight: 700, color: 'var(--danger)' }}>
            Total: ₹{totalFiltered.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state"><div className="spin" style={{ fontSize: 28 }}>◌</div></div>
      ) : expenses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🧾</div>
          <div className="empty-state-text">No expenses found for this period</div>
        </div>
      ) : (
        <div className="expense-list">
          {expenses.map(e => (
            <div key={e.id} className="expense-row">
              <div className="expense-avatar" style={{ background: e.members?.avatar_color || '#6366f1' }}>
                {(e.members?.name || '?')[0].toUpperCase()}
              </div>
              <div className="expense-info">
                <div className="expense-title">{e.title}</div>
                <div className="expense-meta">
                  {e.members?.name} · {format(parseISO(e.date), 'd MMM yyyy')}
                  {e.note && ` · ${e.note}`}
                </div>
              </div>
              <span className={`badge ${BADGE_MAP[e.category] || 'badge-other'}`}>{e.category}</span>
              {e.bill_image_url && (
                <img src={e.bill_image_url} alt="bill" className="bill-thumb" onClick={() => setPreviewImg(e.bill_image_url)} />
              )}
              <div className="expense-amount">−₹{Number(e.amount).toLocaleString('en-IN')}</div>
              <button className="btn-icon" style={{ fontSize: 13 }} onClick={() => deleteExpense(e.id)}>🗑</button>
            </div>
          ))}
        </div>
      )}

      {/* Bill preview lightbox */}
      {previewImg && (
        <div className="bill-preview-overlay" onClick={() => setPreviewImg(null)}>
          <img src={previewImg} alt="Bill" />
        </div>
      )}

      {/* Add Expense Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-title">Add Expense</div>

            {/* Bill Upload */}
            <div className="form-group">
              <label className="form-label">Bill / Receipt Image (AI Auto-fill)</label>
              <div className="upload-area" onClick={() => fileRef.current?.click()}>
                <input ref={fileRef} type="file" accept="image/*" onChange={e => handleBillUpload(e.target.files[0])} />
                {form.billPreview ? (
                  <img src={form.billPreview} alt="preview" style={{ maxHeight: 120, borderRadius: 8, objectFit: 'contain' }} />
                ) : (
                  <>
                    <div className="upload-icon">📷</div>
                    <div className="upload-text">Click or drag a bill image — Claude will auto-fill details</div>
                  </>
                )}
              </div>
              {scanning && (
                <div className="scanning-pill mt-2">
                  <span className="spin">◌</span> Scanning bill with AI…
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Member *</label>
              <select className="form-select" value={form.member_id} onChange={e => setForm(f => ({ ...f, member_id: e.target.value }))}>
                <option value="">Select member</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Groceries" />
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹) *</label>
                <input className="form-input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Note</label>
              <textarea className="form-textarea" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="Optional note…" style={{ minHeight: 60 }} />
            </div>

            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm() }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={scanning}>
                {scanning ? 'Scanning…' : 'Save Expense'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
