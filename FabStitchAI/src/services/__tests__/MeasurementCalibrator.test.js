/**
 * Tests for MeasurementCalibrator service
 */

import MeasurementCalibrator, { STANDARD_SIZING, POSE_QUALITY_FACTORS } from '../MeasurementCalibrator';

// Mock measurement data
const mockMeasurements = {
  chest: 95,
  waist: 82,
  hips: 98,
  shoulderWidth: 45,
  armLength: 64,
  legLength: 84,
  neckCircumference: 38,
  bicep: 32
};

// Mock landmarks with varying confidence scores
const mockLandmarks = [
  { name: 'nose', x: 240, y: 50, score: 0.9 },
  { name: 'left_shoulder', x: 200, y: 120, score: 0.85 },
  { name: 'right_shoulder', x: 280, y: 125, score: 0.88 },
  { name: 'left_elbow', x: 180, y: 180, score: 0.75 },
  { name: 'right_elbow', x: 300, y: 185, score: 0.78 },
  { name: 'left_wrist', x: 160, y: 240, score: 0.7 },
  { name: 'right_wrist', x: 320, y: 245, score: 0.72 },
  { name: 'left_hip', x: 210, y: 280, score: 0.82 },
  { name: 'right_hip', x: 270, y: 285, score: 0.84 },
  { name: 'left_knee', x: 205, y: 360, score: 0.8 },
  { name: 'right_knee', x: 275, y: 365, score: 0.83 },
  { name: 'left_ankle', x: 200, y: 440, score: 0.75 },
  { name: 'right_ankle', x: 280, y: 445, score: 0.77 }
];

describe('MeasurementCalibrator', () => {
  let calibrator;

  beforeEach(() => {
    calibrator = new MeasurementCalibrator();
  });

  describe('calibrateMeasurements', () => {
    test('should calibrate measurements based on pose quality', () => {
      const result = calibrator.calibrateMeasurements(mockMeasurements, mockLandmarks);

      expect(result).toHaveProperty('measurements');
      expect(result).toHaveProperty('poseQuality');
      expect(result).toHaveProperty('calibrationInfo');
      
      // Check that measurements are adjusted (may be different from original due to quality adjustments)
      expect(result.measurements.chest).toBeGreaterThan(0);
      expect(result.poseQuality.overall).toBeGreaterThan(0);
      expect(result.poseQuality.overall).toBeLessThanOrEqual(1);
    });

    test('should assess pose quality correctly', () => {
      const result = calibrator.calibrateMeasurements(mockMeasurements, mockLandmarks);
      const { poseQuality } = result;

      expect(poseQuality).toHaveProperty('overall');
      expect(poseQuality).toHaveProperty('visibility');
      expect(poseQuality).toHaveProperty('symmetry');
      expect(poseQuality).toHaveProperty('angle');
      expect(poseQuality).toHaveProperty('level');

      expect(['excellent', 'good', 'fair', 'poor']).toContain(poseQuality.level);
    });

    test('should provide calibration recommendations', () => {
      const result = calibrator.calibrateMeasurements(mockMeasurements, mockLandmarks);
      
      expect(result.calibrationInfo).toHaveProperty('recommendations');
      expect(Array.isArray(result.calibrationInfo.recommendations)).toBe(true);
      expect(result.calibrationInfo.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('manual adjustments', () => {
    test('should set and apply manual adjustments', () => {
      // Set manual adjustment
      calibrator.setManualAdjustment('chest', 2.5, 'Prefer looser fit');
      
      const result = calibrator.calibrateMeasurements(mockMeasurements, mockLandmarks);
      
      // Check that manual adjustment was applied (accounting for quality adjustments)
      expect(result.measurements.chest).toBeGreaterThan(mockMeasurements.chest + 2.0);
    });

    test('should get manual adjustments', () => {
      calibrator.setManualAdjustment('waist', -1.5, 'Too loose');
      calibrator.setManualAdjustment('chest', 2.0, 'Better fit');
      
      const adjustments = calibrator.getManualAdjustments();
      
      expect(adjustments).toHaveProperty('waist');
      expect(adjustments).toHaveProperty('chest');
      expect(adjustments.waist.value).toBe(-1.5);
      expect(adjustments.chest.value).toBe(2.0);
    });

    test('should remove manual adjustments', () => {
      calibrator.setManualAdjustment('chest', 2.5, 'Test');
      calibrator.removeManualAdjustment('chest');
      
      const adjustments = calibrator.getManualAdjustments();
      expect(adjustments).not.toHaveProperty('chest');
    });
  });

  describe('standard sizing comparison', () => {
    test('should compare with men\'s standard sizing', () => {
      const comparison = calibrator.compareWithStandardSizing(mockMeasurements, 'men');
      
      expect(comparison).toHaveProperty('comparisons');
      expect(comparison).toHaveProperty('bestFit');
      expect(comparison).toHaveProperty('recommendations');
      expect(comparison).toHaveProperty('customFit');

      // Check that all standard sizes are compared
      const standardSizes = Object.keys(STANDARD_SIZING.men);
      standardSizes.forEach(size => {
        expect(comparison.comparisons).toHaveProperty(size);
      });
    });

    test('should compare with women\'s standard sizing', () => {
      const comparison = calibrator.compareWithStandardSizing(mockMeasurements, 'women');
      
      expect(comparison).toHaveProperty('comparisons');
      expect(comparison.bestFit).toHaveProperty('size');
      expect(comparison.bestFit).toHaveProperty('confidence');
      
      // Check confidence levels
      expect(['high', 'medium', 'low']).toContain(comparison.bestFit.confidence);
    });

    test('should throw error for invalid gender', () => {
      expect(() => {
        calibrator.compareWithStandardSizing(mockMeasurements, 'invalid');
      }).toThrow('Invalid gender');
    });

    test('should find best fitting size', () => {
      const comparison = calibrator.compareWithStandardSizing(mockMeasurements, 'men');
      
      expect(comparison.bestFit.size).toBeDefined();
      expect(comparison.bestFit.fitScore).toBeGreaterThanOrEqual(0);
      expect(comparison.bestFit.confidence).toBeDefined();
    });

    test('should assess custom fit need', () => {
      const comparison = calibrator.compareWithStandardSizing(mockMeasurements, 'men');
      
      expect(comparison.customFit).toHaveProperty('needed');
      expect(comparison.customFit).toHaveProperty('recommendation');
      expect(typeof comparison.customFit.needed).toBe('boolean');
    });

    test('should provide sizing recommendations', () => {
      const comparison = calibrator.compareWithStandardSizing(mockMeasurements, 'men');
      
      expect(Array.isArray(comparison.recommendations)).toBe(true);
      expect(comparison.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('pose quality assessment', () => {
    test('should handle poor quality landmarks', () => {
      const poorLandmarks = mockLandmarks.map(lm => ({
        ...lm,
        score: 0.3 // Low confidence
      }));

      const result = calibrator.calibrateMeasurements(mockMeasurements, poorLandmarks);
      
      expect(['poor', 'fair']).toContain(result.poseQuality.level);
      expect(result.calibrationInfo.recommendations.length).toBeGreaterThan(0);
    });

    test('should handle excellent quality landmarks', () => {
      const excellentLandmarks = mockLandmarks.map(lm => ({
        ...lm,
        score: 0.95 // High confidence
      }));

      const result = calibrator.calibrateMeasurements(mockMeasurements, excellentLandmarks);
      
      expect(result.poseQuality.level).toBe('excellent');
    });

    test('should assess symmetry correctly', () => {
      // Create asymmetric landmarks
      const asymmetricLandmarks = [...mockLandmarks];
      asymmetricLandmarks.find(lm => lm.name === 'left_shoulder').y = 100;
      asymmetricLandmarks.find(lm => lm.name === 'right_shoulder').y = 150; // 50px difference

      const result = calibrator.calibrateMeasurements(mockMeasurements, asymmetricLandmarks);
      
      expect(result.poseQuality.symmetry.score).toBeLessThan(0.9);
    });
  });

  describe('calibration history', () => {
    test('should store calibration history', () => {
      calibrator.calibrateMeasurements(mockMeasurements, mockLandmarks);
      
      const history = calibrator.getCalibrationHistory();
      
      expect(history).toHaveProperty('original');
      expect(history).toHaveProperty('adjusted');
      expect(history).toHaveProperty('final');
      expect(history).toHaveProperty('poseQuality');
      expect(history).toHaveProperty('timestamp');
    });

    test('should reset calibration data', () => {
      calibrator.calibrateMeasurements(mockMeasurements, mockLandmarks);
      calibrator.setManualAdjustment('chest', 2.0, 'Test');
      
      calibrator.resetCalibration();
      
      expect(calibrator.getCalibrationHistory()).toBeNull();
      expect(Object.keys(calibrator.getManualAdjustments())).toHaveLength(0);
    });
  });

  describe('edge cases', () => {
    test('should handle empty landmarks array', () => {
      expect(() => {
        calibrator.calibrateMeasurements(mockMeasurements, []);
      }).not.toThrow();
    });

    test('should handle missing measurement types', () => {
      const incompleteMeasurements = {
        chest: 95,
        waist: 82
        // Missing other measurements
      };

      const result = calibrator.calibrateMeasurements(incompleteMeasurements, mockLandmarks);
      
      expect(result.measurements).toHaveProperty('chest');
      expect(result.measurements).toHaveProperty('waist');
    });

    test('should clamp extreme manual adjustments', () => {
      calibrator.setManualAdjustment('chest', 100, 'Extreme adjustment'); // Very large adjustment
      
      const result = calibrator.calibrateMeasurements(mockMeasurements, mockLandmarks);
      
      // Should be clamped to reasonable bounds (max 200cm)
      expect(result.measurements.chest).toBeLessThanOrEqual(200);
      expect(result.measurements.chest).toBeGreaterThanOrEqual(10);
    });
  });
});

describe('STANDARD_SIZING constants', () => {
  test('should have valid men\'s sizing data', () => {
    expect(STANDARD_SIZING.men).toBeDefined();
    expect(Object.keys(STANDARD_SIZING.men)).toContain('M');
    expect(STANDARD_SIZING.men.M).toHaveProperty('chest');
    expect(STANDARD_SIZING.men.M).toHaveProperty('waist');
  });

  test('should have valid women\'s sizing data', () => {
    expect(STANDARD_SIZING.women).toBeDefined();
    expect(Object.keys(STANDARD_SIZING.women)).toContain('M');
    expect(STANDARD_SIZING.women.M).toHaveProperty('chest');
    expect(STANDARD_SIZING.women.M).toHaveProperty('waist');
  });
});

describe('POSE_QUALITY_FACTORS constants', () => {
  test('should have valid quality thresholds', () => {
    expect(POSE_QUALITY_FACTORS.VISIBILITY_EXCELLENT).toBeGreaterThan(POSE_QUALITY_FACTORS.VISIBILITY_GOOD);
    expect(POSE_QUALITY_FACTORS.VISIBILITY_GOOD).toBeGreaterThan(POSE_QUALITY_FACTORS.VISIBILITY_FAIR);
    expect(POSE_QUALITY_FACTORS.VISIBILITY_FAIR).toBeGreaterThan(POSE_QUALITY_FACTORS.VISIBILITY_POOR);
  });
});