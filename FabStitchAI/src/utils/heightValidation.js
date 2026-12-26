/**
 * Height Validation Utilities
 * Provides height validation, conversion, and sanitization functions
 */

// Height validation ranges
export const HEIGHT_RANGES = {
  cm: { min: 100, max: 250 },
  inches: { min: 39.37, max: 98.43 } // 100cm = 39.37in, 250cm = 98.43in
};

/**
 * Validate height input based on unit
 * @param {string|number} heightValue - The height value to validate
 * @param {string} unit - The unit ('cm' or 'inches')
 * @returns {object} Validation result with isValid, value, unit, heightInCm, and error
 */
export const validateHeight = (heightValue, unit) => {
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
 * @param {number} fromValue - The height value to convert
 * @param {string} fromUnit - The source unit ('cm' or 'inches')
 * @param {string} toUnit - The target unit ('cm' or 'inches')
 * @returns {number} Converted height value
 */
export const convertHeight = (fromValue, fromUnit, toUnit) => {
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
 * @param {string} value - The input value to sanitize
 * @returns {string} Sanitized input value
 */
export const sanitizeHeightInput = (value) => {
  const sanitized = value.replace(/[^0-9.]/g, '');
  
  // Prevent multiple decimal points
  const parts = sanitized.split('.');
  if (parts.length > 2) {
    return parts[0] + '.' + parts.slice(1).join('');
  }
  
  return sanitized;
};

/**
 * Get height presets based on unit
 * @param {string} unit - The unit ('cm' or 'inches')
 * @returns {array} Array of preset height values
 */
export const getHeightPresets = (unit) => {
  if (unit === 'cm') {
    return [
      { value: 150, label: '150 cm' },
      { value: 160, label: '160 cm' },
      { value: 170, label: '170 cm' },
      { value: 180, label: '180 cm' },
    ];
  } else {
    return [
      { value: 59, label: '4\'11"' },
      { value: 63, label: '5\'3"' },
      { value: 67, label: '5\'7"' },
      { value: 71, label: '5\'11"' },
    ];
  }
};

/**
 * Format height for display
 * @param {number} value - The height value
 * @param {string} unit - The unit ('cm' or 'inches')
 * @param {boolean} showConversion - Whether to show conversion to other unit
 * @returns {string} Formatted height string
 */
export const formatHeight = (value, unit, showConversion = false) => {
  if (!value || isNaN(value)) return '';
  
  let formatted = `${value} ${unit}`;
  
  if (showConversion && unit === 'inches') {
    const cmValue = convertHeight(value, 'inches', 'cm');
    formatted += ` (${cmValue} cm)`;
  } else if (showConversion && unit === 'cm') {
    const inchesValue = convertHeight(value, 'cm', 'inches');
    formatted += ` (${inchesValue} inches)`;
  }
  
  return formatted;
};

/**
 * Check if height is within valid range for both units
 * @param {number} heightInCm - Height in centimeters
 * @returns {boolean} Whether height is valid
 */
export const isValidHeightRange = (heightInCm) => {
  return heightInCm >= HEIGHT_RANGES.cm.min && heightInCm <= HEIGHT_RANGES.cm.max;
};

/**
 * Get height category based on value
 * @param {number} heightInCm - Height in centimeters
 * @returns {string} Height category ('short', 'average', 'tall')
 */
export const getHeightCategory = (heightInCm) => {
  if (heightInCm < 160) return 'short';
  if (heightInCm > 180) return 'tall';
  return 'average';
};

/**
 * Validate height for measurement calculations
 * Ensures height is suitable for body measurement calculations
 * @param {number} heightInCm - Height in centimeters
 * @returns {object} Validation result with recommendations
 */
export const validateHeightForMeasurement = (heightInCm) => {
  const result = {
    isValid: true,
    warnings: [],
    recommendations: []
  };

  if (heightInCm < 120) {
    result.warnings.push('Height seems unusually short for adult measurements');
    result.recommendations.push('Please double-check the height value');
  }

  if (heightInCm > 220) {
    result.warnings.push('Height seems unusually tall');
    result.recommendations.push('Please verify the height is correct');
  }

  if (heightInCm < HEIGHT_RANGES.cm.min || heightInCm > HEIGHT_RANGES.cm.max) {
    result.isValid = false;
    result.warnings.push('Height is outside the supported range');
    result.recommendations.push(`Height must be between ${HEIGHT_RANGES.cm.min} and ${HEIGHT_RANGES.cm.max} cm`);
  }

  return result;
};