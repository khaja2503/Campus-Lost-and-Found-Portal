const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 1200 },
  category: { type: String, required: true, enum: ["Electronics", "Accessories", "Books", "Clothing", "ID & Cards", "Keys", "Other"] },
  type: { type: String, required: true, enum: ["lost", "found"] },
  location: { type: String, required: true, trim: true, maxlength: 120 },
  date: { type: Date, required: true },
  image: { type: String, default: "" },
  status: { type: String, enum: ["open", "claimed", "returned"], default: "open" },
  contactName: { type: String, required: true, trim: true },
  contactEmail: { type: String, required: true, lowercase: true, trim: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now }
});

itemSchema.index({ title: "text", description: "text", location: "text" });

module.exports = mongoose.model("Item", itemSchema);
