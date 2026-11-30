// scripts/verify-migration.js
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

async function verifyMigration() {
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

    const total = await Booking.countDocuments();
    console.log(`📊 Total bookings: ${total}`);

    const withTicket = await Booking.countDocuments({ 
      ticketNumber: { $exists: true, $ne: null } 
    });
    console.log(`📊 Bookings with ticket numbers: ${withTicket}`);

    const withoutTicket = await Booking.countDocuments({ 
      $or: [
        { ticketNumber: { $exists: false } },
        { ticketNumber: null }
      ]
    });
    console.log(`📊 Bookings without ticket numbers: ${withoutTicket}`);

    const duplicates = await Booking.aggregate([
      { $match: { ticketNumber: { $exists: true, $ne: null } } },
      { $group: { 
        _id: "$ticketNumber", 
        count: { $sum: 1 }
      }},
      { $match: { count: { $gt: 1 } }}
    ]);
    
    if (duplicates.length > 0) {
      console.warn(`⚠️ Found ${duplicates.length} duplicate ticket numbers`);
      duplicates.forEach(d => {
        console.warn(`   Ticket #${d._id} appears ${d.count} times`);
      });
    } else {
      console.log('✅ No duplicate ticket numbers found');
    }

    const maxTicket = await Booking.findOne({ 
      ticketNumber: { $exists: true, $ne: null } 
    })
    .sort({ ticketNumber: -1 })
    .select('ticketNumber');
    
    console.log(`📋 Max ticket number: ${maxTicket?.ticketNumber || 'N/A'}`);

    // Check for gaps
    const sequentialCheck = await Booking.aggregate([
      { $match: { ticketNumber: { $exists: true, $ne: null } } },
      { $sort: { ticketNumber: 1 } },
      { $group: {
        _id: null,
        ticketNumbers: { $push: "$ticketNumber" }
      }}
    ]);

    let gaps = 0;
    if (sequentialCheck.length > 0) {
      const numbers = sequentialCheck[0].ticketNumbers;
      for (let i = 0; i < numbers.length - 1; i++) {
        if (numbers[i + 1] - numbers[i] > 1) {
          gaps++;
        }
      }
      if (gaps > 0) {
        console.warn(`⚠️ Found ${gaps} gaps in ticket number sequence`);
      } else {
        console.log('✅ Ticket numbers are sequential');
      }
    }

    console.log('\n📋 Sample bookings (first 5):');
    const sample = await Booking.find({ 
      ticketNumber: { $exists: true, $ne: null } 
    })
    .sort({ ticketNumber: 1 })
    .limit(5)
    .select('ticketNumber bookingId name');
    
    sample.forEach(b => {
      console.log(`   #${b.ticketNumber} - ${b.bookingId} - ${b.name}`);
    });

    console.log('\n📋 Sample bookings (last 5):');
    const lastSample = await Booking.find({ 
      ticketNumber: { $exists: true, $ne: null } 
    })
    .sort({ ticketNumber: -1 })
    .limit(5)
    .select('ticketNumber bookingId name');
    
    lastSample.reverse().forEach(b => {
      console.log(`   #${b.ticketNumber} - ${b.bookingId} - ${b.name}`);
    });

    console.log('\n📊 Migration Summary:');
    console.log(`   Total bookings: ${total}`);
    console.log(`   With ticket numbers: ${withTicket}`);
    console.log(`   Without ticket numbers: ${withoutTicket}`);
    console.log(`   Duplicates: ${duplicates.length}`);
    console.log(`   Gaps: ${gaps}`);

    if (withoutTicket === 0 && duplicates.length === 0 && gaps === 0) {
      console.log('✅ Migration completed successfully!');
    } else {
      console.warn('⚠️ Migration has some issues to address.');
    }

  } catch (error) {
    console.error('❌ Verification failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

verifyMigration().catch(console.error);