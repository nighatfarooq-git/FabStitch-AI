/**
 * MeasurementValidator - Quality checks and validation for body measurements
 * Implements anatomical consistency validation, outlier detection, and confidence scoring
 */

// Anatomical consistency ratios based on anthropometric data
const ANATOMICAL_RATIOS = {
  // Circumference ratios (typical ranges)
  CHEST_TO_WAIST: { min: 1.05, max: 1.4, ideal: 1.2 },
  CHEST_TO_HIP: { min: 0.85, max: 1.15, ideal: 1.0 },
  WAIST_TO_HIP: { min: 0.7, max: 0.95, ideal: 0.8 },
  
  // Length ratios relative to height
  ARM_TO_HEIGHT: { min: 0.35, max: 0.48, ideal: 0.42 },
  LEG_TO_HEIGHT: { min: 0.45, max: 0.55, ideal: 0.5 },
  SHOULDER_TO_HEIGHT: { min: 0.18, max: 0.28, ideal: 0.23 },
  
  // Circumference to height ratios
  CHEST_TO_HEIGHT: { min: 0.45, max: 0.65, ideal: 0.55 },
  WAIST_TO_HEIGHT: { min: 0.35, max: 0.55, ideal: 0.45 },
  HIP_TO_HEIGHT: { min: 0.45, max: 0.65, ideal: 0.55 },
  
  // Neck and bicep ratios
  NECK_TO_CHEST: { min: 0.3, max: 0.5, ideal: 0.4 },
  BICEP_TO_ARM: { min: 0.3, max: 0.6, ideal: 0.45 }
};

// Measurement ranges by gender and age (general population)
const MEASUREMENT_RANGES = {
  // Adult ranges (18-65 years)
  adult: {
    chest: { min: 70, max: 150, typical: { min: 85, max: 120 } },
    waist: { min: 60, max: 130, typical: { min: 70, max: 100 } },
    hips: { min: 70, max: 140, typical: { min: 85, max: 115 } },
    shoulderWidth: { min: 30, max: 60, typical: { min: 38, max: 50 } },
    armLength: { min: 50, max: 90, typical: { min: 60, max: 80 } },
    legLength: { min: 70, max: 120, typical: { min: 80, max: 105 } },
    neckCircumference: { min: 30, max: 50, typical: { min: 35, max: 45 } },
    bicep: { min: 20, max: 50, typical: { min: 25, max: 40 } }
  }
};

// Confidence scoring weights
const CONFIDENCE_WEIGHTS = {
  LANDMARK_QUALITY: 0.3,
  ANATOMICAL_CONSISTENCY: 0.25,
  MEASUREMENT_REASONABLENESS: 0.25,
  POSE_COMPLETENESS: 0.2
};

class MeasurementValidator {
  constructor() {
    this.validationResults = null;
  }

  /**
   * Perform comprehensive quality checks on measurements
   * @param {Object} measurements - Body measurements object
   * @param {number} userHeight - User's height in cm
   * @param {Array} landmarks - Pose landmarks with confidence scores
   * @param {Object} metadata - Additional measurement metadata
   * @returns {Object} Validation results with quality scores and warnings
   */
  validateMeasurements(measurements, userHeight, landmarks, metadata) {
    try {
      const validationResults = {
        isValid: true,
        overallConfidence: 0,
        qualityScore: 0,
        warnings: [],
        errors: [],
        details: {
          anatomicalConsistency: null,
          outlierDetection: null,
          landmarkQuality: null,
          poseCompleteness: null
        }
      };

      // 1. Anatomical consistency validation
      validationResults.details.anatomicalConsistency = this._validateAnatomicalConsistency(
        measurements, 
        userHeight
      );

      // 2. Outlier detection for extreme measurements
      validationResults.details.outlierDetection = this._detectOutliers(
        measurements, 
        userHeight
      );

      // 3. Landmark quality assessment
      validationResults.details.landmarkQuality = this._assessLandmarkQuality(landmarks);

      // 4. Pose completeness check
      validationResults.details.poseCompleteness = this._assessPoseCompleteness(landmarks);

      // Calculate overall confidence and quality scores
      const confidenceScore = this._calculateConfidenceScore(validationResults.details);
      const qualityScore = this._calculateQualityScore(validationResults.details);

      validationResults.overallConfidence = confidenceScore;
      validationResults.qualityScore = qualityScore;

      // Aggregate warnings and errors
      Object.values(validationResults.details).forEach(detail => {
        if (detail.warnings) {
          validationResults.warnings.push(...detail.warnings);
        }
        if (detail.errors) {
          validationResults.errors.push(...detail.errors);
        }
      });

      // Determine overall validity
      validationResults.isValid = validationResults.errors.length === 0 && 
                                 validationResults.overallConfidence > 0.6;

      this.validationResults = validationResults;
      return validationResults;

    } catch (error) {
      console.error('Measurement validation failed:', error);
      return {
        isValid: false,
        overallConfidence: 0,
        qualityScore: 0,
        warnings: [],
        errors: [`Validation failed: ${error.message}`],
        details: {}
      };
    }
  }

  /**
   * Validate anatomical consistency between measurements
   * @param {Object} measurements - Body measurements
   * @param {number} userHeight - User's height in cm
   * @returns {Object} Anatomical consistency results
   */
  _validateAnatomicalConsistency(measurements, userHeight) {
    const results = {
      score: 1.0,
      warnings: [],
      errors: [],
      ratioChecks: {}
    };

    // Handle null or invalid measurements
    if (!measurements || typeof measurements !== 'object') {
      results.errors.push('Invalid measurements object provided');
      results.score = 0;
      return results;
    }

    // Check circumference ratios
    if (measurements.chest && measurements.waist) {
      const chestToWaist = measurements.chest / measurements.waist;
      const ratio = ANATOMICAL_RATIOS.CHEST_TO_WAIST;
      
      results.ratioChecks.chestToWaist = {
        value: chestToWaist,
        expected: ratio,
        isValid: chestToWaist >= ratio.min && chestToWaist <= ratio.max
      };

      if (!results.ratioChecks.chestToWaist.isValid) {
        results.warnings.push(
          `Chest-to-waist ratio (${chestToWaist.toFixed(2)}) outside normal range (${ratio.min}-${ratio.max})`
        );
        results.score -= 0.15;
      }
    }

    if (measurements.chest && measurements.hips) {
      const chestToHip = measurements.chest / measurements.hips;
      const ratio = ANATOMICAL_RATIOS.CHEST_TO_HIP;
      
      results.ratioChecks.chestToHip = {
        value: chestToHip,
        expected: ratio,
        isValid: chestToHip >= ratio.min && chestToHip <= ratio.max
      };

      if (!results.ratioChecks.chestToHip.isValid) {
        results.warnings.push(
          `Chest-to-hip ratio (${chestToHip.toFixed(2)}) outside normal range (${ratio.min}-${ratio.max})`
        );
        results.score -= 0.15;
      }
    }

    if (measurements.waist && measurements.hips) {
      const waistToHip = measurements.waist / measurements.hips;
      const ratio = ANATOMICAL_RATIOS.WAIST_TO_HIP;
      
      results.ratioChecks.waistToHip = {
        value: waistToHip,
        expected: ratio,
        isValid: waistToHip >= ratio.min && waistToHip <= ratio.max
      };

      if (!results.ratioChecks.waistToHip.isValid) {
        results.warnings.push(
          `Waist-to-hip ratio (${waistToHip.toFixed(2)}) outside normal range (${ratio.min}-${ratio.max})`
        );
        results.score -= 0.15;
      }
    }

    // Check length-to-height ratios
    if (measurements.armLength && userHeight) {
      const armToHeight = measurements.armLength / userHeight;
      const ratio = ANATOMICAL_RATIOS.ARM_TO_HEIGHT;
      
      results.ratioChecks.armToHeight = {
        value: armToHeight,
        expected: ratio,
        isValid: armToHeight >= ratio.min && armToHeight <= ratio.max
      };

      if (!results.ratioChecks.armToHeight.isValid) {
        results.warnings.push(
          `Arm-to-height ratio (${armToHeight.toFixed(2)}) outside normal range (${ratio.min}-${ratio.max})`
        );
        results.score -= 0.2;
      }
    }

    if (measurements.legLength && userHeight) {
      const legToHeight = measurements.legLength / userHeight;
      const ratio = ANATOMICAL_RATIOS.LEG_TO_HEIGHT;
      
      results.ratioChecks.legToHeight = {
        value: legToHeight,
        expected: ratio,
        isValid: legToHeight >= ratio.min && legToHeight <= ratio.max
      };

      if (!results.ratioChecks.legToHeight.isValid) {
        results.warnings.push(
          `Leg-to-height ratio (${legToHeight.toFixed(2)}) outside normal range (${ratio.min}-${ratio.max})`
        );
        results.score -= 0.2;
      }
    }

    // Ensure score doesn't go below 0
    results.score = Math.max(0, results.score);

    return results;
  }

  /**
   * Detect outlier measurements that are extremely unusual
   * @param {Object} measurements - Body measurements
   * @param {number} userHeight - User's height in cm
   * @returns {Object} Outlier detection results
   */
  _detectOutliers(measurements, userHeight) {
    const results = {
      score: 1.0,
      warnings: [],
      errors: [],
      outliers: []
    };

    // Handle null or invalid measurements
    if (!measurements || typeof measurements !== 'object') {
      results.errors.push('Invalid measurements object provided');
      results.score = 0;
      return results;
    }

    const ranges = MEASUREMENT_RANGES.adult;

    Object.keys(measurements).forEach(measurementName => {
      if (measurementName.startsWith('_')) return; // Skip metadata fields
      
      const value = measurements[measurementName];
      const range = ranges[measurementName];
      
      if (!range || typeof value !== 'number') return;

      const outlierInfo = {
        measurement: measurementName,
        value: value,
        range: range,
        severity: 'none'
      };

      // Check for extreme outliers (outside absolute range)
      if (value < range.min || value > range.max) {
        outlierInfo.severity = 'extreme';
        results.outliers.push(outlierInfo);
        results.errors.push(
          `${measurementName}: ${value.toFixed(1)}cm is extremely unusual (normal range: ${range.min}-${range.max}cm)`
        );
        results.score -= 0.3;
      }
      // Check for moderate outliers (outside typical range)
      else if (value < range.typical.min || value > range.typical.max) {
        outlierInfo.severity = 'moderate';
        results.outliers.push(outlierInfo);
        results.warnings.push(
          `${measurementName}: ${value.toFixed(1)}cm is outside typical range (${range.typical.min}-${range.typical.max}cm)`
        );
        results.score -= 0.1;
      }
    });

    // Additional outlier detection based on statistical analysis
    const measurementValues = Object.keys(measurements)
      .filter(key => !key.startsWith('_') && typeof measurements[key] === 'number')
      .map(key => measurements[key]);

    if (measurementValues.length > 3) {
      const stats = this._calculateStatistics(measurementValues);
      
      Object.keys(measurements).forEach(measurementName => {
        if (measurementName.startsWith('_')) return;
        
        const value = measurements[measurementName];
        if (typeof value !== 'number') return;

        // Z-score based outlier detection
        const zScore = Math.abs((value - stats.mean) / stats.stdDev);
        
        if (zScore > 3) {
          results.outliers.push({
            measurement: measurementName,
            value: value,
            zScore: zScore,
            severity: 'statistical'
          });
          results.warnings.push(
            `${measurementName}: Statistical outlier detected (z-score: ${zScore.toFixed(2)})`
          );
          results.score -= 0.05;
        }
      });
    }

    // Ensure score doesn't go below 0
    results.score = Math.max(0, results.score);

    return results;
  }

  /**
   * Assess the quality of pose landmarks
   * @param {Array} landmarks - Pose landmarks with confidence scores
   * @returns {Object} Landmark quality assessment
   */
  _assessLandmarkQuality(landmarks) {
    const results = {
      score: 0,
      warnings: [],
      errors: [],
      landmarkStats: {
        total: 0,
        highConfidence: 0,
        mediumConfidence: 0,
        lowConfidence: 0,
        averageConfidence: 0
      }
    };

    if (!landmarks || landmarks.length === 0) {
      results.errors.push('No landmarks available for quality assessment');
      return results;
    }

    let totalConfidence = 0;
    let validLandmarks = 0;

    landmarks.forEach(landmark => {
      if (landmark.score !== undefined) {
        results.landmarkStats.total++;
        totalConfidence += landmark.score;
        validLandmarks++;

        if (landmark.score >= 0.8) {
          results.landmarkStats.highConfidence++;
        } else if (landmark.score >= 0.6) {
          results.landmarkStats.mediumConfidence++;
        } else {
          results.landmarkStats.lowConfidence++;
        }
      }
    });

    if (validLandmarks > 0) {
      results.landmarkStats.averageConfidence = totalConfidence / validLandmarks;
      
      // Calculate quality score based on confidence distribution
      const highConfidenceRatio = results.landmarkStats.highConfidence / results.landmarkStats.total;
      const lowConfidenceRatio = results.landmarkStats.lowConfidence / results.landmarkStats.total;
      
      results.score = Math.max(0, 
        results.landmarkStats.averageConfidence * 0.6 + 
        highConfidenceRatio * 0.3 - 
        lowConfidenceRatio * 0.2
      );

      // Add warnings based on quality
      if (results.landmarkStats.averageConfidence < 0.7) {
        results.warnings.push(
          `Low average landmark confidence: ${(results.landmarkStats.averageConfidence * 100).toFixed(1)}%`
        );
      }

      if (lowConfidenceRatio > 0.3) {
        results.warnings.push(
          `High proportion of low-confidence landmarks: ${(lowConfidenceRatio * 100).toFixed(1)}%`
        );
      }
    } else {
      results.errors.push('No valid landmarks with confidence scores found');
    }

    return results;
  }

  /**
   * Assess pose completeness (presence of key landmarks)
   * @param {Array} landmarks - Pose landmarks
   * @returns {Object} Pose completeness assessment
   */
  _assessPoseCompleteness(landmarks) {
    const results = {
      score: 0,
      warnings: [],
      errors: [],
      completeness: {
        total: 0,
        present: 0,
        missing: []
      }
    };

    // Key landmarks required for accurate measurements
    const keyLandmarks = [
      'left_shoulder', 'right_shoulder',
      'left_hip', 'right_hip',
      'left_ankle', 'right_ankle',
      'left_elbow', 'right_elbow',
      'left_wrist', 'right_wrist',
      'left_knee', 'right_knee',
      'nose'
    ];

    if (!landmarks || landmarks.length === 0) {
      results.errors.push('No landmarks available for completeness assessment');
      return results;
    }

    // Create landmark map for easy lookup
    const landmarkMap = {};
    landmarks.forEach(landmark => {
      if (landmark.name && landmark.score > 0.5) { // Only count confident landmarks
        landmarkMap[landmark.name] = landmark;
      }
    });

    results.completeness.total = keyLandmarks.length;

    keyLandmarks.forEach(landmarkName => {
      if (landmarkMap[landmarkName]) {
        results.completeness.present++;
      } else {
        results.completeness.missing.push(landmarkName);
      }
    });

    // Calculate completeness score
    results.score = results.completeness.present / results.completeness.total;

    // Add warnings for missing critical landmarks
    const criticalLandmarks = ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip'];
    const missingCritical = criticalLandmarks.filter(name => 
      results.completeness.missing.includes(name)
    );

    if (missingCritical.length > 0) {
      results.warnings.push(
        `Missing critical landmarks: ${missingCritical.join(', ')}`
      );
      results.score *= 0.7; // Penalize missing critical landmarks
    }

    if (results.completeness.missing.length > keyLandmarks.length * 0.3) {
      results.warnings.push(
        `Many landmarks missing (${results.completeness.missing.length}/${keyLandmarks.length})`
      );
    }

    return results;
  }

  /**
   * Calculate overall confidence score from validation details
   * @param {Object} details - Validation details object
   * @returns {number} Overall confidence score (0-1)
   */
  _calculateConfidenceScore(details) {
    let totalScore = 0;
    let totalWeight = 0;

    if (details.landmarkQuality) {
      totalScore += details.landmarkQuality.score * CONFIDENCE_WEIGHTS.LANDMARK_QUALITY;
      totalWeight += CONFIDENCE_WEIGHTS.LANDMARK_QUALITY;
    }

    if (details.anatomicalConsistency) {
      totalScore += details.anatomicalConsistency.score * CONFIDENCE_WEIGHTS.ANATOMICAL_CONSISTENCY;
      totalWeight += CONFIDENCE_WEIGHTS.ANATOMICAL_CONSISTENCY;
    }

    if (details.outlierDetection) {
      totalScore += details.outlierDetection.score * CONFIDENCE_WEIGHTS.MEASUREMENT_REASONABLENESS;
      totalWeight += CONFIDENCE_WEIGHTS.MEASUREMENT_REASONABLENESS;
    }

    if (details.poseCompleteness) {
      totalScore += details.poseCompleteness.score * CONFIDENCE_WEIGHTS.POSE_COMPLETENESS;
      totalWeight += CONFIDENCE_WEIGHTS.POSE_COMPLETENESS;
    }

    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }

  /**
   * Calculate overall quality score
   * @param {Object} details - Validation details object
   * @returns {number} Overall quality score (0-1)
   */
  _calculateQualityScore(details) {
    // Quality score is similar to confidence but with different emphasis
    const scores = [];

    if (details.landmarkQuality) scores.push(details.landmarkQuality.score);
    if (details.anatomicalConsistency) scores.push(details.anatomicalConsistency.score);
    if (details.outlierDetection) scores.push(details.outlierDetection.score);
    if (details.poseCompleteness) scores.push(details.poseCompleteness.score);

    if (scores.length === 0) return 0;

    // Use geometric mean for quality score (more sensitive to low scores)
    const product = scores.reduce((acc, score) => acc * Math.max(0.1, score), 1);
    return Math.pow(product, 1 / scores.length);
  }

  /**
   * Calculate basic statistics for a set of values
   * @param {Array} values - Array of numeric values
   * @returns {Object} Statistics object with mean, stdDev, etc.
   */
  _calculateStatistics(values) {
    const n = values.length;
    const mean = values.reduce((sum, val) => sum + val, 0) / n;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);

    return {
      mean,
      variance,
      stdDev,
      min: Math.min(...values),
      max: Math.max(...values),
      count: n
    };
  }

  /**
   * Get validation results from the last validation run
   * @returns {Object|null} Last validation results or null if no validation performed
   */
  getLastValidationResults() {
    return this.validationResults;
  }

  /**
   * Get quality recommendations based on validation results
   * @returns {Array} Array of recommendation strings
   */
  getQualityRecommendations() {
    if (!this.validationResults) {
      return ['No validation results available'];
    }

    const recommendations = [];
    const details = this.validationResults.details;

    // Landmark quality recommendations
    if (details.landmarkQuality && details.landmarkQuality.score < 0.7) {
      recommendations.push('Try taking a photo with better lighting and clearer pose visibility');
      recommendations.push('Ensure the full body is visible in the image');
    }

    // Pose completeness recommendations
    if (details.poseCompleteness && details.poseCompleteness.score < 0.8) {
      recommendations.push('Make sure all body parts (arms, legs, torso) are clearly visible');
      recommendations.push('Avoid poses where limbs are hidden behind the body');
    }

    // Anatomical consistency recommendations
    if (details.anatomicalConsistency && details.anatomicalConsistency.score < 0.8) {
      recommendations.push('Stand in a natural, upright position for more accurate measurements');
      recommendations.push('Ensure the photo is taken from a straight-on angle');
    }

    // Outlier detection recommendations
    if (details.outlierDetection && details.outlierDetection.outliers.length > 0) {
      recommendations.push('Some measurements seem unusual - consider retaking the photo');
      recommendations.push('Verify your height input is correct');
    }

    if (recommendations.length === 0) {
      recommendations.push('Measurements look good! Quality validation passed.');
    }

    return recommendations;
  }
}

export default MeasurementValidator;
export { MeasurementValidator, ANATOMICAL_RATIOS, MEASUREMENT_RANGES, CONFIDENCE_WEIGHTS };