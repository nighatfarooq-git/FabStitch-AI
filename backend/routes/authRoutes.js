const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");
const router = express.Router();
const verifyToken = require("./authMiddleware");
require("dotenv").config();
const API_URL = process.env.API_URL;
const crypto = require("crypto");
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

// Generate JWT
const generateVerificationToken = (email) => {
  return jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: "7d" });
};
const generateUserId = async () => {
  let userId;
  let exists = true;
  while (exists) {
    userId = "u_" + crypto.randomBytes(4).toString("hex");
    exists = await User.findOne({ userId });
  }
  return userId;
};

router.post("/SignUp", async (req, res) => {
  const { name, email, password, confirmPassword, role, username } = req.body;
  const nameRegex = /^[A-Za-z\s]+$/;
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

  if (!nameRegex.test(name.trim())) {
    return res.status(400).json({
      status: "error",
      data: "Invalid name. Only letters and spaces are allowed.",
    });
  }

  if (!passwordRegex.test(password)) {
    return res.status(400).json({
      status: "error",
      data: "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.",
    });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({
      status: "error",
      data: "Invalid email format.",
    });
  }
  const usernameRegex = /^[A-Za-z][A-Za-z0-9._]*$/;
  const cleanUsername = username.trim();
  if (!usernameRegex.test(cleanUsername)) {
    const base = cleanUsername
      .replace(/\s+/g, "")
      .toLowerCase()
      .replace(/[^a-zA-Z0-9._]/g, "");
    const suggestion1 = `${base}_${Math.floor(Math.random() * 100)}`;
    const suggestion2 = `${base}.${Math.floor(Math.random() * 1000)}`;
    return res.status(400).json({
      status: "error",
      data: "Invalid username. It must start with a letter and contain only letters, numbers, underscores, or periods. No spaces allowed.",
      suggestions: [suggestion1, suggestion2],
    });
  }

  if (!name || !email || !password || !confirmPassword || !role || !username)
    return res.send({ status: "error", data: "All fields are required." });

  if (password !== confirmPassword)
    return res.send({ status: "error", data: "Passwords do not match." });

  const existingUser = await User.findOne({ email });
  if (existingUser)
    return res.send({
      status: "error",
      data: "An account with this email already exists!kindly Login ",
    });
  const existingUsername = await User.findOne({ username });
  if (existingUsername) {
    return res.status(400).json({ error: "Username already taken" });
  }

  const encryptedPassword = await bcrypt.hash(password, 10);
  const verificationToken = generateVerificationToken(email);
  const userId = await generateUserId();

  try {
    const user = await User.create({
      userId,
      name,
      email,
      password: encryptedPassword,
      role,
      username: username.trim(),
      verificationToken,
      profileImage: `default-profile.png`,
    });

    const verificationLink = `${API_URL}/api/verify-email?token=${verificationToken}`;

    await transporter.sendMail({
      to: email,
      subject: "Verify your email - FabStitchAI",
      html: `<h2>Hello ${name}</h2><p>Click below to verify your email:</p><a href="${verificationLink}">Verify Email</a>`,
    });

    res.send({
      status: "ok",
      data: "User registered. Please verify your email.",
    });
  } catch (error) {
    res.send({ status: "error", data: error.message });
  }
});
router.get("/verify-email", async (req, res) => {
  const { token } = req.query;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const email = decoded.email;

    const user = await User.findOne({ email, verificationToken: token });
    if (!user) {
      return res.send("Invalid or expired token.");
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.send(`
  <html>
    <head>
      <title>Email Verified</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          text-align: center;
          padding: 60px;
          background-color: #f9f9f9;
        }
        .container {
          background: white;
          padding: 40px;
          border-radius: 10px;
          display: inline-block;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        a {
          display: inline-block;
          margin-top: 20px;
          padding: 12px 24px;
          background-color: #F7931E;
          color: white;
          text-decoration: none;
          border-radius: 6px;
          font-size: 16px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>Email Verified Successfully ✅</h2>
        <p>You can now login to your FabStitchAI account.</p>
        <a href="fabstitchai://login">Open Login Page</a>
      </div>
    </body>
  </html>
`);
  } catch (error) {
    res.send("Invalid or expired token.");
  }
});
router.post("/Login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.send({ status: "error", data: "All fields are required." });

  const user = await User.findOne({ email });

  if (!user) return res.send({ status: "error", data: "User does not exist!" });

  if (!user.isVerified)
    return res.send({
      status: "error",
      data: "Please verify your email before logging in.",
    });

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid)
    return res.send({ status: "error", data: "Invalid credentials." });
  const token = jwt.sign(
    { userId: user.userId, name: user.name, _id: user._id },
    process.env.JWT_SECRET,
    {
      expiresIn: "30d",
    }
  );
  const profileImage =
    user.profileImage && user.profileImage !== ""
      ? user.profileImage
      : "default-profile.png";
  const bio = user.bio || "Hey there! I'm using FabStitch";

  return res.send({
    status: "ok",
    userId: user.userId,
    role: user.role,
    name: user.name,
    username: user.username,
    profileImage,
    token,
    bio,
    data: "Login successful!",
  });
});
router.get("/getUser/:email", async (req, res) => {
  const email = req.params.email;

  try {
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      userId: user.userId,
      name: user.name,
      role: user.role,
      username: user.username,
      profileImage: user.profileImage,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/resend-verification", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.send({ status: "error", data: "Email is required." });

  try {
    const user = await User.findOne({ email });
    if (!user)
      return res.send({
        status: "error",
        data: "User does not exist. Kindly Sign Up first.",
      });

    if (user.isVerified)
      return res.send({ status: "error", data: "Email is already verified." });

    const verificationToken = generateVerificationToken(email);
    user.verificationToken = verificationToken;
    await user.save();

    const verificationLink = `${API_URL}/api/verify-email?token=${verificationToken}`;

    await transporter.sendMail({
      to: email,
      subject: "Resend Email Verification - FabStitchAI",
      html: `<h2>Hello ${user.name}</h2><p>Click below to verify your email:</p><a href="${verificationLink}">Verify Email</a>`,
    });

    res.send({
      status: "ok",
      data: "Verification email resent. Please check your inbox.",
    });
  } catch (error) {
    res.send({ status: "error", data: "Server error, try again later." });
  }
});
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res
      .status(400)
      .json({ status: "error", data: "Email is required." });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res
        .status(404)
        .json({ status: "error", data: "No account found with this email." });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = Date.now() + 3600000; // 1 hour

    user.resetToken = resetToken;
    user.resetTokenExpiry = resetTokenExpiry;
    await user.save();

    const resetLink = `${API_URL}/api/reset-password?token=${resetToken}`;

    await transporter.sendMail({
      to: email,
      subject: "Reset Password - FabStitchAI",
      html: `
        <h2>Hello ${user.name}</h2>
        <p>You requested to reset your password.</p>
        <a href="${resetLink}">Click here to reset your password</a>
        <p>This link will expire in 1 hour.</p>
      `,
    });

    res.status(200).json({
      status: "ok",
      data: "Reset link sent to your email.",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "error", data: "Server error." });
  }
});

router.get("/reset-password", async (req, res) => {
  const { token } = req.query;

  const user = await User.findOne({
    resetToken: token,
    resetTokenExpiry: { $gt: Date.now() },
  });

  if (!user) {
    return res.send("Invalid or expired reset link.");
  }

  res.send(`
    <html>
      <head>
        <title>Reset Password</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            text-align: center;
            padding: 60px;
            background-color: #f9f9f9;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            display: inline-block;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
          }
          input {
            display: block;
            width: 100%;
            padding: 12px;
            margin: 10px 0;
            border: 1px solid #ccc;
            border-radius: 6px;
          }
          button {
            background-color: #F7931E;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 6px;
            font-size: 16px;
            cursor: pointer;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>Reset Your Password</h2>
          <form method="POST" action="/api/reset-password">
            <input type="hidden" name="token" value="${token}" />
            <input type="password" name="newPassword" placeholder="Enter new password" required />
            <button type="submit">Reset Password</button>
          </form>
        </div>
      </body>
    </html>
  `);
});

router.post("/reset-password", async (req, res) => {
  const { token, newPassword } = req.body;

  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

  if (!newPassword || newPassword.trim() === "") {
    return res.status(400).send(`
      <html>
        <body style="font-family: sans-serif; text-align: center;">
        <style>
          body {
            font-family: Arial, sans-serif;
            text-align: center;
            padding: 60px;
            background-color: #f9f9f9;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            display: inline-block;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
          }
          input {
            display: block;
            width: 100%;
            padding: 12px;
            margin: 10px 0;
            border: 1px solid #ccc;
            border-radius: 6px;
          }
          button {
            background-color: #F7931E;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 6px;
            font-size: 16px;
            cursor: pointer;
          }
        </style>
          <h2>Reset Password</h2>
          <p style="color: red;">Password is required.</p>
          <form method="POST" action="/api/reset-password">
            <input type="hidden" name="token" value="${token}" />
            <input type="password" name="newPassword" placeholder="Enter new password" required />
            <button type="submit">Reset Password</button>
          </form>
        </body>
      </html>
    `);
  }

  if (!passwordRegex.test(newPassword)) {
    return res.status(400).send(`
      <html>
        <body style="font-family: sans-serif; text-align: center;">
          <h2>Reset Password</h2>
          <p style="color: red;">Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.</p>
          <form method="POST" action="/api/reset-password">
            <input type="hidden" name="token" value="${token}" />
            <input type="password" name="newPassword" placeholder="Enter new password" required />
            <button type="submit">Reset Password</button>
          </form>
        </body>
      </html>
    `);
  }

  const user = await User.findOne({
    resetToken: token,
    resetTokenExpiry: { $gt: Date.now() },
  });

  if (!user) {
    return res.send("Invalid or expired reset token.");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  user.password = hashedPassword;
  user.resetToken = undefined;
  user.resetTokenExpiry = undefined;
  await user.save();

  return res.send(`
    <html>
      <head>
        <title>Password Reset Successful</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            text-align: center;
            padding: 60px;
            background-color: #f9f9f9;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            display: inline-block;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
          }
          a {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 24px;
            background-color: #F7931E;
            color: white;
            text-decoration: none;
            border-radius: 6px;
            font-size: 16px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>Password Reset Successfully ✅</h2>
          <p>You can now login with your new password.</p>
          <a href="fabstitchai://login">Open Login Page</a>
        </div>
      </body>
    </html>
  `);
});

router.post("/getProfile", async (req, res) => {
  try {
    const { username } = req.query;

    if (!username) {
      return res
        .status(400)
        .json({ status: "error", data: "Username is required" });
    }

    const user = await User.findOne({ username });

    if (!user) {
      return res.status(404).json({ status: "error", data: "User not found" });
    }

    res.json({
      status: "ok",
      data: {
        userId: user.userId,
        name: user.name,
        username: user.username,
        role: user.role,
        bio: user.bio || "",
        profileImage: user.profileImage
          ? `${API_URL}/uploads/${user.profileImage}`
          : `${API_URL}/uploads/default-profile.png`,
      },
    });
  } catch (error) {
    res.status(500).json({ status: "error", data: error.message });
  }
});

router.get("/ProfileScreen", async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res.send(`
      <html>
        <head><title>Error</title></head>
        <body>
          <h3>❌ Username is required to open profile.</h3>
        </body>
      </html>
    `);
  }

  try {
    const user = await User.findOne({ username }).select("_id");

    if (!user) {
      return res.send(`
        <html>
          <head><title>User Not Found</title></head>
          <body>
            <h3>❌ User not found.</h3>
          </body>
        </html>
      `);
    }

    res.send(`
      <html>
        <head>
          <title>Open ${username}'s Profile</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              flex-direction: column;
              justify-content: center;
              align-items: center;
              height: 100vh;
              background-color: #f4f4f4;
            }
            button {
              padding: 12px 24px;
              font-size: 18px;
              background-color: #4CAF50;
              color: white;
              border: none;
              border-radius: 6px;
              cursor: pointer;
            }
            button:hover {
              background-color: #45a049;
            }
          </style>
        </head>
        <body>
          <h2>You're about to open ${username}'s profile</h2>
          <button onclick="window.location.href='fabstitchai://profile/${username}'">Open in App</button>
        </body>
      </html>
    `);
  } catch (err) {
    console.error(err);
    res.send(`
      <html>
        <head><title>Error</title></head>
        <body>
          <h3>❌ Server error. Try again later.</h3>
        </body>
      </html>
    `);
  }
});

router.post("/saveMeasurements", verifyToken, async (req, res) => {
  try {
    const { measurements: measurementsData, notes } = req.body;
    const userId = req.user.userId;

    console.log(
      "Received measurements data:",
      JSON.stringify(measurementsData, null, 2)
    );

    if (
      !measurementsData ||
      typeof measurementsData !== "object" ||
      Array.isArray(measurementsData)
    ) {
      return res.status(400).json({
        status: "error",
        data: "Measurements data is required and must be an object",
      });
    }

    const rawUser = await User.findOne({ userId }).lean();
    if (!rawUser) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    const newMeasurement = {
      measurements: measurementsData,
      timestamp: new Date(),
      notes: notes || "",
    };

    console.log(
      "New measurement object:",
      JSON.stringify(newMeasurement, null, 2)
    );

    const needsMigration =
      rawUser.measurements && !Array.isArray(rawUser.measurements);

    let updateResult;
    if (needsMigration) {
      console.log("Migrating measurements from object to array format");
      const oldMeasurements = rawUser.measurements;
      let newMeasurementsArray = [];

      if (
        oldMeasurements &&
        typeof oldMeasurements === "object" &&
        Object.keys(oldMeasurements).length > 0
      ) {
        const hasMeasurementData = Object.values(oldMeasurements).some(
          (val) => typeof val === "number"
        );
        if (hasMeasurementData) {
          newMeasurementsArray = [newMeasurement];
        } else {
          newMeasurementsArray = [newMeasurement];
        }
      } else {
        newMeasurementsArray = [newMeasurement];
      }

      updateResult = await User.updateOne(
        { userId: userId },
        { $set: { measurements: newMeasurementsArray } }
      );
    } else {
      const hasExistingMeasurements =
        rawUser.measurements &&
        Array.isArray(rawUser.measurements) &&
        rawUser.measurements.length > 0;

      if (hasExistingMeasurements) {
        const lastIndex = rawUser.measurements.length - 1;

        updateResult = await User.updateOne(
          { userId: userId },
          {
            $set: {
              [`measurements.${lastIndex}.measurements`]: measurementsData,
              [`measurements.${lastIndex}.timestamp`]: new Date(),
              [`measurements.${lastIndex}.notes`]: notes || "",
            },
          }
        );
      } else {
        updateResult = await User.updateOne(
          { userId: userId },
          { $set: { measurements: [newMeasurement] } }
        );
      }
    }

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    const updatedUser = await User.findOne({ userId });
    if (
      !updatedUser ||
      !updatedUser.measurements ||
      updatedUser.measurements.length === 0
    ) {
      return res.status(500).json({
        status: "error",
        data: "Failed to retrieve saved measurement",
      });
    }

    // Get the updated measurement (last one in array)
    const savedMeasurement =
      updatedUser.measurements[updatedUser.measurements.length - 1];

    res.json({
      status: "ok",
      data: "Measurements updated successfully",
      measurementId: savedMeasurement._id.toString(),
      updated: true,
    });
  } catch (error) {
    console.error("Error saving measurements:", error);
    res.status(500).json({
      status: "error",
      data: error.message,
    });
  }
});

router.get("/getMeasurements", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await User.findOne({ userId });
    if (!user) {
      return res.status(404).json({
        status: "error",
        data: "User not found",
      });
    }

    if (user.measurements && !Array.isArray(user.measurements)) {
      console.log(
        "Migrating measurements from object to array format in getMeasurements"
      );
      const oldMeasurements = user.measurements;
      if (
        oldMeasurements &&
        typeof oldMeasurements === "object" &&
        Object.keys(oldMeasurements).length > 0
      ) {
        const hasMeasurementData = Object.values(oldMeasurements).some(
          (val) => typeof val === "number"
        );
        if (hasMeasurementData) {
          user.measurements = [
            {
              measurements: oldMeasurements,
              timestamp: new Date(),
              notes: "",
            },
          ];
        } else {
          user.measurements = [];
        }
      } else {
        user.measurements = [];
      }
      await user.save();
    }

    if (!user.measurements || !Array.isArray(user.measurements)) {
      user.measurements = [];
    }

    const measurementsHistory = user.measurements
      .map((measurement) => ({
        id: measurement._id.toString(),
        measurements: measurement.measurements,
        timestamp: measurement.timestamp,
        notes: measurement.notes || "",
      }))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    console.log("Measurements:", measurementsHistory);
    res.json({
      status: "ok",
      data: measurementsHistory,
    });
  } catch (error) {
    console.error("Error fetching measurements:", error);
    console.log("Error message:", err.message);
    console.log("Error response:", err.response?.data);
    console.log("Error request:", err.request);
    res.status(500).json({
      status: "error",
      data: error.message,
    });
  }
});

module.exports = router;
