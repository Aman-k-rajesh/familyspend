import React, { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Expenses from './pages/Expenses'
import Wallet from './pages/Wallet'
import Members from './pages/Members'
import Budget from './pages/Budget'
import './index.css'

const NAV = [
  { to: '/', label: 'Dashboard', icon: '◈' },
  { to: '/expenses', label: 'Expenses', icon: '◎' },
  { to: '/wallet', label: 'Wallet', icon: '◆' },
  { to: '/budget', label: 'Budget', icon: '◐' },
  { to: '/members', label: 'Members', icon: '◉' },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return <div className="app-shell" style={{ justifyContent: 'center', alignItems: 'center' }}><span className="loading-spinner"></span></div>
  }

  if (!session) {
    return <Login />
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-icon">₹</span>
            <div>
              <div className="brand-name">FamilySpend</div>
              <div className="brand-sub">Smart Tracker</div>
            </div>
          </div>
          <nav className="sidebar-nav">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <span className="nav-icon">{n.icon}</span>
                <span>{n.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div>Family Expense Tracker</div>
            <button onClick={handleLogout} className="btn btn-logout">
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </aside>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/budget" element={<Budget />} />
            <Route path="/members" element={<Members />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
