// server.js
const express = require("express");
require("dotenv").config();
const connectToMongo = require("./db");
const cors = require("cors");

const path = require("path");
const reviewRoutes = require("./routes/reviewRoutes");
const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const requireAuth = require("./routes/authMiddleware");
const searchRoutes = require("./routes/searchRoutes");
const chatRoutes = require("./routes/chatRoutes");
const productRoutes = require("./routes/productRoutes");
const stitchingordersRoutes = require("./routes/stitchingordersRoutes");
const aiRoutes = require("./routes/aiRoutes");
const User = require("./models/User");
const measurementRoutes = require("./routes/measurementRoutes");
const Message = require("./models/Message");
const Conversation = require("./models/Conversation");
const order = require("./models/order");
const DesignerPortfolio = require("./models/DesignerPortfolio");
const DesignerRoutes = require("./routes/DesignerRoutes");
const app = express();
connectToMongo();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const http = require("http");
const { Server } = require("socket.io");
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

app.use((req, _res, next) => {
  req.io = io;
  next();
});

io.on("connection", (socket) => {
  console.log("🔌 socket connected", socket.id);

  socket.on("setup", (userId) => {
    if (!userId) return;
    socket.userId = userId;
    socket.join(userId);
    console.log(`Socket setup: userId = ${userId}`);
  });

  socket.on("join_conversation", ({ conversationId }) => {
    if (!conversationId) return;
    socket.join(conversationId);
    console.log(`User ${socket.userId} joined room ${conversationId}`);
  });

  socket.on("send_message", async ({ conversationId, text, partnerId }) => {
    try {
      if (!socket.userId) return;

      const message = await Message.create({
        conversationId,
        senderId: socket.userId,
        receiverId: partnerId,
        text,
      });

      const partnerUnreadKey = `u_${partnerId}`;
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
        { new: true },
      );

      io.to(conversationId).emit("receive_message", message);

      io.to(partnerId).emit("conversation_updated", updatedConversation);
    } catch (err) {
      console.error("Socket send_message error:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log("❌ socket disconnected", socket.id);
  });
});

app.use("/assets", express.static("assets"));
app.use("/portfolio_uploads", express.static("portfolio_uploads"));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(
  "/store_uploads",
  express.static(path.join(__dirname, "store_uploads")),
);
app.use(
  "/user_upload_toAI",
  express.static(path.join(__dirname, "user_upload_toAI")),
);

app.use(
  "/order_uploads",
  express.static(path.join(__dirname, "order_uploads")),
);
app.use(
  "/product_uploads",
  express.static(path.join(__dirname, "product_uploads")),
);
app.use(
  "/review_uploads",
  express.static(path.join(__dirname, "review_uploads")),
);
app.use(
  "/order_uploads",
  express.static(path.join(__dirname, "order_uploads")),
);
app.use(
  "/designer_uploads",
  express.static(path.join(__dirname, "designer_uploads")),
);
app.use((req, res, next) => {
  req.io = io;
  next();
});

app.get("/", (_req, res) => res.send("FabStitchAI Backend OK"));
app.use("/api", authRoutes);
app.use("/api", profileRoutes);
app.use("/api", requireAuth);
app.use("/api", chatRoutes);
app.use("/api", productRoutes);
app.use("/api", searchRoutes);
app.use("/api", stitchingordersRoutes);
app.use("/api", aiRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api", measurementRoutes);
app.use("/api", DesignerRoutes);

const PORT = process.env.PORT || 5000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server on http://0.0.0.0:${PORT}`);
});
