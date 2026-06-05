import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { User, Phone, Mail, Lock, ShieldAlert, Award, FileText, Camera, Upload, AlertCircle, MapPin, DollarSign, Car, Eye, EyeOff } from 'lucide-react';

const DriverRegister = () => {
  const navigate = useNavigate();

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [villageOrCity, setVillageOrCity] = useState('');
  const [dailyRate, setDailyRate] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [selectedVehicles, setSelectedVehicles] = useState([]);
  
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
  
  // Files states
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState(null);
  const [licenseProof, setLicenseProof] = useState(null);
  const [licenseProofName, setLicenseProofName] = useState('');

  // Status states
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const vehicleOptions = ['Car', 'Tractor', 'Truck', 'Bus', 'Van', 'Other'];

  const handleVehicleToggle = (type) => {
    if (selectedVehicles.includes(type)) {
      setSelectedVehicles(selectedVehicles.filter(v => v !== type));
    } else {
      setSelectedVehicles([...selectedVehicles, type]);
    }
  };

  const handleProfilePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePhoto(file);
      setProfilePhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleLicenseProofChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLicenseProof(file);
      setLicenseProofName(file.name);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    
    // Quick validation
    if (selectedVehicles.length === 0) {
      setError('Please select at least one vehicle type expertise.');
      return;
    }
    if (!licenseProof) {
      setError('Please upload a document as proof of your license.');
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('phone', phone);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('villageOrCity', villageOrCity);
      formData.append('dailyRate', dailyRate);
      formData.append('licenseNumber', licenseNumber);
      formData.append('licenseExpiry', licenseExpiry);
      formData.append('experienceYears', experienceYears);
      
      if (latitude && longitude) {
        formData.append('latitude', latitude);
        formData.append('longitude', longitude);
      }
      
      // Append list as string
      formData.append('vehicleTypes', selectedVehicles.join(','));
      
      if (profilePhoto) {
        formData.append('profilePhoto', profilePhoto);
      }
      if (licenseProof) {
        formData.append('licenseProofFile', licenseProof);
      }

      await api.post('/drivers', formData);

      setSuccess('Registration successful! Redirecting to login page...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to register driver. Please check your data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fade-in max-w-4xl mx-auto px-4 py-8">
      <div className="bg-slate-900 border border-slate-800 p-6 sm:p-10 rounded-3xl shadow-2xl relative">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-indigo-400 pointer-events-none">
          <FileText className="h-40 w-40" />
        </div>

        {/* Header */}
        <div className="space-y-2 mb-8 relative z-10">
          <h2 className="text-3xl font-extrabold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
            Driver Registration
          </h2>
          <p className="text-sm text-slate-400">
            Create your account, upload credentials, and list your driving expertise.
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* LEFT COLUMN: Personal Info */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-400 border-b border-slate-800 pb-2">Personal Information</h3>
              
              {/* Full Name */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Full Name</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Phone Number */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Phone Number</label>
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

              {/* Email Address */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="john@example.com"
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
            </div>

            {/* RIGHT COLUMN: Driving Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-400 border-b border-slate-800 pb-2">Licensing & Experience</h3>
              
              {/* License Number */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">License Number</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="DL-123456789"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <FileText className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Expiry Date */}
                <div className="flex flex-col space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">License Expiry</label>
                  <input
                    type="date"
                    value={licenseExpiry}
                    onChange={(e) => setLicenseExpiry(e.target.value)}
                    className="w-full glass-input"
                    required
                  />
                </div>

                {/* Years Experience */}
                <div className="flex flex-col space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Years Experience</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="50"
                      placeholder="5"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full glass-input pl-10"
                      required
                    />
                    <Award className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                  </div>
                </div>
              </div>

              {/* Daily Rate */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Daily Rate / Charge (USD / day)</label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    placeholder="50"
                    value={dailyRate}
                    onChange={(e) => setDailyRate(e.target.value)}
                    className="w-full glass-input pl-10"
                    required
                  />
                  <DollarSign className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Profile Photo Upload */}
              <div className="flex flex-col space-y-2">
                <label className="text-xs font-semibold text-slate-300">Profile Photo</label>
                <div className="flex items-center space-x-4 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                  <div className="h-14 w-14 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center relative group">
                    {profilePhotoPreview ? (
                      <img src={profilePhotoPreview} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <Camera className="h-6 w-6 text-slate-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors border border-slate-700 inline-flex items-center space-x-1.5">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Choose Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProfilePhotoChange}
                        className="hidden"
                      />
                    </label>
                    <p className="text-[10px] text-slate-500 mt-1">PNG, JPG or JPEG up to 2MB</p>
                  </div>
                </div>
              </div>

              {/* License Proof PDF upload */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Upload License Document (Proof)</label>
                <div className="flex items-center space-x-4 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                  <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors border border-slate-700 inline-flex items-center space-x-1.5 shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Proof</span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                      onChange={handleLicenseProofChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-slate-400 truncate max-w-[200px]" title={licenseProofName}>
                    {licenseProofName || 'No document selected'}
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* Vehicle Expertise Selection */}
          <div className="space-y-2 border-t border-slate-850 pt-4">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
              <Car className="h-4 w-4 text-emerald-400" />
              <span>Vehicle Type Expertise</span>
            </label>
            <p className="text-[11px] text-slate-500">Select all vehicle models you are certified to operate.</p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              {vehicleOptions.map((type) => {
                const isSelected = selectedVehicles.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleVehicleToggle(type)}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/50 shadow shadow-emerald-500/10 scale-105'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between gap-4 border-t border-slate-850">
            <Link to="/login" className="text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors">
              Already have an account? Login
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn-neon-green px-8 py-3 flex items-center justify-center font-bold"
            >
              {submitting ? 'Registering...' : 'Register as Driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DriverRegister;
