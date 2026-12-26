/**
 * Height Validation Logic Tests
 * Tests the core validation functions without React Native components
 */

describe('Height Validation Logic', () => {
  // Height validation ranges
  const HEIGHT_RANGES = {
    cm: { min: 100, max: 250 },
    inches: { min: 39.37, max: 98.43 }
  };

  /**
   * Validate height input based on unit
   */
  const validateHeight = (heightValue, unit) => {
    if (!heightValue || heightValue.toString().trim() === '') {
      return { isValid: false, error: 'Height is required' };
    }

    const numericHeight = parseFloat(heightValue);
    
    if (isNaN(numericHeight)) {
      return { isValid: false, error: 'Please enter a valid number' };
    }

    const range = HEIGHT_RANGES[unit];
    if (numericHeight < range.min || numericHeight > range.max) {
      return {
        isValid: false,
        error: `Height must be between ${range.min} and ${range.max} ${unit}`
      };
    }

    // Convert to cm for consistent internal representation
    const heightInCm = unit === 'inches' ? numericHeight * 2.54 : numericHeight;
    
    return {
      isValid: true,
      value: numericHeight,
      unit: unit,
      heightInCm: heightInCm,
      error: null
    };
  };

  /**
   * Convert height between units
   */
  const convertHeight = (fromValue, fromUnit, toUnit) => {
    if (fromUnit === toUnit) return fromValue;
    
    if (fromUnit === 'cm' && toUnit === 'inches') {
      return parseFloat((fromValue / 2.54).toFixed(1));
    } else if (fromUnit === 'inches' && toUnit === 'cm') {
      return parseFloat((fromValue * 2.54).toFixed(1));
    }
    
    return fromValue;
  };

  /**
   * Sanitize input to allow only numbers and decimal point
   */
  const sanitizeInput = (value) => {
    const sanitized = value.replace(/[^0-9.]/g, '');
    
    // Prevent multiple decimal points
    const parts = sanitized.split('.');
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('');
    }
    
    return sanitized;
  };

  describe('Height Validation - CM', () => {
    it('should validate valid height in cm', () => {
      const result = validateHeight('170', 'cm');
      expect(result.isValid).toBe(true);
      expect(result.value).toBe(170);
      expect(result.unit).toBe('cm');
      expect(result.heightInCm).toBe(170);
    });

    it('should reject height below minimum cm', () => {
      const result = validateHeight('90', 'cm');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Height must be between 100 and 250 cm');
    });

    it('should reject height above maximum cm', () => {
      const result = validateHeight('300', 'cm');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Height must be between 100 and 250 cm');
    });

    it('should accept minimum valid height in cm', () => {
      const result = validateHeight('100', 'cm');
      expect(result.isValid).toBe(true);
      expect(result.value).toBe(100);
    });

    it('should accept maximum valid height in cm', () => {
      const result = validateHeight('250', 'cm');
      expect(result.isValid).toBe(true);
      expect(result.value).toBe(250);
    });

    it('should handle decimal values in cm', () => {
      const result = validateHeight('170.5', 'cm');
      expect(result.isValid).toBe(true);
      expect(result.value).toBe(170.5);
      expect(result.heightInCm).toBe(170.5);
    });
  });

  describe('Height Validation - Inches', () => {
    it('should validate valid height in inches', () => {
      const result = validateHeight('67', 'inches');
      expect(result.isValid).toBe(true);
      expect(result.value).toBe(67);
      expect(result.unit).toBe('inches');
      expect(result.heightInCm).toBeCloseTo(170.18, 1);
    });

    it('should reject height below minimum inches', () => {
      const result = validateHeight('30', 'inches');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Height must be between 39.37 and 98.43 inches');
    });

    it('should reject height above maximum inches', () => {
      const result = validateHeight('120', 'inches');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Height must be between 39.37 and 98.43 inches');
    });

    it('should accept minimum valid height in inches', () => {
      const result = validateHeight('39.37', 'inches');
      expect(result.isValid).toBe(true);
      expect(result.heightInCm).toBeCloseTo(100, 1);
    });

    it('should accept maximum valid height in inches', () => {
      const result = validateHeight('98.43', 'inches');
      expect(result.isValid).toBe(true);
      expect(result.heightInCm).toBeCloseTo(250, 1);
    });
  });

  describe('Input Validation', () => {
    it('should reject empty input', () => {
      const result = validateHeight('', 'cm');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Height is required');
    });

    it('should reject non-numeric input', () => {
      const result = validateHeight('abc', 'cm');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Please enter a valid number');
    });

    it('should reject null input', () => {
      const result = validateHeight(null, 'cm');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Height is required');
    });

    it('should reject undefined input', () => {
      const result = validateHeight(undefined, 'cm');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Height is required');
    });
  });

  describe('Unit Conversion', () => {
    it('should convert cm to inches correctly', () => {
      const result = convertHeight(170, 'cm', 'inches');
      expect(result).toBeCloseTo(66.9, 1);
    });

    it('should convert inches to cm correctly', () => {
      const result = convertHeight(67, 'inches', 'cm');
      expect(result).toBeCloseTo(170.2, 1);
    });

    it('should return same value for same unit conversion', () => {
      const result = convertHeight(170, 'cm', 'cm');
      expect(result).toBe(170);
    });

    it('should handle decimal conversions', () => {
      const result = convertHeight(170.5, 'cm', 'inches');
      expect(result).toBeCloseTo(67.1, 1);
    });
  });

  describe('Input Sanitization', () => {
    it('should remove non-numeric characters', () => {
      const result = sanitizeInput('1a7b0c');
      expect(result).toBe('170');
    });

    it('should allow decimal point', () => {
      const result = sanitizeInput('170.5');
      expect(result).toBe('170.5');
    });

    it('should handle multiple decimal points', () => {
      const result = sanitizeInput('17.0.5');
      expect(result).toBe('17.05');
    });

    it('should remove letters and special characters', () => {
      const result = sanitizeInput('1@7#0$%');
      expect(result).toBe('170');
    });

    it('should handle empty input', () => {
      const result = sanitizeInput('');
      expect(result).toBe('');
    });
  });

  describe('Requirements Compliance', () => {
    it('should meet requirement 1.3: height validation between 100-250 cm', () => {
      // Test boundary values
      expect(validateHeight('99.9', 'cm').isValid).toBe(false);
      expect(validateHeight('100', 'cm').isValid).toBe(true);
      expect(validateHeight('250', 'cm').isValid).toBe(true);
      expect(validateHeight('250.1', 'cm').isValid).toBe(false);
    });

    it('should meet requirement 1.4: unit conversion support', () => {
      // Test conversion accuracy
      const cmToInches = convertHeight(170, 'cm', 'inches');
      const inchesToCm = convertHeight(cmToInches, 'inches', 'cm');
      expect(inchesToCm).toBeCloseTo(170, 0);
    });

    it('should provide consistent height in cm regardless of input unit', () => {
      const cmResult = validateHeight('170', 'cm');
      const inchesResult = validateHeight('66.9', 'inches');
      
      expect(cmResult.heightInCm).toBeCloseTo(inchesResult.heightInCm, 0);
    });
  });
});