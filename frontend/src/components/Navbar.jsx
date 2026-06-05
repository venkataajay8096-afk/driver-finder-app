import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Car, User, Settings, LogOut, Search, ShieldCheck, Users } from 'lucide-react';

const Navbar = () => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2 text-xl font-bold tracking-tight bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
              <Car className="h-6 w-6 text-sky-400" />
              <span>DriverFlow</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/" className="text-slate-300 hover:text-white transition-colors flex items-center space-x-1">
              <Search className="h-4 w-4" />
              <span>Search Drivers</span>
            </Link>
            <Link to="/drivers" className="text-slate-300 hover:text-white transition-colors flex items-center space-x-1">
              <Users className="h-4 w-4" />
              <span>Driver Directory</span>
            </Link>

            {role === 'driver' && (
              <Link to={`/driver/${user?._id}`} className="text-slate-300 hover:text-white transition-colors flex items-center space-x-1">
                <User className="h-4 w-4" />
                <span>My Profile</span>
              </Link>
            )}

            {role === 'owner' && (
              <Link to="/owner-dashboard" className="text-slate-300 hover:text-white transition-colors flex items-center space-x-1">
                <Settings className="h-4 w-4" />
                <span>Owner Dashboard</span>
              </Link>
            )}

            {role === 'admin' && (
              <Link to="/admin-dashboard" className="text-slate-300 hover:text-white transition-colors flex items-center space-x-1">
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Panel</span>
              </Link>
            )}
          </div>

          {/* Authentication Actions */}
          <div className="flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-sm font-medium text-slate-200">{user.name}</span>
                  <span className="text-xs text-sky-400 capitalize">{role}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="bg-slate-800/80 border border-slate-700 hover:bg-slate-700 text-slate-200 hover:text-white p-2.5 rounded-xl transition-all flex items-center space-x-1.5"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="text-slate-300 hover:text-white text-sm font-medium px-4 py-2 hover:bg-slate-900 rounded-xl transition-all"
                >
                  Login
                </Link>
                <div className="relative group">
                  <button className="btn-primary text-sm px-4 py-2">
                    Register
                  </button>
                  <div className="absolute right-0 mt-2 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-xl py-2 hidden group-hover:block hover:block">
                    <Link
                      to="/register-driver"
                      className="block px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                    >
                      As Driver
                    </Link>
                    <Link
                      to="/register-owner"
                      className="block px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                    >
                      As Owner
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile navigation (simplified) */}
      <div className="md:hidden border-t border-slate-900 bg-slate-950 flex justify-around py-3 text-xs text-slate-400">
        <Link to="/" className="flex flex-col items-center space-y-1">
          <Search className="h-5 w-5" />
          <span>Search</span>
        </Link>
        <Link to="/drivers" className="flex flex-col items-center space-y-1">
          <Users className="h-5 w-5" />
          <span>Directory</span>
        </Link>
        {role === 'driver' && (
          <Link to={`/driver/${user?._id}`} className="flex flex-col items-center space-y-1">
            <User className="h-5 w-5" />
            <span>Profile</span>
          </Link>
        )}
        {role === 'owner' && (
          <Link to="/owner-dashboard" className="flex flex-col items-center space-y-1">
            <Settings className="h-5 w-5" />
            <span>Dashboard</span>
          </Link>
        )}
        {role === 'admin' && (
          <Link to="/admin-dashboard" className="flex flex-col items-center space-y-1">
            <ShieldCheck className="h-5 w-5" />
            <span>Admin</span>
          </Link>
        )}
        {!user && (
          <>
            <Link to="/login" className="flex flex-col items-center space-y-1">
              <User className="h-5 w-5" />
              <span>Login</span>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
