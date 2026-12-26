// routes/searchRoutes.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const User = require("../models/User");
const verifyToken = require("./authMiddleware");
const TailorPortfolio = require("../models/TailorPortfolio");
const Store = require("../models/Store");
const Product = require("../models/Product");
const { verify } = require("crypto");
router.get("/alltailorPortfolios", verifyToken, async (req, res) => {
  try {
    const tailorPortfolios = await TailorPortfolio.find();
    console.log("tailors portfolios", tailorPortfolios);
    res.json(tailorPortfolios);
  } catch (err) {
    console.error("Error fetching tailor portfolios:", err);
    res.status(500).json({ error: err.message });
  }
});
router.get("/allStores", verifyToken, async (req, res) => {
  try {
    const vendorsStores = await Store.find();
    console.log("stores", vendorsStores);
    res.json(vendorsStores);
  } catch (error) {
    console.error("Error fetching  vendors stores:", err);
    res.status(500).json({ error: err.message });
  }
});
router.get("/search", verifyToken, async (req, res) => {
  try {
    const { q } = req.query;
    const userId = req.user.id || req.user._id;

    if (!q || q.trim() === "") {
      return res
        .status(400)
        .json({ success: false, message: "Query is required" });
    }

    const searchQuery = q.trim();
    console.log("Search query received:", searchQuery);

    const searchRegex = new RegExp(searchQuery, "i");

    let tailors = [];
    try {
      tailors = await TailorPortfolio.find({
        $or: [
          { username: searchRegex },
          { address: searchRegex },
          { intro: searchRegex },
          { fathersName: searchRegex },
          { "specializations.category": searchRegex },
          { "specializations.type": searchRegex },
        ],
      })
        .select(
          "username address intro gender experience deliveryDays mobileNumber portfolioImage portfolioImages specializations certifications"
        )
        .limit(20);

      console.log("Tailors found:", tailors.length);
    } catch (tailorError) {
      console.error("Error searching tailors:", tailorError);
    }

    // Search Products
    let products = [];
    try {
      products = await Product.find({
        $or: [
          { description: searchRegex },
          { color: searchRegex },
          { stitched: searchRegex },
          { extraInfo: searchRegex },
        ],
      })
        .select("description color images stitched stitchedData unstitchedData")
        .limit(20);

      console.log("Products found:", products.length);
    } catch (productError) {
      console.error("Error searching products:", productError);
    }

    const sortByRelevance = (items, field) => {
      return items.sort((a, b) => {
        const aValue = (a[field] || "").toLowerCase();
        const bValue = (b[field] || "").toLowerCase();
        const query = searchQuery.toLowerCase();

        if (aValue === query && bValue !== query) return -1;
        if (bValue === query && aValue !== query) return 1;

        if (aValue.startsWith(query) && !bValue.startsWith(query)) return -1;
        if (bValue.startsWith(query) && !aValue.startsWith(query)) return 1;

        return 0;
      });
    };

    const sortedTailors = sortByRelevance(tailors, "storeName");
    const sortedProducts = sortByRelevance(products, "description");
    console.log("tailors data", {
      tailors: sortedTailors,
      products: sortedProducts,
      totalResults: sortedTailors.length + sortedProducts.length,
    });
    res.json({
      success: true,
      tailors: sortedTailors,
      products: sortedProducts,
      totalResults: sortedTailors.length + sortedProducts.length,
    });
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.get("/search/suggestions", verifyToken, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim() === "" || q.length < 2) {
      return res.json({ success: true, suggestions: [] });
    }

    const searchQuery = q.trim();
    const searchRegex = new RegExp(`^${searchQuery}`, "i");

    let tailorNames = [];
    try {
      const tailorResults = await TailorPortfolio.find({
        storeName: searchRegex,
      })
        .select("storeName")
        .limit(5)
        .lean();
      tailorNames = tailorResults.map((t) => t.storeName).filter(Boolean);
    } catch (err) {
      console.error("Error fetching tailor suggestions:", err);
    }

    let productDescriptions = [];
    try {
      const productResults = await Product.find({ description: searchRegex })
        .select("description")
        .limit(5)
        .lean();
      productDescriptions = productResults
        .map((p) => p.description)
        .filter(Boolean);
    } catch (err) {
      console.error("Error fetching product suggestions:", err);
    }

    let colors = [];
    try {
      colors = await Product.distinct("color", {
        color: searchRegex,
      });
    } catch (err) {
      console.error("Error fetching color suggestions:", err);
    }

    const suggestions = [
      ...tailorNames,
      ...productDescriptions,
      ...colors.slice(0, 3),
    ]
      .filter((item) => item && item.trim() !== "")
      .filter((item, index, self) => self.indexOf(item) === index)
      .slice(0, 8);

    res.json({
      success: true,
      suggestions,
    });
  } catch (err) {
    console.error("Suggestions error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.post("/search/advanced", verifyToken, async (req, res) => {
  try {
    const { q, filters } = req.body;
    const userId = req.user.id || req.user._id;

    if (!q || q.trim() === "") {
      return res
        .status(400)
        .json({ success: false, message: "Query is required" });
    }

    const searchQuery = q.trim();
    const searchRegex = { $regex: searchQuery, $options: "i" };

    let productQuery = {
      $or: [
        { description: searchRegex },
        { color: searchRegex },
        { extraInfo: searchRegex },
      ],
    };

    if (filters) {
      if (filters.stitched) {
        productQuery.stitched = filters.stitched;
      }
      if (filters.color) {
        productQuery.color = { $regex: filters.color, $options: "i" };
      }
      if (filters.priceRange) {
        const { min, max } = filters.priceRange;
        if (filters.stitched === "stitched") {
          productQuery["stitchedData.price"] = { $gte: min, $lte: max };
        } else {
          productQuery["unstitchedData.pricePerMeter"] = {
            $gte: min,
            $lte: max,
          };
        }
      }
    }

    let tailorQuery = {
      $or: [
        { storeName: searchRegex },
        { address: searchRegex },
        { city: searchRegex },
      ],
    };

    if (filters && filters.city) {
      tailorQuery.city = { $regex: filters.city, $options: "i" };
    }

    const [tailors, products] = await Promise.all([
      TailorPortfolio.find(tailorQuery)
        .select("storeName address city specialties profileImage rating")
        .limit(20),
      Product.find(productQuery)
        .select("description color images stitched stitchedData unstitchedData")
        .limit(20),
    ]);

    res.json({
      success: true,
      tailors,
      products,
      totalResults: tailors.length + products.length,
    });
  } catch (err) {
    console.error("Advanced search error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.get("/search/category/:type", verifyToken, async (req, res) => {
  try {
    const { type } = req.params;
    const { q, limit = 20, skip = 0 } = req.query;

    if (!q || q.trim() === "") {
      return res
        .status(400)
        .json({ success: false, message: "Query is required" });
    }

    const searchRegex = { $regex: q.trim(), $options: "i" };

    let results = [];

    if (type === "tailors") {
      results = await TailorPortfolio.find({
        $or: [
          { storeName: searchRegex },
          { address: searchRegex },
          { city: searchRegex },
        ],
      })
        .select("storeName address city profileImage rating")
        .skip(parseInt(skip))
        .limit(parseInt(limit));
    } else if (type === "products") {
      results = await Product.find({
        $or: [{ description: searchRegex }, { color: searchRegex }],
      })
        .select("description color images stitched stitchedData unstitchedData")
        .skip(parseInt(skip))
        .limit(parseInt(limit));
    }

    res.json({
      success: true,
      results,
      total: results.length,
    });
  } catch (err) {
    console.error("Category search error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.get("/search/popular", verifyToken, async (req, res) => {
  try {
    const popularProducts = await Product.find()
      .select("description")
      .limit(5)
      .lean();

    const popularTailors = await TailorPortfolio.find()
      .sort({ rating: -1 })
      .select("storeName")
      .limit(5)
      .lean();

    const popular = [
      ...popularProducts.map((p) => p.description),
      ...popularTailors.map((t) => t.storeName),
    ].slice(0, 8);

    res.json({
      success: true,
      popular,
    });
  } catch (err) {
    console.error("Popular searches error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;
