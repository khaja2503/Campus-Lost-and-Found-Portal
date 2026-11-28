const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const protect = require("../middleware/auth");

const router = express.Router();
const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "-");
    cb(null, `${Date.now()}-${safe}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed."));
  }
});

router.get("/", async (req, res) => {
  try {
    const { q, type, category, status } = req.query;
    const filter = {};
    if (type && ["lost", "found"].includes(type)) filter.type = type;
    if (category) filter.category = category;
    if (status && ["open", "claimed", "returned"].includes(status)) filter.status = status;
    if (q) filter.$or = [
      { title: { $regex: q, $options: "i" } },
      { description: { $regex: q, $options: "i" } },
      { location: { $regex: q, $options: "i" } }
    ];
    const items = await Item.find(filter).sort({ createdAt: -1 }).limit(100).populate("owner", "name");
    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: "Could not load listings." });
  }
});

router.get("/mine", protect, async (req, res) => {
  const items = await Item.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json({ items });
});

router.post("/", protect, upload.single("image"), async (req, res) => {
  try {
    const { title, description, category, type, location, date, contactName, contactEmail } = req.body;
    if (!title || !description || !category || !type || !location || !date || !contactName || !contactEmail) {
      return res.status(400).json({ message: "Please complete all required fields." });
    }
    const item = await Item.create({
      title, description, category, type, location, date, contactName, contactEmail,
      image: req.file ? `/uploads/${req.file.filename}` : "",
      owner: req.user._id
    });
    res.status(201).json({ item });
  } catch (error) {
    res.status(400).json({ message: error.message || "Could not publish listing." });
  }
});

router.post("/:id/claims", protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Listing not found." });
    if (String(item.owner) === String(req.user._id)) return res.status(400).json({ message: "You cannot claim your own listing." });
    if (item.status !== "open") return res.status(400).json({ message: "This listing is no longer open." });
    const claim = await Claim.create({ item: item._id, claimant: req.user._id, message: req.body.message || "I think this item belongs to me." });
    res.status(201).json({ claim, message: "Claim sent to the listing owner." });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "You have already submitted a claim for this item." });
    res.status(500).json({ message: "Could not submit claim." });
  }
});

router.get("/claims/mine", protect, async (req, res) => {
  const claims = await Claim.find({ claimant: req.user._id }).sort({ createdAt: -1 }).populate("item");
  res.json({ claims });
});

router.patch("/:id/status", protect, async (req, res) => {
  try {
    const item = await Item.findOne({ _id: req.params.id, owner: req.user._id });
    if (!item) return res.status(404).json({ message: "Listing not found or not yours." });
    const allowed = ["open", "claimed", "returned"];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid status." });
    item.status = req.body.status;
    await item.save();
    res.json({ item });
  } catch (error) {
    res.status(500).json({ message: "Could not update listing." });
  }
});

router.delete("/:id", protect, async (req, res) => {
  const item = await Item.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!item) return res.status(404).json({ message: "Listing not found or not yours." });
  await Claim.deleteMany({ item: item._id });
  res.json({ message: "Listing deleted." });
});

module.exports = router;
