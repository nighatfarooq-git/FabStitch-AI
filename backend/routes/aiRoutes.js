// routes/aiRoutes.js
const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

let tf;
let useTfNode = false;
try {
  tf = require("@tensorflow/tfjs-node");
  useTfNode = true;
  console.log("Using @tensorflow/tfjs-node (native bindings)");
} catch (err) {
  tf = require("@tensorflow/tfjs");
  console.log("Using @tensorflow/tfjs (pure JS) - slower fallback");
}

const posedetection = require("@tensorflow-models/pose-detection");

let jpeg = null;
if (!useTfNode) {
  try {
    jpeg = require("jpeg-js");
  } catch (e) {
    console.warn(
      "jpeg-js not installed — required for tfjs fallback image decoding. Install jpeg-js if not using tfjs-node."
    );
  }
}

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, "..", "uploadtoAI");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `scan-${unique}${ext}`);
  },
});
const upload = multer({ storage });

function dist(p1, p2) {
  if (
    !p1 ||
    !p2 ||
    p1.x == null ||
    p2.x == null ||
    p1.y == null ||
    p2.y == null
  )
    return null;
  return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
}

function decodeJpegToTensor(buffer) {
  if (!jpeg) throw new Error("jpeg-js required for fallback decode");
  const raw = jpeg.decode(buffer, { useTArray: true }); // { data, width, height }
  const { width, height, data } = raw;

  const rgbData = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
    rgbData[j] = data[i];
    rgbData[j + 1] = data[i + 1];
    rgbData[j + 2] = data[i + 2];
  }

  const imgTensor = tf.tensor3d(rgbData, [height, width, 3], "int32");
  return imgTensor;
}

async function detectPosesOnTensor(detector, imageTensor) {
  let tensor = imageTensor;
  if (tensor.shape.length === 4 && tensor.shape[0] === 1) {
  } else if (tensor.shape.length === 3) {
  } else {
    throw new Error("Invalid image tensor shape for pose detection");
  }

  const poses = await detector.estimatePoses(tensor, {
    maxPoses: 1,
    flipHorizontal: false,
  });
  return poses;
}

router.post("/measurements", upload.array("photos", 4), async (req, res) => {
  try {
    if ((!req.files || req.files.length === 0) && req.file) {
      req.files = [req.file];
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        error:
          'No image files uploaded. Use field name "photos" (array) or "image".',
      });
    }

    await tf.ready();

    const detector = await posedetection.createDetector(
      posedetection.SupportedModels.MoveNet,
      {
        modelType: posedetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
      }
    );

    const heightCmInput = req.body.heightCm
      ? parseFloat(req.body.heightCm)
      : null;

    const results = [];

    for (let f of req.files) {
      const filepath = f.path;
      const buffer = fs.readFileSync(filepath);

      const sharpImg = sharp(buffer);
      const metadata = await sharpImg.metadata();

      const targetShort = 256;
      let width = metadata.width;
      let height = metadata.height;
      if (!width || !height) {
        width = 512;
        height = 512;
      }
      const isPortrait = height >= width;
      const resizeOptions = isPortrait ? { height: 512 } : { width: 512 };

      const resizedBuffer = await sharp(buffer)
        .resize(resizeOptions)
        .toFormat("jpeg")
        .toBuffer();

      let imgTensor;
      if (useTfNode && tf.node && tf.node.decodeImage) {
        imgTensor = tf.node.decodeImage(resizedBuffer, 3);
      } else {
        imgTensor = decodeJpegToTensor(resizedBuffer);
      }

      const poses = await detectPosesOnTensor(detector, imgTensor);

      let kpMap = {};
      if (poses && poses.length > 0 && poses[0].keypoints) {
        const keypoints = poses[0].keypoints;
        for (let k of keypoints) {
          const name = k.name || k.part || k.label || `kp_${k.index}`;
          kpMap[name] = { x: k.x, y: k.y, score: k.score ?? k.score ?? 0 };
        }
      }

      const leftShoulder =
        kpMap.left_shoulder || kpMap.leftShoulder || kpMap["left_shoulder"];
      const rightShoulder =
        kpMap.right_shoulder || kpMap.rightShoulder || kpMap["right_shoulder"];
      const leftHip = kpMap.left_hip || kpMap.leftHip || kpMap["left_hip"];
      const rightHip = kpMap.right_hip || kpMap.rightHip || kpMap["right_hip"];
      const leftWrist =
        kpMap.left_wrist || kpMap.leftWrist || kpMap["left_wrist"];
      const rightWrist =
        kpMap.right_wrist || kpMap.rightWrist || kpMap["right_wrist"];
      const nose = kpMap.nose || kpMap.Nose;
      const leftAnkle =
        kpMap.left_ankle || kpMap.leftAnkle || kpMap["left_ankle"];
      const rightAnkle =
        kpMap.right_ankle || kpMap.rightAnkle || kpMap["right_ankle"];

      const shoulderPx =
        leftShoulder && rightShoulder
          ? dist(leftShoulder, rightShoulder)
          : null;
      const hipPx = leftHip && rightHip ? dist(leftHip, rightHip) : null;
      const sleeveLeftPx =
        leftShoulder && leftWrist ? dist(leftShoulder, leftWrist) : null;
      const sleeveRightPx =
        rightShoulder && rightWrist ? dist(rightShoulder, rightWrist) : null;
      const sleevePx =
        sleeveLeftPx && sleeveRightPx
          ? (sleeveLeftPx + sleeveRightPx) / 2
          : sleeveLeftPx || sleeveRightPx;

      let topY = Infinity;
      if (nose && nose.y) topY = Math.min(topY, nose.y);
      ["left_eye", "right_eye", "left_ear", "right_ear", "nose"].forEach(
        (k) => {
          if (kpMap[k] && kpMap[k].y != null) topY = Math.min(topY, kpMap[k].y);
        }
      );
      let bottomY = -Infinity;
      if (leftAnkle && leftAnkle.y) bottomY = Math.max(bottomY, leftAnkle.y);
      if (rightAnkle && rightAnkle.y) bottomY = Math.max(bottomY, rightAnkle.y);
      const pixelHeight =
        topY !== Infinity && bottomY !== -Infinity
          ? Math.abs(bottomY - topY)
          : null;

      let scale = null;
      if (heightCmInput && pixelHeight) {
        scale = heightCmInput / pixelHeight;
      }

      const toCm = (px) =>
        px != null && scale != null ? +(px * scale).toFixed(1) : null;

      const measurement = {
        file: path.basename(f.path),
        pixelHeight,
        shoulderPx,
        hipPx,
        sleevePx,

        shoulderCm: toCm(shoulderPx),
        hipCm: toCm(hipPx),
        sleeveCm: toCm(sleevePx),
      };

      results.push({
        measurement,
        keypoints: kpMap,
      });

      if (imgTensor && typeof imgTensor.dispose === "function")
        imgTensor.dispose();
    }

    return res.json({
      ok: true,
      heightCmProvided: heightCmInput || null,
      results,
    });
  } catch (err) {
    console.error("Error in /api/measurements:", err);
    return res
      .status(500)
      .json({ error: err.message || "Internal server error" });
  }
});

module.exports = router;
