/**
 * Enhanced Error Handling Tests
 * Tests for improved error handling and user feedback in image picker integration
 */

import { Alert } from 'react-native';
import ErrorHandler from '../src/utils/ErrorHandler';
import RetryHandler from '../src/utils/RetryHandler';
import ImageValidator from '../src/utils/ImageValidator';
import { IMAGE_PICKER_ERRORS } from '../src/services/ImagePickerService';

// Mock Alert
jest.mock('react-native', () => ({
  Alert: {
    alert: jest.fn()
  },
  Platform: {
    OS: 'ios'
  }
}));

describe('ErrorHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleImagePickerError', () => {
    it('should not show alert for user cancellation', async () => {
      const error = {
        type: IMAGE_PICKER_ERRORS.USER_CANCELLED,
        message: 'User cancelled'
      };

      await ErrorHandler.handleImagePickerError(error, jest.fn(), jest.fn());
      
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('should show actionable alert for permission denied', async () => {
      const error = {
        type: IMAGE_PICKER_ERRORS.PERMISSION_DENIED,
        message: 'Permission denied'
      };
      const onRetry = jest.fn();

      await ErrorHandler.handleImagePickerError(error, onRetry, jest.fn());
      
      expect(Alert.alert).toHaveBeenCalledWith(
        'Permission Required',
        'Permission denied',
        expect.arrayContaining([
          expect.objectContaining({ text: 'Cancel' }),
          expect.objectContaining({ text: 'Grant Permission' })
        ])
      );
    });

    it('should show camera unavailable error with alternatives', async () => {
      const error = {
        type: IMAGE_PICKER_ERRORS.CAMERA_UNAVAILABLE,
        message: 'Camera not available'
      };
      const onAlternative = jest.fn();

      await ErrorHandler.handleImagePickerError(error, jest.fn(), onAlternative);
      
      expect(Alert.alert).toHaveBeenCalledWith(
        'Camera Not Available',
        'Camera not available',
        expect.arrayContaining([
          expect.objectContaining({ text: 'Open Gallery' }),
          expect.objectContaining({ text: 'Try Again' })
        ])
      );
    });

    it('should handle storage-related errors', async () => {
      const error = {
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'insufficient storage space available'
      };

      await ErrorHandler.handleImagePickerError(error, jest.fn(), jest.fn());
      
      expect(Alert.alert).toHaveBeenCalledWith(
        'Something Went Wrong',
        expect.stringContaining('storage space'),
        expect.any(Array)
      );
    });
  });

  describe('handleValidationError', () => {
    it('should show specific validation error messages', () => {
      const validationResult = {
        isValid: false,
        errors: ['Please select a JPG or PNG image', 'Image size must be less than 10.0MB']
      };
      const onRetry = jest.fn();

      ErrorHandler.handleValidationError(validationResult, onRetry);
      
      expect(Alert.alert).toHaveBeenCalledWith(
        'Image Validation Failed',
        expect.stringContaining('doesn\'t meet the requirements'),
        expect.arrayContaining([
          expect.objectContaining({ text: 'Select Different Image' })
        ])
      );
    });

    it('should provide helpful tips for format errors', () => {
      const validationResult = {
        isValid: false,
        errors: ['Please select a JPG or PNG image']
      };

      ErrorHandler.handleValidationError(validationResult, jest.fn());
      
      expect(Alert.alert).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('Most photos from your camera'),
        expect.any(Array)
      );
    });
  });

  describe('getLoadingMessage', () => {
    it('should return contextual loading messages', () => {
      expect(ErrorHandler.getLoadingMessage('camera')).toBe('Opening camera...');
      expect(ErrorHandler.getLoadingMessage('gallery')).toBe('Opening photo gallery...');
      expect(ErrorHandler.getLoadingMessage('processing')).toBe('Processing selected image...');
      expect(ErrorHandler.getLoadingMessage('unknown')).toBe('Loading...');
    });
  });

  describe('getErrorSummary', () => {
    it('should return user-friendly error summaries', () => {
      const error = {
        type: IMAGE_PICKER_ERRORS.CAMERA_UNAVAILABLE,
        message: 'Camera failed to open'
      };

      const summary = ErrorHandler.getErrorSummary(error);
      expect(summary).toBe('Camera failed to open');
    });

    it('should handle unknown errors gracefully', () => {
      const error = {
        message: 'Some unknown error'
      };

      const summary = ErrorHandler.getErrorSummary(error);
      expect(summary).toBe('Some unknown error');
    });
  });
});

describe('RetryHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('executeWithRetry', () => {
    it('should succeed on first attempt', async () => {
      const operation = jest.fn().mockResolvedValue('success');
      
      const result = await RetryHandler.executeWithRetry(operation);
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should retry on retryable errors', async () => {
      const operation = jest.fn()
        .mockRejectedValueOnce({ type: 'UNKNOWN_ERROR', message: 'First failure' })
        .mockResolvedValue('success');
      
      const result = await RetryHandler.executeWithRetry(operation, 'imageSelection');
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(2);
    });

    it('should not retry on non-retryable errors', async () => {
      const operation = jest.fn()
        .mockRejectedValue({ type: 'USER_CANCELLED', message: 'User cancelled' });
      
      await expect(RetryHandler.executeWithRetry(operation, 'imageSelection'))
        .rejects.toMatchObject({ type: 'USER_CANCELLED' });
      
      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should throw retry exhausted error after max attempts', async () => {
      const operation = jest.fn()
        .mockRejectedValue({ type: 'UNKNOWN_ERROR', message: 'Persistent failure' });
      
      await expect(RetryHandler.executeWithRetry(operation, 'imageSelection'))
        .rejects.toMatchObject({ type: 'RETRY_EXHAUSTED' });
      
      expect(operation).toHaveBeenCalledTimes(3); // Default max attempts
    });
  });

  describe('getRetrySuggestion', () => {
    it('should provide specific suggestions for different error types', () => {
      const cameraError = { type: 'CAMERA_UNAVAILABLE' };
      const suggestion = RetryHandler.getRetrySuggestion(cameraError, 1);
      
      expect(suggestion).toContain('closing other apps');
    });

    it('should provide different suggestions for subsequent attempts', () => {
      const error = { type: 'CAMERA_UNAVAILABLE' };
      const firstSuggestion = RetryHandler.getRetrySuggestion(error, 1);
      const secondSuggestion = RetryHandler.getRetrySuggestion(error, 2);
      
      expect(firstSuggestion).not.toBe(secondSuggestion);
    });
  });

  describe('createSmartRetryStrategy', () => {
    it('should reduce attempts for permission errors', () => {
      const errorHistory = [
        { type: 'PERMISSION_DENIED', timestamp: Date.now() }
      ];
      
      const strategy = RetryHandler.createSmartRetryStrategy(errorHistory);
      
      expect(strategy.maxAttempts).toBeLessThanOrEqual(2);
    });

    it('should increase delay for multiple error types', () => {
      const errorHistory = [
        { type: 'CAMERA_UNAVAILABLE', timestamp: Date.now() },
        { type: 'PERMISSION_DENIED', timestamp: Date.now() },
        { type: 'UNKNOWN_ERROR', timestamp: Date.now() }
      ];
      
      const strategy = RetryHandler.createSmartRetryStrategy(errorHistory);
      const defaultStrategy = RetryHandler.RETRY_CONFIGS.imageSelection;
      
      expect(strategy.baseDelay).toBeGreaterThan(defaultStrategy.baseDelay);
    });
  });
});

describe('Enhanced Image Validation', () => {
  describe('validate with enhanced feedback', () => {
    it('should provide warnings for suboptimal images', () => {
      const imageData = {
        type: 'image/jpeg',
        fileSize: 30 * 1024, // 30KB - very small
        width: 800,
        height: 600 // Landscape orientation
      };

      const result = ImageValidator.validate(imageData);
      
      expect(result.warnings).toContain('Image file size is very small, which may affect measurement accuracy');
      expect(result.warnings).toContain('Portrait orientation is recommended for better body measurement results');
    });

    it('should handle missing dimension data gracefully', () => {
      const imageData = {
        type: 'image/jpeg',
        fileSize: 2 * 1024 * 1024 // 2MB
        // No width/height
      };

      const result = ImageValidator.validate(imageData);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should provide comprehensive error messages', () => {
      const imageData = {
        type: 'image/gif', // Invalid format
        fileSize: 15 * 1024 * 1024, // Too large
        width: 100, // Too small
        height: 150
      };

      const result = ImageValidator.validate(imageData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(3);
      expect(result.errors).toContain('Please select a JPG or PNG image');
      expect(result.errors).toContain('Image size must be less than 10.0MB');
      expect(result.errors.some(error => error.includes('at least 200x300 pixels'))).toBe(true);
    });
  });
});

describe('Integration Tests', () => {
  it('should handle complete error flow with retry', async () => {
    const mockOperation = jest.fn()
      .mockRejectedValueOnce({ type: 'CAMERA_UNAVAILABLE', message: 'Camera busy' })
      .mockResolvedValue({ uri: 'test://image.jpg', type: 'image/jpeg' });

    const onRetry = jest.fn();
    const onAlternative = jest.fn();

    // First call should fail and trigger error handler
    try {
      await mockOperation();
    } catch (error) {
      await ErrorHandler.handleImagePickerError(error, onRetry, onAlternative);
    }

    // Verify error handler was called with correct parameters
    expect(Alert.alert).toHaveBeenCalledWith(
      'Camera Not Available',
      'Camera busy',
      expect.any(Array)
    );
  });
});