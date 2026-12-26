const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const requireAuth = require("./authMiddleware");
const crypto = require("crypto");

const unreadKeyFor = (userId) => `u_${userId}`;

router.post("/conversations/start", requireAuth, async (req, res) => {
  try {
    const senderId = req.user.userId;
    const { partnerId } = req.body;
    if (!partnerId)
      return res
        .status(400)
        .json({ status: "error", data: "partnerId required" });

    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, partnerId] },
    });

    if (!conversation) {
      const conversationId = crypto.randomBytes(8).toString("hex");

      const unread = {};
      unread[unreadKeyFor(senderId)] = 0;
      unread[unreadKeyFor(partnerId)] = 0;

      conversation = await Conversation.create({
        conversationId,
        participants: [senderId, partnerId],
        lastMessage: null,
        lastMessageTime: null,
        unread,
      });
    }

    return res.json({ status: "ok", conversation });
  } catch (err) {
    console.error("ERR /conversations/start", err);
    return res.status(500).json({ status: "error", data: "Server error" });
  }
});

router.get("/conversations", requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const uKey = unreadKeyFor(userId);

    const conversations = await Conversation.find({
      participants: userId,
    }).sort({ updatedAt: -1 });

    const enriched = await Promise.all(
      conversations.map(async (c) => {
        const partnerId = c.participants.find((p) => p !== userId);
        const partner = await User.findOne({ userId: partnerId });

        const unreadCount = (c.unread && c.unread[uKey]) || 0;

        return {
          conversationId: c.conversationId,
          participants: c.participants,
          lastMessage: c.lastMessage || null,
          lastMessageTime: c.lastMessageTime || c.updatedAt || null,
          unreadCount: unreadCount,
          unread: c.unread || {},
          partner: partner
            ? { userId: partner.userId, username: partner.username }
            : { userId: partnerId, username: "Unknown" },
        };
      })
    );

    return res.json({ status: "ok", conversations: enriched });
  } catch (err) {
    console.error("ERR /conversations", err);
    return res.status(500).json({ status: "error", data: "Server error" });
  }
});

router.post("/messages/send", requireAuth, async (req, res) => {
  try {
    const senderId = req.user.userId;
    const { partnerId, conversationId, text } = req.body;
    if (!conversationId || !text)
      return res
        .status(400)
        .json({ status: "error", data: "conversationId and text required" });

    const message = await Message.create({
      conversationId,
      senderId,
      receiverId: partnerId,
      text,
    });

    const partnerUnreadKey = unreadKeyFor(partnerId);
    const updatedConversation = await Conversation.findOneAndUpdate(
      { conversationId },
      {
        $inc: { [`unread.${partnerUnreadKey}`]: 1 },
        $set: {
          lastMessage: text,
          lastMessageTime: new Date(),
          updatedAt: new Date(),
        },
      },
      { new: true }
    );

    if (req.io) {
      req.io.to(partnerId).emit("conversation_updated");
      req.io.to(senderId).emit("conversation_updated");
    }

    return res.json({
      status: "ok",
      message,
      conversation: updatedConversation,
    });
  } catch (err) {
    console.error("ERR /messages/send", err);
    return res.status(500).json({ status: "error", data: "Server error" });
  }
});

router.get("/messages/:conversationId", requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { conversationId } = req.params;
    const uKey = unreadKeyFor(userId);

    await Conversation.findOneAndUpdate(
      { conversationId },
      { $set: { [`unread.${uKey}`]: 0 } },
      { new: true }
    );

    if (req.io) {
      req.io.to(userId).emit("conversation_updated");
    }

    const messages = await Message.find({ conversationId }).sort({
      createdAt: 1,
    });
    return res.json({ status: "ok", messages });
  } catch (err) {
    console.error("ERR /messages/:conversationId", err);
    return res.status(500).json({ status: "error", data: "Server error" });
  }
});

module.exports = router;
