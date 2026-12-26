/**
 * Tests for MeasurementValidator
 * Validates measurement quality checks, outlier detection, and confidence scoring
 */

import MeasurementValidator, { ANATOMICAL_RATIOS, MEASUREMENT_RANGES } from '../MeasurementValidator';

describe('MeasurementValidator', () => {
  let validator;

  beforeEach(() => {
    validator = new MeasurementValidator();
  });

  describe('validateMeasurements', () => {
    const mockGoodMeasurements = {
      chest: 100,
      waist: 85,
      hips: 95,
      shoulderWidth: 45,
      armLength: 70,
      legLength: 90,
      neckCircumference: 38,
      bicep: 30
    };

    const mockGoodLandmarks = [
      { name: 'left_shoulder', score: 0.9, x: 100, y: 50 },
      { name: 'right_shoulder', score: 0.9, x: 200, y: 50 },
      { name: 'left_hip', score: 0.8, x: 120, y: 150 },
      { name: 'right_hip', score: 0.8, x: 180, y: 150 },
      { name: 'left_ankle', score: 0.85, x: 130, y: 300 },
      { name: 'right_ankle', score: 0.85, x: 170, y: 300 },
      { name: 'left_elbow', score: 0.75, x: 80, y: 100 },
      { name: 'right_elbow', score: 0.75, x: 220, y: 100 },
      { name: 'left_wrist', score: 0.7, x: 60, y: 140 },
      { name: 'right_wrist', score: 0.7, x: 240, y: 140 },
      { name: 'left_knee', score: 0.8, x: 125, y: 220 },
      { name: 'right_knee', score: 0.8, x: 175, y: 220 },
      { name: 'nose', score: 0.95, x: 150, y: 20 }
    ];

    const userHeight = 175;
    const mockMetadata = {
      imageWidth: 300,
      imageHeight: 400,
      landmarkCount: 13
    };

    it('should validate good measurements successfully', () => {
      const result = validator.validateMeasurements(
        mockGoodMeasurements,
        userHeight,
        mockGoodLandmarks,
        mockMetadata
      );

      expect(result.isValid).toBe(true);
      expect(result.overallConfidence).toBeGreaterThan(0.7);
      expect(result.qualityScore).toBeGreaterThan(0.7);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect anatomical inconsistencies', () => {
      const badMeasurements = {
        ...mockGoodMeasurements,
        chest: 70, // Too small relative to waist
        waist: 100 // Too large relative to chest
      };

      const result = validator.validateMeasurements(
        badMeasurements,
        userHeight,
        mockGoodLandmarks,
        mockMetadata
      );

      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.details.anatomicalConsistency.score).toBeLessThan(0.9);
      expect(result.warnings.some(w => w.includes('Chest-to-waist ratio'))).toBe(true);
    });

    it('should detect extreme outliers', () => {
      const outlierMeasurements = {
        ...mockGoodMeasurements,
        chest: 200, // Extremely large
        waist: 30   // Extremely small
      };

      const result = validator.validateMeasurements(
        outlierMeasurements,
        userHeight,
        mockGoodLandmarks,
        mockMetadata
      );

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.details.outlierDetection.outliers.length).toBeGreaterThan(0);
      expect(result.isValid).toBe(false);
    });

    it('should handle low-confidence landmarks', () => {
      const lowConfidenceLandmarks = mockGoodLandmarks.map(lm => ({
        ...lm,
        score: 0.4 // Low confidence
      }));

      const result = validator.validateMeasurements(
        mockGoodMeasurements,
        userHeight,
        lowConfidenceLandmarks,
        mockMetadata
      );

      expect(result.details.landmarkQuality.score).toBeLessThan(0.6);
      expect(result.warnings.some(w => w.includes('Low average landmark confidence'))).toBe(true);
    });

    it('should handle missing landmarks', () => {
      const incompleteLandmarks = mockGoodLandmarks.slice(0, 5); // Only first 5 landmarks

      const result = validator.validateMeasurements(
        mockGoodMeasurements,
        userHeight,
        incompleteLandmarks,
        mockMetadata
      );

      expect(result.details.poseCompleteness.score).toBeLessThan(0.8);
      expect(result.details.poseCompleteness.completeness.missing.length).toBeGreaterThan(0);
    });

    it('should handle empty landmarks array', () => {
      const result = validator.validateMeasurements(
        mockGoodMeasurements,
        userHeight,
        [],
        mockMetadata
      );

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle validation errors gracefully', () => {
      const result = validator.validateMeasurements(
        null, // Invalid measurements
        userHeight,
        mockGoodLandmarks,
        mockMetadata
      );

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      // Don't check exact confidence value since landmarks still contribute
    });
  });

  describe('_validateAnatomicalConsistency', () => {
    it('should validate normal body proportions', () => {
      const measurements = {
        chest: 100,
        waist: 85,
        hips: 95,
        armLength: 70,
        legLength: 90
      };
      const userHeight = 175;

      const result = validator._validateAnatomicalConsistency(measurements, userHeight);

      expect(result.score).toBeGreaterThan(0.8);
      expect(result.ratioChecks.chestToWaist.isValid).toBe(true);
      expect(result.ratioChecks.waistToHip.isValid).toBe(true);
    });

    it('should detect invalid chest-to-waist ratio', () => {
      const measurements = {
        chest: 80,
        waist: 100 // Waist larger than chest - unusual
      };
      const userHeight = 175;

      const result = validator._validateAnatomicalConsistency(measurements, userHeight);

      expect(result.score).toBeLessThan(1.0);
      expect(result.ratioChecks.chestToWaist.isValid).toBe(false);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should validate arm-to-height ratio', () => {
      const measurements = {
        armLength: 73 // Normal arm length for 175cm height
      };
      const userHeight = 175;

      const result = validator._validateAnatomicalConsistency(measurements, userHeight);

      expect(result.ratioChecks.armToHeight.isValid).toBe(true);
    });

    it('should detect invalid arm-to-height ratio', () => {
      const measurements = {
        armLength: 120 // Too long for 175cm height
      };
      const userHeight = 175;

      const result = validator._validateAnatomicalConsistency(measurements, userHeight);

      expect(result.ratioChecks.armToHeight.isValid).toBe(false);
      expect(result.warnings.some(w => w.includes('Arm-to-height ratio'))).toBe(true);
    });
  });

  describe('_detectOutliers', () => {
    it('should not detect outliers in normal measurements', () => {
      const measurements = {
        chest: 100,
        waist: 85,
        hips: 95,
        shoulderWidth: 45,
        armLength: 70,
        legLength: 90
      };
      const userHeight = 175;

      const result = validator._detectOutliers(measurements, userHeight);

      expect(result.score).toBe(1.0);
      expect(result.outliers).toHaveLength(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect extreme outliers', () => {
      const measurements = {
        chest: 200, // Extremely large
        waist: 30,  // Extremely small
        hips: 95
      };
      const userHeight = 175;

      const result = validator._detectOutliers(measurements, userHeight);

      expect(result.score).toBeLessThan(0.5);
      expect(result.outliers.length).toBeGreaterThan(0);
      expect(result.errors.length).toBeGreaterThan(0);
      
      const extremeOutliers = result.outliers.filter(o => o.severity === 'extreme');
      expect(extremeOutliers.length).toBeGreaterThan(0);
    });

    it('should detect moderate outliers', () => {
      const measurements = {
        chest: 125, // Outside typical range but within absolute range
        waist: 65,  // Outside typical range but within absolute range
        hips: 95
      };
      const userHeight = 175;

      const result = validator._detectOutliers(measurements, userHeight);

      expect(result.score).toBeLessThan(1.0);
      expect(result.outliers.length).toBeGreaterThan(0);
      expect(result.warnings.length).toBeGreaterThan(0);
      
      const moderateOutliers = result.outliers.filter(o => o.severity === 'moderate');
      expect(moderateOutliers.length).toBeGreaterThan(0);
    });

    it('should handle statistical outlier detection', () => {
      const measurements = {
        chest: 100,
        waist: 85,
        hips: 95,
        shoulderWidth: 45,
        armLength: 70,
        legLength: 90,
        neckCircumference: 38,
        bicep: 200 // Statistical outlier - much larger than other measurements
      };
      const userHeight = 175;

      const result = validator._detectOutliers(measurements, userHeight);

      // Should detect either extreme outlier or statistical outlier
      const hasOutlier = result.outliers.some(o => 
        o.severity === 'statistical' || o.severity === 'extreme'
      );
      expect(hasOutlier).toBe(true);
    });
  });

  describe('_assessLandmarkQuality', () => {
    it('should assess high-quality landmarks', () => {
      const landmarks = [
        { name: 'left_shoulder', score: 0.9 },
        { name: 'right_shoulder', score: 0.95 },
        { name: 'left_hip', score: 0.85 },
        { name: 'right_hip', score: 0.88 }
      ];

      const result = validator._assessLandmarkQuality(landmarks);

      expect(result.score).toBeGreaterThan(0.8);
      expect(result.landmarkStats.highConfidence).toBe(4);
      expect(result.landmarkStats.averageConfidence).toBeGreaterThan(0.85);
    });

    it('should assess low-quality landmarks', () => {
      const landmarks = [
        { name: 'left_shoulder', score: 0.4 },
        { name: 'right_shoulder', score: 0.3 },
        { name: 'left_hip', score: 0.5 },
        { name: 'right_hip', score: 0.2 }
      ];

      const result = validator._assessLandmarkQuality(landmarks);

      expect(result.score).toBeLessThan(0.5);
      expect(result.landmarkStats.lowConfidence).toBe(4);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should handle empty landmarks', () => {
      const result = validator._assessLandmarkQuality([]);

      expect(result.score).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('_assessPoseCompleteness', () => {
    it('should assess complete pose', () => {
      const completeLandmarks = [
        { name: 'left_shoulder', score: 0.9 },
        { name: 'right_shoulder', score: 0.9 },
        { name: 'left_hip', score: 0.8 },
        { name: 'right_hip', score: 0.8 },
        { name: 'left_ankle', score: 0.85 },
        { name: 'right_ankle', score: 0.85 },
        { name: 'left_elbow', score: 0.75 },
        { name: 'right_elbow', score: 0.75 },
        { name: 'left_wrist', score: 0.7 },
        { name: 'right_wrist', score: 0.7 },
        { name: 'left_knee', score: 0.8 },
        { name: 'right_knee', score: 0.8 },
        { name: 'nose', score: 0.95 }
      ];

      const result = validator._assessPoseCompleteness(completeLandmarks);

      expect(result.score).toBe(1.0);
      expect(result.completeness.missing).toHaveLength(0);
    });

    it('should assess incomplete pose', () => {
      const incompleteLandmarks = [
        { name: 'left_shoulder', score: 0.9 },
        { name: 'right_shoulder', score: 0.9 },
        { name: 'nose', score: 0.95 }
        // Missing many key landmarks
      ];

      const result = validator._assessPoseCompleteness(incompleteLandmarks);

      expect(result.score).toBeLessThan(0.5);
      expect(result.completeness.missing.length).toBeGreaterThan(5);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should penalize missing critical landmarks', () => {
      const landmarksWithoutCritical = [
        { name: 'left_elbow', score: 0.75 },
        { name: 'right_elbow', score: 0.75 },
        { name: 'left_wrist', score: 0.7 },
        { name: 'right_wrist', score: 0.7 },
        { name: 'nose', score: 0.95 }
        // Missing shoulders and hips (critical)
      ];

      const result = validator._assessPoseCompleteness(landmarksWithoutCritical);

      expect(result.score).toBeLessThan(0.4); // Heavily penalized
      expect(result.warnings.some(w => w.includes('Missing critical landmarks'))).toBe(true);
    });
  });

  describe('getQualityRecommendations', () => {
    it('should provide recommendations for low-quality measurements', () => {
      const badMeasurements = {
        chest: 200, // Extreme outlier
        waist: 30   // Extreme outlier
      };
      const lowQualityLandmarks = [
        { name: 'left_shoulder', score: 0.3 },
        { name: 'right_shoulder', score: 0.4 }
      ];

      validator.validateMeasurements(badMeasurements, 175, lowQualityLandmarks, {});
      const recommendations = validator.getQualityRecommendations();

      expect(recommendations.length).toBeGreaterThan(0);
      expect(recommendations.some(r => r.includes('lighting'))).toBe(true);
    });

    it('should provide positive feedback for good measurements', () => {
      const goodMeasurements = {
        chest: 100,
        waist: 85,
        hips: 95
      };
      const goodLandmarks = [
        { name: 'left_shoulder', score: 0.9 },
        { name: 'right_shoulder', score: 0.9 },
        { name: 'left_hip', score: 0.8 },
        { name: 'right_hip', score: 0.8 },
        { name: 'left_ankle', score: 0.85 },
        { name: 'right_ankle', score: 0.85 },
        { name: 'left_elbow', score: 0.75 },
        { name: 'right_elbow', score: 0.75 },
        { name: 'left_wrist', score: 0.7 },
        { name: 'right_wrist', score: 0.7 },
        { name: 'left_knee', score: 0.8 },
        { name: 'right_knee', score: 0.8 },
        { name: 'nose', score: 0.95 }
      ];

      validator.validateMeasurements(goodMeasurements, 175, goodLandmarks, {});
      const recommendations = validator.getQualityRecommendations();

      expect(recommendations.some(r => r.includes('good') || r.includes('passed'))).toBe(true);
    });

    it('should handle no validation results', () => {
      const recommendations = validator.getQualityRecommendations();

      expect(recommendations).toEqual(['No validation results available']);
    });
  });

  describe('_calculateStatistics', () => {
    it('should calculate correct statistics', () => {
      const values = [10, 20, 30, 40, 50];
      const stats = validator._calculateStatistics(values);

      expect(stats.mean).toBe(30);
      expect(stats.min).toBe(10);
      expect(stats.max).toBe(50);
      expect(stats.count).toBe(5);
      expect(stats.stdDev).toBeCloseTo(14.14, 1);
    });
  });
});