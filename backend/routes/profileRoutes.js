const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const User = require("../models/User");
const verifyToken = require("./authMiddleware");
const TailorPortfolio = require("../models/TailorPortfolio");

const Store = require("../models/Store");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix);
  },
});

const upload = multer({ storage: storage });

router.post(
  "/updateProfile",
  verifyToken,
  upload.single("profileImage"),
  async (req, res) => {
    try {
      const { name, bio, userId } = req.body;

      if (!userId) {
        return res.status(400).json({
          status: "error",
          message: "User ID is required.",
        });
      }

      const existingUser = await User.findOne({ userId });
      if (!existingUser) {
        return res.status(404).json({
          status: "error",
          message: "User not found",
        });
      }

      let imagePath = existingUser.profileImage;
      if (req.file) {
        imagePath = req.file.filename;

        if (
          existingUser.profileImage &&
          existingUser.profileImage !== "default-profile.png"
        ) {
          const oldPath = path.join(
            __dirname,
            "../uploads",
            existingUser.profileImage
          );
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }
      }

      const updatedUser = await User.findOneAndUpdate(
        { userId },
        {
          name,
          bio,
          profileImage: imagePath,
        },
        { new: true }
      );

      return res.status(200).json({
        status: "ok",
        message: "Profile updated successfully",
        data: {
          name: updatedUser.name,
          bio: updatedUser.bio,
          profileImage: updatedUser.profileImage,
          userId: updatedUser.userId,
        },
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      return res.status(500).json({
        status: "error",
        message: "Internal server error",
      });
    }
  }
);

router.post("/removeProfileImage", verifyToken, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const user = await User.findOne({ userId });
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.profileImage !== "default-profile.png") {
      const oldImagePath = path.join(
        __dirname,
        "../uploads",
        user.profileImage
      );
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    user.profileImage = "default-profile.png";
    await user.save();

    res
      .status(200)
      .json({ message: "Profile image removed and reset to default." });
  } catch (error) {
    console.error("Error removing image:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});
router.post("/logout", verifyToken, async (req, res) => {
  try {
    return res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

const portfolioStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "portfolio_uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const uploadPortfolioImages = multer({ storage: portfolioStorage }).fields([
  { name: "portfolioImage", maxCount: 1 },
  { name: "portfolioImages", maxCount: 10 },
  { name: "cnicImage", maxCount: 1 },
  { name: "certifications", maxCount: 5 },
]);
router.post("/tailor", verifyToken, uploadPortfolioImages, async (req, res) => {
  try {
    const {
      userId,
      username,
      intro,
      address,
      gender,
      experience,
      deliveryDays,
      mobileNumber,
      alternativeMobileNumber,
      whatsappNumber,
      dateOfBirth,
      fathersName,
    } = req.body;

    const errors = {};
    if (!userId) errors.userId = "User ID required";
    if (!username) errors.username = "Username required";
    if (!intro) errors.intro = "Intro required";
    if (!address) errors.address = "Address required";
    if (!mobileNumber) errors.mobileNumber = "Mobile number required";

    // parse specializations
    let specializations = {};
    if (!req.body.specializations) {
      errors.specializations = "Specializations required";
    } else {
      try {
        specializations = JSON.parse(req.body.specializations);
      } catch (e) {
        errors.specializations = "Invalid specializations JSON";
      }
    }

    let bulkOrderVal = false;
    if (typeof req.body.bulkOrder !== "undefined") {
      if (typeof req.body.bulkOrder === "string") {
        bulkOrderVal =
          req.body.bulkOrder === "true" ||
          req.body.bulkOrder === "1" ||
          req.body.bulkOrder.toLowerCase() === "yes";
      } else {
        bulkOrderVal = Boolean(req.body.bulkOrder);
      }
    } else if (typeof req.body.acceptBulk !== "undefined") {
      bulkOrderVal =
        req.body.acceptBulk === "true" ||
        req.body.acceptBulk === "1" ||
        req.body.acceptBulk.toLowerCase() === "yes";
    }

    let maxDressesVal = undefined;
    if (
      typeof req.body.maxDresses !== "undefined" &&
      req.body.maxDresses !== ""
    ) {
      const parsed = parseInt(req.body.maxDresses, 10);
      if (Number.isNaN(parsed)) {
        errors.maxDresses = "maxDresses must be a number";
      } else {
        maxDressesVal = parsed;
      }
    }

    if (
      bulkOrderVal &&
      (typeof maxDressesVal === "undefined" || maxDressesVal <= 0)
    ) {
      errors.maxDresses =
        "Maximum Dresses is required and must be a positive number when bulk orders are accepted";
    }

    const allowedDress = [
      "Simple Dress",
      "Formal Dress",
      "Fancy/Wedding Dress",
    ];
    const allowedGenders = ["Men", "Women", "Children"];

    if (specializations && typeof specializations === "object") {
      let anyDress = false;
      for (const dressKey of allowedDress) {
        if (specializations[dressKey] && specializations[dressKey].active) {
          anyDress = true;
          const genders = specializations[dressKey].genders || {};
          for (const g of allowedGenders) {
            if (genders[g] && genders[g].active) {
              const uDays = parseInt(genders[g].urgent?.days, 10);
              const uPrice = parseFloat(genders[g].urgent?.price);
              const sDays = parseInt(genders[g].standard?.days, 10);
              const sPrice = parseFloat(genders[g].standard?.price);
              if (Number.isNaN(uDays)) {
                errors[`${dressKey}.${g}.urgent.days`] =
                  "Urgent days must be a number";
              }
              if (Number.isNaN(uPrice)) {
                errors[`${dressKey}.${g}.urgent.price`] =
                  "Urgent price must be a number";
              }
              if (Number.isNaN(sDays)) {
                errors[`${dressKey}.${g}.standard.days`] =
                  "Standard days must be a number";
              }
              if (Number.isNaN(sPrice)) {
                errors[`${dressKey}.${g}.standard.price`] =
                  "Standard price must be a number";
              }
            }
          }
        }
      }
      if (!anyDress)
        errors.specializations =
          "At least one dress specialization must be active";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }
    let deliveryDaysVal;
    if (deliveryDays !== undefined && deliveryDays !== "") {
      const parsedDays = Number(deliveryDays);
      if (Number.isNaN(parsedDays)) {
        errors.deliveryDays = "Delivery days must be a number";
      } else {
        deliveryDaysVal = parsedDays;
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    const files = req.files || {};
    const portfolioImageFilename = files.portfolioImage?.[0]?.filename || "";
    const portfolioImagesFilenames = (files.portfolioImages || []).map(
      (f) => f.filename
    );
    const cnicFilename = files.cnicImage?.[0]?.filename || "";
    const certificationsFilenames = (files.certifications || []).map(
      (f) => f.filename
    );

    const tailor = new TailorPortfolio({
      userId,
      username,
      intro,
      address,
      gender,
      experience: experience ? Number(experience) : undefined,
      deliveryDays: deliveryDaysVal,
      mobileNumber,
      alternativeMobileNumber,
      whatsappNumber,
      dateOfBirth,
      fathersName,
      specializations,

      bulkOrder: bulkOrderVal,
      maxDresses: maxDressesVal,
      portfolioImage: portfolioImageFilename,
      portfolioImages: portfolioImagesFilenames,
      cnicImage: cnicFilename,
      certifications: certificationsFilenames,
    });

    await tailor.save();
    return res.json({ success: true, tailorId: tailor._id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/tailors", async (req, res) => {
  try {
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const portfolios = await TailorPortfolio.find(
      {},
      {
        userId: 1,
        username: 1,
        intro: 1,
        gender: 1,
        specializations: 1,
        bulkOrder: 1,
        maxDresses: 1,
        experience: 1,
        deliveryDays: 1,
        address: 1,
        portfolioImage: 1,
        portfolioImages: 1,
        certifications: 1,
      }
    );

    const filtered = portfolios.map((portfolio) => {
      const specializations = {};
      if (portfolio.specializations instanceof Map) {
        for (const [
          dressName,
          dressSpec,
        ] of portfolio.specializations.entries()) {
          if (!dressSpec) continue;
          specializations[dressName] = {
            active: !!dressSpec.active,
            genders: {
              Men: {
                active: !!dressSpec.genders?.Men?.active,
                urgent: {
                  days: dressSpec.genders?.Men?.urgent?.days ?? null,
                  price: dressSpec.genders?.Men?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Men?.standard?.days ?? null,
                  price: dressSpec.genders?.Men?.standard?.price ?? null,
                },
              },
              Women: {
                active: !!dressSpec.genders?.Women?.active,
                urgent: {
                  days: dressSpec.genders?.Women?.urgent?.days ?? null,
                  price: dressSpec.genders?.Women?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Women?.standard?.days ?? null,
                  price: dressSpec.genders?.Women?.standard?.price ?? null,
                },
              },
              Children: {
                active: !!dressSpec.genders?.Children?.active,
                urgent: {
                  days: dressSpec.genders?.Children?.urgent?.days ?? null,
                  price: dressSpec.genders?.Children?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Children?.standard?.days ?? null,
                  price: dressSpec.genders?.Children?.standard?.price ?? null,
                },
              },
            },
          };
        }
      }

      const buildUrl = (file) => {
        if (!file) return null;
        if (typeof file === "object" && file.path) file = file.path;
        if (file.startsWith("http")) return file;
        return `${baseUrl}/portfolio_uploads/${file.replace(/\\/g, "/")}`;
      };

      return {
        ...portfolio.toObject(),
        specializations,
        portfolioImage: buildUrl(portfolio.portfolioImage),
        workImages: (portfolio.portfolioImages || []).map(buildUrl),
        certifications: (portfolio.certifications || []).map(buildUrl),
      };
    });

    res.json(filtered);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch portfolios" });
  }
});

router.put("/tailors/:id", uploadPortfolioImages, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.body.userId;

    const portfolio = await TailorPortfolio.findById(id);
    if (!portfolio)
      return res.status(404).json({ message: "Portfolio not found" });

    if (portfolio.userId !== userId) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const errors = {};

    if (req.body.specializations !== undefined) {
      try {
        const parsedSpecs = JSON.parse(req.body.specializations);

        const allowedDress = [
          "Simple Dress",
          "Formal Dress",
          "Fancy/Wedding Dress",
        ];
        const allowedGenders = ["Men", "Women", "Children"];
        let anyDress = false;

        for (const dressKey of allowedDress) {
          if (parsedSpecs[dressKey] && parsedSpecs[dressKey].active) {
            anyDress = true;
            const genders = parsedSpecs[dressKey].genders || {};
            for (const g of allowedGenders) {
              if (genders[g] && genders[g].active) {
                const uDays = parseInt(genders[g].urgent?.days, 10);
                const uPrice = parseFloat(genders[g].urgent?.price);
                const sDays = parseInt(genders[g].standard?.days, 10);
                const sPrice = parseFloat(genders[g].standard?.price);
                if (Number.isNaN(uDays))
                  errors[`${dressKey}.${g}.urgent.days`] =
                    "Urgent days must be a number";
                if (Number.isNaN(uPrice))
                  errors[`${dressKey}.${g}.urgent.price`] =
                    "Urgent price must be a number";
                if (Number.isNaN(sDays))
                  errors[`${dressKey}.${g}.standard.days`] =
                    "Standard days must be a number";
                if (Number.isNaN(sPrice))
                  errors[`${dressKey}.${g}.standard.price`] =
                    "Standard price must be a number";
              }
            }
          }
        }
        if (!anyDress)
          errors.specializations =
            "At least one dress specialization must be active";

        portfolio.specializations = parsedSpecs;
      } catch (e) {
        errors.specializations = "Invalid specializations JSON";
      }
    }

    if (req.body.bulkOrder !== undefined) {
      let bulkOrderVal = false;
      if (typeof req.body.bulkOrder === "string") {
        bulkOrderVal =
          req.body.bulkOrder === "true" ||
          req.body.bulkOrder === "1" ||
          req.body.bulkOrder.toLowerCase() === "yes";
      } else {
        bulkOrderVal = Boolean(req.body.bulkOrder);
      }
      portfolio.bulkOrder = bulkOrderVal;

      if (bulkOrderVal) {
        const parsed = parseInt(req.body.maxDresses, 10);
        if (Number.isNaN(parsed) || parsed <= 0) {
          errors.maxDresses =
            "Maximum Dresses required and must be positive when bulk orders are accepted";
        } else {
          portfolio.maxDresses = parsed;
        }
      } else {
        portfolio.maxDresses = undefined;
      }
    }

    const numericFields = ["experience", "deliveryDays"];
    const normalFields = [
      "username",
      "intro",
      "address",
      "gender",
      "mobileNumber",
      "alternativeMobileNumber",
      "whatsappNumber",
      "dateOfBirth",
      "fathersName",
    ];

    numericFields.forEach((f) => {
      if (req.body[f] !== undefined) {
        portfolio[f] =
          req.body[f] !== "" && !isNaN(req.body[f])
            ? Number(req.body[f])
            : undefined;
      }
    });

    normalFields.forEach((f) => {
      if (req.body[f] !== undefined) {
        portfolio[f] = req.body[f];
      }
    });

    const files = req.files || {};
    const safeDelete = (oldFile) => {
      const filePath = path.join("portfolio_uploads", oldFile);
      if (oldFile && fs.existsSync(filePath)) {
        fs.unlink(
          filePath,
          (err) => err && console.error(`Failed to delete old ${oldFile}`, err)
        );
      }
    };

    if (files.portfolioImage) {
      safeDelete(portfolio.portfolioImage);
      portfolio.portfolioImage = files.portfolioImage[0].filename;
    }

    if (files.portfolioImages) {
      const newImgs = files.portfolioImages.map((f) => f.filename);
      portfolio.portfolioImages = [...portfolio.portfolioImages, ...newImgs];
    }

    if (files.certifications) {
      portfolio.certifications = files.certifications.map((f) => f.filename);
    }

    if (files.cnicImage) {
      safeDelete(portfolio.cnicImage);
      portfolio.cnicImage = files.cnicImage[0].filename;
    }
    if (req.body.removedWorkImages) {
      const removeList = JSON.parse(req.body.removedWorkImages);

      portfolio.portfolioImages = portfolio.portfolioImages.filter((img) => {
        if (removeList.includes(img)) {
          safeDelete(img);
          return false;
        }
        return true;
      });
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    await portfolio.save();

    return res.json({ message: "Portfolio updated successfully", portfolio });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ message: "Failed to update portfolio" });
  }
});
router.get("/fulltailors", async (req, res) => {
  try {
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const portfolios = await TailorPortfolio.find({});

    const filtered = portfolios.map((portfolio) => {
      const specializations = {};
      if (portfolio.specializations instanceof Map) {
        for (const [
          dressName,
          dressSpec,
        ] of portfolio.specializations.entries()) {
          if (!dressSpec) continue;
          specializations[dressName] = {
            active: !!dressSpec.active,
            genders: {
              Men: {
                active: !!dressSpec.genders?.Men?.active,
                urgent: {
                  days: dressSpec.genders?.Men?.urgent?.days ?? null,
                  price: dressSpec.genders?.Men?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Men?.standard?.days ?? null,
                  price: dressSpec.genders?.Men?.standard?.price ?? null,
                },
              },
              Women: {
                active: !!dressSpec.genders?.Women?.active,
                urgent: {
                  days: dressSpec.genders?.Women?.urgent?.days ?? null,
                  price: dressSpec.genders?.Women?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Women?.standard?.days ?? null,
                  price: dressSpec.genders?.Women?.standard?.price ?? null,
                },
              },
              Children: {
                active: !!dressSpec.genders?.Children?.active,
                urgent: {
                  days: dressSpec.genders?.Children?.urgent?.days ?? null,
                  price: dressSpec.genders?.Children?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Children?.standard?.days ?? null,
                  price: dressSpec.genders?.Children?.standard?.price ?? null,
                },
              },
            },
          };
        }
      }

      const buildUrl = (file) => {
        if (!file) return null;
        if (typeof file === "object" && file.path) file = file.path;
        if (file.startsWith("http")) return file;
        return `${baseUrl}/portfolio_uploads/${file.replace(/\\/g, "/")}`;
      };

      return {
        ...portfolio.toObject(),
        bulkOrders: portfolio.bulkOrders === true,
        specializations,
        portfolioImage: buildUrl(portfolio.portfolioImage),
        workImages: (portfolio.portfolioImages || []).map(buildUrl),
        certifications: (portfolio.certifications || []).map(buildUrl),
        cnicImage: buildUrl(portfolio.cnicImage),
      };
    });

    res.json(filtered);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch portfolios" });
  }
});

const deleteFile = (filePath) => {
  if (!filePath) return;
  const fullPath = path.join(__dirname, "../portfolio_uploads", filePath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
    console.log(`Deleted file: ${fullPath}`);
  }
};

router.delete("/tailors/:portfolioId/:userId", async (req, res) => {
  try {
    const { portfolioId, userId } = req.params;

    const portfolio = await TailorPortfolio.findById(portfolioId);
    if (!portfolio)
      return res.status(404).json({ message: "Portfolio not found" });

    if (portfolio.userId !== userId)
      return res.status(403).json({ message: "Unauthorized" });

    const getFileName = (filePath) => filePath?.split("/").pop();

    deleteFile(getFileName(portfolio.portfolioImage));
    deleteFile(getFileName(portfolio.cnicImage));
    portfolio.portfolioImages?.forEach((f) => deleteFile(getFileName(f)));
    portfolio.certifications?.forEach((f) => deleteFile(getFileName(f)));

    await TailorPortfolio.findByIdAndDelete(portfolioId);

    const portfolios = await TailorPortfolio.find({ userId });
    res.json({ message: "Portfolio deleted successfully", portfolios });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete portfolio" });
  }
});

const storeStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "store_uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const uploadStoreImages = multer({ storage: storeStorage }).fields([
  { name: "cnicImage", maxCount: 1 },
  { name: "storeBanner", maxCount: 1 },
  { name: "storeLogo", maxCount: 1 },
  { name: "businessLicense", maxCount: 1 }, // only required if storeAddressType=shop
]);

router.post("/store", verifyToken, uploadStoreImages, async (req, res) => {
  try {
    const {
      userId,
      username,
      fathersName,
      address,
      phoneNumber,
      whatsappNumber,
      dateOfBirth,
      storeName,
      storeAddressType,
      storeAddress,
      storeIntro,
    } = req.body;

    const errors = {};

    if (!userId) errors.userId = "User ID required";
    if (!username) errors.username = "Username required";
    if (!fathersName) errors.fathersName = "Father's name required";
    if (!address) errors.address = "Home address required";

    const phoneRegex = /^\+92\d{10}$/;
    if (!phoneNumber || !phoneRegex.test(phoneNumber)) {
      errors.phoneNumber = "Phone must be in format +92xxxxxxxxxx";
    }
    if (!whatsappNumber || !phoneRegex.test(whatsappNumber)) {
      errors.whatsappNumber = "WhatsApp must be in format +92xxxxxxxxxx";
    }

    const dobRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateOfBirth || !dobRegex.test(dateOfBirth)) {
      errors.dateOfBirth = "Date of birth must be in format YYYY-MM-DD";
    } else {
      const y = Number(dateOfBirth.split("-")[0]);
      if (y >= 2005) {
        errors.dateOfBirth = "Year must be before 2005";
      }
    }
    if (!storeName) errors.storeName = "Store name required";
    if (!storeAddressType || !["shop", "home"].includes(storeAddressType)) {
      errors.storeAddressType = "Select shop or home";
    }
    if (!storeAddress) errors.storeAddress = "Store address required";
    if (!storeIntro) errors.storeIntro = "Store introduction required";

    const files = req.files || {};
    const cnicImage = files.cnicImage?.[0]?.filename;
    const storeBanner = files.storeBanner?.[0]?.filename;
    const storeLogo = files.storeLogo?.[0]?.filename;
    const businessLicense = files.businessLicense?.[0]?.filename;

    if (!cnicImage) errors.cnicImage = "CNIC image is required";
    if (!storeBanner) errors.storeBanner = "Store banner is required";
    if (!storeLogo) errors.storeLogo = "Store logo is required";
    if (storeAddressType === "shop" && !businessLicense) {
      errors.businessLicense = "Business license required for shop";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    const store = new Store({
      userId,
      username,
      fathersName,
      address,
      phoneNumber,
      whatsappNumber,
      dateOfBirth,
      cnicImage,
      storeName,
      storeAddressType,
      storeAddress,
      businessLicense,
      storeIntro,
      storeBanner,
      storeLogo,
    });

    await store.save();
    return res.json({ success: true, storeId: store._id });
  } catch (err) {
    console.error("Create store error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/fullstores", async (req, res) => {
  try {
    const stores = await Store.find(
      {},
      {
        storeName: 1,
        storeIntro: 1,
        storeBanner: 1,
        storeLogo: 1,
        storeAddress: 1,
        businessLicense: 1,
        username: 1,
      }
    );
    res.json(stores);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch stores" });
  }
});
router.delete("/stores/:storeId/:userId", async (req, res) => {
  try {
    const { storeId, userId } = req.params;

    const store = await Store.findOneAndDelete({ _id: storeId, userId });
    if (!store) {
      return res
        .status(404)
        .json({ message: "Store not found or not authorized" });
    }

    const fs = require("fs");
    const path = require("path");
    const uploadDir = path.join(__dirname, "../store_uploads");

    const filesToDelete = [
      store.cnicImage,
      store.storeBanner,
      store.storeLogo,
      store.businessLicense,
    ];

    filesToDelete.forEach((file) => {
      if (file) {
        const fullPath = path.join(uploadDir, file);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
      }
    });

    return res.json({ message: "Store deleted successfully" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Error deleting store" });
  }
});

const buildStoreUrl = (req, file) => {
  if (!file) return null;
  if (file.startsWith("http")) return file;
  return `${req.protocol}://${req.get("host")}/store_uploads/${file.replace(
    /\\/g,
    "/"
  )}`;
};

router.get("/stores/:id/:userId", verifyToken, async (req, res) => {
  try {
    const { id, userId } = req.params;
    const store = await Store.findById(id);

    if (!store) return res.status(404).json({ message: "Store not found" });
    if (store.userId !== userId)
      return res.status(403).json({ message: "Unauthorized" });

    res.json({
      ...store.toObject(),
      cnicImage: buildStoreUrl(req, store.cnicImage),
      storeBanner: buildStoreUrl(req, store.storeBanner),
      storeLogo: buildStoreUrl(req, store.storeLogo),
      businessLicense: buildStoreUrl(req, store.businessLicense),
    });
  } catch (err) {
    console.error("Fetch store error:", err);
    res.status(500).json({ message: "Failed to fetch store" });
  }
});

router.put("/stores/:id", verifyToken, uploadStoreImages, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.body.userId;

    const store = await Store.findById(id);
    if (!store) return res.status(404).json({ message: "Store not found" });
    if (store.userId !== userId)
      return res.status(403).json({ message: "Unauthorized" });

    const errors = {};
    const {
      username,
      fathersName,
      address,
      phoneNumber,
      whatsappNumber,
      dateOfBirth,
      storeName,
      storeAddressType,
      storeAddress,
      storeIntro,
    } = req.body;

    if (!username) errors.username = "Username required";
    if (!fathersName) errors.fathersName = "Father's name required";
    if (!address) errors.address = "Home address required";

    const phoneRegex = /^\+92\d{10}$/;
    if (phoneNumber && !phoneRegex.test(phoneNumber)) {
      errors.phoneNumber = "Phone must be in format +92xxxxxxxxxx";
    }
    if (whatsappNumber && !phoneRegex.test(whatsappNumber)) {
      errors.whatsappNumber = "WhatsApp must be in format +92xxxxxxxxxx";
    }

    if (dateOfBirth) {
      const y = Number(dateOfBirth.split("-")[0]);
      if (y >= 2005) errors.dateOfBirth = "Year must be before 2005";
    }

    if (!storeName) errors.storeName = "Store name required";
    if (!storeAddressType || !["shop", "home"].includes(storeAddressType)) {
      errors.storeAddressType = "Select shop or home";
    }
    if (!storeAddress) errors.storeAddress = "Store address required";
    if (!storeIntro) errors.storeIntro = "Store introduction required";

    const files = req.files || {};
    const safeDelete = (oldFile) => {
      if (!oldFile) return;
      const filePath = path.join("store_uploads", oldFile);
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, (err) => {
          if (err) console.error(`Failed to delete old ${oldFile}`, err);
        });
      }
    };

    if (files.cnicImage) {
      safeDelete(store.cnicImage);
      store.cnicImage = files.cnicImage[0].filename;
    }
    if (files.storeBanner) {
      safeDelete(store.storeBanner);
      store.storeBanner = files.storeBanner[0].filename;
    }
    if (files.storeLogo) {
      safeDelete(store.storeLogo);
      store.storeLogo = files.storeLogo[0].filename;
    }
    if (files.businessLicense) {
      safeDelete(store.businessLicense);
      store.businessLicense = files.businessLicense[0].filename;
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    store.username = username;
    store.fathersName = fathersName;
    store.address = address;
    store.phoneNumber = phoneNumber;
    store.whatsappNumber = whatsappNumber;
    store.dateOfBirth = dateOfBirth;
    store.storeName = storeName;
    store.storeAddressType = storeAddressType;
    store.storeAddress = storeAddress;
    store.storeIntro = storeIntro;

    await store.save();

    return res.json({
      message: "Store updated successfully",
      store: {
        ...store.toObject(),
        cnicImage: buildStoreUrl(req, store.cnicImage),
        storeBanner: buildStoreUrl(req, store.storeBanner),
        storeLogo: buildStoreUrl(req, store.storeLogo),
        businessLicense: buildStoreUrl(req, store.businessLicense),
      },
    });
  } catch (err) {
    console.error("Update store error:", err);
    res.status(500).json({ message: "Failed to update store" });
  }
});
router.get("/user/:userId/tailors", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const portfolios = await TailorPortfolio.find({ userId });

    const filtered = portfolios.map((portfolio) => {
      const specializations = {};
      if (portfolio.specializations instanceof Map) {
        for (const [
          dressName,
          dressSpec,
        ] of portfolio.specializations.entries()) {
          if (!dressSpec) continue;
          specializations[dressName] = {
            active: !!dressSpec.active,
            genders: {
              Men: {
                active: !!dressSpec.genders?.Men?.active,
                urgent: {
                  days: dressSpec.genders?.Men?.urgent?.days ?? null,
                  price: dressSpec.genders?.Men?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Men?.standard?.days ?? null,
                  price: dressSpec.genders?.Men?.standard?.price ?? null,
                },
              },
              Women: {
                active: !!dressSpec.genders?.Women?.active,
                urgent: {
                  days: dressSpec.genders?.Women?.urgent?.days ?? null,
                  price: dressSpec.genders?.Women?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Women?.standard?.days ?? null,
                  price: dressSpec.genders?.Women?.standard?.price ?? null,
                },
              },
              Children: {
                active: !!dressSpec.genders?.Children?.active,
                urgent: {
                  days: dressSpec.genders?.Children?.urgent?.days ?? null,
                  price: dressSpec.genders?.Children?.urgent?.price ?? null,
                },
                standard: {
                  days: dressSpec.genders?.Children?.standard?.days ?? null,
                  price: dressSpec.genders?.Children?.standard?.price ?? null,
                },
              },
            },
          };
        }
      }

      const buildUrl = (file) => {
        if (!file) return null;
        if (typeof file === "object" && file.path) file = file.path;
        if (file.startsWith("http")) return file;
        return `${baseUrl}/portfolio_uploads/${file.replace(/\\/g, "/")}`;
      };

      return {
        ...portfolio.toObject(),
        specializations,
        portfolioImage: buildUrl(portfolio.portfolioImage),
        workImages: (portfolio.portfolioImages || []).map(buildUrl),
        certifications: (portfolio.certifications || []).map(buildUrl),
        cnicImage: buildUrl(portfolio.cnicImage),
      };
    });

    res.json(filtered);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch portfolios" });
  }
});

// ✅ Get stores for a specific user
router.get("/user/:userId/stores", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const stores = await Store.find({ userId });

    const storesWithUrls = stores.map((store) => ({
      ...store.toObject(),
      cnicImage: store.cnicImage
        ? `${baseUrl}/store_uploads/${store.cnicImage}`
        : null,
      storeBanner: store.storeBanner
        ? `${baseUrl}/store_uploads/${store.storeBanner}`
        : null,
      storeLogo: store.storeLogo
        ? `${baseUrl}/store_uploads/${store.storeLogo}`
        : null,
      businessLicense: store.businessLicense
        ? `${baseUrl}/store_uploads/${store.businessLicense}`
        : null,
    }));

    res.json(storesWithUrls);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch stores" });
  }
});
module.exports = router;
