const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema({
  roomNumber: {
    type: String,
    required: [true, "Room number is required"],
    unique: true,
    trim: true,
  },
  roomType: {
    type: String,
    required: [true, "Room type is required"],
    trim: true,
    enum: {
      values: ["Single", "Double", "Deluxe"],
      message: "Room type must be Single, Double, or Deluxe",
    },
  },
  pricePerNight: {
    type: Number,
    required: [true, "Price per night is required"],
    validate: {
      validator: (value) =>
        typeof value === "number" && Number.isFinite(value) && value > 0,
      message: "Price per night must be a positive number",
    },
  },
  capacity: {
    type: Number,
    required: [true, "Room capacity is required"],
    validate: {
      validator: (value) => Number.isInteger(value) && value > 0,
      message: "Capacity must be a positive whole number",
    },
  },
  amenities: {
    type: [
      {
        type: String,
        trim: true,
      },
    ],
    default: [],
  },
  status: {
    type: String,
    trim: true,
    enum: {
      values: ["Available", "Maintenance"],
      message: "Status must be Available or Maintenance",
    },
    default: "Available",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Room", roomSchema);
