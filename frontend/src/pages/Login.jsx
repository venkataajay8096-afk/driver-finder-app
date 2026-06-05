import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, User, Settings, Lock, Mail, AlertTriangle, Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('driver'); // Default: driver
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setError(null);
    setSubmitting(true);

    const result = await login(email, password, selectedRole);
    setSubmitting(false);

    if (result.success) {
      if (selectedRole === 'driver') {
        // Need to retrieve user details from server, wait for token fetch or redirect
        navigate('/');
      } else if (selectedRole === 'owner') {
        navigate('/owner-dashboard');
      } else if (selectedRole === 'admin') {
        navigate('/admin-dashboard');
      }
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="fade-in min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-8 bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl relative">
        <div className="absolute inset-0 bg-gradient-to-tr from-sky-500/5 to-purple-500/5 pointer-events-none rounded-3xl" />
        
        {/* Header */}
        <div className="text-center space-y-2 relative z-10">
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
            Welcome Back
          </h2>
          <p className="text-sm text-slate-400">
            Sign in to manage your bookings, vehicles, and schedules.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-3 gap-3 relative z-10">
          {[
            { id: 'driver', label: 'Driver', icon: User, color: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/5' },
            { id: 'owner', label: 'Owner', icon: Settings, color: 'text-sky-400 border-sky-500/25 bg-sky-500/5' },
            { id: 'admin', label: 'Admin', icon: ShieldCheck, color: 'text-purple-400 border-purple-500/25 bg-purple-500/5' }
          ].map((roleItem) => {
            const Icon = roleItem.icon;
            const isSelected = selectedRole === roleItem.id;
            return (
              <button
                key={roleItem.id}
                type="button"
                onClick={() => setSelectedRole(roleItem.id)}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all duration-300 ${
                  isSelected
                    ? `${roleItem.color} border-opacity-100 ring-2 ring-offset-2 ring-offset-slate-950 ring-sky-500/50 scale-105`
                    : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <Icon className={`h-5 w-5 mb-1.5 ${isSelected ? '' : 'text-slate-500'}`} />
                <span className="text-xs font-semibold">{roleItem.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="flex items-center space-x-2 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl relative z-10 animate-pulse">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div className="space-y-4">
            
            {/* Email Input */}
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full glass-input pl-10"
                  required
                />
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              </div>
            </div>

            {/* Password Input */}
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full glass-input pl-10 pr-10"
                  required
                />
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-350 transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full btn-primary py-3 flex items-center justify-center font-bold"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Registration Links */}
        <div className="text-center text-xs text-slate-400 pt-2 relative z-10">
          Don't have an account?{' '}
          <div className="inline-flex gap-2.5 mt-1 sm:mt-0">
            <Link to="/register-driver" className="text-sky-400 hover:text-sky-300 font-semibold transition-colors">
              Register as Driver
            </Link>
            <span>•</span>
            <Link to="/register-owner" className="text-sky-400 hover:text-sky-300 font-semibold transition-colors">
              Register as Owner
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;
