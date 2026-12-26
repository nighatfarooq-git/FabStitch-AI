/**
 * ImageValidator Utility Class
 * Handles validation of image data for the FabStitchAI app
 * Extracted from ImageMeasurementInput component
 */

class ImageValidator {
  // Supported image formats
  static VALID_FORMATS = ['image/jpeg', 'image/jpg', 'image/png'];
  
  // Maximum file size (10MB in bytes)
  static MAX_FILE_SIZE = 10 * 1024 * 1024;
  
  // Minimum dimensions for measurement analysis
  static MIN_WIDTH = 200;
  static MIN_HEIGHT = 300;

  /**
   * Validate image format
   * @param {string} imageType - MIME type of the image
   * @returns {object} - { isValid: boolean, error: string|null }
   */
  static validateFormat(imageType) {
    if (!imageType) {
      return {
        isValid: false,
        error: 'Image type is required'
      };
    }

    const normalizedType = imageType.toLowerCase();
    const isValid = this.VALID_FORMATS.includes(normalizedType);
    
    return {
      isValid,
      error: isValid ? null : 'Please select a JPG or PNG image'
    };
  }

  /**
   * Validate image file size
   * @param {number} fileSize - Size of the image file in bytes
   * @param {number} maxSize - Maximum allowed size (optional, defaults to MAX_FILE_SIZE)
   * @returns {object} - { isValid: boolean, error: string|null }
   */
  static validateSize(fileSize, maxSize = this.MAX_FILE_SIZE) {
    if (typeof fileSize !== 'number' || fileSize < 0) {
      return {
        isValid: false,
        error: 'Invalid file size'
      };
    }

    const isValid = fileSize <= maxSize;
    const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(1);
    
    return {
      isValid,
      error: isValid ? null : `Image size must be less than ${maxSizeMB}MB`
    };
  }  /**
   *
 Validate image dimensions
   * @param {number} width - Image width in pixels
   * @param {number} height - Image height in pixels
   * @returns {object} - { isValid: boolean, error: string|null }
   */
  static validateDimensions(width, height) {
    if (typeof width !== 'number' || typeof height !== 'number') {
      return {
        isValid: false,
        error: 'Invalid image dimensions'
      };
    }

    if (width < this.MIN_WIDTH || height < this.MIN_HEIGHT) {
      return {
        isValid: false,
        error: `Image must be at least ${this.MIN_WIDTH}x${this.MIN_HEIGHT} pixels for accurate measurements`
      };
    }

    return {
      isValid: true,
      error: null
    };
  }

  /**
   * Comprehensive validation method that checks all image criteria
   * @param {object} imageData - Image data object containing type, fileSize, width, height
   * @returns {object} - { isValid: boolean, errors: string[], warnings: string[] }
   */
  static validate(imageData) {
    if (!imageData) {
      return {
        isValid: false,
        errors: ['Image data is required'],
        warnings: []
      };
    }

    const errors = [];
    const warnings = [];

    // Validate format
    const formatValidation = this.validateFormat(imageData.type);
    if (!formatValidation.isValid) {
      errors.push(formatValidation.error);
    }

    // Validate size
    const sizeValidation = this.validateSize(imageData.fileSize);
    if (!sizeValidation.isValid) {
      errors.push(sizeValidation.error);
    }

    // Validate dimensions if available
    if (imageData.width && imageData.height) {
      const dimensionValidation = this.validateDimensions(imageData.width, imageData.height);
      if (!dimensionValidation.isValid) {
        errors.push(dimensionValidation.error);
      }
    }

    // Add warnings for potential issues
    if (imageData.fileSize && imageData.fileSize < 50 * 1024) { // Less than 50KB
      warnings.push('Image file size is very small, which may affect measurement accuracy');
    }

    if (imageData.width && imageData.height) {
      const aspectRatio = imageData.width / imageData.height;
      if (aspectRatio > 1) { // Landscape orientation
        warnings.push('Portrait orientation is recommended for better body measurement results');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Get a user-friendly error message for validation results
   * @param {object} validationResult - Result from validate() method
   * @returns {string} - Formatted error message
   */
  static getErrorMessage(validationResult) {
    if (validationResult.isValid) {
      return null;
    }

    if (validationResult.errors.length === 1) {
      return validationResult.errors[0];
    }

    return `Multiple issues found:\n• ${validationResult.errors.join('\n• ')}`;
  }

  /**
   * Get formatted file size string
   * @param {number} bytes - File size in bytes
   * @returns {string} - Formatted size string (e.g., "1.5 MB", "250 KB")
   */
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}

export default ImageValidator;