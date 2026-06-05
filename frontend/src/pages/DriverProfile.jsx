import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, useAuth } from '../context/AuthContext';
import { ShieldCheck, ShieldAlert, Award, Car, User, Mail, Phone, Calendar, ArrowLeft, RefreshCw, Eye, Star, MapPin, DollarSign, Clock } from 'lucide-react';

const DriverProfile = () => {
  const { id } = useParams();
  const { user: authUser, role: authRole, refreshUser } = useAuth();
  
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  // Geolocation & Nearby Owners states for driver self-view
  const [nearbyOwners, setNearbyOwners] = useState([]);
  const [fetchingOwners, setFetchingOwners] = useState(false);
  const [driverLat, setDriverLat] = useState(null);
  const [driverLon, setDriverLon] = useState(null);
  const mapInstanceRef = useRef(null);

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

  const getDriverDistance = () => {
    if (
      authRole === 'owner' &&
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

  // Bookings and ratings states
  const [bookings, setBookings] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [bookingLocation, setBookingLocation] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  const fetchDriverBookings = async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data);
    } catch (err) {
      console.error('Failed to fetch bookings', err);
    }
  };

  const handleUpdateStatus = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      fetchDriverBookings();
      // Refresh driver details to show updated phone number if accepted
      fetchDriverDetails();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Error updating status');
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');
    setBookingSubmitting(true);

    try {
      const payload = {
        driverId: driver._id,
        vehicleId: selectedVehicle,
        date: bookingDate,
        time: bookingTime,
        location: bookingLocation
      };

      await api.post('/bookings', payload);
      setBookingSuccess('Booking request sent successfully! You can track status on your Dashboard.');
      setSelectedVehicle('');
      setBookingDate('');
      setBookingTime('');
      setBookingLocation('');
    } catch (err) {
      console.error(err);
      setBookingError(err.response?.data?.message || 'Failed to submit booking request.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const fetchDriverDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/drivers/${id}`);
      setDriver(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to load driver profile.');
    } finally {
      setLoading(false);
    }
  };

  const fetchNearbyOwners = async (lat, lon) => {
    setFetchingOwners(true);
    try {
      const res = await api.get('/owners/nearby', {
        params: {
          latitude: lat,
          longitude: lon,
          radius: 10
        }
      });
      setNearbyOwners(res.data);
    } catch (err) {
      console.error('Failed to fetch nearby owners', err);
    } finally {
      setFetchingOwners(false);
    }
  };

  useEffect(() => {
    fetchDriverDetails();
    if (authUser && authRole === 'driver' && authUser._id === id) {
      fetchDriverBookings();
    }
  }, [id, authUser, authRole]);

  useEffect(() => {
    if (authUser && authRole === 'driver' && authUser._id === id && driver) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            setDriverLat(lat);
            setDriverLon(lon);
            fetchNearbyOwners(lat, lon);
          },
          (err) => {
            console.warn("Could not get GPS for nearby owners, falling back to driver's stored location", err);
            if (driver.location && driver.location.coordinates && driver.location.coordinates[0] !== 0) {
              const lon = driver.location.coordinates[0];
              const lat = driver.location.coordinates[1];
              setDriverLat(lat);
              setDriverLon(lon);
              fetchNearbyOwners(lat, lon);
            }
          }
        );
      } else if (driver.location && driver.location.coordinates && driver.location.coordinates[0] !== 0) {
        const lon = driver.location.coordinates[0];
        const lat = driver.location.coordinates[1];
        setDriverLat(lat);
        setDriverLon(lon);
        fetchNearbyOwners(lat, lon);
      }
    }
  }, [id, authUser, authRole, driver?.location]);

  useEffect(() => {
    if (!driverLat || !driverLon || !window.L) {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          console.error(e);
        }
        mapInstanceRef.current = null;
      }
      return;
    }

    const L = window.L;
    const mapContainer = document.getElementById('owners-leaflet-map');
    if (!mapContainer) return;

    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch (e) {
        console.error(e);
      }
      mapInstanceRef.current = null;
    }

    const map = L.map('owners-leaflet-map').setView([driverLat, driverLon], 12);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Driver icon
    const driverIcon = L.divIcon({
      className: 'custom-leaflet-icon-driver',
      html: `
        <div class="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500 border-2 border-slate-900 shadow-lg text-white">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-car"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 17h10"/><path d="M9 10v3"/></svg>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    L.marker([driverLat, driverLon], { icon: driverIcon })
      .addTo(map)
      .bindPopup(`<div class="text-slate-950 font-bold text-xs p-1">Your Location</div>`)
      .openPopup();

    const markers = [];
    nearbyOwners.forEach(owner => {
      if (owner.location && owner.location.coordinates && owner.location.coordinates.length === 2) {
        let [lon, lat] = owner.location.coordinates;
        if (lat === 0 && lon === 0) return;

        // Apply slight offset if owner matches driver location exactly
        if (lat === driverLat && lon === driverLon) {
          lat += 0.0003;
          lon += 0.0003;
        }

        const ownerIcon = L.divIcon({
          className: 'custom-leaflet-icon-owner',
          html: `
            <div class="flex items-center justify-center w-8 h-8 rounded-full bg-sky-500 border-2 border-slate-900 shadow-lg text-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        const marker = L.marker([lat, lon], { icon: ownerIcon })
          .addTo(map)
          .bindPopup(`
            <div class="p-1 font-sans text-slate-800" style="min-width: 140px;">
              <h4 class="font-bold text-sm mb-0.5 text-slate-900">${owner.name}</h4>
              <p class="text-xs text-slate-500 mb-1">${owner.villageOrCity}</p>
              <p class="text-xs font-semibold text-sky-600 mb-1">${owner.distance || 0} km away</p>
              <p class="text-xs font-medium text-slate-700">Phone: ${owner.phone}</p>
            </div>
          `);
        markers.push(marker);

        // Draw dotted polyline connecting driver to owner using sky-blue color
        L.polyline([[driverLat, driverLon], [lat, lon]], {
          color: '#0ea5e9',
          weight: 2,
          dashArray: '6, 8',
          opacity: 0.75
        }).addTo(map).bindTooltip(`${owner.distance || 0} km away`, {
          permanent: true,
          direction: 'center',
          className: 'custom-polyline-tooltip'
        });
      }
    });

    if (markers.length > 0) {
      try {
        const boundsPoints = [[driverLat, driverLon], ...nearbyOwners.map(o => [o.location.coordinates[1], o.location.coordinates[0]])];
        map.fitBounds(boundsPoints, { padding: [40, 40] });
      } catch (e) {
        console.error("Failed to fitBounds map", e);
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          console.error(e);
        }
        mapInstanceRef.current = null;
      }
    };
  }, [driverLat, driverLon, nearbyOwners]);

  const handleToggleAvailability = async () => {
    if (!driver) return;
    setUpdating(true);

    const nextAvailability = !driver.isAvailable;

    const sendPatchRequest = async (lat = null, lon = null) => {
      try {
        const body = { isAvailable: nextAvailability };
        if (nextAvailability && lat && lon) {
          body.latitude = lat;
          body.longitude = lon;
        }
        const res = await api.patch(`/drivers/${driver._id}/availability`, body);
        setDriver(prev => ({ 
          ...prev, 
          isAvailable: res.data.isAvailable,
          location: res.data.location || prev.location 
        }));
        
        if (authUser && authUser._id === driver._id) {
          refreshUser();
        }
      } catch (err) {
        console.error(err);
        alert(err.response?.data?.message || 'Error updating availability');
      } finally {
        setUpdating(false);
      }
    };

    if (nextAvailability && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          sendPatchRequest(position.coords.latitude, position.coords.longitude);
        },
        (err) => {
          console.warn('Geolocation failed', err);
          sendPatchRequest();
        }
      );
    } else {
      sendPatchRequest();
    }
  };

  // Helper to check if current viewer is the driver themselves or an admin
  const isAuthorizedToToggle = () => {
    if (!driver || !authUser) return false;
    return authRole === 'admin' || authUser._id === driver._id;
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <RefreshCw className="h-10 w-10 text-sky-500 animate-spin mx-auto" />
        <p className="text-slate-400">Loading driver details...</p>
      </div>
    );
  }

  if (error || !driver) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl">
          <p className="text-rose-400 font-semibold">{error || 'Driver profile not found.'}</p>
        </div>
        <Link to="/" className="inline-flex items-center text-sky-400 hover:text-sky-300 font-semibold gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Search</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="fade-in max-w-4xl mx-auto px-4 py-8 space-y-6">
      
      {/* Back Button */}
      <Link to="/" className="inline-flex items-center text-sm text-slate-400 hover:text-slate-200 transition-colors gap-1.5">
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Directory</span>
      </Link>

      {/* Main Profile Card */}
      <div className="glass-card overflow-hidden">
        {/* Banner Glow */}
        <div className="h-32 bg-gradient-to-r from-sky-550/20 via-indigo-550/20 to-purple-555/20 border-b border-slate-800" />
        
        {/* Main Details Panel */}
        <div className="p-6 sm:p-10 relative">
          
          {/* Profile Photo overlap */}
          <div className="absolute -top-16 left-6 sm:left-10">
            {driver.profilePhoto ? (
              <img
                src={`http://localhost:5000${driver.profilePhoto}`}
                alt={driver.name}
                className="h-28 w-28 rounded-2xl object-cover border-4 border-slate-950 bg-slate-900 shadow-2xl"
                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150' }}
              />
            ) : (
              <div className="h-28 w-28 rounded-2xl bg-slate-850 border-4 border-slate-950 flex items-center justify-center font-bold text-sky-400 text-3xl shadow-2xl">
                {driver.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="pt-14 sm:pt-16 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            
            {/* Driver Name & Verification */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-extrabold text-slate-100">{driver.name}</h1>
                
                {/* Verification Badge */}
                {driver.isVerified ? (
                  <span className="inline-flex items-center text-xs font-semibold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-lg">
                    <ShieldCheck className="h-4 w-4 mr-1" />
                    Verified License
                  </span>
                ) : (
                  <span className="inline-flex items-center text-xs font-semibold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                    <ShieldAlert className="h-4 w-4 mr-1" />
                    Verification Pending
                  </span>
                )}
              </div>
              <p className="text-slate-400 text-sm flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-slate-500" />
                {driver.email}
                <span className="mx-2">•</span>
                <Phone className="h-4 w-4 text-slate-500" />
                {driver.phone}
              </p>
            </div>

            {/* Availability Toggle controls */}
            <div className="bg-slate-950/40 border border-slate-800/80 p-4 rounded-2xl flex items-center justify-between gap-4 md:w-80">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Current Availability</span>
                <p className={`text-sm font-bold ${driver.isAvailable ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {driver.isAvailable ? 'Available for Work' : 'On Leave / Unavailable'}
                </p>
              </div>

              {isAuthorizedToToggle() ? (
                <button
                  onClick={handleToggleAvailability}
                  disabled={updating}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                    driver.isAvailable
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/25 hover:bg-rose-500 hover:text-white'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500 hover:text-white'
                  }`}
                >
                  {updating ? 'Saving...' : driver.isAvailable ? 'Go Offline' : 'Go Online'}
                </button>
              ) : (
                <span className={`h-2.5 w-2.5 rounded-full ${driver.isAvailable ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
              )}
            </div>

          </div>

          {/* Details Section Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 pt-10 border-t border-slate-800/60 mt-8">
            
            {/* Experience Column */}
            <div className="bg-slate-950/30 p-5 rounded-2xl border border-slate-850 space-y-3">
              <div className="flex items-center space-x-2 text-slate-400 text-xs uppercase tracking-wider font-bold">
                <Award className="h-4 w-4 text-indigo-400" />
                <span>Expertise Experience</span>
              </div>
              <p className="text-2xl font-black text-slate-100">{driver.experienceYears} Years</p>
              <p className="text-xs text-slate-500">Documented industry background with clean record.</p>
            </div>

            {/* Vehicles expertise column */}
            <div className="bg-slate-950/30 p-5 rounded-2xl border border-slate-850 space-y-3">
              <div className="flex items-center space-x-2 text-slate-400 text-xs uppercase tracking-wider font-bold">
                <Car className="h-4 w-4 text-emerald-400" />
                <span>Vehicle Approvals</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {driver.vehicleTypes.map((type, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-md"
                  >
                    {type}
                  </span>
                ))}
              </div>
            </div>

            {/* License details column */}
            <div className="bg-slate-950/30 p-5 rounded-2xl border border-slate-850 space-y-3">
              <div className="flex items-center space-x-2 text-slate-400 text-xs uppercase tracking-wider font-bold">
                <Calendar className="h-4 w-4 text-sky-400" />
                <span>License Details</span>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-300">Num: {driver.licenseNumber}</p>
                <p className="text-[11px] text-slate-500">
                  Expires: {new Date(driver.licenseExpiry).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
              {driver.licenseProofFile && (
                <a
                  href={`http://localhost:5000${driver.licenseProofFile}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 text-xs font-bold text-sky-400 hover:text-sky-300 transition-colors flex items-center space-x-1 hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View Proof Document</span>
                </a>
              )}
            </div>

            {/* Location & Rate details column */}
            <div className="bg-slate-950/30 p-5 rounded-2xl border border-slate-850 space-y-3">
              <div className="flex items-center space-x-2 text-slate-400 text-xs uppercase tracking-wider font-bold">
                <MapPin className="h-4 w-4 text-rose-400" />
                <span>Location & Rates</span>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-300 flex flex-wrap items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-500" />
                  <span>{driver.villageOrCity}</span>
                  {getDriverDistance() && (
                    <span className="text-emerald-400 font-bold ml-1">({getDriverDistance()} km away)</span>
                  )}
                </p>
                <p className="text-xs font-bold text-slate-300 flex items-center gap-1">
                  <DollarSign className="h-3.5 w-3.5 text-slate-500" />
                  <span>${driver.dailyRate} / day</span>
                </p>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 pt-1 border-t border-slate-800">
                  <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                  <span>{driver.averageRating > 0 ? `${driver.averageRating} ★ (${driver.ratingsCount} reviews)` : 'No ratings yet'}</span>
                </p>
              </div>
            </div>

          </div>

          {/* Assigned Vehicle Panel */}
          <div className="mt-8 border-t border-slate-800/60 pt-8">
            <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
              <Car className="h-5 w-5 text-indigo-400" />
              <span>Assigned Vehicle</span>
            </h3>

            {driver.assignedVehicle ? (
              <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-800/80 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-100 text-lg">{driver.assignedVehicle.vehicleName}</h4>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                    <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700">{driver.assignedVehicle.vehicleType}</span>
                    <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700">Reg: {driver.assignedVehicle.registrationNumber}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-500 block mb-1">Vehicle Condition</span>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    driver.assignedVehicle.condition === 'Excellent' || driver.assignedVehicle.condition === 'Good'
                      ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                      : 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
                  }`}>
                    {driver.assignedVehicle.condition}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-950/20 border border-dashed border-slate-800 rounded-2xl text-center">
                <p className="text-sm text-slate-400">No vehicle has been allocated to this driver.</p>
                {authRole === 'owner' && (
                  <Link to="/owner-dashboard" className="text-xs font-bold text-sky-400 hover:text-sky-300 transition-colors inline-block mt-2">
                    Allocate a vehicle from dashboard &rarr;
                  </Link>
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Booking Requests (Driver Self View) */}
      {authRole === 'driver' && authUser?._id === driver._id && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-400" />
            <span>My Booking Requests ({bookings.length})</span>
          </h3>

          {bookings.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No booking requests received yet.</p>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => (
                <div key={b._id} className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/85 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-slate-200 text-sm">Owner: {b.ownerId?.name}</p>
                    <p className="text-slate-400">Owner Location: {b.ownerId?.villageOrCity}</p>
                    {b.status === 'accepted' && (
                      <p className="text-sky-400 font-bold">Contact Phone: {b.ownerId?.phone}</p>
                    )}
                    <p className="text-slate-400">Vehicle: {b.vehicleId?.vehicleName} ({b.vehicleId?.vehicleType})</p>
                    <p className="text-slate-400">Date: {new Date(b.date).toLocaleDateString()} at {b.time}</p>
                    <p className="text-slate-400">Location: {b.location}</p>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      b.status === 'pending' ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20' :
                      b.status === 'accepted' ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' :
                      b.status === 'rejected' ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20' :
                      'text-slate-400 bg-slate-800 border border-slate-700'
                    }`}>
                      {b.status.toUpperCase()}
                    </span>
                  </div>

                  {b.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdateStatus(b._id, 'accepted')}
                        className="bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white px-4 py-2 rounded-lg text-xs font-bold border border-emerald-500/20 transition-all"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(b._id, 'rejected')}
                        className="bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white px-4 py-2 rounded-lg text-xs font-bold border border-rose-500/20 transition-all"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Booking Request Form (Owner View) */}
      {authRole === 'owner' && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-sky-400" />
            <span>Request Booking from {driver.name}</span>
          </h3>
          
          {bookingSuccess && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs">
              {bookingSuccess}
            </div>
          )}
          {bookingError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs">
              {bookingError}
            </div>
          )}

          <form onSubmit={handleBookingSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Vehicle Select */}
              <div className="flex flex-col space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Select Your Vehicle</label>
                <select
                  value={selectedVehicle}
                  onChange={(e) => setSelectedVehicle(e.target.value)}
                  className="glass-input text-xs bg-slate-950 py-2.5"
                  required
                >
                  <option value="">Choose vehicle...</option>
                  {authUser?.vehicles?.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.vehicleName} ({v.vehicleType} - Reg: {v.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>

              {/* Location */}
              <div className="flex flex-col space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Trip / Pickup Location</label>
                <input
                  type="text"
                  placeholder="E.g. Green Valley Farm"
                  value={bookingLocation}
                  onChange={(e) => setBookingLocation(e.target.value)}
                  className="glass-input text-xs"
                  required
                />
              </div>

              {/* Date */}
              <div className="flex flex-col space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Date</label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="glass-input text-xs"
                  required
                />
              </div>

              {/* Time */}
              <div className="flex flex-col space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Start Time</label>
                <input
                  type="text"
                  placeholder="E.g. 08:00 AM"
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="glass-input text-xs"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={bookingSubmitting}
                className="btn-primary text-xs px-6 py-2.5"
              >
                {bookingSubmitting ? 'Sending Request...' : 'Send Booking Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Nearby Owners Map (Driver Self View) */}
      {authRole === 'driver' && authUser?._id === driver._id && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-sky-400" />
              <span>Nearby Vehicle Owners Map (10 km radius)</span>
            </h3>
            <p className="text-xs text-slate-400">
              Discover vehicle owners looking for drivers in your vicinity. Click on a marker to view details.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 shadow-inner bg-slate-950/20 z-0">
            <div id="owners-leaflet-map" style={{ height: '350px' }} className="w-full relative z-0"></div>
          </div>

          {fetchingOwners ? (
            <p className="text-xs text-slate-500 animate-pulse">Scanning nearby owners...</p>
          ) : nearbyOwners.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No nearby owners found within a 10 km radius.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {nearbyOwners.map((owner) => (
                <div key={owner._id} className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between space-y-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">{owner.name}</h4>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-500" />
                      <span>{owner.villageOrCity} ({owner.distance} km away)</span>
                    </p>
                    {owner.vehicles && owner.vehicles.length > 0 ? (
                      <div className="mt-2 space-y-1">
                        <p className="text-[10px] text-slate-500 font-semibold">Registered Vehicles:</p>
                        {owner.vehicles.map((v) => (
                          <div key={v._id} className="text-xs bg-slate-850 p-2 rounded border border-slate-800 flex justify-between">
                            <span className="text-slate-300">{v.vehicleName} ({v.vehicleType})</span>
                            <span className="text-[10px] text-sky-400 font-bold bg-sky-500/10 px-1.5 py-0.5 rounded border border-sky-500/20">{v.whenNeeded}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 italic mt-1">No vehicle registered yet</p>
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-850 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Phone: <span className="font-semibold text-slate-350">{owner.phone}</span></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reviews List */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
          <span>Owner Reviews ({driver.reviews?.length || 0})</span>
        </h3>
        {driver.reviews && driver.reviews.length > 0 ? (
          <div className="space-y-4">
            {driver.reviews.map((r, i) => (
              <div key={i} className="bg-slate-950/40 p-4 rounded-xl border border-slate-850 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 text-sm">{r.ownerId?.name || 'Anonymous Owner'}</span>
                  <div className="flex items-center gap-1 text-xs text-yellow-400 font-semibold">
                    <Star className="h-3.5 w-3.5 fill-yellow-400" />
                    <span>{r.rating} / 5</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400">{r.review}</p>
                <span className="text-[10px] text-slate-500 block">
                  {new Date(r.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">No reviews yet for this driver.</p>
        )}
      </div>
    </div>
  );
};

export default DriverProfile;
