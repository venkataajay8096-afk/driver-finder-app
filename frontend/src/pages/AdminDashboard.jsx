import React, { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';
import { ShieldCheck, ShieldAlert, Users, Car, CheckCircle, FileText, Download, Eye, AlertCircle, RefreshCw } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [verifyingId, setVerifyingId] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch administrator statistics. Verify authorization.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleVerify = async (driverId) => {
    setVerifyingId(driverId);
    try {
      await api.patch(`/admin/drivers/${driverId}/verify`);
      // Refresh statistics & verification queue
      await fetchStats();
    } catch (err) {
      console.error(err);
      alert('Verification process encountered an error.');
    } finally {
      setVerifyingId(null);
    }
  };

  if (loading && !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <RefreshCw className="h-10 w-10 text-sky-500 animate-spin mx-auto" />
        <p className="text-slate-400">Loading admin parameters...</p>
      </div>
    );
  }

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-8 w-8 text-sky-400" />
            <span>Admin Control Panel</span>
          </h1>
          <p className="text-sm text-slate-400">Real-time stats and driver credentials verification hub.</p>
        </div>
        <button
          onClick={fetchStats}
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 p-2.5 rounded-xl border border-slate-700 hover:text-white transition-colors"
          title="Reload Dashboard"
        >
          <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="flex items-center space-x-2 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid of Metric Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Drivers */}
          <div className="glass-card stat-card-gradient-blue p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">Total Drivers</span>
              <Users className="h-5 w-5 text-sky-400" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-100">{stats.totalDrivers}</p>
              <p className="text-xs text-slate-400 mt-1">Registered operators</p>
            </div>
          </div>

          {/* Total Owners */}
          <div className="glass-card stat-card-gradient-purple p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Total Owners</span>
              <Users className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-100">{stats.totalOwners}</p>
              <p className="text-xs text-slate-400 mt-1">Registered vehicle owners</p>
            </div>
          </div>

          {/* Total Booking Requests */}
          <div className="glass-card stat-card-gradient-green p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Booking Requests</span>
              <FileText className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-100">{stats.totalBookings}</p>
              <p className="text-xs text-slate-400 mt-1">Total trips requested</p>
            </div>
          </div>

          {/* Pending Verifications */}
          <div className="glass-card stat-card-gradient-rose p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">Pending Approvals</span>
              <ShieldAlert className="h-5 w-5 text-rose-400" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-100">{stats.pendingVerificationsCount}</p>
              <p className="text-xs text-slate-400 mt-1">Licenses awaiting review</p>
            </div>
          </div>
        </div>
      )}

      {/* Verification Queue */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-200">Licensing Verification Queue</h2>
        
        {stats && stats.pendingVerifications.length === 0 ? (
          <div className="p-16 border border-dashed border-slate-800 rounded-2xl text-center bg-slate-950/20">
            <CheckCircle className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
            <p className="text-slate-400 font-semibold">Verification Queue is Empty!</p>
            <p className="text-xs text-slate-500 mt-1">All registered driver licenses have been validated.</p>
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-850 bg-slate-900/40 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="p-4 sm:p-5">Driver</th>
                    <th className="p-4 sm:p-5">Experience</th>
                    <th className="p-4 sm:p-5">License Details</th>
                    <th className="p-4 sm:p-5">Uploaded Document</th>
                    <th className="p-4 sm:p-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-sm text-slate-300">
                  {stats && stats.pendingVerifications.map((driver) => (
                    <tr key={driver._id} className="hover:bg-slate-900/30 transition-colors">
                      {/* Name & Phone */}
                      <td className="p-4 sm:p-5">
                        <div className="flex items-center space-x-3">
                          {driver.profilePhoto ? (
                            <img
                              src={`http://localhost:5000${driver.profilePhoto}`}
                              alt={driver.name}
                              className="h-10 w-10 rounded-lg object-cover border border-slate-850"
                              onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150' }}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-lg bg-slate-800 border border-slate-850 flex items-center justify-center font-bold text-sky-400">
                              {driver.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-100">{driver.name}</p>
                            <p className="text-xs text-slate-400">{driver.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Years Exp */}
                      <td className="p-4 sm:p-5">
                        <span className="font-semibold text-slate-200">{driver.experienceYears} Years</span>
                      </td>

                      {/* License Number & Expiry */}
                      <td className="p-4 sm:p-5">
                        <div className="space-y-0.5">
                          <p className="font-mono text-xs text-slate-200">{driver.licenseNumber}</p>
                          <p className="text-[11px] text-slate-500">
                            Exp: {new Date(driver.licenseExpiry).toLocaleDateString()}
                          </p>
                        </div>
                      </td>

                      {/* Doc Attachment */}
                      <td className="p-4 sm:p-5">
                        {driver.licenseProofFile ? (
                          <a
                            href={`http://localhost:5000${driver.licenseProofFile}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors gap-1 hover:underline"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View Document</span>
                          </a>
                        ) : (
                          <span className="text-xs text-slate-500 italic">No File Uploaded</span>
                        )}
                      </td>

                      {/* Action trigger */}
                      <td className="p-4 sm:p-5 text-right">
                        <button
                          onClick={() => handleVerify(driver._id)}
                          disabled={verifyingId === driver._id}
                          className="bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/20 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
                        >
                          {verifyingId === driver._id ? 'Approving...' : 'Approve & Verify'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminDashboard;
