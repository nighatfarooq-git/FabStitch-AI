/**
 * Height Validation Integration Tests
 * Tests integration between height validation and measurement system
 */

import {
  validateHeight,
  convertHeight,
  sanitizeHeightInput,
  validateHeightForMeasurement,
  isValidHeightRange,
  getHeightCategory,
  formatHeight
} from '../src/utils/heightValidation';

describe('Height Validation Integration', () => {
  describe('Measurement System Integration', () => {
    it('should provide height in cm for measurement calculations', () => {
      const cmResult = validateHeight('170', 'cm');
      const inchesResult = validateHeight('67', 'inches');
      
      expect(cmResult.heightInCm).toBe(170);
      expect(inchesResult.heightInCm).toBeCloseTo(170.18, 1);
      
      // Both should be valid for measurement calculations
      expect(isValidHeightRange(cmResult.heightInCm)).toBe(true);
      expect(isValidHeightRange(inchesResult.heightInCm)).toBe(true);
    });

    it('should validate height for measurement calculations', () => {
      // Normal height
      const normalValidation = validateHeightForMeasurement(170);
      expect(normalValidation.isValid).toBe(true);
      expect(normalValidation.warnings).toHaveLength(0);

      // Very short height
      const shortValidation = validateHeightForMeasurement(110);
      expect(shortValidation.isValid).toBe(true);
      expect(shortValidation.warnings.length).toBeGreaterThan(0);

      // Very tall height
      const tallValidation = validateHeightForMeasurement(230);
      expect(tallValidation.isValid).toBe(true);
      expect(tallValidation.warnings.length).toBeGreaterThan(0);

      // Invalid height
      const invalidValidation = validateHeightForMeasurement(90);
      expect(invalidValidation.isValid).toBe(false);
    });

    it('should categorize heights correctly', () => {
      expect(getHeightCategory(150)).toBe('short');
      expect(getHeightCategory(170)).toBe('average');
      expect(getHeightCategory(190)).toBe('tall');
    });
  });

  describe('User Interface Integration', () => {
    it('should format height for display', () => {
      expect(formatHeight(170, 'cm')).toBe('170 cm');
      expect(formatHeight(67, 'inches')).toBe('67 inches');
      expect(formatHeight(67, 'inches', true)).toMatch(/67 inches \(170.2 cm\)/);
      expect(formatHeight(170, 'cm', true)).toMatch(/170 cm \(66.9 inches\)/);
    });

    it('should handle edge cases in formatting', () => {
      expect(formatHeight(null, 'cm')).toBe('');
      expect(formatHeight(undefined, 'cm')).toBe('');
      expect(formatHeight('invalid', 'cm')).toBe('');
    });
  });

  describe('Requirements Compliance', () => {
    it('should meet requirement 1.3: height validation between 100-250 cm', () => {
      // Test exact boundaries
      expect(validateHeight('100', 'cm').isValid).toBe(true);
      expect(validateHeight('250', 'cm').isValid).toBe(true);
      expect(validateHeight('99.9', 'cm').isValid).toBe(false);
      expect(validateHeight('250.1', 'cm').isValid).toBe(false);

      // Test equivalent boundaries in inches
      expect(validateHeight('39.37', 'inches').isValid).toBe(true);
      expect(validateHeight('98.43', 'inches').isValid).toBe(true);
      expect(validateHeight('39.36', 'inches').isValid).toBe(false);
      expect(validateHeight('98.44', 'inches').isValid).toBe(false);
    });

    it('should meet requirement 1.4: unit conversion support', () => {
      // Test bidirectional conversion accuracy
      const originalCm = 175;
      const inches = convertHeight(originalCm, 'cm', 'inches');
      const backToCm = convertHeight(inches, 'inches', 'cm');
      
      expect(backToCm).toBeCloseTo(originalCm, 0);

      // Test with validation
      const cmValidation = validateHeight(originalCm.toString(), 'cm');
      const inchesValidation = validateHeight(inches.toString(), 'inches');
      
      expect(Math.abs(cmValidation.heightInCm - inchesValidation.heightInCm)).toBeLessThan(0.1);
    });

    it('should provide consistent validation across units', () => {
      // Test same height in different units
      const testHeights = [
        { cm: 150, inches: 59.1 },
        { cm: 170, inches: 66.9 },
        { cm: 180, inches: 70.9 },
        { cm: 200, inches: 78.7 }
      ];

      testHeights.forEach(({ cm, inches }) => {
        const cmResult = validateHeight(cm.toString(), 'cm');
        const inchesResult = validateHeight(inches.toString(), 'inches');
        
        expect(cmResult.isValid).toBe(inchesResult.isValid);
        expect(Math.abs(cmResult.heightInCm - inchesResult.heightInCm)).toBeLessThan(1);
      });
    });
  });

  describe('Input Sanitization Integration', () => {
    it('should handle real-world input scenarios', () => {
      const testInputs = [
        { input: '1a7b0c', expected: '170' },
        { input: '170.5cm', expected: '170.5' },
        { input: '5\'7"', expected: '57' },
        { input: '170,5', expected: '1705' }, // European decimal separator
        { input: '170.', expected: '170.' },
        { input: '.5', expected: '.5' }
      ];

      testInputs.forEach(({ input, expected }) => {
        expect(sanitizeHeightInput(input)).toBe(expected);
      });
    });

    it('should validate sanitized inputs correctly', () => {
      const messyInput = '1a7b0c.5d';
      const sanitized = sanitizeHeightInput(messyInput);
      const validation = validateHeight(sanitized, 'cm');
      
      expect(sanitized).toBe('170.5');
      expect(validation.isValid).toBe(true);
      expect(validation.value).toBe(170.5);
    });
  });

  describe('Error Handling Integration', () => {
    it('should provide appropriate error messages for different scenarios', () => {
      const scenarios = [
        { input: '', unit: 'cm', expectedError: 'Height is required' },
        { input: 'abc', unit: 'cm', expectedError: 'Please enter a valid number' },
        { input: '50', unit: 'cm', expectedError: 'Height must be between 100 and 250 cm' },
        { input: '300', unit: 'cm', expectedError: 'Height must be between 100 and 250 cm' },
        { input: '20', unit: 'inches', expectedError: 'Height must be between 39.37 and 98.43 inches' }
      ];

      scenarios.forEach(({ input, unit, expectedError }) => {
        const result = validateHeight(input, unit);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe(expectedError);
      });
    });
  });

  describe('Performance and Edge Cases', () => {
    it('should handle large numbers of validations efficiently', () => {
      const startTime = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        const height = 100 + (i % 150); // Heights from 100 to 250
        validateHeight(height.toString(), 'cm');
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete 1000 validations in under 100ms
      expect(duration).toBeLessThan(100);
    });

    it('should handle extreme decimal precision', () => {
      const preciseHeight = '170.123456789';
      const result = validateHeight(preciseHeight, 'cm');
      
      expect(result.isValid).toBe(true);
      expect(result.value).toBe(170.123456789);
    });

    it('should handle very large and very small numbers', () => {
      expect(validateHeight('999999', 'cm').isValid).toBe(false);
      expect(validateHeight('0.001', 'cm').isValid).toBe(false);
      expect(validateHeight('-170', 'cm').isValid).toBe(false);
    });
  });
});