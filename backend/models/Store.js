// models/Store.js
const mongoose = require("mongoose");

const StoreSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    username: { type: String, required: true },
    fathersName: { type: String, required: true },
    address: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    whatsappNumber: { type: String, required: true },
    dateOfBirth: { type: String, required: true },
    cnicImage: { type: String, required: true },

    storeName: { type: String, required: true },
    storeAddressType: { type: String, enum: ["shop", "home"], required: true },
    storeAddress: { type: String, required: true },
    businessLicense: { type: String },
    storeIntro: { type: String, required: true },
    storeBanner: { type: String, required: true },
    storeLogo: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Store", StoreSchema);
