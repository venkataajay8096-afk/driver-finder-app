import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { User, Phone, Mail, Lock, Car, FileText, CheckSquare, ShieldCheck, AlertCircle, MapPin, Clock, Eye, EyeOff } from 'lucide-react';

const OwnerRegister = () => {
  const navigate = useNavigate();

  // Owner details
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [villageOrCity, setVillageOrCity] = useState('');

  // Geolocation states
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleDetectLocation = () => {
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
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`);
          const data = await response.json();
          if (data && data.address) {
            const addr = data.address;
            const placeName = addr.village || addr.city || addr.town || addr.suburb || addr.neighbourhood || addr.county || 'Detected Area';
            const city = addr.state ? `${placeName}, ${addr.state}` : placeName;
            setVillageOrCity(city);
          } else {
            setVillageOrCity(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
          }
        } catch (err) {
          console.error(err);
          setVillageOrCity(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        console.error(err);
        alert('Failed to detect location. Please type manually.');
        setDetecting(false);
      }
    );
  };

  // Vehicle details
  const [vehicleName, setVehicleName] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [condition, setCondition] = useState('');
  const [whenNeeded, setWhenNeeded] = useState('');

  // States
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const vehicleOptions = ['Car', 'Tractor', 'Truck', 'Bus', 'Van', 'Other'];
  const conditionOptions = ['Excellent', 'Good', 'Fair', 'Needs Maintenance'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        name,
        phone,
        email,
        password,
        villageOrCity,
        latitude,
        longitude,
        vehicleName,
        vehicleType,
        registrationNumber,
        condition,
        whenNeeded
      };

      await api.post('/owners', payload);

      setSuccess('Owner and vehicle registered successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Registration failed. Please check input parameters.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fade-in max-w-4xl mx-auto px-4 py-8">
      <div className="bg-slate-900 border border-slate-800 p-6 sm:p-10 rounded-3xl shadow-2xl relative">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-sky-400 pointer-events-none">
          <Car className="h-40 w-40" />
        </div>

        {/* Header */}
        <div className="space-y-2 mb-8 relative z-10">
          <h2 className="text-3xl font-extrabold bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
            Owner & Fleet Registration
          </h2>
          <p className="text-sm text-slate-400">
            Create an owner account and register your first fleet vehicle to assign operators.
          </p>
        </div>

        {error && (
          <div className="flex items-center space-x-2 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl mb-6">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl mb-6">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Owner credentials section */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-sky-400 border-b border-slate-850 pb-2 flex items-center gap-1.5">
                <User className="h-4 w-4" />
                <span>Owner Credentials</span>
              </h3>

              {/* Owner Name */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Owner Name</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Jane Smith"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Phone */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Contact Phone</label>
                <div className="relative">
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Email */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="owner@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Password</label>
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

              {/* Village or City */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Village or City</label>
                <div className="flex gap-2">
                  <div className="relative flex-grow">
                    <input
                      type="text"
                      placeholder="Enter village or city name"
                      value={villageOrCity}
                      onChange={(e) => setVillageOrCity(e.target.value)}
                      className="w-full glass-input pl-10"
                      required
                    />
                    <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                  </div>
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={detecting}
                    className="bg-slate-800 border border-slate-700 hover:bg-slate-750 text-slate-200 text-xs px-3.5 rounded-xl transition-all shrink-0 font-medium"
                  >
                    {detecting ? 'Detecting...' : 'Detect GPS'}
                  </button>
                </div>
              </div>
            </div>

            {/* Vehicle registration section */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-indigo-400 border-b border-slate-850 pb-2 flex items-center gap-1.5">
                <Car className="h-4 w-4" />
                <span>Initial Vehicle Details</span>
              </h3>

              {/* Vehicle Name */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Vehicle Make & Model</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Toyota Camry 2024"
                    value={vehicleName}
                    onChange={(e) => setVehicleName(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <Car className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Vehicle Type */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Vehicle Type</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="glass-input w-full py-2.5 bg-slate-900"
                  required
                >
                  <option value="">Select Type</option>
                  {vehicleOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {/* Registration Number */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Registration / Plate Number</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="XYZ-9876"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <FileText className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Condition */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Vehicle Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="glass-input w-full py-2.5 bg-slate-900"
                  required
                >
                  <option value="">Select Condition</option>
                  {conditionOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {/* When Needed / Driver Frequency */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">When do you need a driver?</label>
                <select
                  value={whenNeeded}
                  onChange={(e) => setWhenNeeded(e.target.value)}
                  className="glass-input w-full py-2.5 bg-slate-900"
                  required
                >
                  <option value="">Select Schedule</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="One-time Trip">One-time Trip</option>
                </select>
              </div>
            </div>

          </div>

          <div className="pt-6 flex items-center justify-between gap-4 border-t border-slate-850">
            <Link to="/login" className="text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors">
              Already have an account? Login
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary px-8 py-3 flex items-center justify-center font-bold"
            >
              {submitting ? 'Registering...' : 'Register as Owner'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OwnerRegister;
