const mongoose = require("mongoose");
const connstring = process.env.MONGO_URI;
const connecttomongo = async () => {
  const res = await mongoose.connect(connstring);
  console.log(`connected to database `);
};
module.exports = connecttomongo;
