import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Settings,
  Smartphone,
  LogOut,
  Menu,
  X,
  Zap,
  ShieldCheck,
  Database,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Layout({ title, subtitle, children }) {
  const { profile, isAdmin, isFirebaseConfigured, logout, loginAsDemoRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = isAdmin
    ? [
        { to: '/admin', label: 'Master CRM', icon: LayoutDashboard, end: true },
        { to: '/admin/broadcasts', label: 'Broadcast Studio', icon: Radio },
        { to: '/admin/settings', label: 'Companies & Team', icon: Settings },
        { to: '/employee', label: 'Employee View', icon: Smartphone },
      ]
    : [{ to: '/employee', label: 'My Assigned Leads', icon: Smartphone, end: true }];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] bg-mesh flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-slate-950/90 backdrop-blur-2xl border-r border-slate-800/70 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 flex items-center justify-between border-b border-slate-800/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center shadow-glowBlue">
              <Zap className="w-5 h-5 text-slate-950 fill-slate-950" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-white leading-none">
                NexusLead
              </h1>
              <p className="text-[11px] text-emerald-400 font-medium mt-0.5">
                Multi-Brand Meta CRM
              </p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600/25 to-emerald-500/20 text-white border border-blue-500/35 shadow-glowBlue'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Connection Mode Indicator */}
        <div className="px-4 py-3 mx-3 mb-3 rounded-xl bg-slate-900/80 border border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-medium">
            {isFirebaseConfigured ? (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">Firebase Live Mode</span>
              </>
            ) : (
              <>
                <Database className="w-4 h-4 text-blue-400" />
                <span className="text-blue-300">Interactive Demo Mode</span>
              </>
            )}
          </div>
          {!isFirebaseConfigured && (
            <button
              onClick={() => {
                const nextRole = isAdmin ? 'employee' : 'admin';
                loginAsDemoRole(nextRole);
                navigate(nextRole === 'admin' ? '/admin' : '/employee');
              }}
              className="mt-2 w-full text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            >
              Switch to {isAdmin ? 'Employee Portal' : 'Admin Console'}
            </button>
          )}
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-800/70">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600/40 to-emerald-500/40 border border-slate-700 flex items-center justify-center text-sm font-bold text-white">
              {(profile?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">
                {profile?.name || 'User'}
              </p>
              <p className="text-[11px] text-slate-400 capitalize truncate">
                {profile?.role || 'employee'} • {profile?.email}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full btn-ghost justify-start text-rose-300 hover:text-rose-200 hover:bg-rose-500/10"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[#0B0F19]/80 backdrop-blur-xl border-b border-slate-800/60 px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-white truncate">{title}</h2>
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-400 truncate">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-medium text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Round-Robin Live
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">{children}</main>
      </div>
    </div>
  );
}
