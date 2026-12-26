/**
 * Unit tests for ImageValidator utility class
 */

import ImageValidator from '../../src/utils/ImageValidator';

describe('ImageValidator', () => {
  describe('validateFormat', () => {
    test('should accept valid JPEG format', () => {
      const result = ImageValidator.validateFormat('image/jpeg');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should accept valid JPG format', () => {
      const result = ImageValidator.validateFormat('image/jpg');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should accept valid PNG format', () => {
      const result = ImageValidator.validateFormat('image/png');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should handle case insensitive format validation', () => {
      const result = ImageValidator.validateFormat('IMAGE/JPEG');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should reject invalid format', () => {
      const result = ImageValidator.validateFormat('image/gif');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Please select a JPG or PNG image');
    });

    test('should reject missing format', () => {
      const result = ImageValidator.validateFormat(null);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Image type is required');
    });

    test('should reject undefined format', () => {
      const result = ImageValidator.validateFormat(undefined);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Image type is required');
    });
  });

  describe('validateSize', () => {
    test('should accept file size within limit', () => {
      const result = ImageValidator.validateSize(5 * 1024 * 1024); // 5MB
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should accept file size at exact limit', () => {
      const result = ImageValidator.validateSize(10 * 1024 * 1024); // 10MB
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should reject file size over limit', () => {
      const result = ImageValidator.validateSize(15 * 1024 * 1024); // 15MB
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Image size must be less than 10.0MB');
    });

    test('should accept custom max size', () => {
      const customMax = 5 * 1024 * 1024; // 5MB
      const result = ImageValidator.validateSize(3 * 1024 * 1024, customMax);
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should reject with custom max size', () => {
      const customMax = 5 * 1024 * 1024; // 5MB
      const result = ImageValidator.validateSize(7 * 1024 * 1024, customMax);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Image size must be less than 5.0MB');
    });

    test('should reject negative file size', () => {
      const result = ImageValidator.validateSize(-1000);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid file size');
    });

    test('should reject non-numeric file size', () => {
      const result = ImageValidator.validateSize('invalid');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid file size');
    });
  });

  describe('validateDimensions', () => {
    test('should accept valid dimensions', () => {
      const result = ImageValidator.validateDimensions(300, 400);
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should accept minimum dimensions', () => {
      const result = ImageValidator.validateDimensions(200, 300);
      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    test('should reject width below minimum', () => {
      const result = ImageValidator.validateDimensions(150, 400);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Image must be at least 200x300 pixels for accurate measurements');
    });

    test('should reject height below minimum', () => {
      const result = ImageValidator.validateDimensions(300, 250);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Image must be at least 200x300 pixels for accurate measurements');
    });

    test('should reject both dimensions below minimum', () => {
      const result = ImageValidator.validateDimensions(100, 200);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Image must be at least 200x300 pixels for accurate measurements');
    });

    test('should reject invalid width type', () => {
      const result = ImageValidator.validateDimensions('300', 400);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid image dimensions');
    });

    test('should reject invalid height type', () => {
      const result = ImageValidator.validateDimensions(300, '400');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid image dimensions');
    });
  });

  describe('validate', () => {
    const validImageData = {
      type: 'image/jpeg',
      fileSize: 2 * 1024 * 1024, // 2MB
      width: 300,
      height: 400,
      fileName: 'test.jpg'
    };

    test('should validate complete valid image data', () => {
      const result = ImageValidator.validate(validImageData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    test('should return error for null image data', () => {
      const result = ImageValidator.validate(null);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Image data is required');
    });

    test('should return error for undefined image data', () => {
      const result = ImageValidator.validate(undefined);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Image data is required');
    });

    test('should collect multiple validation errors', () => {
      const invalidImageData = {
        type: 'image/gif', // Invalid format
        fileSize: 15 * 1024 * 1024, // Too large
        width: 100, // Too small
        height: 200 // Too small
      };

      const result = ImageValidator.validate(invalidImageData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(3);
      expect(result.errors).toContain('Please select a JPG or PNG image');
      expect(result.errors).toContain('Image size must be less than 10.0MB');
      expect(result.errors).toContain('Image must be at least 200x300 pixels for accurate measurements');
    });

    test('should add warning for very small file size', () => {
      const smallImageData = {
        ...validImageData,
        fileSize: 30 * 1024 // 30KB
      };

      const result = ImageValidator.validate(smallImageData);
      expect(result.isValid).toBe(true);
      expect(result.warnings).toContain('Image file size is very small, which may affect measurement accuracy');
    });

    test('should add warning for landscape orientation', () => {
      const landscapeImageData = {
        ...validImageData,
        width: 600,
        height: 400
      };

      const result = ImageValidator.validate(landscapeImageData);
      expect(result.isValid).toBe(true);
      expect(result.warnings).toContain('Portrait orientation is recommended for better body measurement results');
    });

    test('should handle missing dimensions gracefully', () => {
      const imageDataWithoutDimensions = {
        type: 'image/jpeg',
        fileSize: 2 * 1024 * 1024
      };

      const result = ImageValidator.validate(imageDataWithoutDimensions);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('getErrorMessage', () => {
    test('should return null for valid result', () => {
      const validResult = { isValid: true, errors: [], warnings: [] };
      const message = ImageValidator.getErrorMessage(validResult);
      expect(message).toBeNull();
    });

    test('should return single error message', () => {
      const singleErrorResult = {
        isValid: false,
        errors: ['Please select a JPG or PNG image'],
        warnings: []
      };
      const message = ImageValidator.getErrorMessage(singleErrorResult);
      expect(message).toBe('Please select a JPG or PNG image');
    });

    test('should return formatted multiple error messages', () => {
      const multipleErrorResult = {
        isValid: false,
        errors: [
          'Please select a JPG or PNG image',
          'Image size must be less than 10.0MB'
        ],
        warnings: []
      };
      const message = ImageValidator.getErrorMessage(multipleErrorResult);
      expect(message).toBe('Multiple issues found:\n• Please select a JPG or PNG image\n• Image size must be less than 10.0MB');
    });
  });

  describe('formatFileSize', () => {
    test('should format bytes correctly', () => {
      expect(ImageValidator.formatFileSize(0)).toBe('0 Bytes');
      expect(ImageValidator.formatFileSize(500)).toBe('500 Bytes');
    });

    test('should format kilobytes correctly', () => {
      expect(ImageValidator.formatFileSize(1024)).toBe('1 KB');
      expect(ImageValidator.formatFileSize(1536)).toBe('1.5 KB');
    });

    test('should format megabytes correctly', () => {
      expect(ImageValidator.formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(ImageValidator.formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    });

    test('should format gigabytes correctly', () => {
      expect(ImageValidator.formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
      expect(ImageValidator.formatFileSize(1.5 * 1024 * 1024 * 1024)).toBe('1.5 GB');
    });
  });

  describe('constants', () => {
    test('should have correct valid formats', () => {
      expect(ImageValidator.VALID_FORMATS).toEqual(['image/jpeg', 'image/jpg', 'image/png']);
    });

    test('should have correct max file size', () => {
      expect(ImageValidator.MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
    });

    test('should have correct minimum dimensions', () => {
      expect(ImageValidator.MIN_WIDTH).toBe(200);
      expect(ImageValidator.MIN_HEIGHT).toBe(300);
    });
  });
});