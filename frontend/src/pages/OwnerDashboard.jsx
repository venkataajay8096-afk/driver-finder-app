import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { Car, User, Plus, CheckCircle, HelpCircle, UserCheck, UserPlus, AlertCircle, RefreshCw, Star, MapPin, Calendar, DollarSign, Clock, Phone, MessageSquare } from 'lucide-react';

const OwnerDashboard = () => {
  const { user: authUser, refreshUser } = useAuth();
  
  // States
  const [vehicles, setVehicles] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Bookings state
  const [ownerBookings, setOwnerBookings] = useState([]);
  
  // Rating modal states
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingBookingId, setRatingBookingId] = useState(null);
  const [tripRating, setTripRating] = useState(5);
  const [tripReview, setTripReview] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  
  // Assign state: vehicleId mapped to selected driverId
  const [selectedDrivers, setSelectedDrivers] = useState({});

  // Haversine formula helper
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(1);
  };

  const getDriverDistance = (driver) => {
    if (
      authUser?.location?.coordinates &&
      authUser.location.coordinates.length === 2 &&
      driver?.location?.coordinates &&
      driver.location.coordinates.length === 2
    ) {
      const [oLon, oLat] = authUser.location.coordinates;
      const [dLon, dLat] = driver.location.coordinates;
      
      if (oLat !== 0 && oLon !== 0 && dLat !== 0 && dLon !== 0) {
        return calculateDistance(oLat, oLon, dLat, dLon);
      }
    }
    return null;
  };

  // New vehicle form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [vehicleName, setVehicleName] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [condition, setCondition] = useState('Excellent');
  const [whenNeeded, setWhenNeeded] = useState('');

  const vehicleOptions = ['Car', 'Tractor', 'Truck', 'Bus', 'Van', 'Other'];
  const conditionOptions = ['Excellent', 'Good', 'Fair', 'Needs Maintenance'];

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch owner vehicles (by hitting /auth/me which populates vehicles)
      const meRes = await api.get('/auth/me');
      setVehicles(meRes.data.vehicles || []);

      // 2. Fetch available drivers for assignment
      const driversRes = await api.get('/drivers?availability=true');
      setAvailableDrivers(driversRes.data || []);

      // 3. Fetch owner bookings queue
      const bookingsRes = await api.get('/bookings');
      setOwnerBookings(bookingsRes.data || []);

      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle vehicle submission
  const handleAddVehicle = async (e) => {
    e.preventDefault();
    setError(null);

    try {
      const payload = {
        vehicleName,
        vehicleType,
        registrationNumber,
        condition,
        whenNeeded
      };

      await api.post('/vehicles', payload);
      
      // Reset form
      setVehicleName('');
      setVehicleType('');
      setRegistrationNumber('');
      setCondition('Excellent');
      setWhenNeeded('');
      setShowAddForm(false);

      // Refresh list
      await fetchData();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to add vehicle.');
    }
  };

  // Rating modal triggers
  const handleOpenRatingModal = (bookingId) => {
    setRatingBookingId(bookingId);
    setTripRating(5);
    setTripReview('');
    setShowRatingModal(true);
  };

  const handleRateBooking = async (e) => {
    e.preventDefault();
    setRatingSubmitting(true);
    try {
      await api.patch(`/bookings/${ratingBookingId}/rate`, {
        rating: tripRating,
        review: tripReview
      });
      setShowRatingModal(false);
      await fetchData();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to submit rating.');
    } finally {
      setRatingSubmitting(false);
    }
  };

  // Handle driver assignment
  const handleAssignDriver = async (vehicleId) => {
    const driverId = selectedDrivers[vehicleId];
    if (!driverId) return;

    try {
      await api.post(`/vehicles/${vehicleId}/assign-driver`, { driverId });
      // Reset selected driver state
      setSelectedDrivers(prev => {
        const next = { ...prev };
        delete next[vehicleId];
        return next;
      });
      await fetchData();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to assign driver.');
    }
  };

  // Handle driver unassignment
  const handleUnassignDriver = async (vehicleId) => {
    try {
      await api.post(`/vehicles/${vehicleId}/assign-driver`, { driverId: null });
      await fetchData();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to unassign driver.');
    }
  };

  const handleSelectDriverChange = (vehicleId, driverId) => {
    setSelectedDrivers(prev => ({
      ...prev,
      [vehicleId]: driverId
    }));
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <RefreshCw className="h-10 w-10 text-sky-500 animate-spin mx-auto" />
        <p className="text-slate-400">Loading owner dashboard...</p>
      </div>
    );
  }

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-slate-100">Owner Dashboard</h1>
          <p className="text-sm text-slate-400">Manage your fleet vehicles and allocate verified drivers.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="btn-primary self-start sm:self-center flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>{showAddForm ? 'Close Form' : 'Register Vehicle'}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center space-x-2 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Add Vehicle Form Panel */}
      {showAddForm && (
        <div className="glass-card p-6 bg-slate-900 border-sky-500/30">
          <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
            <Car className="h-5 w-5 text-sky-400" />
            <span>Add a New Vehicle</span>
          </h3>

          <form onSubmit={handleAddVehicle} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Make / Model */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Make & Model</label>
              <input
                type="text"
                placeholder="Honda Civic 2025"
                value={vehicleName}
                onChange={(e) => setVehicleName(e.target.value)}
                className="glass-input text-sm"
                required
              />
            </div>

            {/* Type */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Vehicle Type</label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="glass-input text-sm bg-slate-900"
                required
              >
                <option value="">Select Type</option>
                {vehicleOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            {/* Reg Num */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Registration Number</label>
              <input
                type="text"
                placeholder="REG-5542"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                className="glass-input text-sm"
                required
              />
            </div>

            {/* Condition */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Vehicle Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="glass-input text-sm bg-slate-900"
              >
                {conditionOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            {/* Schedule Requirement */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs text-slate-400 font-semibold">When Needed</label>
              <select
                value={whenNeeded}
                onChange={(e) => setWhenNeeded(e.target.value)}
                className="glass-input text-sm bg-slate-900"
                required
              >
                <option value="">Select Schedule</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="One-time Trip">One-time Trip</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 pt-2 flex justify-end">
              <button type="submit" className="btn-neon-green text-sm px-6 py-2">
                Save Vehicle
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Owned Vehicles Grid */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-200">Registered Vehicles ({vehicles.length})</h2>
        
        {vehicles.length === 0 ? (
          <div className="p-16 border border-dashed border-slate-800 rounded-2xl text-center bg-slate-950/20">
            <p className="text-slate-400">You haven't registered any vehicles yet.</p>
            <p className="text-xs text-slate-500 mt-1">Register a vehicle above to assign professional drivers.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {vehicles.map((vehicle) => {
              const driver = vehicle.assignedDriver;
              const hasDriver = !!driver;
              const selectedDriverId = selectedDrivers[vehicle._id] || '';

              return (
                <div key={vehicle._id} className="glass-card p-6 flex flex-col justify-between space-y-6">
                  
                  {/* Vehicle Details */}
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <h3 className="font-bold text-slate-100 text-lg flex items-center gap-2">
                        <Car className="h-5 w-5 text-sky-400" />
                        <span>{vehicle.vehicleName}</span>
                      </h3>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="text-slate-400 bg-slate-950/50 border border-slate-800 px-2 py-0.5 rounded">
                          {vehicle.vehicleType}
                        </span>
                        <span className="text-slate-400 bg-slate-950/50 border border-slate-800 px-2 py-0.5 rounded font-mono">
                          {vehicle.registrationNumber}
                        </span>
                      </div>
                    </div>

                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      vehicle.condition === 'Excellent' || vehicle.condition === 'Good'
                        ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                        : 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
                    }`}>
                      {vehicle.condition}
                    </span>
                  </div>

                  {/* Driver Assignment Block */}
                  <div className="bg-slate-950/40 border border-slate-800/80 p-4 rounded-xl space-y-4">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-medium uppercase tracking-wider">Assigned Driver</span>
                      {hasDriver ? (
                        <span className="flex items-center text-sky-400 font-semibold gap-1">
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="flex items-center text-slate-500 font-semibold gap-1">
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>Unassigned</span>
                        </span>
                      )}
                    </div>

                    {hasDriver ? (
                      /* Display assigned driver details */
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center space-x-3">
                          {driver.profilePhoto ? (
                            <img
                              src={`http://localhost:5000${driver.profilePhoto}`}
                              alt={driver.name}
                              className="h-10 w-10 rounded-lg object-cover border border-slate-700"
                              onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150' }}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-sky-400">
                              {driver.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-200">{driver.name}</p>
                            <div className="flex items-center gap-3">
                              <p className="text-xs text-slate-400">{driver.phone}</p>
                              <div className="flex items-center gap-1.5">
                                <a 
                                  href={`tel:${driver.phone}`} 
                                  title="Call Driver"
                                  className="text-slate-400 hover:text-sky-450 hover:bg-sky-500/10 p-0.5 rounded transition-all"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </a>
                                <a 
                                  href={`sms:${driver.phone}`} 
                                  title="Message Driver"
                                  className="text-slate-400 hover:text-emerald-450 hover:bg-emerald-500/10 p-0.5 rounded transition-all"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            </div>
                            <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1 mt-0.5">
                              <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                              <span>{driver.villageOrCity || 'Location unknown'}</span>
                              {getDriverDistance(driver) && (
                                <span className="text-emerald-400 font-semibold">({getDriverDistance(driver)} km away)</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleUnassignDriver(vehicle._id)}
                          className="text-xs font-semibold text-rose-400 hover:text-rose-350 transition-colors bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 px-3 py-1.5 rounded-lg"
                        >
                          Unassign
                        </button>
                      </div>
                    ) : (
                      /* Show available drivers dropdown */
                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          value={selectedDriverId}
                          onChange={(e) => handleSelectDriverChange(vehicle._id, e.target.value)}
                          className="glass-input text-xs w-full bg-slate-900"
                        >
                          <option value="">Choose Driver...</option>
                          {availableDrivers
                            .map((d) => {
                              const matches = d.vehicleTypes && d.vehicleTypes.some(
                                vt => vt.toLowerCase() === vehicle.vehicleType.toLowerCase()
                              );
                              return { ...d, matches };
                            })
                            // Sort so matched drivers appear first
                            .sort((a, b) => b.matches - a.matches)
                            .map((d) => (
                              <option key={d._id} value={d._id}>
                                {d.name} ({d.experienceYears} yrs exp - Can drive: {d.vehicleTypes ? d.vehicleTypes.join(', ') : ''} - ${d.dailyRate}/day{d.averageRating > 0 ? ` - ${d.averageRating}★` : ''}){d.matches ? ' ★ Match' : ''}
                              </option>
                            ))}
                        </select>

                        <button
                          onClick={() => handleAssignDriver(vehicle._id)}
                          disabled={!selectedDriverId}
                          className="btn-primary text-xs font-semibold py-2 px-4 flex items-center space-x-1.5 shrink-0 justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>Assign</span>
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Booking Requests Queue */}
      <div className="space-y-6 pt-6 border-t border-slate-900">
        <h2 className="text-xl font-bold text-slate-200">My Booking Requests</h2>

        {ownerBookings.length === 0 ? (
          <div className="p-8 border border-slate-800 rounded-2xl text-center bg-slate-950/20">
            <p className="text-xs text-slate-500">No booking requests submitted yet.</p>
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-850 bg-slate-900/40 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="p-4">Driver</th>
                    <th className="p-4">Vehicle</th>
                    <th className="p-4">Schedule</th>
                    <th className="p-4">Location</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-xs text-slate-300">
                  {ownerBookings.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-900/20 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          {b.driverId?.profilePhoto ? (
                            <img
                              src={`http://localhost:5000${b.driverId.profilePhoto}`}
                              alt={b.driverId.name}
                              className="h-8 w-8 rounded-lg object-cover border border-slate-800"
                              onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150' }}
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-lg bg-slate-800 border border-slate-800 flex items-center justify-center font-bold text-sky-400">
                              {b.driverId?.name?.charAt(0).toUpperCase() || 'D'}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-200">{b.driverId?.name || 'Unknown Driver'}</p>
                            {b.status === 'accepted' || b.status === 'completed' ? (
                              <p className="text-sky-400 font-bold">{b.driverId?.phone}</p>
                            ) : (
                              <p className="text-slate-500 italic">Phone hidden</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-slate-200">{b.vehicleId?.vehicleName || 'N/A'}</p>
                        <p className="text-[10px] text-slate-500">Reg: {b.vehicleId?.registrationNumber || 'N/A'}</p>
                      </td>
                      <td className="p-4">
                        <p>{new Date(b.date).toLocaleDateString()}</p>
                        <p className="text-[10px] text-slate-500">{b.time}</p>
                      </td>
                      <td className="p-4">{b.location}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          b.status === 'pending' ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20' :
                          b.status === 'accepted' ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' :
                          b.status === 'rejected' ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20' :
                          'text-slate-400 bg-slate-800 border border-slate-700'
                        }`}>
                          {b.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        {b.status === 'accepted' && (
                          <button
                            onClick={() => handleOpenRatingModal(b._id)}
                            className="bg-emerald-500/15 hover:bg-emerald-500 hover:text-white text-emerald-400 border border-emerald-500/25 px-3 py-1.5 rounded-lg font-bold transition-all"
                          >
                            Complete & Rate
                          </button>
                        )}
                        {b.status === 'completed' && b.rating && (
                          <span className="text-[10px] text-slate-400 font-medium">Rated: {b.rating} ★</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Trip Completion & Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
              <span>Complete Trip & Rate Driver</span>
            </h3>
            <p className="text-xs text-slate-400">Please provide feedback on your driver's service to help others in the community.</p>

            <form onSubmit={handleRateBooking} className="space-y-4">
              {/* Star Rating Select */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Star Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setTripRating(star)}
                      className="focus:outline-none transition-all scale-105 hover:scale-120"
                    >
                      <Star className={`h-8 w-8 ${star <= tripRating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-700'}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Review Text */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Written Review</label>
                <textarea
                  placeholder="Share details of your experience (e.g. promptness, driving safety, cooperation)..."
                  value={tripReview}
                  onChange={(e) => setTripReview(e.target.value)}
                  className="glass-input text-xs w-full h-24 p-3 bg-slate-950/50"
                  required
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRatingModal(false)}
                  className="bg-slate-800 hover:bg-slate-750 text-slate-200 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={ratingSubmitting}
                  className="btn-primary text-xs px-4 py-2 font-bold"
                >
                  {ratingSubmitting ? 'Saving...' : 'Submit & Complete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;
