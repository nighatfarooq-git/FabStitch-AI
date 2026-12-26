/**
 * Comprehensive tests for SimpleImagePicker
 */

import SimpleImagePicker from '../src/utils/SimpleImagePicker';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { Alert } from 'react-native';

// Mock react-native-image-picker
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
}));

// Mock Alert
jest.mock('react-native', () => ({
  Alert: {
    alert: jest.fn(),
  },
}));

describe('SimpleImagePicker', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('openCamera', () => {
    it('should resolve with normalized image data on success', async () => {
      const mockResponse = {
        assets: [{
          uri: 'file://test-image.jpg',
          width: 800,
          height: 600,
          fileSize: 1024,
          type: 'image/jpeg',
          fileName: 'test-image.jpg'
        }]
      };

      launchCamera.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      const result = await SimpleImagePicker.openCamera();

      expect(result).toEqual({
        uri: 'file://test-image.jpg',
        width: 800,
        height: 600,
        fileSize: 1024,
        type: 'image/jpeg',
        fileName: 'test-image.jpg'
      });
    });

    it('should reject when user cancels', async () => {
      const mockResponse = { didCancel: true };

      launchCamera.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      await expect(SimpleImagePicker.openCamera()).rejects.toEqual({
        type: 'USER_CANCELLED',
        message: 'User cancelled',
        originalError: null
      });
    });

    it('should reject when error occurs', async () => {
      const mockResponse = { errorMessage: 'Camera not available' };

      launchCamera.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      await expect(SimpleImagePicker.openCamera()).rejects.toEqual({
        type: 'UNKNOWN_ERROR',
        message: 'Camera not available',
        originalError: null
      });
    });

    it('should handle legacy response format', async () => {
      const mockResponse = {
        uri: 'file://legacy-image.jpg',
        width: 400,
        height: 300
      };

      launchCamera.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      const result = await SimpleImagePicker.openCamera();

      expect(result.uri).toBe('file://legacy-image.jpg');
      expect(result.width).toBe(400);
      expect(result.height).toBe(300);
    });

    it('should handle null response', async () => {
      launchCamera.mockImplementation((options, callback) => {
        callback(null);
      });

      await expect(SimpleImagePicker.openCamera()).rejects.toEqual({
        type: 'UNKNOWN_ERROR',
        message: 'No response from image picker',
        originalError: null
      });
    });
  });

  describe('openGallery', () => {
    it('should resolve with normalized image data on success', async () => {
      const mockResponse = {
        assets: [{
          uri: 'file://gallery-image.jpg',
          width: 1200,
          height: 800,
          fileSize: 2048,
          type: 'image/png',
          fileName: 'gallery-image.png'
        }]
      };

      launchImageLibrary.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      const result = await SimpleImagePicker.openGallery();

      expect(result).toEqual({
        uri: 'file://gallery-image.jpg',
        width: 1200,
        height: 800,
        fileSize: 2048,
        type: 'image/png',
        fileName: 'gallery-image.png'
      });
    });

    it('should reject when user cancels', async () => {
      const mockResponse = { cancelled: true };

      launchImageLibrary.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      await expect(SimpleImagePicker.openGallery()).rejects.toEqual({
        type: 'USER_CANCELLED',
        message: 'User cancelled',
        originalError: null
      });
    });
  });

  describe('selectImage', () => {
    it('should show alert with camera, gallery, and cancel options', () => {
      SimpleImagePicker.selectImage();

      expect(Alert.alert).toHaveBeenCalledWith(
        'Select Image',
        'Choose an option',
        expect.arrayContaining([
          expect.objectContaining({ text: 'Camera' }),
          expect.objectContaining({ text: 'Gallery' }),
          expect.objectContaining({ text: 'Cancel', style: 'cancel' })
        ])
      );
    });
  });

  describe('handleError', () => {
    it('should not show alert for user cancellation', () => {
      const error = {
        type: 'USER_CANCELLED',
        message: 'User cancelled'
      };

      SimpleImagePicker.handleError(error);

      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('should show alert for other errors', () => {
      const error = {
        type: 'UNKNOWN_ERROR',
        message: 'Something went wrong'
      };

      SimpleImagePicker.handleError(error);

      expect(Alert.alert).toHaveBeenCalledWith(
        'Image Selection Error',
        'Something went wrong',
        [{ text: 'OK' }]
      );
    });

    it('should show retry option when onRetry is provided', () => {
      const error = {
        type: 'UNKNOWN_ERROR',
        message: 'Network error'
      };
      const onRetry = jest.fn();

      SimpleImagePicker.handleError(error, onRetry);

      expect(Alert.alert).toHaveBeenCalledWith(
        'Image Selection Error',
        'Network error',
        [
          { text: 'Try Again', onPress: onRetry },
          { text: 'OK' }
        ]
      );
    });
  });

  describe('edge cases', () => {
    it('should handle empty assets array', async () => {
      const mockResponse = { assets: [] };

      launchCamera.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      await expect(SimpleImagePicker.openCamera()).rejects.toEqual({
        type: 'UNKNOWN_ERROR',
        message: 'No image selected',
        originalError: null
      });
    });

    it('should handle response with no uri', async () => {
      const mockResponse = {
        assets: [{
          width: 800,
          height: 600
          // no uri property
        }]
      };

      launchCamera.mockImplementation((options, callback) => {
        callback(mockResponse);
      });

      await expect(SimpleImagePicker.openCamera()).rejects.toEqual({
        type: 'UNKNOWN_ERROR',
        message: 'No image selected',
        originalError: null
      });
    });

    it('should handle exception in launchCamera', async () => {
      launchCamera.mockImplementation(() => {
        throw new Error('Camera crashed');
      });

      await expect(SimpleImagePicker.openCamera()).rejects.toEqual({
        type: 'UNKNOWN_ERROR',
        message: 'Failed to open camera',
        originalError: expect.any(Error)
      });
    });
  });
});