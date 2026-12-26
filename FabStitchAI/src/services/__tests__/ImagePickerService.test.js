/**
 * Tests for ImagePickerService
 * Tests image selection, camera/gallery operations, permission handling, and error scenarios
 */

import ImagePickerService, { IMAGE_PICKER_ERRORS } from '../ImagePickerService';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { Alert, Platform } from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

// Mock react-native-image-picker
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
  MediaType: {
    photo: 'photo',
    video: 'video',
    mixed: 'mixed'
  }
}));

// Mock react-native-permissions
jest.mock('react-native-permissions', () => ({
  check: jest.fn(),
  request: jest.fn(),
  PERMISSIONS: {
    IOS: {
      CAMERA: 'ios.permission.CAMERA',
      PHOTO_LIBRARY: 'ios.permission.PHOTO_LIBRARY'
    },
    ANDROID: {
      CAMERA: 'android.permission.CAMERA',
      READ_EXTERNAL_STORAGE: 'android.permission.READ_EXTERNAL_STORAGE'
    }
  },
  RESULTS: {
    GRANTED: 'granted',
    DENIED: 'denied',
    BLOCKED: 'blocked',
    UNAVAILABLE: 'unavailable'
  }
}));

// Mock React Native Alert
jest.mock('react-native', () => ({
  Alert: {
    alert: jest.fn()
  },
  Platform: {
    OS: 'ios'
  }
}));

describe('ImagePickerService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'ios';
  });

  describe('selectImage', () => {
    it('should show action sheet with camera and gallery options', async () => {
      const mockAlertCallback = jest.fn();
      Alert.alert.mockImplementation((title, message, buttons) => {
        expect(title).toBe('Select Image');
        expect(message).toBe('Choose an option to select an image');
        expect(buttons).toHaveLength(3);
        expect(buttons[0].text).toBe('Camera');
        expect(buttons[1].text).toBe('Gallery');
        expect(buttons[2].text).toBe('Cancel');
        
        // Simulate user cancellation
        buttons[2].onPress();
      });

      try {
        await ImagePickerService.selectImage();
      } catch (error) {
        expect(error.type).toBe(IMAGE_PICKER_ERRORS.USER_CANCELLED);
        expect(error.message).toBe('User cancelled image selection');
      }

      expect(Alert.alert).toHaveBeenCalledTimes(1);
    });

    it('should handle camera selection from action sheet', async () => {
      const mockImageData = {
        uri: 'file://test-image.jpg',
        width: 1000,
        height: 1000,
        fileSize: 500000,
        type: 'image/jpeg',
        fileName: 'test-image.jpg',
        timestamp: expect.any(Number),
        source: 'camera'
      };

      // Mock successful camera permission
      check.mockResolvedValue(RESULTS.GRANTED);
      
      // Mock successful camera response
      launchCamera.mockImplementation((options, callback) => {
        callback({
          assets: [{
            uri: 'file://test-image.jpg',
            width: 1000,
            height: 1000,
            fileSize: 500000,
            type: 'image/jpeg',
            fileName: 'test-image.jpg'
          }]
        });
      });

      Alert.alert.mockImplementation((title, message, buttons) => {
        // Simulate camera selection
        buttons[0].onPress();
      });

      const result = await ImagePickerService.selectImage();
      expect(result).toEqual(mockImageData);
    });

    it('should handle gallery selection from action sheet', async () => {
      const mockImageData = {
        uri: 'file://gallery-image.jpg',
        width: 800,
        height: 600,
        fileSize: 300000,
        type: 'image/jpeg',
        fileName: 'gallery-image.jpg',
        timestamp: expect.any(Number),
        source: 'gallery'
      };

      // Mock successful photo library permission
      check.mockResolvedValue(RESULTS.GRANTED);
      
      // Mock successful gallery response
      launchImageLibrary.mockImplementation((options, callback) => {
        callback({
          assets: [{
            uri: 'file://gallery-image.jpg',
            width: 800,
            height: 600,
            fileSize: 300000,
            type: 'image/jpeg',
            fileName: 'gallery-image.jpg'
          }]
        });
      });

      Alert.alert.mockImplementation((title, message, buttons) => {
        // Simulate gallery selection
        buttons[1].onPress();
      });

      const result = await ImagePickerService.selectImage();
      expect(result).toEqual(mockImageData);
    });
  });

  describe('openCamera', () => {
    it('should successfully open camera and return image data', async () => {
      const expectedImageData = {
        uri: 'file://camera-image.jpg',
        width: 1200,
        height: 1600,
        fileSize: 800000,
        type: 'image/jpeg',
        fileName: 'camera-image.jpg',
        timestamp: expect.any(Number),
        source: 'camera'
      };

      // Mock successful permission check
      check.mockResolvedValue(RESULTS.GRANTED);

      // Mock successful camera launch
      launchCamera.mockImplementation((options, callback) => {
        expect(options.mediaType).toBe('photo');
        expect(options.quality).toBe(0.8);
        
        callback({
          assets: [{
            uri: 'file://camera-image.jpg',
            width: 1200,
            height: 1600,
            fileSize: 800000,
            type: 'image/jpeg',
            fileName: 'camera-image.jpg'
          }]
        });
      });

      const result = await ImagePickerService.openCamera();
      expect(result).toEqual(expectedImageData);
      expect(check).toHaveBeenCalledWith(PERMISSIONS.IOS.CAMERA);
      expect(launchCamera).toHaveBeenCalledTimes(1);
    });

    it('should handle camera permission denied', async () => {
      // Mock permission denied
      check.mockResolvedValue(RESULTS.DENIED);

      try {
        await ImagePickerService.openCamera();
        fail('Should have thrown permission denied error');
      } catch (error) {
        expect(error.type).toBe(IMAGE_PICKER_ERRORS.PERMISSION_DENIED);
        expect(error.message).toBe('Camera permission is required to take photos');
      }

      expect(launchCamera).not.toHaveBeenCalled();
    });

    it('should handle user cancellation in camera', async () => {
      // Mock successful permission
      check.mockResolvedValue(RESULTS.GRANTED);

      // Mock user cancellation
      launchCamera.mockImplementation((options, callback) => {
        callback({ didCancel: true });
      });

      try {
        await ImagePickerService.openCamera();
        fail('Should have thrown user cancelled error');
      } catch (error) {
        expect(error.type).toBe(IMAGE_PICKER_ERRORS.USER_CANCELLED);
        expect(error.message).toBe('User cancelled image selection');
      }
    });

    it('should handle camera error response', async () => {
      // Mock successful permission
      check.mockResolvedValue(RESULTS.GRANTED);

      // Mock camera error
      launchCamera.mockImplementation((options, callback) => {
        callback({ errorMessage: 'Camera not available' });
      });

      try {
        await ImagePickerService.openCamera();
        fail('Should have thrown error');
      } catch (error) {
        expect(error.type).toBe(IMAGE_PICKER_ERRORS.UNKNOWN_ERROR);
        expect(error.message).toBe('Camera not available');
      }
    });

    it('should handle Android camera permission', async () => {
      Platform.OS = 'android';
      
      // Mock successful permission check
      check.mockResolvedValue(RESULTS.GRANTED);

      // Mock successful camera launch
      launchCamera.mockImplementation((options, callback) => {
        callback({
          assets: [{
            uri: 'file://android-camera.jpg',
            width: 1000,
            height: 1000,
            fileSize: 500000,
            type: 'image/jpeg',
            fileName: 'android-camera.jpg'
          }]
        });
      });

      await ImagePickerService.openCamera();
      expect(check).toHaveBeenCalledWith(PERMISSIONS.ANDROID.CAMERA);
    });
  });

  describe('openGallery', () => {
    it('should successfully open gallery and return image data', async () => {
      const expectedImageData = {
        uri: 'file://gallery-photo.jpg',
        width: 800,
        height: 1200,
        fileSize: 600000,
        type: 'image/jpeg',
        fileName: 'gallery-photo.jpg',
        timestamp: expect.any(Number),
        source: 'gallery'
      };

      // Mock successful permission check
      check.mockResolvedValue(RESULTS.GRANTED);

      // Mock successful gallery launch
      launchImageLibrary.mockImplementation((options, callback) => {
        expect(options.mediaType).toBe('photo');
        expect(options.quality).toBe(0.8);
        
        callback({
          assets: [{
            uri: 'file://gallery-photo.jpg',
            width: 800,
            height: 1200,
            fileSize: 600000,
            type: 'image/jpeg',
            fileName: 'gallery-photo.jpg'
          }]
        });
      });

      const result = await ImagePickerService.openGallery();
      expect(result).toEqual(expectedImageData);
      expect(check).toHaveBeenCalledWith(PERMISSIONS.IOS.PHOTO_LIBRARY);
      expect(launchImageLibrary).toHaveBeenCalledTimes(1);
    });

    it('should handle photo library permission denied', async () => {
      // Mock permission denied
      check.mockResolvedValue(RESULTS.DENIED);

      try {
        await ImagePickerService.openGallery();
        fail('Should have thrown permission denied error');
      } catch (error) {
        expect(error.type).toBe(IMAGE_PICKER_ERRORS.PERMISSION_DENIED);
        expect(error.message).toBe('Photo library permission is required to select images');
      }

      expect(launchImageLibrary).not.toHaveBeenCalled();
    });

    it('should handle invalid gallery response', async () => {
      // Mock successful permission
      check.mockResolvedValue(RESULTS.GRANTED);

      // Mock invalid response (no assets)
      launchImageLibrary.mockImplementation((options, callback) => {
        callback({ assets: [] });
      });

      try {
        await ImagePickerService.openGallery();
        fail('Should have thrown invalid response error');
      } catch (error) {
        expect(error.type).toBe(IMAGE_PICKER_ERRORS.INVALID_RESPONSE);
        expect(error.message).toBe('No image data received from picker');
      }
    });

    it('should handle Android gallery permission', async () => {
      Platform.OS = 'android';
      
      // Mock successful permission check
      check.mockResolvedValue(RESULTS.GRANTED);

      // Mock successful gallery launch
      launchImageLibrary.mockImplementation((options, callback) => {
        callback({
          assets: [{
            uri: 'file://android-gallery.jpg',
            width: 1000,
            height: 1000,
            fileSize: 500000,
            type: 'image/jpeg',
            fileName: 'android-gallery.jpg'
          }]
        });
      });

      await ImagePickerService.openGallery();
      expect(check).toHaveBeenCalledWith(PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE);
    });
  });

  describe('checkPermissions', () => {
    it('should return permission status for both camera and photo library', async () => {
      // Mock camera permission granted, photo library denied
      check
        .mockResolvedValueOnce(RESULTS.GRANTED) // Camera
        .mockResolvedValueOnce(RESULTS.DENIED); // Photo library

      const result = await ImagePickerService.checkPermissions();
      
      expect(result).toEqual({
        camera: true,
        photoLibrary: false
      });

      expect(check).toHaveBeenCalledTimes(2);
      expect(check).toHaveBeenCalledWith(PERMISSIONS.IOS.CAMERA);
      expect(check).toHaveBeenCalledWith(PERMISSIONS.IOS.PHOTO_LIBRARY);
    });

    it('should handle permission check errors', async () => {
      // Mock permission check error
      check.mockRejectedValue(new Error('Permission check failed'));

      const result = await ImagePickerService.checkPermissions();
      
      expect(result).toEqual({
        camera: false,
        photoLibrary: false
      });
    });
  });

  describe('requestPermissions', () => {
    it('should request both camera and photo library permissions', async () => {
      // Mock successful permission requests
      request
        .mockResolvedValueOnce(RESULTS.GRANTED) // Camera
        .mockResolvedValueOnce(RESULTS.GRANTED); // Photo library

      const result = await ImagePickerService.requestPermissions();
      
      expect(result).toEqual({
        camera: true,
        photoLibrary: true,
        allGranted: true
      });

      expect(request).toHaveBeenCalledTimes(2);
      expect(request).toHaveBeenCalledWith(PERMISSIONS.IOS.CAMERA);
      expect(request).toHaveBeenCalledWith(PERMISSIONS.IOS.PHOTO_LIBRARY);
    });

    it('should handle mixed permission results', async () => {
      // Mock camera granted, photo library denied
      request
        .mockResolvedValueOnce(RESULTS.GRANTED) // Camera
        .mockResolvedValueOnce(RESULTS.DENIED); // Photo library

      const result = await ImagePickerService.requestPermissions();
      
      expect(result).toEqual({
        camera: true,
        photoLibrary: false,
        allGranted: false
      });
    });

    it('should handle permission request errors', async () => {
      // Mock permission request error
      request.mockRejectedValue(new Error('Permission request failed'));

      const result = await ImagePickerService.requestPermissions();
      
      expect(result).toEqual({
        camera: false,
        photoLibrary: false,
        allGranted: false
      });
    });
  });

  describe('getOptimizedOptions', () => {
    it('should return optimized options with default values', () => {
      const options = ImagePickerService.getOptimizedOptions();
      
      expect(options).toEqual({
        mediaType: 'photo',
        includeBase64: false,
        maxHeight: 1500,
        maxWidth: 1500,
        quality: 0.7,
        allowsEditing: false,
        storageOptions: {
          skipBackup: true,
          path: 'images'
        }
      });
    });

    it('should merge custom options with optimized defaults', () => {
      const customOptions = {
        quality: 0.5,
        maxHeight: 1000,
        allowsEditing: true
      };

      const options = ImagePickerService.getOptimizedOptions(customOptions);
      
      expect(options.quality).toBe(0.5);
      expect(options.maxHeight).toBe(1000);
      expect(options.allowsEditing).toBe(true);
      expect(options.maxWidth).toBe(1500); // Should keep default
    });
  });

  describe('getHighQualityOptions', () => {
    it('should return high quality options', () => {
      const options = ImagePickerService.getHighQualityOptions();
      
      expect(options).toEqual({
        mediaType: 'photo',
        includeBase64: false,
        maxHeight: 3000,
        maxWidth: 3000,
        quality: 1.0,
        allowsEditing: false,
        storageOptions: {
          skipBackup: true,
          path: 'images'
        }
      });
    });

    it('should merge custom options with high quality defaults', () => {
      const customOptions = {
        includeBase64: true,
        allowsEditing: true
      };

      const options = ImagePickerService.getHighQualityOptions(customOptions);
      
      expect(options.includeBase64).toBe(true);
      expect(options.allowsEditing).toBe(true);
      expect(options.quality).toBe(1.0); // Should keep high quality default
      expect(options.maxHeight).toBe(3000); // Should keep high quality default
    });
  });

  describe('_processImagePickerResponse', () => {
    it('should process valid image picker response', () => {
      const mockResponse = {
        assets: [{
          uri: 'file://test.jpg',
          width: 1000,
          height: 800,
          fileSize: 500000,
          type: 'image/jpeg',
          fileName: 'test.jpg'
        }]
      };

      const result = ImagePickerService._processImagePickerResponse(mockResponse, 'camera');
      
      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        uri: 'file://test.jpg',
        width: 1000,
        height: 800,
        fileSize: 500000,
        type: 'image/jpeg',
        fileName: 'test.jpg',
        timestamp: expect.any(Number),
        source: 'camera'
      });
    });

    it('should handle missing asset data gracefully', () => {
      const mockResponse = {
        assets: [{
          uri: 'file://test.jpg'
          // Missing other properties
        }]
      };

      const result = ImagePickerService._processImagePickerResponse(mockResponse, 'gallery');
      
      expect(result.success).toBe(true);
      expect(result.data.uri).toBe('file://test.jpg');
      expect(result.data.width).toBe(0);
      expect(result.data.height).toBe(0);
      expect(result.data.fileSize).toBe(0);
      expect(result.data.type).toBe('image/jpeg');
      expect(result.data.fileName).toMatch(/^image_\d+\.jpg$/);
      expect(result.data.source).toBe('gallery');
    });

    it('should handle response with no URI', () => {
      const mockResponse = {
        assets: [{
          width: 1000,
          height: 800
          // Missing URI
        }]
      };

      const result = ImagePickerService._processImagePickerResponse(mockResponse, 'camera');
      
      expect(result.success).toBe(false);
      expect(result.error.type).toBe(IMAGE_PICKER_ERRORS.INVALID_RESPONSE);
      expect(result.error.message).toBe('Invalid image URI received');
    });
  });
});