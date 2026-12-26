/**
 * MeasurementCalibrator - Calibration and adjustment features for body measurements
 * Implements measurement adjustment based on pose quality, manual corrections, and standard sizing comparison
 */

// Standard sizing charts (in centimeters) - based on common clothing size standards
const STANDARD_SIZING = {
  // Men's sizing (chest measurement as primary)
  men: {
    XS: { chest: 86, waist: 76, hips: 86, shoulderWidth: 42, armLength: 61, legLength: 81 },
    S: { chest: 91, waist: 81, hips: 91, shoulderWidth: 44, armLength: 63, legLength: 83 },
    M: { chest: 97, waist: 86, hips: 97, shoulderWidth: 46, armLength: 65, legLength: 85 },
    L: { chest: 102, waist: 91, hips: 102, shoulderWidth: 48, armLength: 67, legLength: 87 },
    XL: { chest: 107, waist: 96, hips: 107, shoulderWidth: 50, armLength: 69, legLength: 89 },
    XXL: { chest: 112, waist: 101, hips: 112, shoulderWidth: 52, armLength: 71, legLength: 91 }
  },
  // Women's sizing (bust measurement as primary)
  women: {
    XS: { chest: 81, waist: 66, hips: 91, shoulderWidth: 38, armLength: 58, legLength: 78 },
    S: { chest: 86, waist: 71, hips: 96, shoulderWidth: 40, armLength: 60, legLength: 80 },
    M: { chest: 91, waist: 76, hips: 101, shoulderWidth: 42, armLength: 62, legLength: 82 },
    L: { chest: 96, waist: 81, hips: 106, shoulderWidth: 44, armLength: 64, legLength: 84 },
    XL: { chest: 101, waist: 86, hips: 111, shoulderWidth: 46, armLength: 66, legLength: 86 },
    XXL: { chest: 106, waist: 91, hips: 116, shoulderWidth: 48, armLength: 68, legLength: 88 }
  }
};

// Pose quality factors that affect measurement accuracy
const POSE_QUALITY_FACTORS = {
  // Landmark visibility thresholds
  VISIBILITY_EXCELLENT: 0.9,
  VISIBILITY_GOOD: 0.7,
  VISIBILITY_FAIR: 0.5,
  VISIBILITY_POOR: 0.3,
  
  // Pose angle factors (front-facing is ideal)
  ANGLE_EXCELLENT: 0.95, // Nearly front-facing
  ANGLE_GOOD: 0.85,      // Slightly angled
  ANGLE_FAIR: 0.7,       // Moderately angled
  ANGLE_POOR: 0.5,       // Heavily angled
  
  // Body symmetry factors
  SYMMETRY_EXCELLENT: 0.95,
  SYMMETRY_GOOD: 0.85,
  SYMMETRY_FAIR: 0.7,
  SYMMETRY_POOR: 0.5
};

// Adjustment factors based on pose quality
const QUALITY_ADJUSTMENTS = {
  chest: {
    excellent: 1.0,
    good: 1.02,      // Slight increase for less visible chest
    fair: 1.05,      // Moderate increase
    poor: 1.08       // Higher increase for poor visibility
  },
  waist: {
    excellent: 1.0,
    good: 0.98,      // Slight decrease (waist often appears wider in photos)
    fair: 0.95,
    poor: 0.92
  },
  hips: {
    excellent: 1.0,
    good: 1.01,
    fair: 1.03,
    poor: 1.05
  },
  shoulderWidth: {
    excellent: 1.0,
    good: 1.01,
    fair: 1.02,
    poor: 1.04
  },
  armLength: {
    excellent: 1.0,
    good: 1.01,
    fair: 1.02,
    poor: 1.03
  },
  legLength: {
    excellent: 1.0,
    good: 1.01,
    fair: 1.02,
    poor: 1.03
  }
};

class MeasurementCalibrator {
  constructor() {
    this.lastCalibrationResults = null;
    this.manualAdjustments = {};
  }

  /**
   * Calibrate measurements based on pose quality
   * @param {Object} rawMeasurements - Original measurements from calculator
   * @param {Array} landmarks - Pose landmarks with confidence scores
   * @param {Object} metadata - Additional measurement metadata
   * @returns {Object} Calibrated measurements with quality assessment
   */
  calibrateMeasurements(rawMeasurements, landmarks, metadata = {}) {
    try {
      // Assess pose quality
      const poseQuality = this._assessPoseQuality(landmarks);
      
      // Apply quality-based adjustments
      const adjustedMeasurements = this._applyQualityAdjustments(rawMeasurements, poseQuality);
      
      // Apply any manual corrections
      const finalMeasurements = this._applyManualAdjustments(adjustedMeasurements);
      
      // Store calibration results
      this.lastCalibrationResults = {
        original: rawMeasurements,
        adjusted: adjustedMeasurements,
        final: finalMeasurements,
        poseQuality,
        adjustmentFactors: this._getAdjustmentFactors(poseQuality),
        timestamp: new Date().toISOString()
      };

      return {
        measurements: finalMeasurements,
        poseQuality,
        calibrationInfo: {
          qualityScore: poseQuality.overall,
          adjustmentsApplied: this._getAppliedAdjustments(rawMeasurements, finalMeasurements),
          recommendations: this._getCalibrationRecommendations(poseQuality)
        }
      };

    } catch (error) {
      console.error('Measurement calibration failed:', error);
      throw new Error(`Calibration failed: ${error.message}`);
    }
  }

  /**
   * Set manual adjustment for a specific measurement
   * @param {string} measurementType - Type of measurement (chest, waist, etc.)
   * @param {number} adjustmentValue - Adjustment value in centimeters (can be negative)
   * @param {string} reason - Reason for manual adjustment
   */
  setManualAdjustment(measurementType, adjustmentValue, reason = '') {
    this.manualAdjustments[measurementType] = {
      value: adjustmentValue,
      reason,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Remove manual adjustment for a measurement
   * @param {string} measurementType - Type of measurement
   */
  removeManualAdjustment(measurementType) {
    delete this.manualAdjustments[measurementType];
  }

  /**
   * Get all current manual adjustments
   * @returns {Object} Current manual adjustments
   */
  getManualAdjustments() {
    return { ...this.manualAdjustments };
  }

  /**
   * Compare measurements with standard sizing charts
   * @param {Object} measurements - User measurements
   * @param {string} gender - 'men' or 'women'
   * @returns {Object} Size comparison results
   */
  compareWithStandardSizing(measurements, gender = 'men') {
    if (!STANDARD_SIZING[gender]) {
      throw new Error(`Invalid gender: ${gender}. Must be 'men' or 'women'`);
    }

    const standardSizes = STANDARD_SIZING[gender];
    const sizeComparisons = {};

    // Compare with each standard size
    Object.keys(standardSizes).forEach(size => {
      const standardMeasurements = standardSizes[size];
      const comparison = this._compareMeasurements(measurements, standardMeasurements);
      
      sizeComparisons[size] = {
        ...comparison,
        overallFit: this._calculateOverallFit(comparison.differences)
      };
    });

    // Find best fitting size
    const bestFit = this._findBestFittingSize(sizeComparisons);
    
    // Generate sizing recommendations
    const recommendations = this._generateSizingRecommendations(measurements, sizeComparisons, gender);

    return {
      comparisons: sizeComparisons,
      bestFit,
      recommendations,
      customFit: this._assessCustomFitNeed(sizeComparisons)
    };
  }

  /**
   * Get calibration history and statistics
   * @returns {Object} Calibration history data
   */
  getCalibrationHistory() {
    return this.lastCalibrationResults;
  }

  /**
   * Reset all calibration data
   */
  resetCalibration() {
    this.lastCalibrationResults = null;
    this.manualAdjustments = {};
  }

  // Private methods

  /**
   * Assess overall pose quality based on multiple factors
   * @param {Array} landmarks - Pose landmarks
   * @returns {Object} Pose quality assessment
   */
  _assessPoseQuality(landmarks) {
    const visibility = this._assessLandmarkVisibility(landmarks);
    const symmetry = this._assessBodySymmetry(landmarks);
    const angle = this._assessPoseAngle(landmarks);
    
    // Calculate overall quality score (weighted average)
    const overall = (visibility.score * 0.4 + symmetry.score * 0.3 + angle.score * 0.3);
    
    return {
      overall,
      visibility,
      symmetry,
      angle,
      level: this._getQualityLevel(overall)
    };
  }

  /**
   * Assess landmark visibility quality
   * @param {Array} landmarks - Pose landmarks
   * @returns {Object} Visibility assessment
   */
  _assessLandmarkVisibility(landmarks) {
    if (!landmarks || landmarks.length === 0) {
      return { score: 0, level: 'poor', details: 'No landmarks detected' };
    }

    const visibilityScores = landmarks.map(lm => lm.score || lm.visibility || 0);
    const averageVisibility = visibilityScores.reduce((sum, score) => sum + score, 0) / visibilityScores.length;
    
    const highQualityCount = visibilityScores.filter(score => score > POSE_QUALITY_FACTORS.VISIBILITY_GOOD).length;
    const qualityRatio = highQualityCount / landmarks.length;

    const score = (averageVisibility + qualityRatio) / 2;

    return {
      score,
      level: this._getQualityLevel(score),
      averageVisibility,
      highQualityRatio: qualityRatio,
      details: `${highQualityCount}/${landmarks.length} landmarks with high confidence`
    };
  }

  /**
   * Assess body symmetry in the pose
   * @param {Array} landmarks - Pose landmarks
   * @returns {Object} Symmetry assessment
   */
  _assessBodySymmetry(landmarks) {
    if (!landmarks || !Array.isArray(landmarks) || landmarks.length < 10) {
      return { score: 0.5, level: 'fair', details: 'Insufficient landmarks for symmetry assessment' };
    }

    // Define symmetric landmark pairs (left/right)
    const symmetricPairs = [
      ['left_shoulder', 'right_shoulder'],
      ['left_elbow', 'right_elbow'],
      ['left_wrist', 'right_wrist'],
      ['left_hip', 'right_hip'],
      ['left_knee', 'right_knee'],
      ['left_ankle', 'right_ankle']
    ];

    let symmetryScores = [];
    
    symmetricPairs.forEach(([leftName, rightName]) => {
      const leftLandmark = landmarks.find(lm => lm && lm.name === leftName);
      const rightLandmark = landmarks.find(lm => lm && lm.name === rightName);
      
      if (leftLandmark && rightLandmark && 
          typeof leftLandmark.y === 'number' && 
          typeof rightLandmark.y === 'number') {
        // Calculate symmetry based on y-coordinate difference (should be similar for symmetric pose)
        const yDifference = Math.abs(leftLandmark.y - rightLandmark.y);
        const imageHeight = 480; // Assume standard height, could be passed as parameter
        const normalizedDifference = yDifference / imageHeight;
        
        // Convert to symmetry score (lower difference = higher symmetry)
        const symmetryScore = Math.max(0, 1 - (normalizedDifference * 10));
        symmetryScores.push(symmetryScore);
      }
    });

    const averageSymmetry = symmetryScores.length > 0 
      ? symmetryScores.reduce((sum, score) => sum + score, 0) / symmetryScores.length
      : 0.5;

    return {
      score: averageSymmetry,
      level: this._getQualityLevel(averageSymmetry),
      pairCount: symmetryScores.length,
      details: `Assessed ${symmetryScores.length} symmetric pairs`
    };
  }

  /**
   * Assess pose angle (front-facing is ideal)
   * @param {Array} landmarks - Pose landmarks
   * @returns {Object} Angle assessment
   */
  _assessPoseAngle(landmarks) {
    if (!landmarks || !Array.isArray(landmarks) || landmarks.length < 4) {
      return { score: 0.5, level: 'fair', details: 'Insufficient landmarks for angle assessment' };
    }

    // Find shoulder landmarks to assess body angle
    const leftShoulder = landmarks.find(lm => lm && lm.name === 'left_shoulder');
    const rightShoulder = landmarks.find(lm => lm && lm.name === 'right_shoulder');
    
    if (!leftShoulder || !rightShoulder || 
        typeof leftShoulder.x !== 'number' || typeof leftShoulder.y !== 'number' ||
        typeof rightShoulder.x !== 'number' || typeof rightShoulder.y !== 'number') {
      return { score: 0.5, level: 'fair', details: 'Shoulder landmarks not detected or invalid' };
    }

    // Calculate shoulder line angle relative to horizontal
    const shoulderAngle = Math.atan2(
      rightShoulder.y - leftShoulder.y,
      rightShoulder.x - leftShoulder.x
    );
    
    // Convert to degrees and normalize (0 degrees = perfectly horizontal shoulders)
    const angleDegrees = Math.abs(shoulderAngle * 180 / Math.PI);
    const normalizedAngle = Math.min(angleDegrees, 45) / 45; // Cap at 45 degrees
    
    // Score is higher when angle is closer to 0 (horizontal shoulders)
    const score = 1 - normalizedAngle;

    return {
      score,
      level: this._getQualityLevel(score),
      angleDegrees,
      details: `Shoulder angle: ${angleDegrees.toFixed(1)}°`
    };
  }

  /**
   * Apply quality-based adjustments to measurements
   * @param {Object} measurements - Original measurements
   * @param {Object} poseQuality - Pose quality assessment
   * @returns {Object} Adjusted measurements
   */
  _applyQualityAdjustments(measurements, poseQuality) {
    const adjusted = {};
    const qualityLevel = poseQuality.level;

    Object.keys(measurements).forEach(measurementType => {
      if (measurementType.startsWith('_')) {
        // Skip metadata fields
        adjusted[measurementType] = measurements[measurementType];
        return;
      }

      const originalValue = measurements[measurementType];
      const adjustmentFactor = QUALITY_ADJUSTMENTS[measurementType]?.[qualityLevel] || 1.0;
      
      adjusted[measurementType] = originalValue * adjustmentFactor;
    });

    return adjusted;
  }

  /**
   * Apply manual adjustments to measurements
   * @param {Object} measurements - Measurements to adjust
   * @returns {Object} Measurements with manual adjustments applied
   */
  _applyManualAdjustments(measurements) {
    const adjusted = { ...measurements };

    Object.keys(this.manualAdjustments).forEach(measurementType => {
      if (adjusted[measurementType] !== undefined) {
        const adjustment = this.manualAdjustments[measurementType];
        adjusted[measurementType] += adjustment.value;
        
        // Ensure measurements stay within reasonable bounds
        adjusted[measurementType] = Math.max(10, Math.min(200, adjusted[measurementType]));
      }
    });

    return adjusted;
  }

  /**
   * Get quality level from score
   * @param {number} score - Quality score (0-1)
   * @returns {string} Quality level
   */
  _getQualityLevel(score) {
    if (score >= POSE_QUALITY_FACTORS.VISIBILITY_EXCELLENT) return 'excellent';
    if (score >= POSE_QUALITY_FACTORS.VISIBILITY_GOOD) return 'good';
    if (score >= POSE_QUALITY_FACTORS.VISIBILITY_FAIR) return 'fair';
    return 'poor';
  }

  /**
   * Get adjustment factors applied based on quality
   * @param {Object} poseQuality - Pose quality assessment
   * @returns {Object} Adjustment factors
   */
  _getAdjustmentFactors(poseQuality) {
    const factors = {};
    const qualityLevel = poseQuality.level;

    Object.keys(QUALITY_ADJUSTMENTS).forEach(measurementType => {
      factors[measurementType] = QUALITY_ADJUSTMENTS[measurementType][qualityLevel] || 1.0;
    });

    return factors;
  }

  /**
   * Get applied adjustments summary
   * @param {Object} original - Original measurements
   * @param {Object} final - Final measurements
   * @returns {Object} Adjustments summary
   */
  _getAppliedAdjustments(original, final) {
    const adjustments = {};

    Object.keys(original).forEach(measurementType => {
      if (!measurementType.startsWith('_') && final[measurementType] !== undefined) {
        const difference = final[measurementType] - original[measurementType];
        if (Math.abs(difference) > 0.1) { // Only report significant adjustments
          adjustments[measurementType] = {
            original: original[measurementType],
            final: final[measurementType],
            difference: difference,
            percentChange: ((difference / original[measurementType]) * 100)
          };
        }
      }
    });

    return adjustments;
  }

  /**
   * Get calibration recommendations based on pose quality
   * @param {Object} poseQuality - Pose quality assessment
   * @returns {Array} Recommendations
   */
  _getCalibrationRecommendations(poseQuality) {
    const recommendations = [];

    if (poseQuality.overall < 0.7) {
      recommendations.push('Consider retaking the photo with better lighting and pose visibility');
    }

    if (poseQuality.visibility.score < 0.7) {
      recommendations.push('Ensure all body parts are clearly visible in the photo');
    }

    if (poseQuality.symmetry.score < 0.7) {
      recommendations.push('Try to stand more symmetrically with both sides of your body equally visible');
    }

    if (poseQuality.angle.score < 0.7) {
      recommendations.push('Face the camera more directly for better measurement accuracy');
    }

    if (recommendations.length === 0) {
      recommendations.push('Measurements look accurate based on pose quality');
    }

    return recommendations;
  }

  /**
   * Compare user measurements with standard measurements
   * @param {Object} userMeasurements - User's measurements
   * @param {Object} standardMeasurements - Standard size measurements
   * @returns {Object} Comparison results
   */
  _compareMeasurements(userMeasurements, standardMeasurements) {
    const differences = {};
    const percentDifferences = {};

    Object.keys(standardMeasurements).forEach(measurementType => {
      if (userMeasurements[measurementType] !== undefined) {
        const userValue = userMeasurements[measurementType];
        const standardValue = standardMeasurements[measurementType];
        
        differences[measurementType] = userValue - standardValue;
        percentDifferences[measurementType] = ((userValue - standardValue) / standardValue) * 100;
      }
    });

    return {
      differences,
      percentDifferences,
      totalDeviation: Object.values(differences).reduce((sum, diff) => sum + Math.abs(diff), 0)
    };
  }

  /**
   * Calculate overall fit score for a size
   * @param {Object} differences - Measurement differences
   * @returns {number} Fit score (lower is better)
   */
  _calculateOverallFit(differences) {
    const weights = {
      chest: 0.3,
      waist: 0.25,
      hips: 0.25,
      shoulderWidth: 0.1,
      armLength: 0.05,
      legLength: 0.05
    };

    let weightedScore = 0;
    let totalWeight = 0;

    Object.keys(differences).forEach(measurementType => {
      const weight = weights[measurementType] || 0.1;
      const absDifference = Math.abs(differences[measurementType]);
      
      weightedScore += absDifference * weight;
      totalWeight += weight;
    });

    return totalWeight > 0 ? weightedScore / totalWeight : 999;
  }

  /**
   * Find the best fitting standard size
   * @param {Object} sizeComparisons - Size comparison results
   * @returns {Object} Best fit information
   */
  _findBestFittingSize(sizeComparisons) {
    let bestSize = null;
    let bestScore = Infinity;

    Object.keys(sizeComparisons).forEach(size => {
      const fitScore = sizeComparisons[size].overallFit;
      if (fitScore < bestScore) {
        bestScore = fitScore;
        bestSize = size;
      }
    });

    return {
      size: bestSize,
      fitScore: bestScore,
      confidence: this._calculateFitConfidence(bestScore)
    };
  }

  /**
   * Calculate fit confidence based on fit score
   * @param {number} fitScore - Overall fit score
   * @returns {string} Confidence level
   */
  _calculateFitConfidence(fitScore) {
    if (fitScore < 2) return 'high';
    if (fitScore < 5) return 'medium';
    return 'low';
  }

  /**
   * Generate sizing recommendations
   * @param {Object} measurements - User measurements
   * @param {Object} sizeComparisons - Size comparisons
   * @param {string} gender - Gender for sizing
   * @returns {Array} Sizing recommendations
   */
  _generateSizingRecommendations(measurements, sizeComparisons, gender) {
    const recommendations = [];
    const bestFit = this._findBestFittingSize(sizeComparisons);

    recommendations.push(`Best overall fit: Size ${bestFit.size} (${bestFit.confidence} confidence)`);

    // Check for specific fit issues
    const bestSizeComparison = sizeComparisons[bestFit.size];
    
    Object.keys(bestSizeComparison.differences).forEach(measurementType => {
      const difference = bestSizeComparison.differences[measurementType];
      const percentDiff = bestSizeComparison.percentDifferences[measurementType];
      
      if (Math.abs(percentDiff) > 10) { // Significant difference
        const direction = difference > 0 ? 'larger' : 'smaller';
        recommendations.push(
          `Your ${measurementType} is ${Math.abs(percentDiff).toFixed(1)}% ${direction} than standard size ${bestFit.size}`
        );
      }
    });

    // Custom fit recommendation
    if (bestFit.fitScore > 5) {
      recommendations.push('Consider custom tailoring for the best fit');
    }

    return recommendations;
  }

  /**
   * Assess if custom fit is needed
   * @param {Object} sizeComparisons - Size comparisons
   * @returns {Object} Custom fit assessment
   */
  _assessCustomFitNeed(sizeComparisons) {
    const bestFit = this._findBestFittingSize(sizeComparisons);
    const needsCustomFit = bestFit.fitScore > 5;
    
    const reasons = [];
    if (needsCustomFit) {
      const bestSizeComparison = sizeComparisons[bestFit.size];
      
      Object.keys(bestSizeComparison.percentDifferences).forEach(measurementType => {
        const percentDiff = Math.abs(bestSizeComparison.percentDifferences[measurementType]);
        if (percentDiff > 15) {
          reasons.push(`${measurementType}: ${percentDiff.toFixed(1)}% difference from standard`);
        }
      });
    }

    return {
      needed: needsCustomFit,
      confidence: bestFit.confidence,
      reasons,
      recommendation: needsCustomFit 
        ? 'Custom tailoring recommended for optimal fit'
        : 'Standard sizing should provide good fit'
    };
  }
}

export default MeasurementCalibrator;
export { STANDARD_SIZING, POSE_QUALITY_FACTORS, QUALITY_ADJUSTMENTS };