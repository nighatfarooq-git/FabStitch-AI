/**
 * MeasurementCalculator - Body measurement calculation from pose landmarks
 * Converts pose detection results to accurate body measurements using scale factors
 */

import {
  calculateChestCircumference,
  calculateWaistCircumference,
  calculateHipCircumference,
  calculateShoulderWidth,
  calculateArmLength,
  calculateLegLength,
  calculateNeckCircumference,
  calculateBicepCircumference,
  calculateScaleFactor,
  MEASUREMENT_CONSTANTS,
} from '../utils/measurementFormulas';
import MeasurementValidator from './MeasurementValidator';

// MoveNet keypoint names and indices
const KEYPOINT_NAMES = {
  NOSE: 'nose',
  LEFT_EYE: 'left_eye',
  RIGHT_EYE: 'right_eye',
  LEFT_EAR: 'left_ear',
  RIGHT_EAR: 'right_ear',
  LEFT_SHOULDER: 'left_shoulder',
  RIGHT_SHOULDER: 'right_shoulder',
  LEFT_ELBOW: 'left_elbow',
  RIGHT_ELBOW: 'right_elbow',
  LEFT_WRIST: 'left_wrist',
  RIGHT_WRIST: 'right_wrist',
  LEFT_HIP: 'left_hip',
  RIGHT_HIP: 'right_hip',
  LEFT_KNEE: 'left_knee',
  RIGHT_KNEE: 'right_knee',
  LEFT_ANKLE: 'left_ankle',
  RIGHT_ANKLE: 'right_ankle',
};

// Confidence threshold for reliable measurements
const MIN_CONFIDENCE = 0.7;

class MeasurementCalculator {
  constructor() {
    this.scaleFactor = null;
    this.landmarks = null;
    this.imageWidth = null;
    this.imageHeight = null;
    this.validator = new MeasurementValidator();
  }

  /**
   * Calculate body measurements from pose landmarks and user height
   * @param {Array} landmarks - Array of pose keypoints from pose detection
   * @param {number} userHeightCm - User's actual height in centimeters
   * @param {number} imageWidth - Original image width in pixels
   * @param {number} imageHeight - Original image height in pixels
   * @returns {Object} Body measurements in centimeters
   */
  calculateMeasurements(landmarks, userHeightCm, imageWidth, imageHeight) {
    try {
      // Store parameters for internal calculations
      this.landmarks = this._createKeypointMap(landmarks);
      this.imageWidth = imageWidth;
      this.imageHeight = imageHeight;

      // Calculate scale factor using body height landmarks
      this.scaleFactor = calculateScaleFactor(
        this.landmarks,
        userHeightCm,
        this._calculateDistance.bind(this),
      );

      if (!this.scaleFactor) {
        throw new Error(
          'Unable to calculate scale factor - insufficient landmark data',
        );
      }

      // Calculate all body measurements using modular formulas
      const measurements = {
        chest: calculateChestCircumference(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
        waist: calculateWaistCircumference(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
        hips: calculateHipCircumference(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
        shoulderWidth: calculateShoulderWidth(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
        armLength: calculateArmLength(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
        legLength: calculateLegLength(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
        neckCircumference: calculateNeckCircumference(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
        bicep: calculateBicepCircumference(
          this.landmarks,
          this._calculateDistance.bind(this),
          this._pixelsToCentimeters.bind(this),
        ),
      };

      // Validate measurements for reasonableness (basic validation)
      const basicValidatedMeasurements = this._validateMeasurements(
        measurements,
        userHeightCm,
      );

      // Perform comprehensive quality validation
      const qualityValidation = this.validator.validateMeasurements(
        basicValidatedMeasurements,
        userHeightCm,
        landmarks,
        {
          imageWidth,
          imageHeight,
          landmarkCount: landmarks.length,
          highConfidenceLandmarks: landmarks.filter(
            lm => lm.score > MIN_CONFIDENCE,
          ).length,
        },
      );

      return {
        measurements: basicValidatedMeasurements,
        scaleFactor: this.scaleFactor,
        confidence: this._calculateOverallConfidence(),
        qualityValidation: qualityValidation,
        metadata: {
          imageWidth,
          imageHeight,
          userHeight: userHeightCm,
          landmarkCount: landmarks.length,
          highConfidenceLandmarks: landmarks.filter(
            lm => lm.score > MIN_CONFIDENCE,
          ).length,
        },
      };
    } catch (error) {
      console.error('Measurement calculation failed:', error);
      throw new Error(`Measurement calculation failed: ${error.message}`);
    }
  }

  /**
   * Create a map of keypoints by name for easier access
   * @param {Array} landmarks - Array of pose keypoints
   * @returns {Object} Map of keypoint name to keypoint data
   */
  _createKeypointMap(landmarks) {
    const keypointMap = {};

    landmarks.forEach(landmark => {
      if (landmark.name && landmark.score > MIN_CONFIDENCE) {
        keypointMap[landmark.name] = landmark;
      }
    });

    return keypointMap;
  }

  /**
   * Convert pixel distance to centimeters using scale factor
   * @param {number} pixelDistance - Distance in pixels
   * @returns {number} Distance in centimeters
   */
  _pixelsToCentimeters(pixelDistance) {
    if (!this.scaleFactor || !pixelDistance) {
      return 0;
    }
    return pixelDistance * this.scaleFactor;
  }

  /**
   * Calculate Euclidean distance between two points
   * @param {Object} point1 - First point with x, y coordinates
   * @param {Object} point2 - Second point with x, y coordinates
   * @returns {number} Distance in pixels
   */
  _calculateDistance(point1, point2) {
    if (!point1 || !point2) return 0;

    const dx = point1.x - point2.x;
    const dy = point1.y - point2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Calculate distance between multiple points (for polyline measurements)
   * @param {Array} points - Array of points with x, y coordinates
   * @returns {number} Total distance in pixels
   */
  _calculatePolylineDistance(points) {
    if (!points || points.length < 2) return 0;

    let totalDistance = 0;
    for (let i = 1; i < points.length; i++) {
      totalDistance += this._calculateDistance(points[i - 1], points[i]);
    }
    return totalDistance;
  }

  /**
   * Get the midpoint between two points
   * @param {Object} point1 - First point with x, y coordinates
   * @param {Object} point2 - Second point with x, y coordinates
   * @returns {Object} Midpoint with x, y coordinates
   */
  _getMidpoint(point1, point2) {
    if (!point1 || !point2) return null;

    return {
      x: (point1.x + point2.x) / 2,
      y: (point1.y + point2.y) / 2,
    };
  }

  /**
   * Get quality recommendations based on the last measurement validation
   * @returns {Array} Array of recommendation strings
   */
  getQualityRecommendations() {
    return this.validator.getQualityRecommendations();
  }

  /**
   * Get detailed validation results from the last measurement calculation
   * @returns {Object|null} Validation results or null if no validation performed
   */
  getValidationResults() {
    return this.validator.getLastValidationResults();
  }

  /**
   * Calculate overall confidence score based on landmark quality
   * @returns {number} Confidence score between 0 and 1
   */
  _calculateOverallConfidence() {
    if (!this.landmarks) return 0;

    const landmarkNames = Object.keys(this.landmarks);
    if (landmarkNames.length === 0) return 0;

    const totalConfidence = landmarkNames.reduce((sum, name) => {
      return sum + (this.landmarks[name].score || 0);
    }, 0);

    return totalConfidence / landmarkNames.length;
  }

  /**
   * Validate measurements for anatomical reasonableness
   * @param {Object} measurements - Calculated measurements
   * @param {number} userHeight - User's height for validation
   * @returns {Object} Validated measurements with warnings
   */
  _validateMeasurements(measurements, userHeight) {
    const validated = { ...measurements };
    const warnings = [];

    // Check if measurements are within reasonable ranges
    const ranges = {
      chest: { min: 70, max: 150 },
      waist: { min: 60, max: 130 },
      hips: { min: 70, max: 140 },
      shoulderWidth: { min: 30, max: 60 },
      armLength: { min: 50, max: 90 },
      legLength: { min: 70, max: 120 },
      neckCircumference: { min: 30, max: 50 },
      bicep: { min: 20, max: 50 },
    };

    Object.keys(ranges).forEach(measurement => {
      const value = validated[measurement];
      const range = ranges[measurement];

      if (value < range.min || value > range.max) {
        warnings.push(
          `${measurement}: ${value.toFixed(1)}cm is outside normal range (${
            range.min
          }-${range.max}cm)`,
        );

        // Clamp to reasonable range
        validated[measurement] = Math.max(
          range.min,
          Math.min(range.max, value),
        );
      }
    });

    // Add warnings to result
    validated._warnings = warnings;
    validated._isValidated = true;

    return validated;
  }
}

export default MeasurementCalculator;
export { MeasurementCalculator, KEYPOINT_NAMES, MEASUREMENT_CONSTANTS };
