const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Room = require("../models/Room");
const Customer = require("../models/Customer");

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const ALLOWED_BOOKING_STATUSES = ["Confirmed", "Cancelled", "Completed"];

/**
 * Check if a value is a valid MongoDB ObjectId (string or ObjectId instance).
 */
const isValidObjectId = (value) =>
  (typeof value === "string" || value instanceof mongoose.Types.ObjectId) &&
  mongoose.Types.ObjectId.isValid(value);

/**
 * Parse a date string or Date object into a normalized UTC midnight Date.
 * Returns null for invalid dates (including calendar rollovers like 2026-02-30).
 */
const parseBookingDate = (value) => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return null;
    }
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())
    );
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  // Strictly validate YYYY-MM-DD format so invalid calendar days like Feb 30 fail
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }
    return date;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
};

/**
 * Shared validation and price calculation for creating and updating bookings.
 */
const validateAndPrepareBooking = async ({
  customerId,
  roomId,
  checkInInput,
  checkOutInput,
  numberOfGuests,
  bookingStatus,
  excludeBookingId = null,
}) => {
  if (!ALLOWED_BOOKING_STATUSES.includes(bookingStatus)) {
    return {
      error: {
        statusCode: 400,
        message: "Booking status must be Confirmed, Cancelled, or Completed",
      },
    };
  }

  if (!customerId) {
    return {
      error: { statusCode: 400, message: "Customer ID is required" },
    };
  }
  if (!isValidObjectId(customerId)) {
    return {
      error: { statusCode: 400, message: "Invalid customer ID format" },
    };
  }

  if (!roomId) {
    return {
      error: { statusCode: 400, message: "Room ID is required" },
    };
  }
  if (!isValidObjectId(roomId)) {
    return {
      error: { statusCode: 400, message: "Invalid room ID format" },
    };
  }

  if (checkInInput === undefined || checkInInput === null || checkInInput === "") {
    return {
      error: { statusCode: 400, message: "Check-in date is required" },
    };
  }
  if (
    checkOutInput === undefined ||
    checkOutInput === null ||
    checkOutInput === ""
  ) {
    return {
      error: { statusCode: 400, message: "Check-out date is required" },
    };
  }

  const checkInDate = parseBookingDate(checkInInput);
  const checkOutDate = parseBookingDate(checkOutInput);

  if (!checkInDate || !checkOutDate) {
    return {
      error: {
        statusCode: 400,
        message: "Invalid check-in or check-out date",
      },
    };
  }

  if (checkInDate >= checkOutDate) {
    return {
      error: {
        statusCode: 400,
        message: "Check-in date must be before check-out date",
      },
    };
  }

  if (
    typeof numberOfGuests !== "number" ||
    !Number.isInteger(numberOfGuests) ||
    numberOfGuests <= 0
  ) {
    return {
      error: {
        statusCode: 400,
        message: "Number of guests must be a positive whole number",
      },
    };
  }

  const [customer, room] = await Promise.all([
    Customer.findById(customerId),
    Room.findById(roomId),
  ]);

  if (!customer) {
    return { error: { statusCode: 404, message: "Customer not found" } };
  }
  if (!room) {
    return { error: { statusCode: 404, message: "Room not found" } };
  }

  if (numberOfGuests > room.capacity) {
    return {
      error: {
        statusCode: 400,
        message: `Number of guests (${numberOfGuests}) exceeds room capacity (${room.capacity})`,
      },
    };
  }

  // Maintenance and date overlap checks apply to non-cancelled bookings
  if (bookingStatus !== "Cancelled") {
    if (room.status === "Maintenance") {
      return {
        error: {
          statusCode: 400,
          message: `Room ${room.roomNumber} is currently under Maintenance and cannot be booked`,
        },
      };
    }

    // Two intervals [A_in, A_out) and [B_in, B_out) overlap iff A_in < B_out && A_out > B_in
    // Cancelled bookings do not block room availability
    const overlapQuery = {
      room: room._id,
      bookingStatus: { $ne: "Cancelled" },
      checkInDate: { $lt: checkOutDate },
      checkOutDate: { $gt: checkInDate },
    };

    if (excludeBookingId) {
      overlapQuery._id = { $ne: excludeBookingId };
    }

    const overlappingBooking = await Booking.findOne(overlapQuery);
    if (overlappingBooking) {
      return {
        error: {
          statusCode: 409,
          message: `Room ${room.roomNumber} is already booked for the selected dates`,
        },
      };
    }
  }

  const numberOfNights = Math.round(
    (checkOutDate.getTime() - checkInDate.getTime()) / MS_PER_DAY
  );
  const totalPrice = Number((room.pricePerNight * numberOfNights).toFixed(2));

  return {
    data: {
      customer: customer._id,
      room: room._id,
      checkInDate,
      checkOutDate,
      numberOfGuests,
      totalPrice,
      bookingStatus,
    },
  };
};

/**
 * @desc    Create a new booking
 * @route   POST /api/bookings
 */
const createBooking = async (req, res, next) => {
  try {
    const {
      customer,
      room,
      checkInDate,
      checkOutDate,
      numberOfGuests,
      bookingStatus = "Confirmed",
    } = req.body;

    const validation = await validateAndPrepareBooking({
      customerId: customer,
      roomId: room,
      checkInInput: checkInDate,
      checkOutInput: checkOutDate,
      numberOfGuests,
      bookingStatus,
    });

    if (validation.error) {
      return res.status(validation.error.statusCode).json({
        success: false,
        message: validation.error.message,
      });
    }

    const booking = await Booking.create(validation.data);
    await booking.populate([
      { path: "customer", select: "name email phone address" },
      {
        path: "room",
        select: "roomNumber roomType pricePerNight capacity status",
      },
    ]);

    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all bookings with populated customer and room details
 * @route   GET /api/bookings
 */
const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate("customer", "name email phone address")
      .populate("room", "roomNumber roomType pricePerNight capacity status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a single booking by ID
 * @route   GET /api/bookings/:id
 */
const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format",
      });
    }

    const booking = await Booking.findById(id)
      .populate("customer", "name email phone address")
      .populate("room", "roomNumber roomType pricePerNight capacity status");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update an existing booking by ID
 * @route   PUT /api/bookings/:id
 */
const updateBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format",
      });
    }

    const existingBooking = await Booking.findById(id);
    if (!existingBooking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const validation = await validateAndPrepareBooking({
      customerId:
        req.body.customer !== undefined
          ? req.body.customer
          : existingBooking.customer,
      roomId: req.body.room !== undefined ? req.body.room : existingBooking.room,
      checkInInput:
        req.body.checkInDate !== undefined
          ? req.body.checkInDate
          : existingBooking.checkInDate,
      checkOutInput:
        req.body.checkOutDate !== undefined
          ? req.body.checkOutDate
          : existingBooking.checkOutDate,
      numberOfGuests:
        req.body.numberOfGuests !== undefined
          ? req.body.numberOfGuests
          : existingBooking.numberOfGuests,
      bookingStatus:
        req.body.bookingStatus !== undefined
          ? req.body.bookingStatus
          : existingBooking.bookingStatus,
      excludeBookingId: existingBooking._id,
    });

    if (validation.error) {
      return res.status(validation.error.statusCode).json({
        success: false,
        message: validation.error.message,
      });
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      id,
      validation.data,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("customer", "name email phone address")
      .populate("room", "roomNumber roomType pricePerNight capacity status");

    return res.status(200).json({
      success: true,
      message: "Booking updated successfully",
      data: updatedBooking,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete a booking by ID
 * @route   DELETE /api/bookings/:id
 */
const deleteBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format",
      });
    }

    const booking = await Booking.findByIdAndDelete(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking deleted successfully",
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
};
