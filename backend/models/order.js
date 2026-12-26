const { Schema, model, Types } = require("mongoose");
const  mongoose = require("mongoose");
const orderSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    VendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    products: [
      {
        product: { type: Types.ObjectId, ref: "Product" },
        size: { type: String, default: null },
        quantity: Number,
        unitPrice: Number,
      },
    ],
    contact: {
      email: String,
      phone: String,
      username: String,
    },
    shipping: {
      fullName: String,
      addressLine1: String,
      addressLine2: String,
      city: String,
      postalCode: String,
    },
    billing: {
      fullName: String,
      addressLine1: String,
      addressLine2: String,
      city: String,
      postalCode: String,
    },
    paymentMethod: { type: String, default: "COD" },
    codFee: { type: Number, default: 250 },
    productsTotal: Number,
    grandTotal: Number,
    status: { type: String, default: "pending" },
  },
  { timestamps: true }
);

module.exports = model("Order", orderSchema);
