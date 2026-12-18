const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Customer name is required"],
    trim: true,
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    trim: true,
    lowercase: true,
    match: [
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      "Please provide a valid email address",
    ],
  },
  phone: {
    type: String,
    required: [true, "Phone number is required"],
    trim: true,
    validate: {
      validator: (value) => {
        const digitsOnly = value.replace(/\D/g, "");
        return (
          /^[+\d][\d\s\-()]{5,19}$/.test(value) &&
          digitsOnly.length >= 7 &&
          digitsOnly.length <= 15
        );
      },
      message: "Please provide a valid phone number (7 to 15 digits)",
    },
  },
  address: {
    type: String,
    required: [true, "Address is required"],
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Customer", customerSchema);
