const mongoose = require("mongoose");

const stitchingOrderSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },

    customerName: {
      type: String,
      required: true,
    },

    tailorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TailorPortfolio",
      required: true,
      index: true,
    },

    fabricImage: {
      type: String,
      default: null,
    },

    fabricLength: {
      type: Number,
      default: 0,
      min: 0,
    },

    styleImages: {
      type: [String],
      default: [],
    },

    selectedSampleWork: {
      type: [String],
      default: [],
    },

    notes: {
      type: String,
      default: "",
    },

    category: {
      specName: String,
      gender: String,
      tier: {
        type: String,
        enum: ["urgent", "standard"],
        default: "standard",
      },
      price: {
        type: Number,
        default: 0,
      },
      days: {
        type: Number,
        default: 0,
      },
    },

    selectedSize: {
      type: String,
      enum: ["XS", "S", "M", "L", "XL", ""],
      default: "",
    },

    measurements: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    scanImage: {
      type: String,
      default: null,
    },

    fabricChoice: {
      type: String,
      default: null,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    shippingAddress: {
      fullName: { type: String, default: "" },
      addressLine1: { type: String, default: "" },
      addressLine2: { type: String, default: "" },
      city: { type: String, default: "" },
      postalCode: { type: String, default: "" },
    },

    billingAddress: {
      fullName: { type: String, default: "" },
      addressLine1: { type: String, default: "" },
      addressLine2: { type: String, default: "" },
      city: { type: String, default: "" },
      postalCode: { type: String, default: "" },
    },

    contact: {
      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
      username: {
        type: String,
        required: true,
      },
    },

    paymentMethod: {
      type: String,
      enum: ["COD", "Online"],
      required: true,
      default: "COD",
    },

    codFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "in-progress", "completed", "cancelled"],
      default: "pending",
      index: true,
    },

    // Tracking fields
    statusHistory: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        note: String,
      },
    ],
  },
  {
    timestamps: true,
    collection: "stitchingorders", // Explicit collection name
  }
);

// Indexes for better query performance
stitchingOrderSchema.index({ userId: 1, createdAt: -1 });
stitchingOrderSchema.index({ tailorId: 1, createdAt: -1 });
stitchingOrderSchema.index({ status: 1, createdAt: -1 });

// Pre-save middleware to add status history
stitchingOrderSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    if (!this.statusHistory) {
      this.statusHistory = [];
    }
    this.statusHistory.push({
      status: this.status,
      timestamp: new Date(),
      note: `Status changed to ${this.status}`,
    });
  }
  next();
});

// Virtual for order age
stitchingOrderSchema.virtual("orderAge").get(function () {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

module.exports = mongoose.model("StitchingOrder", stitchingOrderSchema);
