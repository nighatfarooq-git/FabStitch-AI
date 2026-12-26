const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Review = require("../models/Review");
const User = require("../models/User");
const verifyToken = require("./authMiddleware");

const uploadDir = "review_uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `review-${unique}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (_, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const extOK = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOK = allowed.test(file.mimetype);

  if (extOK && mimeOK) cb(null, true);
  else cb(new Error("Only images allowed"));
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter,
});

router.post("/", verifyToken, upload.array("images", 2), async (req, res) => {
  try {
    const { tailorId, customerId, rating, review } = req.body;

    if (!tailorId || !customerId || !rating || !review) {
      return res.status(400).json({
        message: "All fields required: tailorId, customerId, rating, review",
      });
    }

    const ratingNum = Number(rating);
    if (ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: "Rating must be 1 - 5" });
    }

    if (review.trim().length > 500) {
      return res.status(400).json({ message: "Review max 500 characters" });
    }

    const already = await Review.findOne({ tailorId, customerId });
    if (already) {
      return res.status(400).json({
        message: "You already reviewed this tailor",
      });
    }

    const user = await User.findOne({ userId: customerId });
    const customerName = user?.username || "Anonymous";

    const images = req.files?.map((f) => f.filename) || [];

    const newReview = new Review({
      tailorId,
      customerId,
      customerName,
      rating: ratingNum,
      review: review.trim(),
      images,
    });

    await newReview.save();

    return res.status(201).json({
      message: "Review submitted successfully",
      review: newReview,
    });
  } catch (err) {
    console.error("Error creating review:", err);

    if (req.files) {
      req.files.forEach((file) => {
        fs.unlink(file.path, () => {});
      });
    }

    return res.status(500).json({
      message: "Failed to submit review",
      error: err.message,
    });
  }
});

router.get("/:tailorId", verifyToken, async (req, res) => {
  try {
    const { tailorId } = req.params;

    const reviews = await Review.find({ tailorId })
      .sort({ createdAt: -1 })
      .lean();

    const total = reviews.length;
    let avg = 0;
    const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    if (total > 0) {
      const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
      avg = sum / total;

      reviews.forEach((r) => breakdown[r.rating]++);
    }

    return res.status(200).json({
      reviews,
      stats: {
        averageRating: Number(avg.toFixed(2)),
        totalReviews: total,
        ratingBreakdown: breakdown,
      },
    });
  } catch (err) {
    console.error("Error fetching reviews:", err);
    return res.status(500).json({
      message: "Failed to fetch reviews",
      error: err.message,
    });
  }
});

// ========================================================
// GET: Customer Reviews
// ========================================================
router.get("/customer/:customerId", verifyToken, async (req, res) => {
  try {
    const { customerId } = req.params;

    const reviews = await Review.find({ customerId })
      .sort({ createdAt: -1 })
      .populate("tailorId", "username portfolioImage")
      .lean();

    return res.status(200).json({
      reviews,
      total: reviews.length,
    });
  } catch (err) {
    console.error("Error fetching customer reviews:", err);
    return res.status(500).json({
      message: "Failed to fetch reviews",
      error: err.message,
    });
  }
});

// ========================================================
// DELETE: Review
// ========================================================
router.delete("/:reviewId", verifyToken, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { customerId } = req.body;

    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (review.customerId !== customerId) {
      return res.status(403).json({
        message: "You can only delete your own reviews",
      });
    }

    // Delete images
    if (review.images?.length > 0) {
      review.images.forEach((file) => {
        const filePath = path.join(uploadDir, file);
        fs.unlink(filePath, () => {});
      });
    }

    await Review.findByIdAndDelete(reviewId);

    return res.status(200).json({
      message: "Review deleted successfully",
    });
  } catch (err) {
    console.error("Error deleting review:", err);
    return res.status(500).json({
      message: "Failed to delete review",
      error: err.message,
    });
  }
});

module.exports = router;
