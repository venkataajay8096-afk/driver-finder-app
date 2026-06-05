const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const Driver = require('./database/Driver');
const Owner = require('./database/Owner');
const Vehicle = require('./database/Vehicle');

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/driver_booking';

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB Connected for seeding...');

    // Default to Hyderabad coordinates
    let baseLon = 78.4867;
    let baseLat = 17.3850;

    // Check if there is an owner with valid, non-zero coordinates
    const owners = await Owner.find({});
    let foundValid = false;

    for (const owner of owners) {
      if (owner.location && owner.location.coordinates && owner.location.coordinates.length === 2) {
        const [lon, lat] = owner.location.coordinates;
        // Treat near-zero coordinates (absolute value < 1) as uninitialized/placeholder
        if (Math.abs(lon) > 1 && Math.abs(lat) > 1) {
          baseLon = lon;
          baseLat = lat;
          foundValid = true;
          console.log(`Using existing owner's location as base center: [${baseLon}, ${baseLat}] (${owner.villageOrCity})`);
          break;
        }
      }
    }

    if (!foundValid) {
      const drivers = await Driver.find({});
      for (const driver of drivers) {
        if (driver.location && driver.location.coordinates && driver.location.coordinates.length === 2) {
          const [lon, lat] = driver.location.coordinates;
          if (Math.abs(lon) > 1 && Math.abs(lat) > 1) {
            baseLon = lon;
            baseLat = lat;
            foundValid = true;
            console.log(`Using existing driver's location as base center: [${baseLon}, ${baseLat}] (${driver.villageOrCity})`);
            break;
          }
        }
      }
    }

    if (!foundValid) {
      console.log(`No users with custom coordinates found. Defaulting to Hyderabad center: [${baseLon}, ${baseLat}]`);
    }

    // 2. Hash a common password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('123456', salt);

    // 3. Define drivers with varying coordinates.
    // Specifying some drivers who drive ONLY a Tractor.
    const driversData = [
      {
        name: 'Tractor King Raju',
        phone: '9876543210',
        email: 'raju.tractor@flow.com',
        password: hashedPassword,
        licenseNumber: 'TS-09-TRACT-2026',
        licenseExpiry: new Date('2035-12-31'),
        experienceYears: 12,
        dailyRate: 150,
        villageOrCity: 'Hyderabad Rural',
        vehicleTypes: ['Tractor'], // drives ONLY Tractor!
        isAvailable: true,
        isVerified: true,
        location: {
          type: 'Point',
          coordinates: [baseLon + 0.015, baseLat + 0.012] // Offset roughly 2km
        }
      },
      {
        name: 'Gopal Yadav (Multi-utility)',
        phone: '9848022338',
        email: 'gopal.yadav@flow.com',
        password: hashedPassword,
        licenseNumber: 'TS-07-COMM-9988',
        licenseExpiry: new Date('2032-05-15'),
        experienceYears: 8,
        dailyRate: 200,
        villageOrCity: 'Secunderabad Outer',
        vehicleTypes: ['Tractor', 'Truck'], // drives Tractor and Truck
        isAvailable: true,
        isVerified: true,
        location: {
          type: 'Point',
          coordinates: [baseLon - 0.018, baseLat + 0.020] // Offset roughly 3km
        }
      },
      {
        name: 'Kiran Goud (Tractor Specialist)',
        phone: '9123456789',
        email: 'kiran.goud@flow.com',
        password: hashedPassword,
        licenseNumber: 'TS-12-TR-2345',
        licenseExpiry: new Date('2033-08-20'),
        experienceYears: 5,
        dailyRate: 120,
        villageOrCity: 'Begumpet North',
        vehicleTypes: ['Tractor'], // drives ONLY Tractor!
        isAvailable: true,
        isVerified: true,
        location: {
          type: 'Point',
          coordinates: [baseLon + 0.008, baseLat - 0.015] // Offset roughly 1.8km
        }
      },
      {
        name: 'Ramesh Sen (Truck Driver)',
        phone: '9988776655',
        email: 'ramesh.sen@flow.com',
        password: hashedPassword,
        licenseNumber: 'TS-02-HV-3456',
        licenseExpiry: new Date('2030-01-01'),
        experienceYears: 15,
        dailyRate: 250,
        villageOrCity: 'Koti Hub',
        vehicleTypes: ['Truck', 'Bus'], // No tractor
        isAvailable: true,
        isVerified: true,
        location: {
          type: 'Point',
          coordinates: [baseLon - 0.005, baseLat - 0.008] // Offset roughly 1km
        }
      }
    ];

    // 4. Define owners with varying coordinates
    const ownersData = [
      {
        name: 'Somesh Patel',
        phone: '9345678901',
        email: 'somesh.patel@flow.com',
        password: hashedPassword,
        villageOrCity: 'Hyderabad Suburb',
        location: {
          type: 'Point',
          coordinates: [baseLon + 0.022, baseLat - 0.010]
        },
        vehicleDetails: {
          vehicleName: 'Mahindra Arjun Novo 605',
          vehicleType: 'Tractor',
          registrationNumber: 'TS-08-TR-1234',
          condition: 'Excellent',
          whenNeeded: 'Daily'
        }
      },
      {
        name: 'Venkat Reddy',
        phone: '9440123456',
        email: 'venkat.reddy@flow.com',
        password: hashedPassword,
        villageOrCity: 'Ameerpet Extension',
        location: {
          type: 'Point',
          coordinates: [baseLon - 0.025, baseLat - 0.015]
        },
        vehicleDetails: {
          vehicleName: 'John Deere 5310',
          vehicleType: 'Tractor',
          registrationNumber: 'TS-09-TR-5678',
          condition: 'Good',
          whenNeeded: 'Weekly'
        }
      }
    ];

    // Delete existing seeded users so we don't duplicate
    const emailsToDelete = [
      'raju.tractor@flow.com',
      'gopal.yadav@flow.com',
      'kiran.goud@flow.com',
      'ramesh.sen@flow.com',
      'somesh.patel@flow.com',
      'venkat.reddy@flow.com'
    ];

    await Driver.deleteMany({ email: { $in: emailsToDelete } });
    await Owner.deleteMany({ email: { $in: emailsToDelete } });

    // Seed drivers
    for (const d of driversData) {
      await Driver.create(d);
      console.log(`Seeded driver: ${d.name} (vehicleTypes: ${d.vehicleTypes.join(', ')})`);
    }

    // Seed owners and their vehicles
    for (const o of ownersData) {
      const { vehicleDetails, ...ownerFields } = o;
      
      // Clean up previous registration
      await Vehicle.deleteOne({ registrationNumber: vehicleDetails.registrationNumber });

      const owner = await Owner.create(ownerFields);
      
      const vehicle = await Vehicle.create({
        ...vehicleDetails,
        ownerId: owner._id,
        assignedDriver: null
      });

      owner.vehicles.push(vehicle._id);
      await owner.save();

      console.log(`Seeded owner: ${owner.name} with vehicle: ${vehicleDetails.vehicleName} (${vehicleDetails.vehicleType})`);
    }

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
