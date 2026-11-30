import mongoose from "mongoose";

const SeatDetailSchema = new mongoose.Schema({
  row: { type: Number, required: true },
  seat: { type: Number, required: true },
});

const CounterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});

// Check if Counter model already exists
const Counter = mongoose.models.Counter || mongoose.model("Counter", CounterSchema);

const BookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, unique: true, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    date: { type: String, required: true },
    timing: { type: String, required: true },
    movieName: { type: String, required: true },
    movieId: { type: String, required: true },
    seatNumbers: {
      type: [
        {
          seat: { type: Number, required: true },
          row: { type: Number, required: true },
        },
      ],
      required: true,
    },
    seatDetails: { type: [SeatDetailSchema], default: [] },

    adult: { type: Number, required: true },
    kids: { type: Number, required: true },
    ticketType: { type: String, required: true },
    totalAmount: { type: Number, required: true },
    totalSeatsSelected: { type: Number, required: true },
    
    ticketNumber: { 
      type: Number, 
      unique: true,
      index: true,
      default: null
    },
    
    // ✅ IDEMPOTENCY - Prevent duplicate bookings
    requestId: {
      type: String,
      unique: true,
      sparse: true,
      index: true
    },
    
    assignTo: {
      type: String,
      default: "",
      enum: ["", "Keerthi", "Rangan", "Peter", "Kathisen"]
    },
    unPaidByID: { type: String, default: "" },
    unPaidByName: { type: String, default: "" },
    
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "cancelled"],
      default: "pending",
    },
    collectorChangedFrom: { type: String, default: "" },
    paymentComment: { type: String, default: "" },

    isCancelled: {
      type: Boolean,
      default: false
    },
    cancelledAt: {
      type: Date,
      default: null
    },
    cancelledBy: {
      type: String,
      default: ""
    },
    // Status the booking had before an admin cancelled it (kept for history/reporting)
    statusBeforeCancel: { type: String, default: "" },

    // Admin "Send Payment Reminder" tracking
    paymentReminderSentAt: { type: Date, default: null },
    paymentReminderSentBy: { type: String, default: "" },
    paymentReminderCount: { type: Number, default: 0 },

    // Outstanding difference after an admin change on a paid booking:
    // > 0 = customer must pay this much more, < 0 = refund owed to customer.
    balanceDue: { type: Number, default: 0 },
    
    checkedIn: {
      type: Boolean,
      default: false
    },
    checkInTime: {
      type: Date,
      default: null
    },
    checkedInBy: {
      type: String,
      default: ""
    },
    checkInCollectorType: {
      type: String,
      default: ""
    },
    checkInCollectorId: {
      type: String,
      default: ""
    },

    // Payment comment history
    paymentCommentHistory: [
      {
        comment: String,
        collectorType: String,
        collectorId: String,
        status: String,
        time: { type: Date, default: Date.now },
      },
    ],

    collectorType: { type: String, default: "" },
    collectorId: { type: String, default: "" },
    BankDetailSendBy: { type: String, default: "" },
    paidAt: {
      type: Date,
      default: null,
    },
    
    // Track booking attempt count
    bookingAttempts: {
      type: Number,
      default: 0
    },
    
    // Track if booking was completed
    bookingCompleted: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// ✅ Pre-save middleware for ticket number generation
BookingSchema.pre('save', async function(next) {
  if (this.isNew && !this.ticketNumber) {
    try {
      const counter = await Counter.findByIdAndUpdate(
        { _id: 'bookingTicketNumber' },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      this.ticketNumber = counter.seq;
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

// ✅ Static method to get next ticket number
BookingSchema.statics.getNextTicketNumber = async function() {
  const counter = await Counter.findByIdAndUpdate(
    { _id: 'bookingTicketNumber' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
};

// ✅ Static method to check for duplicate request
BookingSchema.statics.findByRequestId = async function(requestId) {
  if (!requestId) return null;
  return this.findOne({ requestId });
};

// ✅ Static method to check for duplicate booking
BookingSchema.statics.isDuplicateBooking = async function({
  email,
  date,
  timing,
  seatNumbers,
  movieName
}) {
  // Check if same person booked same seats for same show
  const existing = await this.findOne({
    email,
    date,
    timing,
    movieName,
    isCancelled: { $ne: true },
    'seatNumbers.seat': { $in: seatNumbers.map(s => s.seat || s) }
  });
  return !!existing;
};

// ✅ Create indexes for better performance
BookingSchema.index({ date: 1, timing: 1 });
BookingSchema.index({ email: 1, date: 1, timing: 1 });
BookingSchema.index({ bookingId: 1 }, { unique: true });
BookingSchema.index({ requestId: 1 }, { unique: true, sparse: true });
BookingSchema.index({ ticketNumber: 1 }, { unique: true });
BookingSchema.index({ isCancelled: 1 });
BookingSchema.index({ paymentStatus: 1 });

// ✅ Check if model already exists before creating
const Booking = mongoose.models.Booking || mongoose.model("Booking", BookingSchema);

export default Booking;