/**
 * Body Measurement Formulas
 * Contains specific calculation formulas for different body measurements
 * Based on anthropometric data and pose landmark analysis
 */

// Anthropometric constants based on human body proportions
export const MEASUREMENT_CONSTANTS = {
  // Circumference to width ratios (for front-view estimation)
  CHEST_TO_SHOULDER_RATIO: 2.8,
  WAIST_TO_HIP_RATIO: 2.2,
  HIP_TO_WIDTH_RATIO: 3.0,
  NECK_TO_SHOULDER_RATIO: 0.85,
  
  // Body proportion ratios
  WAIST_TO_SHOULDER_RATIO: 0.8,
  WAIST_TO_HIP_WIDTH_RATIO: 0.85,
  BICEP_TO_ARM_LENGTH_RATIO: 0.4,
  
  // Height proportion ratios
  HEAD_TO_ANKLE_HEIGHT_RATIO: 0.93,
  SHOULDER_TO_ANKLE_HEIGHT_RATIO: 0.77,
  HIP_TO_ANKLE_HEIGHT_RATIO: 0.52,
  
  // Depth estimation for 3D measurements from 2D view
  DEPTH_ESTIMATION_FACTOR: 0.85
};

/**
 * Calculate chest circumference using shoulder width
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Chest circumference in centimeters
 */
export function calculateChestCircumference(landmarks, calculateDistance, pixelsToCm) {
  const leftShoulder = landmarks.left_shoulder;
  const rightShoulder = landmarks.right_shoulder;

  if (!leftShoulder || !rightShoulder) {
    return 0;
  }

  // Calculate shoulder width in pixels
  const shoulderWidthPixels = calculateDistance(leftShoulder, rightShoulder);
  
  // Convert to centimeters
  const shoulderWidthCm = pixelsToCm(shoulderWidthPixels);
  
  // Apply anthropometric ratio for chest circumference
  const chestCircumference = shoulderWidthCm * MEASUREMENT_CONSTANTS.CHEST_TO_SHOULDER_RATIO;
  
  return Math.round(chestCircumference * 10) / 10;
}

/**
 * Calculate waist circumference using hip and shoulder landmarks
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Waist circumference in centimeters
 */
export function calculateWaistCircumference(landmarks, calculateDistance, pixelsToCm) {
  const leftHip = landmarks.left_hip;
  const rightHip = landmarks.right_hip;
  const leftShoulder = landmarks.left_shoulder;
  const rightShoulder = landmarks.right_shoulder;

  if (!leftHip || !rightHip) {
    return 0;
  }

  // Calculate hip width in pixels
  const hipWidthPixels = calculateDistance(leftHip, rightHip);
  const hipWidthCm = pixelsToCm(hipWidthPixels);
  
  // Primary estimate: waist is typically 85% of hip width
  let waistWidthCm = hipWidthCm * MEASUREMENT_CONSTANTS.WAIST_TO_HIP_WIDTH_RATIO;
  
  // Refine estimate using shoulder data if available
  if (leftShoulder && rightShoulder) {
    const shoulderWidthPixels = calculateDistance(leftShoulder, rightShoulder);
    const shoulderWidthCm = pixelsToCm(shoulderWidthPixels);
    
    // Secondary estimate: waist is typically 80% of shoulder width
    const waistFromShoulder = shoulderWidthCm * MEASUREMENT_CONSTANTS.WAIST_TO_SHOULDER_RATIO;
    
    // Use weighted average (favor hip-based measurement)
    waistWidthCm = (waistWidthCm * 0.7) + (waistFromShoulder * 0.3);
  }
  
  // Convert width to circumference
  const waistCircumference = waistWidthCm * MEASUREMENT_CONSTANTS.WAIST_TO_HIP_RATIO;
  
  return Math.round(waistCircumference * 10) / 10;
}

/**
 * Calculate hip circumference
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Hip circumference in centimeters
 */
export function calculateHipCircumference(landmarks, calculateDistance, pixelsToCm) {
  const leftHip = landmarks.left_hip;
  const rightHip = landmarks.right_hip;

  if (!leftHip || !rightHip) {
    return 0;
  }

  // Calculate hip width in pixels
  const hipWidthPixels = calculateDistance(leftHip, rightHip);
  const hipWidthCm = pixelsToCm(hipWidthPixels);
  
  // Convert width to circumference using anthropometric ratio
  const hipCircumference = hipWidthCm * MEASUREMENT_CONSTANTS.HIP_TO_WIDTH_RATIO;
  
  return Math.round(hipCircumference * 10) / 10;
}

/**
 * Calculate shoulder width (direct measurement)
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Shoulder width in centimeters
 */
export function calculateShoulderWidth(landmarks, calculateDistance, pixelsToCm) {
  const leftShoulder = landmarks.left_shoulder;
  const rightShoulder = landmarks.right_shoulder;

  if (!leftShoulder || !rightShoulder) {
    return 0;
  }

  const shoulderWidthPixels = calculateDistance(leftShoulder, rightShoulder);
  const shoulderWidthCm = pixelsToCm(shoulderWidthPixels);
  
  return Math.round(shoulderWidthCm * 10) / 10;
}

/**
 * Calculate arm length (shoulder to wrist)
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Average arm length in centimeters
 */
export function calculateArmLength(landmarks, calculateDistance, pixelsToCm) {
  const leftArmLength = calculateSingleArmLength(landmarks, 'left', calculateDistance, pixelsToCm);
  const rightArmLength = calculateSingleArmLength(landmarks, 'right', calculateDistance, pixelsToCm);

  if (leftArmLength > 0 && rightArmLength > 0) {
    return Math.round(((leftArmLength + rightArmLength) / 2) * 10) / 10;
  } else if (leftArmLength > 0) {
    return Math.round(leftArmLength * 10) / 10;
  } else if (rightArmLength > 0) {
    return Math.round(rightArmLength * 10) / 10;
  }

  return 0;
}

/**
 * Calculate single arm length
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {string} side - 'left' or 'right'
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Arm length in centimeters
 */
export function calculateSingleArmLength(landmarks, side, calculateDistance, pixelsToCm) {
  const shoulderKey = `${side}_shoulder`;
  const elbowKey = `${side}_elbow`;
  const wristKey = `${side}_wrist`;

  const shoulder = landmarks[shoulderKey];
  const elbow = landmarks[elbowKey];
  const wrist = landmarks[wristKey];

  if (!shoulder || !wrist) {
    return 0;
  }

  let armLengthPixels;

  if (elbow) {
    // More accurate: shoulder->elbow->wrist
    const upperArmLength = calculateDistance(shoulder, elbow);
    const forearmLength = calculateDistance(elbow, wrist);
    armLengthPixels = upperArmLength + forearmLength;
  } else {
    // Direct measurement: shoulder->wrist
    armLengthPixels = calculateDistance(shoulder, wrist);
  }

  return pixelsToCm(armLengthPixels);
}

/**
 * Calculate leg length (hip to ankle)
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Average leg length in centimeters
 */
export function calculateLegLength(landmarks, calculateDistance, pixelsToCm) {
  const leftLegLength = calculateSingleLegLength(landmarks, 'left', calculateDistance, pixelsToCm);
  const rightLegLength = calculateSingleLegLength(landmarks, 'right', calculateDistance, pixelsToCm);

  if (leftLegLength > 0 && rightLegLength > 0) {
    return Math.round(((leftLegLength + rightLegLength) / 2) * 10) / 10;
  } else if (leftLegLength > 0) {
    return Math.round(leftLegLength * 10) / 10;
  } else if (rightLegLength > 0) {
    return Math.round(rightLegLength * 10) / 10;
  }

  return 0;
}

/**
 * Calculate single leg length
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {string} side - 'left' or 'right'
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Leg length in centimeters
 */
export function calculateSingleLegLength(landmarks, side, calculateDistance, pixelsToCm) {
  const hipKey = `${side}_hip`;
  const kneeKey = `${side}_knee`;
  const ankleKey = `${side}_ankle`;

  const hip = landmarks[hipKey];
  const knee = landmarks[kneeKey];
  const ankle = landmarks[ankleKey];

  if (!hip || !ankle) {
    return 0;
  }

  let legLengthPixels;

  if (knee) {
    // More accurate: hip->knee->ankle
    const thighLength = calculateDistance(hip, knee);
    const shinLength = calculateDistance(knee, ankle);
    legLengthPixels = thighLength + shinLength;
  } else {
    // Direct measurement: hip->ankle
    legLengthPixels = calculateDistance(hip, ankle);
  }

  return pixelsToCm(legLengthPixels);
}

/**
 * Calculate neck circumference (estimated from shoulder width)
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Estimated neck circumference in centimeters
 */
export function calculateNeckCircumference(landmarks, calculateDistance, pixelsToCm) {
  const leftShoulder = landmarks.left_shoulder;
  const rightShoulder = landmarks.right_shoulder;

  if (!leftShoulder || !rightShoulder) {
    return 0;
  }

  const shoulderWidthPixels = calculateDistance(leftShoulder, rightShoulder);
  const shoulderWidthCm = pixelsToCm(shoulderWidthPixels);
  
  // Neck circumference is typically 85% of shoulder width (rough estimation)
  const neckCircumference = shoulderWidthCm * MEASUREMENT_CONSTANTS.NECK_TO_SHOULDER_RATIO;
  
  return Math.round(neckCircumference * 10) / 10;
}

/**
 * Calculate bicep circumference (estimated from arm length)
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @param {Function} pixelsToCm - Pixel to centimeter conversion function
 * @returns {number} Estimated bicep circumference in centimeters
 */
export function calculateBicepCircumference(landmarks, calculateDistance, pixelsToCm) {
  const armLength = calculateArmLength(landmarks, calculateDistance, pixelsToCm);
  
  if (armLength === 0) {
    return 0;
  }
  
  // Bicep circumference is typically 40% of arm length (rough estimation)
  const bicepCircumference = armLength * MEASUREMENT_CONSTANTS.BICEP_TO_ARM_LENGTH_RATIO;
  
  return Math.round(bicepCircumference * 10) / 10;
}

/**
 * Calculate scale factor using body height landmarks
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {number} userHeightCm - User's actual height in centimeters
 * @param {Function} calculateDistance - Distance calculation function
 * @returns {number|null} Scale factor (cm per pixel) or null if calculation fails
 */
export function calculateScaleFactor(landmarks, userHeightCm, calculateDistance) {
  // Method 1: Head (nose) to ankle distance
  const headToAnkleDistance = calculateHeadToAnkleDistance(landmarks, calculateDistance);
  if (headToAnkleDistance) {
    const estimatedBodyHeightPixels = headToAnkleDistance / MEASUREMENT_CONSTANTS.HEAD_TO_ANKLE_HEIGHT_RATIO;
    return userHeightCm / estimatedBodyHeightPixels;
  }

  // Method 2: Shoulder to ankle distance (fallback)
  const shoulderToAnkleDistance = calculateShoulderToAnkleDistance(landmarks, calculateDistance);
  if (shoulderToAnkleDistance) {
    const estimatedBodyHeightPixels = shoulderToAnkleDistance / MEASUREMENT_CONSTANTS.SHOULDER_TO_ANKLE_HEIGHT_RATIO;
    return userHeightCm / estimatedBodyHeightPixels;
  }

  // Method 3: Hip to ankle distance (last resort)
  const hipToAnkleDistance = calculateHipToAnkleDistance(landmarks, calculateDistance);
  if (hipToAnkleDistance) {
    const estimatedBodyHeightPixels = hipToAnkleDistance / MEASUREMENT_CONSTANTS.HIP_TO_ANKLE_HEIGHT_RATIO;
    return userHeightCm / estimatedBodyHeightPixels;
  }

  return null;
}

/**
 * Calculate distance from head (nose) to average ankle position
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @returns {number|null} Distance in pixels or null if insufficient landmarks
 */
function calculateHeadToAnkleDistance(landmarks, calculateDistance) {
  const nose = landmarks.nose;
  const leftAnkle = landmarks.left_ankle;
  const rightAnkle = landmarks.right_ankle;

  if (!nose) return null;

  // Use average ankle position if both are available
  if (leftAnkle && rightAnkle) {
    const avgAnkleX = (leftAnkle.x + rightAnkle.x) / 2;
    const avgAnkleY = (leftAnkle.y + rightAnkle.y) / 2;
    return calculateDistance(nose, { x: avgAnkleX, y: avgAnkleY });
  }

  // Use single ankle if only one is available
  if (leftAnkle) {
    return calculateDistance(nose, leftAnkle);
  }
  
  if (rightAnkle) {
    return calculateDistance(nose, rightAnkle);
  }

  return null;
}

/**
 * Calculate distance from shoulder to ankle
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @returns {number|null} Distance in pixels or null if insufficient landmarks
 */
function calculateShoulderToAnkleDistance(landmarks, calculateDistance) {
  const leftShoulder = landmarks.left_shoulder;
  const rightShoulder = landmarks.right_shoulder;
  const leftAnkle = landmarks.left_ankle;
  const rightAnkle = landmarks.right_ankle;

  // Calculate average shoulder position
  let avgShoulderX, avgShoulderY;
  if (leftShoulder && rightShoulder) {
    avgShoulderX = (leftShoulder.x + rightShoulder.x) / 2;
    avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
  } else if (leftShoulder) {
    avgShoulderX = leftShoulder.x;
    avgShoulderY = leftShoulder.y;
  } else if (rightShoulder) {
    avgShoulderX = rightShoulder.x;
    avgShoulderY = rightShoulder.y;
  } else {
    return null;
  }

  // Calculate average ankle position
  let avgAnkleX, avgAnkleY;
  if (leftAnkle && rightAnkle) {
    avgAnkleX = (leftAnkle.x + rightAnkle.x) / 2;
    avgAnkleY = (leftAnkle.y + rightAnkle.y) / 2;
  } else if (leftAnkle) {
    avgAnkleX = leftAnkle.x;
    avgAnkleY = leftAnkle.y;
  } else if (rightAnkle) {
    avgAnkleX = rightAnkle.x;
    avgAnkleY = rightAnkle.y;
  } else {
    return null;
  }

  return calculateDistance(
    { x: avgShoulderX, y: avgShoulderY },
    { x: avgAnkleX, y: avgAnkleY }
  );
}

/**
 * Calculate distance from hip to ankle
 * @param {Object} landmarks - Keypoint landmarks map
 * @param {Function} calculateDistance - Distance calculation function
 * @returns {number|null} Distance in pixels or null if insufficient landmarks
 */
function calculateHipToAnkleDistance(landmarks, calculateDistance) {
  const leftHip = landmarks.left_hip;
  const rightHip = landmarks.right_hip;
  const leftAnkle = landmarks.left_ankle;
  const rightAnkle = landmarks.right_ankle;

  // Calculate average hip position
  let avgHipX, avgHipY;
  if (leftHip && rightHip) {
    avgHipX = (leftHip.x + rightHip.x) / 2;
    avgHipY = (leftHip.y + rightHip.y) / 2;
  } else if (leftHip) {
    avgHipX = leftHip.x;
    avgHipY = leftHip.y;
  } else if (rightHip) {
    avgHipX = rightHip.x;
    avgHipY = rightHip.y;
  } else {
    return null;
  }

  // Calculate average ankle position
  let avgAnkleX, avgAnkleY;
  if (leftAnkle && rightAnkle) {
    avgAnkleX = (leftAnkle.x + rightAnkle.x) / 2;
    avgAnkleY = (leftAnkle.y + rightAnkle.y) / 2;
  } else if (leftAnkle) {
    avgAnkleX = leftAnkle.x;
    avgAnkleY = leftAnkle.y;
  } else if (rightAnkle) {
    avgAnkleX = rightAnkle.x;
    avgAnkleY = rightAnkle.y;
  } else {
    return null;
  }

  return calculateDistance(
    { x: avgHipX, y: avgHipY },
    { x: avgAnkleX, y: avgAnkleY }
  );
}