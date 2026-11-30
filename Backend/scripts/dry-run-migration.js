// scripts/dry-run-migration.js
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

async function dryRunMigration() {
  try {
    // Use CONNECTION_STRING from .env
    const MONGODB_URI = process.env.CONNECTION_STRING;
    
    if (!MONGODB_URI) {
      console.error('❌ CONNECTION_STRING not found in .env file');
      console.log('📝 Please make sure CONNECTION_STRING is set in your .env file');
      return;
    }
    
    console.log('✅ Found CONNECTION_STRING');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check total bookings
    const totalBookings = await Booking.countDocuments();
    console.log(`📊 Total bookings: ${totalBookings}`);

    // Check bookings without ticket numbers
    const withoutTicket = await Booking.countDocuments({ 
      $or: [
        { ticketNumber: { $exists: false } },
        { ticketNumber: null }
      ]
    });
    console.log(`📊 Bookings without ticket numbers: ${withoutTicket}`);

    // Get the last ticket number
    const lastBooking = await Booking.findOne({ 
      ticketNumber: { $exists: true, $ne: null } 
    })
    .sort({ ticketNumber: -1 })
    .select('ticketNumber');

    const startNumber = lastBooking ? lastBooking.ticketNumber + 1 : 1;
    console.log(`📝 Will start ticket numbers from: ${startNumber}`);

    // Show sample bookings that will be migrated
    const sampleBookings = await Booking.find({
      $or: [
        { ticketNumber: { $exists: false } },
        { ticketNumber: null }
      ]
    })
    .sort({ createdAt: 1 })
    .limit(10)
    .select('bookingId name createdAt');

    console.log(`\n📋 Sample bookings to migrate (first 10):`);
    if (sampleBookings.length === 0) {
      console.log('   No bookings to migrate');
    } else {
      sampleBookings.forEach((b, index) => {
        console.log(`   Will get #${startNumber + index} - ${b.bookingId} - ${b.name} (${b.createdAt})`);
      });
    }

    if (withoutTicket > 10) {
      console.log(`   ... and ${withoutTicket - 10} more bookings`);
    }

    console.log('\n✅ Dry run completed. No changes were made.');
    console.log('ℹ️ To execute migration, run: npm run migrate-tickets');

  } catch (error) {
    console.error('❌ Dry run failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

dryRunMigration().catch(console.error);