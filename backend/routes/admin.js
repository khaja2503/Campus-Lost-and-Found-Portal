
const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");
const adminOnly = require("../middleware/admin");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

// Admin Stats
router.get("/stats", protect, adminOnly, async (req, res) => {
  try {
    const totalItems = await Item.countDocuments();
    const totalClaims = await Claim.countDocuments();

    res.json({
      totalItems,
      totalClaims
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get All Claims
router.get("/claims", protect, adminOnly, async (req, res) => {
  try {
    const claims = await Claim.find()
      .populate("item")
      .populate("claimant", "name email")
      .sort({ createdAt: -1 });

    res.json(claims);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Approve Claim
router.patch("/claims/:id/approve", protect, adminOnly, async (req, res) => {
  try {
    const claim = await Claim.findByIdAndUpdate(
      req.params.id,
      { status: "approved" },
      { new: true, runValidators: true }
    );

    if (!claim) {
      return res.status(404).json({ message: "Claim not found" });
    }

    res.json({
      message: "Claim approved successfully",
      claim
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reject Claim
router.patch("/claims/:id/reject", protect, adminOnly, async (req, res) => {
  try {
    const claim = await Claim.findByIdAndUpdate(
      req.params.id,
      { status: "rejected" },
      { new: true, runValidators: true }
    );

    if (!claim) {
      return res.status(404).json({ message: "Claim not found" });
    }

    res.json({
      message: "Claim rejected successfully",
      claim
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
