const express = require("express");
const router = express.Router();
const multer = require("multer");
const nodemailer = require("nodemailer");
const User = require("../models/User.js");
const Product = require("../models/Product.js");
const Store = require("../models/Store.js");
const Cart = require("../models/cart.js");
const Order = require("../models/order.js");
const verifyToken = require("./authMiddleware.js");
const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config();

const productStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "product_uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const uploadProductImages = multer({
  storage: productStorage,
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only jpg, jpeg, png allowed"));
    }
    cb(null, true);
  },
}).array("images", 7);

router.post("/products", verifyToken, (req, res) => {
  uploadProductImages(req, res, async (err) => {
    if (err) {
      console.error("Multer error:", err);
      return res.status(400).json({ error: err.message });
    }

    try {
      const {
        storeId,
        description,
        color,
        stitched,
        sizes,
        quantities,
        price,
        pricePerMeter,
        extraInfo,
        deliveryTime,
      } = req.body;

      if (!storeId) {
        return res.status(400).json({ error: "storeId is required" });
      }

      const store = await Store.findById(storeId);
      if (!store) {
        return res
          .status(404)
          .json({ error: "Invalid storeId, store not found" });
      }

      const userId = req.user.id || req.user._id || req.user.userId;
      if (!userId) {
        return res.status(401).json({ error: "User authentication failed" });
      }

      const errors = {};
      if (!description) errors.description = "Description required";
      if (!color) errors.color = "Color required";
      if (!stitched) errors.stitched = "Stitched/Unstitched required";
      if (!deliveryTime) errors.deliveryTime = "Delivery time required";

      const deliveryTimeVal = Number(deliveryTime);
      if (Number.isNaN(deliveryTimeVal)) {
        errors.deliveryTime = "Delivery time must be a number";
      } else if (!Number.isInteger(deliveryTimeVal)) {
        errors.deliveryTime = "Delivery time must be a whole number";
      } else if (deliveryTimeVal < 3 || deliveryTimeVal > 10) {
        errors.deliveryTime = "Delivery time must be between 3 and 10 days";
      }

      if (stitched === "stitched" && price && price.toString().includes(",")) {
        errors.price = "Price should not contain commas";
      }
      if (
        stitched === "unstitched" &&
        pricePerMeter &&
        pricePerMeter.toString().includes(",")
      ) {
        errors.pricePerMeter = "Price per meter should not contain commas";
      }

      let sizesArr = [];
      let quantitiesObj = {};
      if (stitched === "stitched") {
        try {
          sizesArr = JSON.parse(sizes || "[]");
        } catch {
          errors.sizes = "Invalid sizes JSON";
        }
        try {
          quantitiesObj = JSON.parse(quantities || "{}");
        } catch {
          errors.quantities = "Invalid quantities JSON";
        }
        if (!price) errors.price = "Price required for stitched product";
      }
      if (stitched === "unstitched" && !pricePerMeter) {
        errors.pricePerMeter =
          "Price per meter required for unstitched product";
      }

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ errors });
      }

      const files = req.files || [];
      if (!files.length) {
        return res
          .status(400)
          .json({ error: "At least one product image required" });
      }
      const imageFilenames = files.map((f) => f.filename);

      const productData = {
        storeId,
        userId,
        description,
        color,
        stitched,
        images: imageFilenames,
        extraInfo,
        deliveryTime: deliveryTimeVal,
      };

      if (stitched === "stitched") {
        productData.stitchedData = {
          sizes: sizesArr,
          quantities: quantitiesObj,
          price: Number(price),
        };
      } else {
        productData.unstitchedData = {
          pricePerMeter: Number(pricePerMeter),
        };
      }

      const product = new Product(productData);
      await product.save();

      return res.json({
        success: true,
        productId: product._id,
        message: "Product added successfully",
      });
    } catch (err) {
      console.error("Add product error:", err);
      return res.status(500).json({ error: "Internal server error" });
    }
  });
});
router.get("/products/store/:storeId", verifyToken, async (req, res) => {
  try {
    const { storeId } = req.params;

    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    const products = await Product.find({ storeId });

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const updatedProducts = products.map((product) => {
      const obj = product.toObject();

      const imageUrl = obj.images?.length
        ? `${baseUrl}/product_uploads/${obj.images[0]}`
        : null;

      let price = null;
      if (obj.stitched === "stitched" && obj.stitchedData?.price) {
        price = obj.stitchedData.price;
      } else if (
        obj.stitched === "unstitched" &&
        obj.unstitchedData?.pricePerMeter
      ) {
        price = obj.unstitchedData.pricePerMeter;
      }

      return {
        ...obj,
        productImage: imageUrl,
        price,
      };
    });

    res.json({
      success: true,
      count: updatedProducts.length,
      products: updatedProducts,
    });
  } catch (err) {
    console.error("❌ Error fetching products by store:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.delete("/products/:productId", verifyToken, async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    const userId = req.user.id || req.user._id || req.user.userId;
    if (product.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this product",
      });
    }

    await Product.findByIdAndDelete(productId);

    const fs = require("fs");
    const path = require("path");
    product.images.forEach((img) => {
      const imgPath = path.join(__dirname, "../product_uploads", img);
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
    });

    res.json({ success: true, message: "Product deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting product:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
// Updated PUT route with proper validation
router.put("/products/:id", verifyToken, (req, res) => {
  uploadProductImages(req, res, async (err) => {
    if (err)
      return res.status(400).json({ success: false, message: err.message });

    try {
      const productId = req.params.id;
      const product = await Product.findById(productId);
      if (!product)
        return res
          .status(404)
          .json({ success: false, message: "Product not found" });

      const {
        storeId,
        description,
        color,
        stitched,
        price,
        pricePerMeter,
        deliveryTime,
        extraInfo,
        sizes,
        quantities,
      } = req.body;

      // Validate delivery time if provided
      if (deliveryTime) {
        const deliveryTimeVal = Number(deliveryTime);

        if (Number.isNaN(deliveryTimeVal)) {
          return res.status(400).json({
            success: false,
            error: "Delivery time must be a number",
          });
        }

        if (!Number.isInteger(deliveryTimeVal)) {
          return res.status(400).json({
            success: false,
            error: "Delivery time must be a whole number",
          });
        }

        if (deliveryTimeVal < 3 || deliveryTimeVal > 10) {
          return res.status(400).json({
            success: false,
            error: "Delivery time must be between 3 and 10 days",
          });
        }
      }

      // Validate price doesn't contain commas
      if (price && price.toString().includes(",")) {
        return res.status(400).json({
          success: false,
          error: "Price should not contain commas",
        });
      }

      if (pricePerMeter && pricePerMeter.toString().includes(",")) {
        return res.status(400).json({
          success: false,
          error: "Price per meter should not contain commas",
        });
      }

      product.storeId = storeId || product.storeId;
      product.description = description || product.description;
      product.color = color || product.color;
      product.stitched = stitched || product.stitched;
      product.deliveryTime = deliveryTime || product.deliveryTime;
      product.extraInfo = extraInfo || product.extraInfo;

      if (stitched === "stitched") {
        product.stitchedData = {
          price: price || product.stitchedData?.price,
          sizes: sizes ? JSON.parse(sizes) : product.stitchedData?.sizes,
          quantities: quantities
            ? JSON.parse(quantities)
            : product.stitchedData?.quantities,
        };
        product.unstitchedData = undefined;
      } else {
        product.unstitchedData = {
          pricePerMeter: pricePerMeter || product.unstitchedData?.pricePerMeter,
        };
        product.stitchedData = undefined;
      }

      const uploadedImages = req.files.map((f) => f.filename);
      product.images = [...(product.images || []), ...uploadedImages];

      await product.save();

      res.json({ success: true, message: "Product updated", product });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: "Server error" });
    }
  });
});

// GET /api/stores/live for customers
router.get("/stores/live", async (req, res) => {
  try {
    const stores = await Store.find().lean();

    const liveStores = [];
    for (let store of stores) {
      const productCount = await Product.countDocuments({ storeId: store._id });
      if (productCount > 0) {
        const baseUrl = `${req.protocol}://${req.get("host")}`;

        if (store.storeBanner && !store.storeBanner.startsWith("http")) {
          store.storeBanner = `${baseUrl}/store_uploads/${store.storeBanner}`;
        }
        if (store.storeLogo && !store.storeLogo.startsWith("http")) {
          store.storeLogo = `${baseUrl}/store_uploads/${store.storeLogo}`;
        }

        liveStores.push(store);
      }
    }

    res.json({ success: true, stores: liveStores });
  } catch (err) {
    console.error("❌ Error fetching live stores:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * ✅ Add product to cart
 */
router.post("/cart/add", verifyToken, async (req, res) => {
  try {
    let { productId, quantity, size, storeId } = req.body;

    console.log("Incoming cart payload:", req.body);
    quantity = Number(quantity);
    if (!productId || !quantity || !storeId) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields." });
    }

    const product = await Product.findById(productId);
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });

    const userId = req.user.userId;
    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({
        userId,
        stores: [{ storeId, items: [{ productId, quantity, size }] }],
      });
    } else {
      let store = cart.stores.find((s) => s.storeId.toString() === storeId);
      if (!store) {
        cart.stores.push({ storeId, items: [{ productId, quantity, size }] });
      } else {
        let existingItem = store.items.find(
          (i) =>
            i.productId.toString() === productId &&
            (i.size || "") === (size || "")
        );
        if (existingItem) {
          existingItem.quantity += quantity;
        } else {
          store.items.push({ productId, quantity, size });
        }
      }
    }

    await cart.save();
    res.json({ success: true, message: "Added to cart", cart });
  } catch (err) {
    console.error("Add to cart error:", err);

    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.get("/cart/:userId", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;

    const cart = await Cart.findOne({ userId })
      .populate("stores.storeId", "name")
      .populate("stores.items.productId");

    if (!cart) {
      return res.status(200).json({ success: true, stores: [] });
    }

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const stores = cart.stores.map((store) => ({
      storeId: store.storeId._id,
      storeName: store.storeId.name,
      items: store.items.map((item) => {
        const product = item.productId;

        let price = null;
        if (product.stitched === "stitched" && product.stitchedData?.price) {
          price = product.stitchedData.price;
        } else if (
          product.stitched === "unstitched" &&
          product.unstitchedData?.pricePerMeter
        ) {
          price = product.unstitchedData.pricePerMeter;
        }

        const imageUrl = product.images?.length
          ? `${baseUrl}/product_uploads/${product.images[0]}`
          : null;

        return {
          productId: product._id,
          productName: product.description,
          productPrice: price,
          productImage: imageUrl,
          quantity: item.quantity,
          size: item.size || null,
        };
      }),
    }));

    res.status(200).json({ success: true, stores });
  } catch (err) {
    console.error("❌ Error fetching cart:", err);
    res.status(500).json({ success: false, message: "Failed to fetch cart" });
  }
});

router.delete("/cart/remove/:productId", verifyToken, async (req, res) => {
  try {
    const { productId } = req.params;
    const { size, storeId } = req.query;

    const userId = req.user.userId;
    if (!userId)
      return res
        .status(401)
        .json({ success: false, message: "User authentication failed" });

    const cart = await Cart.findOne({ userId });
    if (!cart)
      return res
        .status(404)
        .json({ success: false, message: "Cart not found" });

    const store = cart.stores.find((s) => s.storeId.toString() === storeId);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found in cart" });

    const itemIndex = store.items.findIndex(
      (item) =>
        item.productId.toString() === productId &&
        (item.size || null) === (size || null)
    );

    if (itemIndex === -1)
      return res
        .status(404)
        .json({ success: false, message: "Product not found in cart" });

    store.items.splice(itemIndex, 1);

    if (store.items.length === 0) {
      cart.stores = cart.stores.filter((s) => s.storeId.toString() !== storeId);
    }

    await cart.save();
    res.json({ success: true, message: "Product removed from cart" });
  } catch (err) {
    console.error("❌ Error removing product from cart:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error while removing item" });
  }
});

router.delete("/cart/clear/:userId", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.userId !== userId)
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });

    await Cart.deleteOne({ userId });
    res.json({ success: true, message: "Cart cleared successfully" });
  } catch (err) {
    console.error("❌ Error clearing cart:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error while clearing cart" });
  }
});

router.put("/cart/update", verifyToken, async (req, res) => {
  const { userId, productId, size, quantity, storeId } = req.body;

  try {
    const cart = await Cart.findOne({ userId });
    if (!cart)
      return res
        .status(404)
        .json({ success: false, message: "Cart not found" });

    const store = cart.stores.find((s) => s.storeId.toString() === storeId);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found in cart" });

    const item = store.items.find(
      (i) =>
        i.productId.toString() === productId &&
        (i.size || null) === (size || null)
    );
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Item not found in cart" });

    item.quantity = quantity;
    await cart.save();

    res.json({ success: true, item });
  } catch (err) {
    console.error("❌ Error updating quantity:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
//for all products page
router.get("/products/all", async (req, res) => {
  try {
    const products = await Product.find();

    if (!products || products.length === 0) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(products);
  } catch (err) {
    console.error("Fetch all products error:", err);
    res.status(500).json({ message: "Failed to fetch products" });
  }
});
// Get all products for user home screen
router.get("/products/mix", async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const productsLimit = parseInt(limit);

    // Get 30% recent products and 70% random products
    const recentCount = Math.floor(productsLimit * 0.3);
    const randomCount = productsLimit - recentCount;

    // Fetch recent products
    const recentProducts = await Product.find()
      .sort({ createdAt: -1 })
      .limit(recentCount);

    // Fetch random products (excluding recent ones)
    const recentIds = recentProducts.map((p) => p._id);
    const randomProducts = await Product.aggregate([
      { $match: { _id: { $nin: recentIds } } },
      { $sample: { size: randomCount } },
    ]);

    // Combine and shuffle
    const allProducts = [...recentProducts, ...randomProducts];
    const shuffled = allProducts.sort(() => Math.random() - 0.5);

    if (!shuffled || shuffled.length === 0) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(shuffled);
  } catch (err) {
    console.error("Fetch mixed products error:", err);
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

// Get products count (useful for pagination)
router.get("/products/count", verifyToken, async (req, res) => {
  try {
    const count = await Product.countDocuments();
    res.status(200).json({ count });
  } catch (err) {
    console.error("Count products error:", err);
    res.status(500).json({ message: "Failed to count products" });
  }
});

// Get filtered and sorted products
router.get("/products/filtered", verifyToken, async (req, res) => {
  try {
    const {
      sortBy = "mixed", // mixed, price_low, price_high, new, old
      limit = 100,
      skip = 0,
    } = req.query;

    let products = [];
    const productsLimit = parseInt(limit);
    const productsSkip = parseInt(skip);

    switch (sortBy) {
      case "price_low":
        // Price: Low to High
        products = await Product.aggregate([
          {
            $addFields: {
              price: {
                $cond: {
                  if: { $eq: ["$stitched", "stitched"] },
                  then: { $ifNull: ["$stitchedData.price", 0] },
                  else: { $ifNull: ["$unstitchedData.pricePerMeter", 0] },
                },
              },
            },
          },
          { $sort: { price: 1 } },
          { $skip: productsSkip },
          { $limit: productsLimit },
        ]);
        break;

      case "price_high":
        // Price: High to Low
        products = await Product.aggregate([
          {
            $addFields: {
              price: {
                $cond: {
                  if: { $eq: ["$stitched", "stitched"] },
                  then: { $ifNull: ["$stitchedData.price", 0] },
                  else: { $ifNull: ["$unstitchedData.pricePerMeter", 0] },
                },
              },
            },
          },
          { $sort: { price: -1 } },
          { $skip: productsSkip },
          { $limit: productsLimit },
        ]);
        break;

      case "new":
        // Newest First
        products = await Product.find()
          .sort({ createdAt: -1 })
          .skip(productsSkip)
          .limit(productsLimit);
        break;

      case "old":
        // Oldest First
        products = await Product.find()
          .sort({ createdAt: 1 })
          .skip(productsSkip)
          .limit(productsLimit);
        break;

      case "mixed":
      default:
        //  30% recent + 70% random
        const recentCount = Math.floor(productsLimit * 0.3);
        const randomCount = productsLimit - recentCount;

        const recentProducts = await Product.find()
          .sort({ createdAt: -1 })
          .limit(recentCount);

        const recentIds = recentProducts.map((p) => p._id);
        const randomProducts = await Product.aggregate([
          { $match: { _id: { $nin: recentIds } } },
          { $sample: { size: randomCount } },
        ]);

        products = [...recentProducts, ...randomProducts];
        // Shuffle the combined array
        products = products.sort(() => Math.random() - 0.5);
        break;
    }

    res.status(200).json(products);
  } catch (err) {
    console.error("Fetch filtered products error:", err);
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

// Checkout route
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: { rejectUnauthorized: false },
});

router.post("/checkout", async (req, res) => {
  try {
    console.log("Checkout request body:", JSON.stringify(req.body, null, 2));

    const {
      userId,
      orders,
      contact,
      shipping,
      billing,
      paymentMethod,
      codFee,
      productsTotal,
      grandTotal,
    } = req.body;

    const missingFields = [];
    if (!userId) missingFields.push("userId");
    if (!orders || !Array.isArray(orders) || orders.length === 0)
      missingFields.push("orders");
    if (!contact) missingFields.push("contact");
    if (!shipping) missingFields.push("shipping");

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    const user = await User.findOne({ userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const createdOrders = [];

    // Create separate order for each vendor/store
    for (let orderData of orders) {
      const { VendorId, products } = orderData;

      if (!VendorId || !products || products.length === 0) continue;

      let orderTotal = 0;
      const orderProducts = [];

      for (let item of products) {
        const product = await Product.findById(item.product);
        if (!product) continue;

        const itemTotal = item.unitPrice * item.quantity;
        orderTotal += itemTotal;

        orderProducts.push({
          product: item.product,
          size: item.size || null,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        });

        if (item.size && product.stitched === "stitched") {
          await Product.findByIdAndUpdate(
            item.product,
            {
              $inc: {
                [`stitchedData.quantities.${item.size}`]: -item.quantity,
              },
            },
            { new: true }
          );
        }
      }

      // Create order for this vendor
      const newOrder = new Order({
        userId,
        VendorId,
        products: orderProducts,
        contact,
        shipping,
        billing: billing || shipping,
        paymentMethod: paymentMethod || "COD",
        codFee: codFee || 250,
        productsTotal: orderTotal,
        grandTotal: orderTotal + (codFee || 250),
        status: "pending",
      });

      await newOrder.save();
      createdOrders.push(newOrder);
    }

    await Product.updateMany(
      { "stitchedData.quantities": { $lt: 0 } },
      { $set: { "stitchedData.quantities.$": 0 } }
    );

    try {
      for (let order of createdOrders) {
        const productsHtml = order.products
          .map(
            (item) => `
      <tr>
        <td style="border: 1px solid #ddd; padding: 8px;">${
          item.productName || "Product"
        }</td>
        <td style="border: 1px solid #ddd; padding: 8px;">${
          item.size || "N/A"
        }</td>
        <td style="border: 1px solid #ddd; padding: 8px;">${item.quantity}</td>
        <td style="border: 1px solid #ddd; padding: 8px;">${item.unitPrice}</td>
        <td style="border: 1px solid #ddd; padding: 8px;">${
          item.unitPrice * item.quantity
        }</td>
      </tr>
    `
          )
          .join("");

        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: contact.email,
          subject: `Order Confirmation - Vendor ${order.VendorId}`,
          html: `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #333;">
      <h2 style="color:#4CAF50;">Hi ${user.username},</h2>
      <p>Thank you for your order! Here are the details for your order from vendor <strong>${
        order.VendorId
      }</strong>:</p>

      <table style="border-collapse: collapse; width: 100%; margin-top: 15px;">
        <thead>
          <tr style="background: #f4f4f4; text-align: left;">
            <th style="border: 1px solid #ddd; padding: 8px;">Product</th>
            <th style="border: 1px solid #ddd; padding: 8px;">Size</th>
            <th style="border: 1px solid #ddd; padding: 8px;">Quantity</th>
            <th style="border: 1px solid #ddd; padding: 8px;">Price (PKR)</th>
            <th style="border: 1px solid #ddd; padding: 8px;">Subtotal (PKR)</th>
          </tr>
        </thead>
        <tbody>
          ${productsHtml}
        </tbody>
      </table>

      <div style="margin-top: 20px;">
        <p><strong>Products Total:</strong> PKR ${order.productsTotal}</p>
        <p><strong>Delivery Charges:</strong> PKR ${order.codFee || 250}</p>
        <h3 style="color:#4CAF50;">Grand Total: PKR ${order.grandTotal}</h3>
      </div>

      <p style="margin-top: 25px;">We will contact you soon for delivery updates.</p>
      <p style="color:#777; font-size: 12px;">Best regards,<br>FabStitchAI Team</p>
    </div>
    `,
        });
      }
    } catch (emailErr) {
      console.error("Email sending failed:", emailErr);
      // Don't fail the order if email fails
    }

    await Cart.deleteOne({ userId });

    res.json({
      success: true,
      message: "Orders placed successfully",
      orders: createdOrders.map((o) => ({
        _id: o._id,
        VendorId: o.VendorId,
        status: o.status,
        grandTotal: o.grandTotal,
        createdAt: o.createdAt,
      })),
    });
  } catch (err) {
    console.error("❌ Checkout error:", err);
    res
      .status(500)
      .json({ success: false, message: "Checkout failed", error: err.message });
  }
});

// GET orders for a specific vendor
router.get("/Vendor/:vendorId", verifyToken, async (req, res) => {
  try {
    const { vendorId } = req.params;

    // Find all stores owned by this vendor
    const stores = await Store.find({ userId: vendorId });
    const storeIds = stores.map((s) => s._id);

    // Find all orders for these stores
    const orders = await Order.find({ VendorId: { $in: storeIds } })
      .populate("VendorId", "storeName storeAddress")
      .populate("products.product", "description images")
      .sort({ createdAt: -1 });

    // Format orders for frontend
    const formattedOrders = orders.map((order) => ({
      _id: order._id,
      customerName:
        order.contact?.username || order.contact?.email || "Customer",
      customerPhone: order.contact?.phone || "",
      customerEmail: order.contact?.email || "",
      status: order.status,
      items: order.products.map((p) => ({
        productName: p.product?.description || "Product",
        quantity: p.quantity,
        size: p.size,
        unitPrice: p.unitPrice,
      })),
      totalPrice: order.grandTotal,
      subtotal: order.subtotal || order.grandTotal, // optional
      deliveryCharges: order.deliveryCharges || 0,
      discount: order.discount || 0,
      notes: order.notes || "",
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      billingAddress: order.billing?.fullAddress || "",
      shippingAddress: order.shipping?.fullAddress || "",
      deliveryAddress: order.deliveryAddress || "",
      paymentMethod: order.paymentMethod,
    }));

    res.json(formattedOrders);
  } catch (err) {
    console.error("❌ Error fetching vendor orders:", err);
    res.status(500).json({ success: false, message: "Failed to fetch orders" });
  }
});

// GET all stores with details (for vendor dashboard)
router.get("/allStores", verifyToken, async (req, res) => {
  try {
    const stores = await Store.find().lean();

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const formattedStores = await Promise.all(
      stores.map(async (store) => {
        const productCount = await Product.countDocuments({
          storeId: store._id,
        });

        return {
          _id: store._id,
          storeName: store.storeName,
          ownerName: store.username,
          address: store.storeAddress,
          phone: store.phoneNumber,
          storeImage: store.storeBanner
            ? `${baseUrl}/store_uploads/${store.storeBanner}`
            : null,
          totalProducts: productCount,
          rating: "N/A",
        };
      })
    );

    res.json(formattedStores);
  } catch (err) {
    console.error("❌ Error fetching all stores:", err);
    res.status(500).json({ success: false, message: "Failed to fetch stores" });
  }
});
router.get("/getOrder/:orderId", verifyToken, async (req, res) => {
  const { orderId } = req.params;

  try {
    const order = await Order.findById(orderId).populate(
      "products.product",
      "description images"
    );

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const items = order.products.map((p) => ({
      productId: p.product?._id,
      productName: p.product?.description || "Product",
      quantity: p.quantity,
      size: p.size || null,
      color: p.color || null,
      unitPrice: p.unitPrice || 0,
      imageUrl: p.product?.images?.length > 0 ? p.product.images[0] : null, // first image
    }));

    const formatAddress = (addr) => {
      if (!addr) return "";
      return `${addr.fullName || ""}, ${addr.addressLine1 || ""} ${
        addr.addressLine2 || ""
      }, ${addr.city || ""}, ${addr.postalCode || ""}`;
    };

    const response = {
      _id: order._id,
      customerName:
        order.contact?.username || order.contact?.email || "Customer",
      customerPhone: order.contact?.phone || "",
      customerEmail: order.contact?.email || "",
      billingAddress: formatAddress(order.billing),
      shippingAddress: formatAddress(order.shipping),
      paymentMethod: order.paymentMethod || "COD",
      codFee: order.codFee || 0,
      items,
      subtotal: order.productsTotal || 0,
      totalPrice: order.grandTotal || 0,
      notes: order.notes || "",
      status: order.status || "pending",
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };

    res.json(response);
  } catch (err) {
    console.error("❌ Error fetching order:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.put("/updateVendorOrderStatus", verifyToken, async (req, res) => {
  try {
    const { id, status } = req.body;

    if (!id || !status) {
      return res
        .status(400)
        .json({ success: false, message: "Order ID and status are required." });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Order ID." });
    }

    const allowedStatuses = ["pending", "dispatched", "delivered", "cancelled"];
    if (!allowedStatuses.includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid status value." });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    }

    const store = await Store.findById(order.VendorId);
    if (!store) {
      return res
        .status(404)
        .json({ success: false, message: "Store not found for this order." });
    }

    order.status = status;
    await order.save();

    res.json({
      success: true,
      message: `Order status updated to "${status}"`,
      orderId: order._id,
      newStatus: order.status,
    });
  } catch (err) {
    console.error("Update order status error:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
});

router.get("/user-fabric-orders", verifyToken, async (req, res) => {
  try {
    console.log("🧵 Fetching fabric orders for user:", req.user);

    const userId = String(req.user.userId || req.user.id || req.user._id);

    console.log("🔍 Searching for userId:", userId);

    const orders = await Order.find({ userId: userId })
      .populate("VendorId", "storeName storeAddress storeLogo") // populate store details
      .populate({
        path: "products.product",
        select: "description images color stitched stitchedData unstitchedData",
      })
      .sort({ createdAt: -1 });

    console.log(`✅ Found ${orders.length} fabric orders`);

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const formattedOrders = orders.map((order) => {
      const products = order.products.map((p) => {
        const product = p.product;
        let price = p.unitPrice;

        const productImage = product?.images?.length
          ? `${baseUrl}/product_uploads/${product.images[0]}`
          : null;

        return {
          _id: product?._id,
          productName: product?.description || "Product",
          productImage,
          size: p.size,
          quantity: p.quantity,
          unitPrice: price,
          color: product?.color,
        };
      });

      return {
        _id: order._id,
        storeName: order.VendorId?.storeName || "Store",
        storeAddress: order.VendorId?.storeAddress,
        storeLogo: order.VendorId?.storeLogo
          ? `${baseUrl}/store_uploads/${order.VendorId.storeLogo}`
          : null,
        products,
        contact: order.contact,
        shipping: order.shipping,
        billing: order.billing,
        paymentMethod: order.paymentMethod,
        codFee: order.codFee,
        productsTotal: order.productsTotal,
        grandTotal: order.grandTotal,
        status: order.status,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      };
    });

    res.json({
      success: true,
      data: formattedOrders,
      count: formattedOrders.length,
    });
  } catch (err) {
    console.error("❌ Error fetching user fabric orders:", err);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});
router.get("/products/:id", verifyToken, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      product,
    });
  } catch (err) {
    console.error("Get product by ID error:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});
module.exports = router;
