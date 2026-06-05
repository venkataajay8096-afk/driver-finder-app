import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { Search, SlidersHorizontal, ShieldCheck, ShieldAlert, Award, Car, CheckCircle2, XCircle, MapPin, Star, DollarSign } from 'lucide-react';

const Homepage = () => {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [availability, setAvailability] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [minExperience, setMinExperience] = useState('');
  const [villageOrCity, setVillageOrCity] = useState('');

  // Geolocation & Proximity search states
  const [isNearbyActive, setIsNearbyActive] = useState(false);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [radius, setRadius] = useState(10);
  const [detectedAreaName, setDetectedAreaName] = useState('');
  const [detecting, setDetecting] = useState(false);

  // Vehicle types for dropdown
  const vehicleOptions = ['Car', 'Tractor', 'Truck', 'Bus', 'Van', 'Other'];

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      let res;
      if (isNearbyActive && latitude && longitude) {
        res = await api.get('/drivers/nearby', {
          params: {
            latitude,
            longitude,
            radius
          }
        });
      } else {
        const params = {};
        if (searchTerm) params.search = searchTerm;
        if (availability) params.availability = availability;
        if (vehicleType) params.vehicleType = vehicleType;
        if (minExperience) params.minExperience = minExperience;
        if (villageOrCity) params.villageOrCity = villageOrCity;

        res = await api.get('/drivers', { params });
      }

      let data = res.data;
      if (isNearbyActive) {
        // Apply other filters on top of the proximity search results
        if (searchTerm) {
          data = data.filter(d => 
            d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            d.email.toLowerCase().includes(searchTerm.toLowerCase())
          );
        }
        if (vehicleType) {
          data = data.filter(d => 
            d.vehicleTypes && d.vehicleTypes.some(vt => vt.toLowerCase().includes(vehicleType.toLowerCase()))
          );
        }
        if (minExperience) {
          data = data.filter(d => d.experienceYears >= Number(minExperience));
        }
      }

      setDrivers(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch drivers. Please check server connection.');
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch when filters change (debounced search would be nice, but simple trigger is fine)
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchDrivers();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, availability, vehicleType, minExperience, villageOrCity, isNearbyActive, latitude, longitude, radius]);

  const handleDetectNearby = () => {
    if (isNearbyActive) {
      setIsNearbyActive(false);
      setLatitude(null);
      setLongitude(null);
      setDetectedAreaName('');
      return;
    }

    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setLatitude(lat);
        setLongitude(lon);
        setIsNearbyActive(true);

        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`);
          const data = await response.json();
          if (data && data.address) {
            const addr = data.address;
            const placeName = addr.village || addr.city || addr.town || addr.suburb || addr.neighbourhood || addr.county || 'Detected Area';
            const city = addr.state ? `${placeName}, ${addr.state}` : placeName;
            setDetectedAreaName(city);
          } else {
            setDetectedAreaName(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
          }
        } catch (err) {
          console.error(err);
          setDetectedAreaName(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        console.error(err);
        alert('Failed to detect location. Please search manually or try again.');
        setDetecting(false);
      }
    );
  };

  const handleReset = () => {
    setSearchTerm('');
    setAvailability('');
    setVehicleType('');
    setMinExperience('');
    setVillageOrCity('');
    setIsNearbyActive(false);
    setLatitude(null);
    setLongitude(null);
    setDetectedAreaName('');
  };

  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (!isNearbyActive || !latitude || !longitude || !window.L) {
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

    // Check if map container is available in DOM
    const mapContainer = document.getElementById('leaflet-map');
    if (!mapContainer) return;

    // Initialize or reset map
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch (e) {
        console.error(e);
      }
      mapInstanceRef.current = null;
    }

    const map = L.map('leaflet-map').setView([latitude, longitude], 12);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Owner icon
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

    L.marker([latitude, longitude], { icon: ownerIcon })
      .addTo(map)
      .bindPopup(`<div class="text-slate-950 font-bold text-xs p-1">Your Location<br/><span class="font-normal text-[10px] text-slate-500">${detectedAreaName}</span></div>`)
      .openPopup();

    // Driver icons
    const markers = [];
    drivers.forEach(driver => {
      if (driver.location && driver.location.coordinates && driver.location.coordinates.length === 2) {
        let [lon, lat] = driver.location.coordinates;
        
        // Skip dummy/zero coordinates
        if (lat === 0 && lon === 0) return;

        // If driver matches owner location exactly, apply a slight offset so both pins are visible
        if (lat === latitude && lon === longitude) {
          lat += 0.0003;
          lon += 0.0003;
        }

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

        const marker = L.marker([lat, lon], { icon: driverIcon })
          .addTo(map)
          .bindPopup(`
            <div class="p-1 font-sans text-slate-800" style="min-width: 140px;">
              <h4 class="font-bold text-sm mb-0.5 text-slate-900">${driver.name}</h4>
              <p class="text-xs text-slate-500 mb-1">${driver.vehicleTypes ? driver.vehicleTypes.join(', ') : ''}</p>
              <p class="text-xs font-semibold text-emerald-600 mb-1">${driver.distance || 0} km away</p>
              <p class="text-xs font-medium text-slate-700">$${driver.dailyRate}/day</p>
              <a href="/driver/${driver._id}" style="display: block; text-align: center; background: #0ea5e9; color: white; text-decoration: none; font-size: 10px; font-weight: bold; padding: 6px 12px; margin-top: 8px; border-radius: 6px; border: none;">View Profile</a>
            </div>
          `);
        markers.push(marker);

        // Draw a dotted line connecting the owner to the driver
        L.polyline([[latitude, longitude], [lat, lon]], {
          color: '#10b981',
          weight: 2,
          dashArray: '6, 8',
          opacity: 0.75
        }).addTo(map).bindTooltip(`${driver.distance || 0} km away`, {
          permanent: true,
          direction: 'center',
          className: 'custom-polyline-tooltip'
        });
      }
    });

    // Auto-fit bounds if we have drivers
    if (markers.length > 0) {
      try {
        const boundsPoints = [[latitude, longitude], ...drivers.map(d => [d.location.coordinates[1], d.location.coordinates[0]])];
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
  }, [isNearbyActive, latitude, longitude, drivers]);

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      
      {/* Hero Section */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 p-8 sm:p-12 lg:p-16 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-r from-sky-500/10 to-indigo-500/10 pointer-events-none" />
        <div className="space-y-6 max-w-2xl z-10">
          <span className="px-3 py-1 text-xs font-semibold text-sky-400 bg-sky-500/10 rounded-full border border-sky-500/20 uppercase tracking-wider">
            Premium Booking Service
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Find and Hire <br className="hidden sm:inline"/>
            <span className="bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Verified Drivers
            </span> Instantly
          </h1>
          <p className="text-slate-400 text-base sm:text-lg">
            Empowering fleet managers and vehicle owners to hire certified professional drivers. Manage schedules, verify credentials, and allocate vehicles seamlessly.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link to="/register-driver" className="btn-primary">
              Register as Driver
            </Link>
            <Link to="/register-owner" className="btn-secondary">
              Register as Owner
            </Link>
          </div>
        </div>
        
        {/* Decorative Grid Image */}
        <div className="relative w-full md:w-96 h-64 md:h-80 flex items-center justify-center bg-slate-950/40 rounded-2xl border border-slate-800/50 shadow-inner z-10">
          <div className="text-center p-6 space-y-4">
            <div className="relative inline-block">
              <Car className="h-16 w-16 text-sky-400 mx-auto animate-pulse" />
              <div className="absolute -top-1 -right-1 bg-emerald-500 h-4 w-4 rounded-full border-2 border-slate-900 animate-ping" />
              <div className="absolute -top-1 -right-1 bg-emerald-500 h-4 w-4 rounded-full border-2 border-slate-900" />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-slate-200">Real-Time Allocation</p>
              <p className="text-xs text-slate-400 max-w-xs">Filter through experienced operators ready for instant assignment.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-sky-400" />
              <span>Search & Filter Drivers</span>
            </h2>
            <p className="text-sm text-slate-400">Refine criteria to find the perfect professional for your operations.</p>
          </div>
          {(searchTerm || availability || vehicleType || minExperience || villageOrCity) && (
            <button
              onClick={handleReset}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 transition-colors bg-rose-500/10 border border-rose-500/20 px-3.5 py-1.5 rounded-lg"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 bg-slate-900/40 p-5 rounded-2xl border border-slate-800/80 animate-fade-in">
          {/* Search text input */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Driver Name / Email</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full glass-input pl-10 pr-4 py-2"
              />
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
            </div>
          </div>

          {/* Village / City Filter */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Village / City</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Village or City..."
                value={villageOrCity}
                onChange={(e) => setVillageOrCity(e.target.value)}
                disabled={isNearbyActive}
                className="w-full glass-input pl-10 pr-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
            </div>
          </div>

          {/* Availability Filter */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Availability Status</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              disabled={isNearbyActive}
              className="glass-input w-full py-2 bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">All Statuses</option>
              <option value="true">Available</option>
              <option value="false">Unavailable</option>
            </select>
          </div>

          {/* Vehicle Expertise Filter */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Vehicle Type Expertise</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="glass-input w-full py-2 bg-slate-900"
            >
              <option value="">Any Vehicle Type</option>
              {vehicleOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          {/* Experience Filter */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Min Experience (Years): {minExperience || 'Any'}</label>
            <input
              type="range"
              min="0"
              max="25"
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500 my-3"
            />
          </div>

          {/* Discover Near Me button */}
          <div className="flex flex-col justify-end">
            <button
              type="button"
              onClick={handleDetectNearby}
              disabled={detecting}
              className={`w-full py-2.5 px-4 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 border ${
                isNearbyActive
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                  : 'bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white border-transparent shadow-lg shadow-sky-500/15 scale-100 active:scale-95'
              }`}
            >
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{detecting ? 'Detecting...' : isNearbyActive ? 'Reset GPS' : 'Near Me (GPS)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nearby Active Map & Slider Block */}
      {isNearbyActive && latitude && longitude && (
        <div className="space-y-6 bg-slate-900/60 p-6 rounded-3xl border border-slate-800 shadow-xl animate-fade-in relative z-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-emerald-400" />
                <span>Nearby Available Drivers Map</span>
              </h3>
              <p className="text-sm text-slate-400">
                Showing available drivers within <span className="text-emerald-400 font-semibold">{radius} km</span> of <span className="text-sky-400 font-semibold">{detectedAreaName || 'your detected location'}</span>.
              </p>
            </div>
            
            {/* Radius slider */}
            <div className="w-full md:w-72 bg-slate-950/40 p-4 rounded-xl border border-slate-800 flex flex-col space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>Radius Limit:</span>
                <span className="text-emerald-400 font-bold">{radius} km</span>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                value={radius}
                onChange={(e) => setRadius(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>
          </div>

          {/* Interactive Leaflet Map Container */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 shadow-inner bg-slate-950/20">
            <div id="leaflet-map" style={{ height: '400px' }} className="w-full relative z-0"></div>
          </div>
        </div>
      )}

      {/* Driver Cards Grid */}
      <div>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-card p-6 h-60 animate-pulse bg-slate-900/40">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="rounded-full bg-slate-800 h-12 w-12" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-slate-800 rounded w-3/4" />
                    <div className="h-3 bg-slate-800 rounded w-1/2" />
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="h-3 bg-slate-800 rounded w-full" />
                  <div className="h-3 bg-slate-800 rounded w-5/6" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center p-12 bg-rose-500/10 border border-rose-500/20 rounded-2xl">
            <p className="text-rose-400 font-semibold">{error}</p>
          </div>
        ) : drivers.length === 0 ? (
          <div className="text-center p-16 bg-slate-900/20 border border-slate-800 rounded-2xl space-y-3">
            <p className="text-slate-400 text-lg">No drivers found matching your search criteria.</p>
            <button onClick={handleReset} className="text-sky-400 hover:text-sky-300 font-medium text-sm">
              Clear filters and try again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {drivers.map((driver) => (
              <div key={driver._id} className="glass-card glass-card-hover p-6 flex flex-col justify-between space-y-6">
                
                {/* Card Header: Profile Info */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4">
                    {driver.profilePhoto ? (
                      <img
                        src={`http://localhost:5000${driver.profilePhoto}`}
                        alt={driver.name}
                        className="h-14 w-14 rounded-xl object-cover border border-slate-700 shadow"
                        onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150' }}
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-sky-400 text-lg">
                        {driver.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-slate-100 text-lg">{driver.name}</h3>
                      <p className="text-xs text-slate-400">{driver.phone}</p>
                    </div>
                  </div>

                  {/* Verification Badge */}
                  {driver.isVerified ? (
                    <div className="flex items-center text-xs text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2 py-1 rounded-md" title="Verified Driver">
                      <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                      <span>Verified</span>
                    </div>
                  ) : (
                    <div className="flex items-center text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-md" title="Verification Pending">
                      <ShieldAlert className="h-3.5 w-3.5 mr-1" />
                      <span>Pending</span>
                    </div>
                  )}
                </div>

                {/* Card Body: Details & Expertise */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-indigo-400" />
                      Experience
                    </span>
                    <span className="font-semibold text-slate-200">{driver.experienceYears} Years</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-rose-400" />
                      Location
                    </span>
                    <span className="font-semibold text-slate-200">
                      {driver.distance !== undefined ? (
                        <span className="text-emerald-400 font-bold">{driver.distance} km away</span>
                      ) : (
                        driver.villageOrCity
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <DollarSign className="h-4 w-4 text-amber-400" />
                      Daily Rate
                    </span>
                    <span className="font-semibold text-slate-200">${driver.dailyRate} / day</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                      Rating
                    </span>
                    <span className="font-semibold text-slate-200">
                      {driver.averageRating > 0 ? `${driver.averageRating} ★ (${driver.ratingsCount} reviews)` : 'No ratings yet'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      Availability
                    </span>
                    {driver.isAvailable ? (
                      <span className="flex items-center text-xs text-emerald-400 bg-emerald-500/15 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">
                        Available
                      </span>
                    ) : (
                      <span className="flex items-center text-xs text-slate-500 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full font-medium">
                        Unavailable
                      </span>
                    )}
                  </div>

                  {driver.assignedVehicle && (
                    <div className="flex items-center justify-between text-sm bg-slate-900/50 p-2 rounded-lg border border-slate-800/80">
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Car className="h-3.5 w-3.5 text-sky-400" />
                        Vehicle Assigned:
                      </span>
                      <span className="text-xs font-medium text-slate-300">
                        {driver.assignedVehicle.vehicleName}
                      </span>
                    </div>
                  )}

                  {/* Vehicle Expertise Pills */}
                  <div className="pt-2">
                    <p className="text-xs text-slate-500 mb-1.5">Expertise:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {driver.vehicleTypes.map((type, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md"
                        >
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* View Details Link */}
                <div className="pt-2">
                  <Link
                    to={`/driver/${driver._id}`}
                    className="block text-center text-sm font-semibold text-sky-400 hover:text-sky-300 transition-colors bg-sky-500/5 hover:bg-sky-500/10 border border-sky-500/15 hover:border-sky-500/30 py-2.5 rounded-xl"
                  >
                    View Full Profile
                  </Link>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default Homepage;
