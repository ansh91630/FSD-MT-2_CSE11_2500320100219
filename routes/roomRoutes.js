const express = require("express");
const {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  deleteRoom,
} = require("../controllers/roomController");

const router = express.Router();

router.route("/").post(createRoom).get(getAllRooms);
router.route("/:id").get(getRoomById).put(updateRoom).delete(deleteRoom);

module.exports = router;
