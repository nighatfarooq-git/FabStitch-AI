// stitchingOrderRoutes.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const verifyToken = require("./authMiddleware");
const StitchingOrder = require("../models/stitchingorder");
const TailorPortfolio = require("../models/TailorPortfolio");
const mongoose = require("mongoose");
const ORDER_UPLOADS_DIR = path.join(__dirname, "../order_uploads");
if (!fs.existsSync(ORDER_UPLOADS_DIR)) {
  fs.mkdirSync(ORDER_UPLOADS_DIR, { recursive: true });
  console.log("✅ Created order_uploads directory");
}

const orderImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, ORDER_UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueName = `order-${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const uploadOrderImage = multer({
  storage: orderImageStorage,
  fileFilter: (req, file, cb) => {
    if (!file.mimetype) {
      file.mimetype = "image/jpeg";
    }

    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type: Only images allowed"), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 },
}).single("image");

router.post("/upload-order-image", verifyToken, (req, res) => {
  uploadOrderImage(req, res, (err) => {
    if (err) {
      console.error("❌ Upload error:", err.message);
      return res.status(400).json({
        success: false,
        error: err.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No file uploaded",
      });
    }

    const filename = req.file.filename;

    console.log("✅ Image uploaded:", filename);

    res.json({
      success: true,
      filename: filename,
      imageUrl: filename, // Just filename, URL built on fetch
    });
  });
});
const buildOrderImageUrl = (req, file) => {
  if (!file) return null;
  if (file.startsWith("http://") || file.startsWith("https://")) return file;
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  return `${baseUrl}/order_uploads/${file}`;
};
router.post("/placeorder", verifyToken, async (req, res) => {
  try {
    console.log("\n" + "=".repeat(60));
    console.log("📦 NEW STITCHING ORDER REQUEST");
    console.log("=".repeat(60));

    const {
      tailorId,
      fabricImage,
      fabricLength,
      styleImages,
      selectedSampleWork,
      notes,
      category,
      selectedSize,
      measurements,
      scanImage,
      fabricChoice,
      totalPrice,
      shipping,
      billing,
      paymentMethod,
      codFee,
      status,
      contact,
    } = req.body;

    if (!req.user || !req.user.id) {
      console.error("❌ Missing user authentication");
      return res.status(401).json({
        success: false,
        error: "User authentication required",
      });
    }

    if (!tailorId) {
      console.error("❌ Missing tailorId");
      return res.status(400).json({
        success: false,
        error: "Tailor ID is required",
      });
    }

    if (!contact?.username) {
      console.error("❌ Missing contact username");
      return res.status(400).json({
        success: false,
        error: "Contact information is required",
      });
    }

    console.log("✅ Validation passed");
    console.log("   User ID:", req.user.id);
    console.log("   Tailor ID:", tailorId);

    // Log received images
    console.log("\n📸 IMAGES RECEIVED:");
    console.log("   fabricImage:", fabricImage);
    console.log("   styleImages:", styleImages);
    console.log(
      "   styleImages count:",
      Array.isArray(styleImages) ? styleImages.length : 0
    );
    console.log("   selectedSampleWork:", selectedSampleWork);
    console.log(
      "   selectedSampleWork count:",
      Array.isArray(selectedSampleWork) ? selectedSampleWork.length : 0
    );

    const orderData = {
      userId: req.user.id,
      customerName: contact.username || "Guest User",
      tailorId,

      // STEP 1 - Styling
      fabricImage: fabricImage || null,
      fabricLength: fabricLength ? parseFloat(fabricLength) : 0,
      styleImages: Array.isArray(styleImages) ? styleImages : [],
      selectedSampleWork: Array.isArray(selectedSampleWork)
        ? selectedSampleWork
        : [],
      notes: notes || "",
      category: category || null,

      // STEP 2 - Measurements
      selectedSize: selectedSize || "",
      measurements: measurements || null,
      scanImage: scanImage || null,

      // STEP 3 - Checkout
      fabricChoice: fabricChoice || fabricImage,
      totalPrice: totalPrice || 0,
      shippingAddress: shipping || {},
      billingAddress: billing || {},
      paymentMethod: paymentMethod || "COD",
      codFee: codFee || 0,
      status: status || "pending",
      contact: contact || {},
    };

    console.log("\n💾 ORDER DATA TO SAVE:");
    console.log("   fabricImage:", orderData.fabricImage);
    console.log("   styleImages count:", orderData.styleImages.length);
    console.log(
      "   selectedSampleWork count:",
      orderData.selectedSampleWork.length
    );
    console.log("   totalPrice:", orderData.totalPrice);

    // Save order
    const order = new StitchingOrder(orderData);
    await order.save();
    console.log("✅ Order saved with ID:", order._id);

    // Populate tailor details
    await order.populate("tailorId", "name businessAddress profileImage");
    console.log("✅ Tailor details populated");

    console.log("=".repeat(60));
    console.log("✅ ORDER COMPLETED SUCCESSFULLY");
    console.log("=".repeat(60) + "\n");

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (err) {
    console.error("\n" + "=".repeat(60));
    console.error("❌ ORDER ERROR");
    console.error("=".repeat(60));
    console.error("Error:", err.message);
    console.error("Stack:", err.stack);
    console.error("=".repeat(60) + "\n");

    res.status(500).json({
      success: false,
      error: err.message,
      details: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
  }
});

router.get("/user-stitching-orders", verifyToken, async (req, res) => {
  try {
    console.log("📋 Fetching stitching orders for user:", req.user.id);

    const orders = await StitchingOrder.find({ userId: req.user.id }).sort({
      createdAt: -1,
    });

    console.log(`✅ Found ${orders.length} stitching orders`);

    const buildTailorImageUrl = (req, filename) => {
      if (!filename) return null; // No image
      if (filename.startsWith("http://") || filename.startsWith("https://"))
        return filename;
      return `${req.protocol}://${req.get(
        "host"
      )}/portfolio_uploads/${filename}`;
    };

    const ordersWithTailor = await Promise.all(
      orders.map(async (order) => {
        const orderObj = order.toObject();

        if (orderObj.tailorId) {
          try {
            const tailorPortfolio = await TailorPortfolio.findById(
              orderObj.tailorId
            );

            if (tailorPortfolio) {
              orderObj.tailorId = {
                _id: tailorPortfolio._id,
                name: tailorPortfolio.username || "Unknown Tailor",
                businessAddress: tailorPortfolio.address || "",
                profileImage:
                  buildTailorImageUrl(req, tailorPortfolio.portfolioImage) ||
                  null,
              };
              console.log(`✅ Populated tailor: ${tailorPortfolio.username}`);
            } else {
              console.warn(
                `⚠️ Tailor portfolio not found: ${orderObj.tailorId}`
              );
              orderObj.tailorId = {
                name: "Unknown Tailor",
                businessAddress: "",
                profileImage: null,
              };
            }
          } catch (err) {
            console.error("❌ Error fetching tailor:", err);
            orderObj.tailorId = {
              name: "Unknown Tailor",
              businessAddress: "",
              profileImage: null,
            };
          }
        }

        const buildOrderImageUrl = (file) => {
          if (!file) return null;
          if (file.startsWith("http://") || file.startsWith("https://"))
            return file;
          return `${req.protocol}://${req.get("host")}/order_uploads/${file}`;
        };

        return {
          ...orderObj,
          fabricImage: buildOrderImageUrl(orderObj.fabricImage),
          styleImages: (orderObj.styleImages || []).map(buildOrderImageUrl),
          selectedSampleWork: (orderObj.selectedSampleWork || []).map(
            buildOrderImageUrl
          ),
          scanImage: buildOrderImageUrl(orderObj.scanImage),
        };
      })
    );

    res.json({
      success: true,
      data: ordersWithTailor,
      count: ordersWithTailor.length,
    });
  } catch (err) {
    console.error("❌ Error fetching user stitching orders:", err);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

router.get("/tailor/:tailorId", verifyToken, async (req, res) => {
  const rawParam = req.params.tailorId;
  if (!rawParam) {
    return res
      .status(400)
      .json({ success: false, error: "Missing tailorId parameter" });
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const buildOrderImageUrl = (file) => {
    if (!file) return null;
    if (file.startsWith("http://") || file.startsWith("https://")) return file;
    return `${baseUrl}/order_uploads/${file}`;
  };
  const buildPortfolioImageUrl = (file) => {
    if (!file) return null;
    if (file.startsWith("http://") || file.startsWith("https://")) return file;
    return `${baseUrl}/portfolio_uploads/${file}`;
  };

  try {
    let portfolioIds = [];

    if (mongoose.Types.ObjectId.isValid(rawParam)) {
      portfolioIds = [mongoose.Types.ObjectId(rawParam)];
    } else {
      const portfolios = await TailorPortfolio.find({ userId: rawParam })
        .select("_id")
        .lean();
      if (!portfolios || portfolios.length === 0) {
        return res.json({ success: true, data: [], count: 0 });
      }
      portfolioIds = portfolios.map((p) => new mongoose.Types.ObjectId(p._id));
    }

    const orders = await StitchingOrder.find({
      tailorId: { $in: portfolioIds },
    })
      .sort({ createdAt: -1 })
      .lean();

    const ordersForTailor = await Promise.all(
      orders.map(async (order) => {
        const o = { ...order };

        o.fabricImage = buildOrderImageUrl(o.fabricImage);
        o.scanImage = buildOrderImageUrl(o.scanImage);
        o.styleImages = (o.styleImages || []).map(buildOrderImageUrl);
        o.selectedSampleWork = (o.selectedSampleWork || []).map(
          buildOrderImageUrl
        );

        try {
          if (o.tailorId) {
            const t = await TailorPortfolio.findById(o.tailorId).lean();
            if (t) {
              o.tailorId = {
                _id: t._id,
                username: t.username || t.name || "Tailor",
                address: t.address || "",
                profileImage: buildPortfolioImageUrl(t.portfolioImage) || null,
              };
            } else {
              o.tailorId = {
                _id: null,
                username: "Unknown Tailor",
                address: "",
                profileImage: null,
              };
            }
          } else {
            o.tailorId = {
              _id: null,
              username: "Unknown Tailor",
              address: "",
              profileImage: null,
            };
          }
        } catch (err) {
          // Any error populating tailor should not break the whole response
          console.error("Error populating tailor info for order", o._id, err);
          o.tailorId = {
            _id: null,
            username: "Unknown Tailor",
            address: "",
            profileImage: null,
          };
        }

        return o;
      })
    );

    return res.json({
      success: true,
      data: ordersForTailor,
      count: ordersForTailor.length,
    });
  } catch (err) {
    console.error("Error in GET /tailor/:tailorId", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    console.log("🔄 Updating order:", req.params.id);
    console.log("   New data:", req.body);

    const updated = await StitchingOrder.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    console.log("✅ Order updated successfully");

    res.json({
      success: true,
      message: "Order updated successfully",
      updated,
    });
  } catch (err) {
    console.error("❌ Error updating order:", err);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

router.get("/:id", verifyToken, async (req, res) => {
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const buildOrderImageUrl = (file) => {
    if (!file) return null;
    if (file.startsWith("http://") || file.startsWith("https://")) return file;
    return `${baseUrl}/order_uploads/${file}`;
  };

  const buildPortfolioImageUrl = (file) => {
    if (!file) return null;
    if (file.startsWith("http://") || file.startsWith("https://")) return file;
    return `${baseUrl}/portfolio_uploads/${file}`;
  };

  try {
    const order = await StitchingOrder.findById(req.params.id)

      .populate("tailorId", "username address portfolioImage")

      .populate("userId", "username email phone address")
      .lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    order.fabricImage = buildOrderImageUrl(order.fabricImage);
    order.scanImage = buildOrderImageUrl(order.scanImage);
    order.styleImages = (order.styleImages || []).map(buildOrderImageUrl);
    order.selectedSampleWork = (order.selectedSampleWork || []).map(
      buildOrderImageUrl
    );

    if (order.tailorId && order.tailorId.portfolioImage) {
      order.tailorId.profileImage = buildPortfolioImageUrl(
        order.tailorId.portfolioImage
      );
    }

    console.log("📦 Order Details Being Sent:");
    console.log("   Order ID:", order._id);
    console.log("   Fabric Length:", order.fabricLength);
    console.log("   Shipping Address:", order.shippingAddress);
    console.log("   Billing Address:", order.billingAddress);
    console.log("   Contact Info:", order.contact);
    console.log("   Customer (userId):", order.userId?.username);

    res.json({ success: true, data: order });
  } catch (err) {
    console.error("❌ Error fetching single order by ID:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const deleted = await StitchingOrder.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const deleteImageFile = (filename) => {
      if (!filename) return;
      if (filename.startsWith("http")) return;

      const filePath = path.join(ORDER_UPLOADS_DIR, filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Deleted file: ${filename}`);
      }
    };

    deleteImageFile(deleted.fabricImage);
    (deleted.styleImages || []).forEach((img) => deleteImageFile(img));
    deleteImageFile(deleted.scanImage);

    res.json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (err) {
    console.error("Error deleting order:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
