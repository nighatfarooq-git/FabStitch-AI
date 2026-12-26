/**
 * Tests for MeasurementCalculator
 */

import MeasurementCalculator from '../MeasurementCalculator';

// Mock pose landmarks data (typical MoveNet output format)
const mockLandmarks = [
  { name: 'nose', x: 250, y: 50, score: 0.9 },
  { name: 'left_eye', x: 240, y: 45, score: 0.85 },
  { name: 'right_eye', x: 260, y: 45, score: 0.85 },
  { name: 'left_shoulder', x: 200, y: 150, score: 0.9 },
  { name: 'right_shoulder', x: 300, y: 150, score: 0.9 },
  { name: 'left_elbow', x: 180, y: 200, score: 0.8 },
  { name: 'right_elbow', x: 320, y: 200, score: 0.8 },
  { name: 'left_wrist', x: 160, y: 250, score: 0.75 },
  { name: 'right_wrist', x: 340, y: 250, score: 0.75 },
  { name: 'left_hip', x: 220, y: 300, score: 0.9 },
  { name: 'right_hip', x: 280, y: 300, score: 0.9 },
  { name: 'left_knee', x: 210, y: 400, score: 0.85 },
  { name: 'right_knee', x: 290, y: 400, score: 0.85 },
  { name: 'left_ankle', x: 200, y: 500, score: 0.8 },
  { name: 'right_ankle', x: 300, y: 500, score: 0.8 }
];

describe('MeasurementCalculator', () => {
  let calculator;

  beforeEach(() => {
    calculator = new MeasurementCalculator();
  });

  describe('calculateMeasurements', () => {
    test('should calculate measurements successfully with valid landmarks', () => {
      const userHeight = 175; // cm
      const imageWidth = 500;
      const imageHeight = 600;

      const result = calculator.calculateMeasurements(
        mockLandmarks,
        userHeight,
        imageWidth,
        imageHeight
      );

      expect(result).toBeDefined();
      expect(result.measurements).toBeDefined();
      expect(result.scaleFactor).toBeGreaterThan(0);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.metadata).toBeDefined();

      // Check that all expected measurements are present
      const measurements = result.measurements;
      expect(measurements.chest).toBeGreaterThan(0);
      expect(measurements.waist).toBeGreaterThan(0);
      expect(measurements.hips).toBeGreaterThan(0);
      expect(measurements.shoulderWidth).toBeGreaterThan(0);
      expect(measurements.armLength).toBeGreaterThan(0);
      expect(measurements.legLength).toBeGreaterThan(0);
      expect(measurements.neckCircumference).toBeGreaterThan(0);
      expect(measurements.bicep).toBeGreaterThan(0);
    });

    test('should handle insufficient landmarks gracefully', () => {
      const incompleteLandmarks = [
        { name: 'nose', x: 250, y: 50, score: 0.9 },
        { name: 'left_shoulder', x: 200, y: 150, score: 0.9 }
      ];

      expect(() => {
        calculator.calculateMeasurements(
          incompleteLandmarks,
          175,
          500,
          600
        );
      }).toThrow('Unable to calculate scale factor');
    });

    test('should validate measurements within reasonable ranges', () => {
      const result = calculator.calculateMeasurements(
        mockLandmarks,
        175,
        500,
        600
      );

      const measurements = result.measurements;
      
      // Check measurements are within reasonable ranges for a 175cm person
      expect(measurements.chest).toBeGreaterThanOrEqual(70);
      expect(measurements.chest).toBeLessThanOrEqual(150);
      
      expect(measurements.waist).toBeGreaterThanOrEqual(60);
      expect(measurements.waist).toBeLessThanOrEqual(130);
      
      expect(measurements.shoulderWidth).toBeGreaterThanOrEqual(30);
      expect(measurements.shoulderWidth).toBeLessThanOrEqual(60);
      
      expect(measurements.armLength).toBeGreaterThanOrEqual(50);
      expect(measurements.armLength).toBeLessThanOrEqual(90);
      
      expect(measurements.legLength).toBeGreaterThanOrEqual(70);
      expect(measurements.legLength).toBeLessThanOrEqual(120);
    });

    test('should include metadata about the calculation', () => {
      const result = calculator.calculateMeasurements(
        mockLandmarks,
        175,
        500,
        600
      );

      expect(result.metadata.imageWidth).toBe(500);
      expect(result.metadata.imageHeight).toBe(600);
      expect(result.metadata.userHeight).toBe(175);
      expect(result.metadata.landmarkCount).toBe(mockLandmarks.length);
      expect(result.metadata.highConfidenceLandmarks).toBeGreaterThan(0);
    });
  });

  describe('_createKeypointMap', () => {
    test('should filter landmarks by confidence threshold', () => {
      const landmarksWithLowConfidence = [
        { name: 'nose', x: 250, y: 50, score: 0.9 },
        { name: 'left_eye', x: 240, y: 45, score: 0.5 }, // Low confidence
        { name: 'right_eye', x: 260, y: 45, score: 0.85 }
      ];

      const keypointMap = calculator._createKeypointMap(landmarksWithLowConfidence);
      
      expect(keypointMap.nose).toBeDefined();
      expect(keypointMap.left_eye).toBeUndefined(); // Should be filtered out
      expect(keypointMap.right_eye).toBeDefined();
    });
  });

  describe('_calculateDistance', () => {
    test('should calculate Euclidean distance correctly', () => {
      const point1 = { x: 0, y: 0 };
      const point2 = { x: 3, y: 4 };
      
      const distance = calculator._calculateDistance(point1, point2);
      expect(distance).toBe(5); // 3-4-5 triangle
    });

    test('should handle null points', () => {
      const distance = calculator._calculateDistance(null, { x: 3, y: 4 });
      expect(distance).toBe(0);
    });
  });

  describe('_calculateOverallConfidence', () => {
    test('should calculate average confidence correctly', () => {
      calculator.landmarks = {
        nose: { score: 0.9 },
        left_shoulder: { score: 0.8 },
        right_shoulder: { score: 0.7 }
      };

      const confidence = calculator._calculateOverallConfidence();
      expect(confidence).toBeCloseTo(0.8, 2);
    });

    test('should return 0 for empty landmarks', () => {
      calculator.landmarks = {};
      const confidence = calculator._calculateOverallConfidence();
      expect(confidence).toBe(0);
    });
  });
});