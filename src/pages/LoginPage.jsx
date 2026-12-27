import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Mail, Lock, ArrowRight, ShieldCheck, Smartphone, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const { login, loginAsDemoRole, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      const isAdminRole =
        user?.role === 'admin' || email.toLowerCase().includes('admin');
      navigate(isAdminRole ? '/admin' : '/employee');
    } catch (err) {
      setError(err?.message || 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = (role) => {
    loginAsDemoRole(role);
    navigate(role === 'admin' ? '/admin' : '/employee');
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] bg-mesh flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-6 items-center">
        {/* Left Hero Column */}
        <div className="hidden lg:flex flex-col gap-6 pr-6">
          <div className="inline-flex items-center gap-2.5 w-fit px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            24/7 Meta Ads & WhatsApp Cloud API Engine
          </div>

          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
            Multi-Brand Lead{' '}
            <span className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
              Auto-Distribution
            </span>{' '}
            CRM
          </h1>

          <p className="text-slate-400 text-base leading-relaxed">
            Centralize 20+ AI companies under one command center. Capture Facebook,
            Instagram & Click-to-WhatsApp leads in real time, deduplicate automatically,
            assign via transaction-safe Round-Robin, and launch targeted WhatsApp broadcasts.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { value: '20+', label: 'AI Brands' },
              { value: '0%', label: 'Duplicate Leads' },
              { value: '<1s', label: 'Round-Robin' },
            ].map((item) => (
              <div key={item.label} className="glass-card p-4 text-center">
                <p className="text-2xl font-bold text-white">{item.value}</p>
                <p className="text-xs text-slate-400 mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Login Card */}
        <div className="glass-card p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center shadow-glowBlue">
              <Zap className="w-6 h-6 text-slate-950 fill-slate-950" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">NexusLead CRM</h2>
              <p className="text-xs text-slate-400">
                Sign in to access your role-based workspace
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@nexuslead.in"
                  className="glass-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="glass-input pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary py-3 mt-1"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {!isFirebaseConfigured && (
            <div className="mt-6 pt-5 border-t border-slate-800/80">
              <p className="text-xs text-slate-400 text-center mb-3">
                Firebase keys not set — explore immediately in Interactive Demo Mode:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDemo('admin')}
                  className="btn-secondary text-xs py-2.5 border-blue-500/30 hover:border-blue-400/60"
                >
                  <ShieldCheck className="w-4 h-4 text-blue-400" />
                  Enter as Admin
                </button>
                <button
                  type="button"
                  onClick={() => handleDemo('employee')}
                  className="btn-secondary text-xs py-2.5 border-emerald-500/30 hover:border-emerald-400/60"
                >
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  Enter as Employee
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
