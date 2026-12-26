/**
 * SafeImagePicker Tests
 * Tests for the safe image picker wrapper
 */

import SafeImagePicker from '../src/utils/SafeImagePicker';
import { IMAGE_PICKER_ERRORS } from '../src/services/ImagePickerService';

// Mock the ImagePickerService
jest.mock('../src/services/ImagePickerService', () => ({
  IMAGE_PICKER_ERRORS: {
    USER_CANCELLED: 'USER_CANCELLED',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    CAMERA_UNAVAILABLE: 'CAMERA_UNAVAILABLE',
    GALLERY_UNAVAILABLE: 'GALLERY_UNAVAILABLE',
    INVALID_RESPONSE: 'INVALID_RESPONSE',
    UNKNOWN_ERROR: 'UNKNOWN_ERROR'
  },
  default: {
    openCamera: jest.fn(),
    openGallery: jest.fn(),
    selectImage: jest.fn()
  }
}));

// Mock ErrorHandler
jest.mock('../src/utils/ErrorHandler', () => ({
  default: {
    handleImagePickerError: jest.fn(),
    getErrorSummary: jest.fn((error) => error?.message || 'Unknown error')
  }
}));

describe('SafeImagePicker', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('_ensureSafeError', () => {
    it('should handle null/undefined errors', () => {
      const result = SafeImagePicker._ensureSafeError(null);
      
      expect(result).toEqual({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'An unknown error occurred',
        originalError: null
      });
    });

    it('should handle string errors', () => {
      const result = SafeImagePicker._ensureSafeError('Something went wrong');
      
      expect(result).toEqual({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'Something went wrong',
        originalError: 'Something went wrong'
      });
    });

    it('should handle Error objects', () => {
      const error = new Error('Test error');
      const result = SafeImagePicker._ensureSafeError(error);
      
      expect(result).toEqual({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'Test error',
        originalError: error
      });
    });

    it('should handle objects without type', () => {
      const error = { message: 'Custom error' };
      const result = SafeImagePicker._ensureSafeError(error);
      
      expect(result).toEqual({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'Custom error',
        originalError: error
      });
    });

    it('should return properly structured errors as-is', () => {
      const error = {
        type: IMAGE_PICKER_ERRORS.USER_CANCELLED,
        message: 'User cancelled'
      };
      const result = SafeImagePicker._ensureSafeError(error);
      
      expect(result).toBe(error);
    });
  });

  describe('openCamera', () => {
    it('should return result on success', async () => {
      const mockResult = { uri: 'test://image.jpg' };
      const ImagePickerService = require('../src/services/ImagePickerService').default;
      ImagePickerService.openCamera.mockResolvedValue(mockResult);

      const result = await SafeImagePicker.openCamera();
      
      expect(result).toBe(mockResult);
    });

    it('should handle and transform errors', async () => {
      const ImagePickerService = require('../src/services/ImagePickerService').default;
      ImagePickerService.openCamera.mockRejectedValue('String error');

      await expect(SafeImagePicker.openCamera()).rejects.toEqual({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'String error',
        originalError: 'String error'
      });
    });
  });

  describe('openGallery', () => {
    it('should return result on success', async () => {
      const mockResult = { uri: 'test://image.jpg' };
      const ImagePickerService = require('../src/services/ImagePickerService').default;
      ImagePickerService.openGallery.mockResolvedValue(mockResult);

      const result = await SafeImagePicker.openGallery();
      
      expect(result).toBe(mockResult);
    });

    it('should handle and transform errors', async () => {
      const ImagePickerService = require('../src/services/ImagePickerService').default;
      ImagePickerService.openGallery.mockRejectedValue(null);

      await expect(SafeImagePicker.openGallery()).rejects.toEqual({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'An unknown error occurred',
        originalError: null
      });
    });
  });

  describe('getErrorSummary', () => {
    it('should handle various error types safely', () => {
      const ErrorHandler = require('../src/utils/ErrorHandler').default;
      
      // Test with null
      SafeImagePicker.getErrorSummary(null);
      expect(ErrorHandler.getErrorSummary).toHaveBeenCalledWith({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'An unknown error occurred',
        originalError: null
      });

      // Test with string
      SafeImagePicker.getErrorSummary('Test error');
      expect(ErrorHandler.getErrorSummary).toHaveBeenCalledWith({
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'Test error',
        originalError: 'Test error'
      });
    });
  });
});