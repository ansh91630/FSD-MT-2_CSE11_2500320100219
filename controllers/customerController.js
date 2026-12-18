const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Booking = require("../models/Booking");

/**
 * @desc    Create a new customer
 * @route   POST /api/customers
 */
const createCustomer = async (req, res, next) => {
  try {
    const { name, email, phone, address } = req.body;

    // Check for duplicate email (case-insensitive) before inserting
    if (typeof email === "string" && email.trim() !== "") {
      const normalizedEmail = email.trim().toLowerCase();
      const existingCustomer = await Customer.findOne({
        email: normalizedEmail,
      });
      if (existingCustomer) {
        return res.status(409).json({
          success: false,
          message: `Customer with email '${normalizedEmail}' already exists`,
        });
      }
    }

    const customer = await Customer.create({
      name,
      email,
      phone,
      address,
    });

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: customer,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all customers
 * @route   GET /api/customers
 */
const getAllCustomers = async (req, res, next) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a single customer by ID
 * @route   GET /api/customers/:id
 */
const getCustomerById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID format",
      });
    }

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update a customer by ID
 * @route   PUT /api/customers/:id
 */
const updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID format",
      });
    }

    const existingCustomer = await Customer.findById(id);
    if (!existingCustomer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const allowedFields = ["name", "email", "phone", "address"];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // Prevent updating email to one already used by another customer
    if (typeof updates.email === "string" && updates.email.trim() !== "") {
      const normalizedEmail = updates.email.trim().toLowerCase();
      const duplicateCustomer = await Customer.findOne({
        email: normalizedEmail,
        _id: { $ne: id },
      });
      if (duplicateCustomer) {
        return res.status(409).json({
          success: false,
          message: `Customer with email '${normalizedEmail}' already exists`,
        });
      }
    }

    const updatedCustomer = await Customer.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: updatedCustomer,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete a customer by ID (blocked if customer has active bookings)
 * @route   DELETE /api/customers/:id
 */
const deleteCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID format",
      });
    }

    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Active bookings are those with status "Confirmed"
    const activeBooking = await Booking.findOne({
      customer: id,
      bookingStatus: "Confirmed",
    });

    if (activeBooking) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete customer because they have active bookings",
      });
    }

    await Customer.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
      data: customer,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createCustomer,
  getAllCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};
