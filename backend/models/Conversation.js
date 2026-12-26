const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true, unique: true },
    participants: [{ type: String, required: true }],
    lastMessage: { type: String, default: "" },
    unread: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Conversation", conversationSchema);
