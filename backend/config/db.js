const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/driver_booking');
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Auto-seed mock data if empty
    const Driver = require('../database/Driver');
    const Owner = require('../database/Owner');
    const Vehicle = require('../database/Vehicle');
    const bcrypt = require('bcryptjs');

    const driverCount = await Driver.countDocuments();
    if (driverCount === 0) {
      console.log('Database is empty. Seeding initial mock data...');

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('password123', salt);

      // 1. Create a Mock Owner
      const mockOwner = await Owner.create({
        name: 'Alpha Fleet Logistics',
        phone: '+1 (555) 019-2834',
        email: 'fleet@alpha.com',
        password: hashedPassword,
        vehicles: []
      });

      // 2. Create Mock Vehicles for the Owner
      const v1 = await Vehicle.create({
        vehicleName: 'Ford Transit Cargo Van 2024',
        vehicleType: 'Van',
        registrationNumber: 'FLT-8892',
        condition: 'Excellent',
        ownerId: mockOwner._id,
        assignedDriver: null
      });

      const v2 = await Vehicle.create({
        vehicleName: 'Tesla Model Y 2024',
        vehicleType: 'SUV',
        registrationNumber: 'EVC-1029',
        condition: 'Excellent',
        ownerId: mockOwner._id,
        assignedDriver: null
      });

      const v3 = await Vehicle.create({
        vehicleName: 'Chevrolet Silverado 2023',
        vehicleType: 'Truck',
        registrationNumber: 'TRK-4456',
        condition: 'Good',
        ownerId: mockOwner._id,
        assignedDriver: null
      });

      // Update owner vehicle list
      mockOwner.vehicles.push(v1._id, v2._id, v3._id);
      await mockOwner.save();

      // 3. Create Mock Drivers
      // Driver 1: Verified, Available, Assigned to Tesla
      const d1 = await Driver.create({
        name: 'David Miller',
        phone: '+1 (555) 321-4567',
        email: 'david@driver.com',
        password: hashedPassword,
        profilePhoto: '',
        licenseNumber: 'DL-A77689',
        licenseExpiry: new Date('2030-12-31'),
        experienceYears: 8,
        vehicleTypes: ['SUV', 'Sedan', 'Hatchback'],
        licenseProofFile: '',
        isAvailable: true,
        isVerified: true,
        assignedVehicle: v2._id
      });
      v2.assignedDriver = d1._id;
      await v2.save();

      // Driver 2: Verified, Available, Unassigned
      const d2 = await Driver.create({
        name: 'Sarah Connor',
        phone: '+1 (555) 987-6543',
        email: 'sarah@driver.com',
        password: hashedPassword,
        profilePhoto: '',
        licenseNumber: 'DL-B88902',
        licenseExpiry: new Date('2028-05-15'),
        experienceYears: 12,
        vehicleTypes: ['Truck', 'SUV', 'Van'],
        licenseProofFile: '',
        isAvailable: true,
        isVerified: true,
        assignedVehicle: null
      });

      // Driver 3: Pending verification (unverified), Unavailable
      const d3 = await Driver.create({
        name: 'Marcus Wright',
        phone: '+1 (555) 456-7890',
        email: 'marcus@driver.com',
        password: hashedPassword,
        profilePhoto: '',
        licenseNumber: 'DL-C11234',
        licenseExpiry: new Date('2027-09-20'),
        experienceYears: 4,
        vehicleTypes: ['Sedan', 'Hatchback'],
        licenseProofFile: '/uploads/sample-license-proof.pdf', // mock file link
        isAvailable: false,
        isVerified: false,
        assignedVehicle: null
      });

      console.log('Seeding completed successfully!');
    }
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
