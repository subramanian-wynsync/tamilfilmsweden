// scripts/fix-counter.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function fixCounter() {
  try {
    await mongoose.connect(process.env.CONNECTION_STRING);
    console.log('✅ Connected to MongoDB');

    // Get the database
    const db = mongoose.connection.db;
    
    // Get max ticket number
    const maxTicketResult = await db.collection('bookings').aggregate([
      { $match: { ticketNumber: { $exists: true, $ne: null } } },
      { $group: { _id: null, max: { $max: '$ticketNumber' } } }
    ]).toArray();

    const maxNumber = maxTicketResult[0]?.max || 150;
    console.log(`📊 Max ticket number: ${maxNumber}`);

    // Update counter
    const counterResult = await db.collection('counters').findOneAndUpdate(
      { _id: 'bookingTicketNumber' },
      { $set: { seq: maxNumber } },
      { upsert: true, returnDocument: 'after' }
    );

    console.log(`✅ Counter updated to: ${counterResult.value?.seq || maxNumber}`);
    console.log(`ℹ️ Next booking will get: #${(counterResult.value?.seq || maxNumber) + 1}`);

    // Check for bookings without ticket numbers
    const missing = await db.collection('bookings').find({
      $or: [
        { ticketNumber: { $exists: false } },
        { ticketNumber: null }
      ]
    }).toArray();

    if (missing.length > 0) {
      console.log(`⚠️ Found ${missing.length} booking(s) without ticket numbers:`);
      missing.forEach(b => {
        console.log(`   - ${b.bookingId} (${b.name})`);
      });
      
      // Assign ticket numbers to missing bookings
      console.log('\n📝 Assigning ticket numbers to missing bookings...');
      let currentNumber = maxNumber;
      for (const booking of missing) {
        currentNumber++;
        await db.collection('bookings').updateOne(
          { _id: booking._id },
          { $set: { ticketNumber: currentNumber } }
        );
        console.log(`   ✅ Assigned #${currentNumber} to ${booking.bookingId}`);
      }
      
      // Update counter to the new max
      await db.collection('counters').findOneAndUpdate(
        { _id: 'bookingTicketNumber' },
        { $set: { seq: currentNumber } },
        { upsert: true }
      );
      
      console.log(`\n✅ Counter updated to: ${currentNumber}`);
      console.log(`ℹ️ Next booking will get: #${currentNumber + 1}`);
    }

    // Verify
    const totalBookings = await db.collection('bookings').countDocuments();
    const withTicket = await db.collection('bookings').countDocuments({
      ticketNumber: { $exists: true, $ne: null }
    });
    
    console.log('\n📊 Final Summary:');
    console.log(`   Total bookings: ${totalBookings}`);
    console.log(`   With ticket numbers: ${withTicket}`);
    console.log(`   Without ticket numbers: ${totalBookings - withTicket}`);

    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

fixCounter();