const express = require("express");
const router = express.Router();
const Designer = require("../models/DesignerPortfolio");
const verifyToken = require("../routes/authMiddleware");
const multer = require("multer");
const path = require("path");

const designerStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "designer_uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const uploadDesignerImages = multer({ storage: designerStorage }).any();

const getFullUrl = (req, relativePath) => {
  if (!relativePath) return null;
  if (relativePath.startsWith("http")) return relativePath;

  const protocol = req.protocol;
  const host = req.get("host");
  const cleanPath = relativePath.replace(/\\/g, "/");

  return `${protocol}://${host}/${cleanPath}`;
};

router.post(
  "/designer",
  verifyToken,
  uploadDesignerImages,
  async (req, res) => {
    try {
      const {
        userId,
        username,
        mobileNumber,
        dateOfBirth,
        fathersName,
        address,
        gender,
        projects,
      } = req.body;

      const parsedProjects = JSON.parse(projects || "[]");
      const files = req.files;

      const fileMap = {};
      files.forEach((file) => {
        if (!fileMap[file.fieldname]) fileMap[file.fieldname] = [];
        fileMap[file.fieldname].push(file.path);
      });

      const portfolioImage = fileMap["portfolioImage"]
        ? fileMap["portfolioImage"][0]
        : null;

      const cnicImage = fileMap["cnicImage"] ? fileMap["cnicImage"][0] : null;

      const previousWorkImages = fileMap["previousWorkImages"] || [];

      const finalProjects = parsedProjects.map((proj, index) => {
        const key = `project_${index}_images`;
        return {
          name: proj.name,
          company: proj.company,
          images: fileMap[key] || [],
        };
      });

      const newPortfolio = await Designer.create({
        userId,
        username,
        mobileNumber,
        dateOfBirth,
        fathersName,
        address,
        gender,
        portfolioImage,
        cnicImage,
        previousWorkImages,
        projects: finalProjects,
      });

      res.json({ success: true, portfolio: newPortfolio });
    } catch (err) {
      console.log(err);
      res.status(500).json({ error: "Failed to create portfolio" });
    }
  }
);

router.put(
  "/designers/:id",
  verifyToken,
  uploadDesignerImages,
  async (req, res) => {
    try {
      const id = req.params.id;
      const {
        username,
        mobileNumber,
        dateOfBirth,
        fathersName,
        address,
        gender,
        projects,
      } = req.body;

      // Get existing portfolio
      const existingPortfolio = await Designer.findById(id);
      if (!existingPortfolio) {
        return res.status(404).json({ error: "Portfolio not found" });
      }

      const parsedProjects = JSON.parse(projects || "[]");
      const files = req.files;

      const fileMap = {};
      files.forEach((file) => {
        if (!fileMap[file.fieldname]) fileMap[file.fieldname] = [];
        fileMap[file.fieldname].push(file.path);
      });

      let updateData = {
        username,
        mobileNumber,
        dateOfBirth,
        fathersName,
        address,
        gender,
      };

      if (fileMap["portfolioImage"]) {
        updateData.portfolioImage = fileMap["portfolioImage"][0];
      }

      if (fileMap["cnicImage"]) {
        updateData.cnicImage = fileMap["cnicImage"][0];
      }

      if (fileMap["previousWorkImages"]) {
        updateData.previousWorkImages = [
          ...(existingPortfolio.previousWorkImages || []),
          ...fileMap["previousWorkImages"],
        ];
      }

      const finalProjects = parsedProjects.map((proj, index) => {
        const key = `project_${index}_images`;
        const existingProject = existingPortfolio.projects[index];

        return {
          name: proj.name,
          company: proj.company,
          images: [...(existingProject?.images || []), ...(fileMap[key] || [])],
        };
      });

      updateData.projects = finalProjects;

      const updated = await Designer.findByIdAndUpdate(id, updateData, {
        new: true,
      });

      res.json({ success: true, portfolio: updated });
    } catch (err) {
      console.log(err);
      res.status(500).json({ error: "Failed to update portfolio" });
    }
  }
);

router.get("/getdesigners/:userId", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;

    const portfolios = await Designer.find({ userId }).sort({ createdAt: -1 });

    const transformedPortfolios = portfolios.map((portfolio) => {
      const transformed = portfolio.toObject();

      if (transformed.portfolioImage) {
        transformed.portfolioImage = getFullUrl(
          req,
          transformed.portfolioImage
        );
      }
      if (transformed.previousWorkImages) {
        transformed.previousWorkImages = transformed.previousWorkImages.map(
          (img) => getFullUrl(req, img)
        );
      }

      if (transformed.projects) {
        transformed.projects = transformed.projects.map((project) => ({
          ...project,
          images: project.images.map((img) => getFullUrl(req, img)),
        }));
      }

      if (transformed.cnicImage) {
        transformed.cnicImage = getFullUrl(req, transformed.cnicImage);
      }

      return transformed;
    });

    res.json({ success: true, portfolios: transformedPortfolios });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch portfolios" });
  }
});

router.get("/designers/:id", verifyToken, async (req, res) => {
  try {
    const portfolio = await Designer.findById(req.params.id);

    if (!portfolio) {
      return res
        .status(404)
        .json({ success: false, message: "Portfolio not found" });
    }

    const transformed = portfolio.toObject();

    if (transformed.portfolioImage) {
      transformed.portfolioImage = getFullUrl(req, transformed.portfolioImage);
    }

    if (transformed.previousWorkImages) {
      transformed.previousWorkImages = transformed.previousWorkImages.map(
        (img) => getFullUrl(req, img)
      );
    }

    if (transformed.projects) {
      transformed.projects = transformed.projects.map((project) => ({
        ...project,
        images: project.images.map((img) => getFullUrl(req, img)),
      }));
    }

    if (transformed.cnicImage) {
      transformed.cnicImage = getFullUrl(req, transformed.cnicImage);
    }

    res.json({ success: true, portfolio: transformed });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch portfolio" });
  }
});

router.delete("/designers/:id", verifyToken, async (req, res) => {
  try {
    await Designer.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Portfolio deleted successfully" });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Failed to delete portfolio" });
  }
});

module.exports = router;
