import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { Award, Car, CheckCircle2, ShieldCheck, ShieldAlert, Users, Search, RefreshCw, MapPin, Star, DollarSign } from 'lucide-react';

const DriverList = () => {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/drivers');
      setDrivers(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch drivers catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const filteredDrivers = drivers.filter(d => 
    d.name.toLowerCase().includes(search.toLowerCase()) || 
    d.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-slate-100 flex items-center gap-2">
            <Users className="h-8 w-8 text-sky-400" />
            <span>Driver Registry</span>
          </h1>
          <p className="text-sm text-slate-400">Browse all registered operators and check active status parameters.</p>
        </div>

        {/* Live Search */}
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search drivers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full glass-input pl-10 py-2 text-sm"
          />
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
        </div>
      </div>

      {error && (
        <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center">
          <p className="text-rose-400 font-semibold">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-card p-6 h-52 animate-pulse bg-slate-900/40" />
          ))}
        </div>
      ) : filteredDrivers.length === 0 ? (
        <div className="text-center p-16 border border-slate-800 rounded-2xl bg-slate-950/20">
          <p className="text-slate-400">No registered drivers found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDrivers.map((driver) => (
            <div key={driver._id} className="glass-card glass-card-hover p-6 flex flex-col justify-between space-y-6">
              
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  {driver.profilePhoto ? (
                    <img
                      src={`http://localhost:5000${driver.profilePhoto}`}
                      alt={driver.name}
                      className="h-12 w-12 rounded-xl object-cover border border-slate-700"
                      onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150' }}
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-sky-400">
                      {driver.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-slate-100">{driver.name}</h3>
                    <p className="text-xs text-slate-400">{driver.phone}</p>
                  </div>
                </div>

                {/* Verification Check */}
                {driver.isVerified ? (
                  <ShieldCheck className="h-5 w-5 text-sky-400" title="Verified License" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-amber-500" title="Pending Verification" />
                )}
              </div>

              {/* Attributes */}
              <div className="space-y-2.5 text-xs text-slate-300">
                
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Experience</span>
                  <span className="font-semibold text-slate-200">{driver.experienceYears} Years</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-rose-400" />
                    <span>Location</span>
                  </span>
                  <span className="font-semibold text-slate-200">{driver.villageOrCity}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <DollarSign className="h-3.5 w-3.5 text-amber-400" />
                    <span>Daily Rate</span>
                  </span>
                  <span className="font-semibold text-slate-200">${driver.dailyRate} / day</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
                    <span>Rating</span>
                  </span>
                  <span className="font-semibold text-slate-200">
                    {driver.averageRating > 0 ? `${driver.averageRating} ★ (${driver.ratingsCount} reviews)` : 'No ratings'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Status</span>
                  {driver.isAvailable ? (
                    <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">
                      Available
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full font-medium">
                      Unavailable
                    </span>
                  )}
                </div>

                {driver.assignedVehicle && (
                  <div className="flex items-center justify-between text-[11px] bg-slate-900/50 p-2 rounded-lg border border-slate-800">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Car className="h-3.5 w-3.5 text-sky-400" />
                      Assigned:
                    </span>
                    <span className="font-medium text-slate-300">
                      {driver.assignedVehicle.vehicleName}
                    </span>
                  </div>
                )}

                <div className="pt-1">
                  <p className="text-[10px] text-slate-500 mb-1">Approved types:</p>
                  <div className="flex flex-wrap gap-1">
                    {driver.vehicleTypes.map((type, idx) => (
                      <span key={idx} className="text-[9px] font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                        {type}
                      </span>
                    ))}
                  </div>
                </div>

              </div>

              {/* View Link */}
              <div>
                <Link
                  to={`/driver/${driver._id}`}
                  className="block text-center text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors bg-sky-500/5 hover:bg-sky-500/10 border border-sky-500/15 py-2 rounded-xl"
                >
                  View Profile
                </Link>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default DriverList;
