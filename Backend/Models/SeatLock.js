import mongoose from 'mongoose';

const seatLockSchema = new mongoose.Schema({
  date: {
    type: String,
    required: true
  },
  timing: {
    type: String,
    required: true
  },
  seatNumbers: {
    type: [Number],
    required: true
  },
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  theaterId: {
    type: Number,
    default: 1
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true
  }
});

// TTL index for automatic cleanup
seatLockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const SeatLock = mongoose.model('SeatLock', seatLockSchema);
export default SeatLock;