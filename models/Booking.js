const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer",
    required: [true, "Customer ID is required"],
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Room",
    required: [true, "Room ID is required"],
  },
  checkInDate: {
    type: Date,
    required: [true, "Check-in date is required"],
  },
  checkOutDate: {
    type: Date,
    required: [true, "Check-out date is required"],
  },
  numberOfGuests: {
    type: Number,
    required: [true, "Number of guests is required"],
    validate: {
      validator: (value) => Number.isInteger(value) && value > 0,
      message: "Number of guests must be a positive whole number",
    },
  },
  totalPrice: {
    type: Number,
    required: [true, "Total price is required"],
    min: [0, "Total price cannot be negative"],
  },
  bookingStatus: {
    type: String,
    trim: true,
    enum: {
      values: ["Confirmed", "Cancelled", "Completed"],
      message: "Booking status must be Confirmed, Cancelled, or Completed",
    },
    default: "Confirmed",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Booking", bookingSchema);
