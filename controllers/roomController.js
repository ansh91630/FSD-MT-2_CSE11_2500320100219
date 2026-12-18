const mongoose = require("mongoose");
const Room = require("../models/Room");
const Booking = require("../models/Booking");

/**
 * @desc    Create a new hotel room
 * @route   POST /api/rooms
 */
const createRoom = async (req, res, next) => {
  try {
    const {
      roomNumber,
      roomType,
      pricePerNight,
      capacity,
      amenities,
      status,
    } = req.body;

    // Check for duplicate room number before inserting
    if (
      (typeof roomNumber === "string" || typeof roomNumber === "number") &&
      String(roomNumber).trim() !== ""
    ) {
      const existingRoom = await Room.findOne({
        roomNumber: String(roomNumber).trim(),
      });
      if (existingRoom) {
        return res.status(409).json({
          success: false,
          message: `Room number '${existingRoom.roomNumber}' already exists`,
        });
      }
    }

    const room = await Room.create({
      roomNumber,
      roomType,
      pricePerNight,
      capacity,
      amenities,
      status,
    });

    return res.status(201).json({
      success: true,
      message: "Room created successfully",
      data: room,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all hotel rooms
 * @route   GET /api/rooms
 */
const getAllRooms = async (req, res, next) => {
  try {
    const rooms = await Room.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: rooms.length,
      data: rooms,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a single room by ID
 * @route   GET /api/rooms/:id
 */
const getRoomById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room ID format",
      });
    }

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: room,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update a room by ID
 * @route   PUT /api/rooms/:id
 */
const updateRoom = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room ID format",
      });
    }

    const existingRoom = await Room.findById(id);
    if (!existingRoom) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    const allowedFields = [
      "roomNumber",
      "roomType",
      "pricePerNight",
      "capacity",
      "amenities",
      "status",
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // Prevent updating roomNumber to one already used by another room
    if (
      (typeof updates.roomNumber === "string" ||
        typeof updates.roomNumber === "number") &&
      String(updates.roomNumber).trim() !== ""
    ) {
      const duplicateRoom = await Room.findOne({
        roomNumber: String(updates.roomNumber).trim(),
        _id: { $ne: id },
      });
      if (duplicateRoom) {
        return res.status(409).json({
          success: false,
          message: `Room number '${duplicateRoom.roomNumber}' already exists`,
        });
      }
    }

    const updatedRoom = await Room.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: "Room updated successfully",
      data: updatedRoom,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete a room by ID (blocked if room has active bookings)
 * @route   DELETE /api/rooms/:id
 */
const deleteRoom = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room ID format",
      });
    }

    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    // Active bookings are those with status "Confirmed"
    const activeBooking = await Booking.findOne({
      room: id,
      bookingStatus: "Confirmed",
    });

    if (activeBooking) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete room because it has active bookings",
      });
    }

    await Room.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Room deleted successfully",
      data: room,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  deleteRoom,
};
