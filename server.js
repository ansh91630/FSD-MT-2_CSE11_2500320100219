require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const roomRoutes = require("./routes/roomRoutes");
const customerRoutes = require("./routes/customerRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Parse incoming JSON request bodies
app.use(express.json());

// Root endpoint for quick API health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Hotel Room Booking Management System API is running",
    endpoints: {
      rooms: "/api/rooms",
      customers: "/api/customers",
      bookings: "/api/bookings",
    },
  });
});

// Mount API routes
app.use("/api/rooms", roomRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/bookings", bookingRoutes);

// Handle unknown routes and centralized errors
app.use(notFound);
app.use(errorHandler);

/**
 * Connect to MongoDB first, then start the Express server.
 */
const startServer = async () => {
  try {
    await connectDB();
    const PORT = process.env.PORT || 3000;
    const server = app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
    return server;
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
