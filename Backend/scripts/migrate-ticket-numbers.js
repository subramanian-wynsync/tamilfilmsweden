// scripts/migrate-ticket-numbers.js
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

async function migrateTicketNumbers() {
  let connection = null;
  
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
    connection = mongoose.connection;
    console.log('✅ Connected to MongoDB');

    const totalBookings = await Booking.countDocuments();
    console.log(`📊 Total bookings found: ${totalBookings}`);

    if (totalBookings === 0) {
      console.log('ℹ️ No bookings to migrate');
      return;
    }

    const existingTicketCount = await Booking.countDocuments({ 
      ticketNumber: { $exists: true, $ne: null } 
    });
    console.log(`📊 Bookings with existing ticket numbers: ${existingTicketCount}`);

    const bookingsToMigrate = await Booking.find({
      $or: [
        { ticketNumber: { $exists: false } },
        { ticketNumber: null }
      ]
    })
    .sort({ createdAt: 1 })
    .select('_id createdAt');

    console.log(`📋 Found ${bookingsToMigrate.length} bookings to migrate`);

    if (bookingsToMigrate.length === 0) {
      console.log('✅ All bookings already have ticket numbers');
      return;
    }

    const lastBooking = await Booking.findOne({ 
      ticketNumber: { $exists: true, $ne: null } 
    })
    .sort({ ticketNumber: -1 })
    .select('ticketNumber');

    let startNumber = 1;
    if (lastBooking) {
      startNumber = lastBooking.ticketNumber + 1;
      console.log(`📝 Starting ticket number from: ${startNumber} (last existing: ${lastBooking.ticketNumber})`);
    } else {
      console.log(`📝 Starting ticket number from: 1`);
    }

    let updatedCount = 0;
    const batchSize = 100;
    
    for (let i = 0; i < bookingsToMigrate.length; i += batchSize) {
      const batch = bookingsToMigrate.slice(i, i + batchSize);
      
      const operations = batch.map((booking, index) => ({
        updateOne: {
          filter: { _id: booking._id },
          update: { $set: { ticketNumber: startNumber + i + index } }
        }
      }));
      
      await Booking.bulkWrite(operations);
      updatedCount += batch.length;
      
      console.log(`✅ Migrated ${updatedCount}/${bookingsToMigrate.length} bookings`);
      
      if (i + batchSize < bookingsToMigrate.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    console.log(`✅ Successfully migrated ${updatedCount} bookings with ticket numbers`);
    
    const firstBooking = await Booking.findOne().sort({ ticketNumber: 1 });
    const lastBookingVerified = await Booking.findOne().sort({ ticketNumber: -1 });
    
    console.log(`📋 First ticket number: ${firstBooking?.ticketNumber || 'N/A'}`);
    console.log(`📋 Last ticket number: ${lastBookingVerified?.ticketNumber || 'N/A'}`);

    const missingTickets = await Booking.find({ 
      $or: [
        { ticketNumber: { $exists: false } },
        { ticketNumber: null }
      ]
    });
    
    if (missingTickets.length > 0) {
      console.warn(`⚠️ Found ${missingTickets.length} bookings without ticket numbers`);
    } else {
      console.log('✅ All bookings have ticket numbers');
    }

    const sampleBookings = await Booking.find({ ticketNumber: { $exists: true } })
      .sort({ ticketNumber: 1 })
      .limit(5)
      .select('bookingId name ticketNumber createdAt');
    
    console.log('\n📋 Sample migrated bookings:');
    sampleBookings.forEach(b => {
      console.log(`   #${b.ticketNumber} - ${b.bookingId} - ${b.name} (${b.createdAt})`);
    });

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    if (connection) {
      await mongoose.disconnect();
      console.log('🔌 Disconnected from MongoDB');
    }
  }
}

migrateTicketNumbers().catch(console.error);