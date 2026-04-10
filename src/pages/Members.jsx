import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const COLORS = [
  '#f5a623', '#4ade80', '#60a5fa', '#f87171', '#a78bfa',
  '#fb923c', '#34d399', '#818cf8', '#fbbf24', '#f472b6',
]

const ROLES = ['admin', 'member']

export default function Members() {
  const [members, setMembers] = useState([])
  const [spending, setSpending] = useState({})
  const [showModal, setShowModal] = useState(false)
  const [editMember, setEditMember] = useState(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', avatar_color: COLORS[0], role: 'member' })

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [{ data: membersData }, { data: expData }] = await Promise.all([
        supabase.from('members').select('*').order('created_at'),
        supabase.from('expenses').select('amount,member_id'),
      ])
      setMembers(membersData || [])

      const byMember = {}
      ;(expData || []).forEach(e => {
        byMember[e.member_id] = (byMember[e.member_id] || 0) + Number(e.amount)
      })
      setSpending(byMember)
    } finally {
      setLoading(false)
    }
  }

  function openAdd() {
    setEditMember(null)
    setForm({ name: '', avatar_color: COLORS[0], role: 'member' })
    setShowModal(true)
  }

  function openEdit(m) {
    setEditMember(m)
    setForm({ name: m.name, avatar_color: m.avatar_color, role: m.role })
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name.trim()) return alert('Name is required')
    if (editMember) {
      await supabase.from('members').update({ name: form.name, avatar_color: form.avatar_color, role: form.role }).eq('id', editMember.id)
    } else {
      await supabase.from('members').insert({ name: form.name, avatar_color: form.avatar_color, role: form.role })
    }
    setShowModal(false)
    fetchData()
  }

  async function deleteMember(id) {
    if (!confirm('Delete this member? All their expenses will also be deleted.')) return
    await supabase.from('members').delete().eq('id', id)
    fetchData()
  }

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <div className="page-title">Members</div>
            <div className="page-sub">Manage your family members</div>
          </div>
          <button className="btn btn-primary" onClick={openAdd}>+ Add Member</button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state"><div className="spin" style={{ fontSize: 28 }}>◌</div></div>
      ) : members.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">👨‍👩‍👧</div>
          <div className="empty-state-text">No family members added yet. Start by adding one!</div>
          <button className="btn btn-primary mt-2" style={{ margin: '16px auto 0', display: 'inline-flex' }} onClick={openAdd}>Add First Member</button>
        </div>
      ) : (
        <div className="grid-2">
          {members.map(m => (
            <div key={m.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="flex items-center gap-14" style={{ gap: 14 }}>
                <div style={{
                  width: 56, height: 56, borderRadius: '50%', background: m.avatar_color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 22, color: '#000',
                  flexShrink: 0,
                }}>
                  {m.name[0].toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 18 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 100, background: m.role === 'admin' ? 'rgba(245,166,35,0.15)' : 'rgba(148,163,184,0.15)',
                      color: m.role === 'admin' ? 'var(--accent)' : 'var(--text2)', fontWeight: 600, fontSize: 11,
                    }}>
                      {m.role}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--bg3)', borderRadius: 'var(--radius-sm)', padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>All-time Spending</div>
                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 22, color: 'var(--danger)' }}>
                  ₹{(spending[m.id] || 0).toLocaleString('en-IN')}
                </div>
              </div>

              <div className="flex gap-2">
                <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEdit(m)}>✏ Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => deleteMember(m.id)}>🗑 Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-title">{editMember ? 'Edit Member' : 'Add Family Member'}</div>

            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Ravi, Amma, Appa" autoFocus />
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Avatar Color</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                {COLORS.map(c => (
                  <div
                    key={c}
                    onClick={() => setForm(f => ({ ...f, avatar_color: c }))}
                    style={{
                      width: 34, height: 34, borderRadius: '50%', background: c, cursor: 'pointer',
                      border: form.avatar_color === c ? '3px solid white' : '3px solid transparent',
                      boxShadow: form.avatar_color === c ? '0 0 0 2px var(--accent)' : 'none',
                      transition: 'all 0.15s',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg3)', borderRadius: 'var(--radius-sm)', marginBottom: 16 }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: form.avatar_color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18, color: '#000' }}>
                {form.name ? form.name[0].toUpperCase() : '?'}
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>{form.name || 'Preview'}</div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>{form.role}</div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>{editMember ? 'Update' : 'Add Member'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
