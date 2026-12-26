const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const POSE_API_URL = process.env.POSE_API_URL;

const verifyToken = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        status: "error",
        data: "No token provided",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      status: "error",
      data: "Invalid or expired token",
    });
  }
};

const uploadDir = path.join(__dirname, "../user_upload_toAI");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    if (mimetype && extname) return cb(null, true);
    cb(new Error("Only image files are allowed!"));
  },
});

async function getPoseKeypointsFromPython(imagePath) {
  const imageBuffer = fs.readFileSync(imagePath);
  const formData = new FormData();
  formData.append("file", imageBuffer, path.basename(imagePath));

  const response = await axios.post(POSE_API_URL, formData, {
    headers: formData.getHeaders(),
  });

  return response.data.keypoints;
}

function isValidPose(keypoints) {
  if (!keypoints || !Array.isArray(keypoints) || keypoints.length < 33)
    return false;

  const requiredIndices = [11, 12, 23, 24, 25, 26, 27, 28];
  return requiredIndices.every((idx) => keypoints[idx]?.visibility > 0.5);
}

const sharp = require("sharp");

async function calculateMeasurements(
  keypoints,
  heightCm = null,
  imageWidth = 1,
  imageHeight = 1
) {
  try {
    const toPixel = (kp) => ({
      x: kp.x * imageWidth,
      y: kp.y * imageHeight,
      visibility: kp.visibility,
    });

    const leftShoulder = toPixel(keypoints[11]);
    const rightShoulder = toPixel(keypoints[12]);
    const leftHip = toPixel(keypoints[23]);
    const rightHip = toPixel(keypoints[24]);
    const leftWrist = toPixel(keypoints[15]);
    const rightWrist = toPixel(keypoints[16]);
    const leftAnkle = toPixel(keypoints[27]);
    const rightAnkle = toPixel(keypoints[28]);
    const nose = toPixel(keypoints[0]);

    const shoulderWidth = Math.hypot(
      rightShoulder.x - leftShoulder.x,
      rightShoulder.y - leftShoulder.y
    );

    const hipWidth = Math.hypot(rightHip.x - leftHip.x, rightHip.y - leftHip.y);

    const torsoHeight = Math.hypot(
      (leftShoulder.x + rightShoulder.x) / 2 - (leftHip.x + rightHip.x) / 2,
      (leftShoulder.y + rightShoulder.y) / 2 - (leftHip.y + rightHip.y) / 2
    );

    const sleeveLength = Math.hypot(
      rightShoulder.x - rightWrist.x,
      rightShoulder.y - rightWrist.y
    );

    const legLength = Math.hypot(
      rightHip.x - rightAnkle.x,
      rightHip.y - rightAnkle.y
    );

    const bodyHeightPx = Math.hypot(
      nose.x - (leftAnkle.x + rightAnkle.x) / 2,
      nose.y - (leftAnkle.y + rightAnkle.y) / 2
    );

    const actualHeight = heightCm || 165;
    const scaleFactor = actualHeight / bodyHeightPx;

    console.log("📏 Measurement Debug:", {
      bodyHeightPx: bodyHeightPx.toFixed(2),
      actualHeight,
      scaleFactor: scaleFactor.toFixed(4),
      shoulderWidthPx: shoulderWidth.toFixed(2),
      imageWidth,
      imageHeight,
    });

    return {
      "Chest / Bust": Math.round(shoulderWidth * scaleFactor * 2.2),
      Waist: Math.round(shoulderWidth * scaleFactor * 1.7),
      Hips: Math.round(hipWidth * scaleFactor * 2.1),
      "Shoulder width": Math.round(shoulderWidth * scaleFactor),
      "Sleeve length": Math.round(sleeveLength * scaleFactor * 0.95),
      "Shirt / Dress length": Math.round(torsoHeight * scaleFactor * 1.8),
      "Trouser length": Math.round(legLength * scaleFactor),
      "Bottom width": Math.round(hipWidth * scaleFactor * 0.85),
    };
  } catch (error) {
    console.error("Error calculating measurements:", error);
    return null;
  }
}

router.post("/analyze", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image uploaded." });

    const imagePath = req.file.path;

    let heightCm = null;
    if (req.body.heightCm) {
      heightCm = parseFloat(req.body.heightCm);
      console.log("Received height from client:", heightCm);
    } else {
      console.log("No height provided, using default 165cm");
    }

    console.log("Request body:", req.body);
    console.log("Height value:", heightCm);

    const keypoints = await getPoseKeypointsFromPython(imagePath);

    if (!isValidPose(keypoints)) {
      fs.unlinkSync(imagePath);
      return res.status(400).json({
        error:
          "No valid full-body pose detected. Please upload a clear full-body image.",
      });
    }

    const measurements = await calculateMeasurements(keypoints, heightCm);

    console.log("Returning measurements with height:", heightCm || 165);

    res.json({
      success: true,
      measurements,
      imagePath: `/user_upload_toAI/${req.file.filename}`,
      heightUsed: heightCm || 165,
    });
  } catch (err) {
    console.error("Error in /analyze:", err);
    res.status(500).json({ error: "Analysis failed. Try again." });
  }
});

router.get("/getMeasurements", verifyToken, async (req, res) => {
  try {
    const user = await User.findOne({ userId: req.userId });

    if (!user) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    const measurements = user.measurements || [];

    const formattedMeasurements = measurements.map((m) => ({
      id: m._id.toString(),
      measurements: m.measurements,
      timestamp: m.timestamp,
      notes: m.notes || "",
    }));

    return res.status(200).json({
      status: "ok",
      data: formattedMeasurements,
    });
  } catch (error) {
    console.error("Error fetching measurements:", error);
    return res.status(500).json({
      status: "error",
      data: "Failed to fetch measurements",
    });
  }
});

router.post("/measurements", verifyToken, async (req, res) => {
  try {
    const { measurements, notes } = req.body;

    if (!measurements || typeof measurements !== "object") {
      return res.status(400).json({
        status: "error",
        data: "Invalid measurements data",
      });
    }

    const user = await User.findOne({ userId: req.userId });

    if (!user) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    const newMeasurement = {
      measurements,
      timestamp: new Date(),
      notes: notes || "",
    };

    user.measurements.push(newMeasurement);
    await user.save();

    const addedMeasurement = user.measurements[user.measurements.length - 1];

    return res.status(201).json({
      status: "ok",
      data: {
        id: addedMeasurement._id.toString(),
        measurements: addedMeasurement.measurements,
        timestamp: addedMeasurement.timestamp,
        notes: addedMeasurement.notes,
      },
      message: "Measurement saved successfully",
    });
  } catch (error) {
    console.error("Error saving measurement:", error);
    return res.status(500).json({
      status: "error",
      data: "Failed to save measurement",
    });
  }
});

router.delete("/measurements/clear-all", verifyToken, async (req, res) => {
  try {
    const user = await User.findOne({ userId: req.userId });

    if (!user) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    const count = user.measurements.length;
    user.measurements = [];
    await user.save();

    return res.status(200).json({
      status: "ok",
      data: `${count} measurements cleared`,
      message: "All measurements deleted successfully",
    });
  } catch (error) {
    console.error("Error clearing measurements:", error);
    return res.status(500).json({
      status: "error",
      data: "Failed to clear measurements",
    });
  }
});

router.get("/measurements/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findOne({ userId: req.userId });

    if (!user) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    const measurement = user.measurements.id(id);

    if (!measurement) {
      return res.status(404).json({
        status: "error",
        data: "Measurement not found",
      });
    }

    return res.status(200).json({
      status: "ok",
      data: {
        id: measurement._id.toString(),
        measurements: measurement.measurements,
        timestamp: measurement.timestamp,
        notes: measurement.notes,
      },
    });
  } catch (error) {
    console.error("Error fetching measurement:", error);
    return res.status(500).json({
      status: "error",
      data: "Failed to fetch measurement",
    });
  }
});

router.put("/measurements/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { notes, measurements } = req.body;

    const user = await User.findOne({ userId: req.userId });

    if (!user) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    const measurement = user.measurements.id(id);

    if (!measurement) {
      return res.status(404).json({
        status: "error",
        data: "Measurement not found",
      });
    }

    if (notes !== undefined) {
      measurement.notes = notes;
    }

    if (measurements !== undefined) {
      measurement.measurements = measurements;
    }

    await user.save();

    return res.status(200).json({
      status: "ok",
      data: {
        id: measurement._id.toString(),
        measurements: measurement.measurements,
        timestamp: measurement.timestamp,
        notes: measurement.notes,
      },
      message: "Measurement updated successfully",
    });
  } catch (error) {
    console.error("Error updating measurement:", error);
    return res.status(500).json({
      status: "error",
      data: "Failed to update measurement",
    });
  }
});

router.delete("/measurements/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    console.log("🗑️ Delete request received for ID:", id);

    const user = await User.findOne({ userId: req.userId });

    if (!user) {
      console.log("❌ User not found:", req.userId);
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    console.log("✅ User found, measurements count:", user.measurements.length);

    const measurement = user.measurements.id(id);

    if (!measurement) {
      console.log("❌ Measurement not found:", id);
      console.log(
        "Available measurement IDs:",
        user.measurements.map((m) => m._id.toString())
      );
      return res.status(404).json({
        status: "error",
        data: "Measurement not found",
      });
    }

    console.log("✅ Measurement found, deleting...");

    user.measurements.pull(id);
    await user.save();

    console.log("✅ Measurement deleted successfully");

    return res.status(200).json({
      status: "ok",
      data: "Measurement deleted successfully",
      message: "Measurement deleted successfully",
    });
  } catch (error) {
    console.error("❌ Error deleting measurement:", error);
    return res.status(500).json({
      status: "error",
      data: "Failed to delete measurement",
    });
  }
});

module.exports = router;
