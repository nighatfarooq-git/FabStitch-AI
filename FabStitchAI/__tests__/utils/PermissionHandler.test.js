/**
 * Unit tests for PermissionHandler utility class
 */

import { Platform, Alert, Linking } from 'react-native';
import { PERMISSIONS, RESULTS, check, request, openSettings } from 'react-native-permissions';
import PermissionHandler from '../../src/utils/PermissionHandler';

// Mock react-native modules
jest.mock('react-native', () => ({
  Platform: {
    select: jest.fn((obj) => obj.ios), // Default to iOS for testing
  },
  Alert: {
    alert: jest.fn(),
  },
  Linking: {
    openSettings: jest.fn(),
  },
}));

// Mock react-native-permissions
jest.mock('react-native-permissions', () => ({
  PERMISSIONS: {
    IOS: {
      CAMERA: 'ios.permission.CAMERA',
      PHOTO_LIBRARY: 'ios.permission.PHOTO_LIBRARY',
    },
    ANDROID: {
      CAMERA: 'android.permission.CAMERA',
      READ_EXTERNAL_STORAGE: 'android.permission.READ_EXTERNAL_STORAGE',
    },
  },
  RESULTS: {
    GRANTED: 'granted',
    DENIED: 'denied',
    BLOCKED: 'blocked',
    UNAVAILABLE: 'unavailable',
  },
  check: jest.fn(),
  request: jest.fn(),
  openSettings: jest.fn(),
}));

describe('PermissionHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    console.error = jest.fn(); // Mock console.error to avoid noise in tests
  });

  describe('Platform-specific permission constants', () => {
    test('should set iOS permissions correctly', () => {
      // Since Platform.select is mocked to return iOS values by default
      expect(PermissionHandler.CAMERA_PERMISSION).toBe('ios.permission.CAMERA');
      expect(PermissionHandler.PHOTO_LIBRARY_PERMISSION).toBe('ios.permission.PHOTO_LIBRARY');
    });

    test('should have photo library permission constant', () => {
      // Test that both permission constants are defined
      expect(PermissionHandler.PHOTO_LIBRARY_PERMISSION).toBe('ios.permission.PHOTO_LIBRARY');
    });
  });

  describe('checkCameraPermission', () => {
    test('should return granted status', async () => {
      check.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.checkCameraPermission();
      expect(result).toBe('granted');
      expect(check).toHaveBeenCalledWith('ios.permission.CAMERA');
    });

    test('should return denied status', async () => {
      check.mockResolvedValue(RESULTS.DENIED);

      const result = await PermissionHandler.checkCameraPermission();
      expect(result).toBe('denied');
    });

    test('should return blocked status', async () => {
      check.mockResolvedValue(RESULTS.BLOCKED);

      const result = await PermissionHandler.checkCameraPermission();
      expect(result).toBe('blocked');
    });

    test('should return unavailable status', async () => {
      check.mockResolvedValue(RESULTS.UNAVAILABLE);

      const result = await PermissionHandler.checkCameraPermission();
      expect(result).toBe('unavailable');
    });

    test('should handle errors gracefully', async () => {
      check.mockRejectedValue(new Error('Permission check failed'));

      const result = await PermissionHandler.checkCameraPermission();
      expect(result).toBe('unavailable');
      expect(console.error).toHaveBeenCalledWith('Error checking camera permission:', expect.any(Error));
    });
  });

  describe('checkPhotoLibraryPermission', () => {
    test('should return granted status', async () => {
      check.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.checkPhotoLibraryPermission();
      expect(result).toBe('granted');
      expect(check).toHaveBeenCalledWith('ios.permission.PHOTO_LIBRARY');
    });

    test('should return denied status', async () => {
      check.mockResolvedValue(RESULTS.DENIED);

      const result = await PermissionHandler.checkPhotoLibraryPermission();
      expect(result).toBe('denied');
    });

    test('should handle errors gracefully', async () => {
      check.mockRejectedValue(new Error('Permission check failed'));

      const result = await PermissionHandler.checkPhotoLibraryPermission();
      expect(result).toBe('unavailable');
      expect(console.error).toHaveBeenCalledWith('Error checking photo library permission:', expect.any(Error));
    });
  });

  describe('requestCameraPermission', () => {
    test('should return granted status after successful request', async () => {
      request.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.requestCameraPermission();
      expect(result).toBe('granted');
      expect(request).toHaveBeenCalledWith('ios.permission.CAMERA');
    });

    test('should return denied status after unsuccessful request', async () => {
      request.mockResolvedValue(RESULTS.DENIED);

      const result = await PermissionHandler.requestCameraPermission();
      expect(result).toBe('denied');
    });

    test('should handle errors gracefully', async () => {
      request.mockRejectedValue(new Error('Permission request failed'));

      const result = await PermissionHandler.requestCameraPermission();
      expect(result).toBe('denied');
      expect(console.error).toHaveBeenCalledWith('Error requesting camera permission:', expect.any(Error));
    });
  });

  describe('requestPhotoLibraryPermission', () => {
    test('should return granted status after successful request', async () => {
      request.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.requestPhotoLibraryPermission();
      expect(result).toBe('granted');
      expect(request).toHaveBeenCalledWith('ios.permission.PHOTO_LIBRARY');
    });

    test('should return denied status after unsuccessful request', async () => {
      request.mockResolvedValue(RESULTS.DENIED);

      const result = await PermissionHandler.requestPhotoLibraryPermission();
      expect(result).toBe('denied');
    });

    test('should handle errors gracefully', async () => {
      request.mockRejectedValue(new Error('Permission request failed'));

      const result = await PermissionHandler.requestPhotoLibraryPermission();
      expect(result).toBe('denied');
      expect(console.error).toHaveBeenCalledWith('Error requesting photo library permission:', expect.any(Error));
    });
  });

  describe('showPermissionDeniedAlert', () => {
    test('should show blocked camera permission alert with settings option', () => {
      PermissionHandler.showPermissionDeniedAlert('camera', 'blocked');

      expect(Alert.alert).toHaveBeenCalledWith(
        'Camera Access Required',
        'FabStitchAI needs access to your camera to capture and analyze images for body measurements. Please enable this permission in your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: expect.any(Function) }
        ]
      );
    });

    test('should show blocked gallery permission alert with settings option', () => {
      PermissionHandler.showPermissionDeniedAlert('gallery', 'blocked');

      expect(Alert.alert).toHaveBeenCalledWith(
        'Photo Library Access Required',
        'FabStitchAI needs access to your photo library to capture and analyze images for body measurements. Please enable this permission in your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: expect.any(Function) }
        ]
      );
    });

    test('should show denied camera permission alert with retry option', () => {
      PermissionHandler.showPermissionDeniedAlert('camera', 'denied');

      expect(Alert.alert).toHaveBeenCalledWith(
        'Camera Access Required',
        'To take photos for body measurement analysis, FabStitchAI needs access to your camera. This helps ensure accurate measurements for your custom clothing.',
        [
          { text: 'Not Now', style: 'cancel' },
          { text: 'Allow Access', onPress: expect.any(Function) }
        ]
      );
    });

    test('should show denied gallery permission alert with retry option', () => {
      PermissionHandler.showPermissionDeniedAlert('gallery', 'denied');

      expect(Alert.alert).toHaveBeenCalledWith(
        'Photo Library Access Required',
        'To select images for body measurement analysis, FabStitchAI needs access to your photo library. This helps ensure accurate measurements for your custom clothing.',
        [
          { text: 'Not Now', style: 'cancel' },
          { text: 'Allow Access', onPress: expect.any(Function) }
        ]
      );
    });

    test('should handle openSettings failure gracefully', async () => {
      openSettings.mockRejectedValue(new Error('Failed to open settings'));
      Linking.openSettings.mockResolvedValue();

      PermissionHandler.showPermissionDeniedAlert('camera', 'blocked');

      // Get the onPress function from the Alert.alert call
      const alertCall = Alert.alert.mock.calls[0];
      const buttons = alertCall[2];
      const openSettingsButton = buttons.find(button => button.text === 'Open Settings');

      // Execute the onPress function
      await openSettingsButton.onPress();

      expect(openSettings).toHaveBeenCalled();
      expect(Linking.openSettings).toHaveBeenCalled();
    });
  });

  describe('checkAllPermissions', () => {
    test('should return status for both permissions when granted', async () => {
      check.mockResolvedValueOnce(RESULTS.GRANTED).mockResolvedValueOnce(RESULTS.GRANTED);

      const result = await PermissionHandler.checkAllPermissions();

      expect(result).toEqual({
        camera: 'granted',
        photoLibrary: 'granted',
        allGranted: true,
      });
    });

    test('should return status when camera denied', async () => {
      check.mockResolvedValueOnce(RESULTS.DENIED).mockResolvedValueOnce(RESULTS.GRANTED);

      const result = await PermissionHandler.checkAllPermissions();

      expect(result).toEqual({
        camera: 'denied',
        photoLibrary: 'granted',
        allGranted: false,
      });
    });

    test('should return status when photo library denied', async () => {
      check.mockResolvedValueOnce(RESULTS.GRANTED).mockResolvedValueOnce(RESULTS.DENIED);

      const result = await PermissionHandler.checkAllPermissions();

      expect(result).toEqual({
        camera: 'granted',
        photoLibrary: 'denied',
        allGranted: false,
      });
    });
  });

  describe('requestAllPermissions', () => {
    test('should request and return status for both permissions', async () => {
      request.mockResolvedValueOnce(RESULTS.GRANTED).mockResolvedValueOnce(RESULTS.GRANTED);

      const result = await PermissionHandler.requestAllPermissions();

      expect(result).toEqual({
        camera: 'granted',
        photoLibrary: 'granted',
        allGranted: true,
      });
      expect(request).toHaveBeenCalledTimes(2);
    });
  });

  describe('canAccessImageSource', () => {
    test('should return true for camera when permission granted', async () => {
      check.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.canAccessImageSource('camera');
      expect(result).toBe(true);
    });

    test('should return false for camera when permission denied', async () => {
      check.mockResolvedValue(RESULTS.DENIED);

      const result = await PermissionHandler.canAccessImageSource('camera');
      expect(result).toBe(false);
    });

    test('should return true for gallery when permission granted', async () => {
      check.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.canAccessImageSource('gallery');
      expect(result).toBe(true);
    });

    test('should return false for gallery when permission denied', async () => {
      check.mockResolvedValue(RESULTS.DENIED);

      const result = await PermissionHandler.canAccessImageSource('gallery');
      expect(result).toBe(false);
    });

    test('should return false for unknown source', async () => {
      const result = await PermissionHandler.canAccessImageSource('unknown');
      expect(result).toBe(false);
    });
  });

  describe('handlePermissionRequest', () => {
    test('should return true when camera permission already granted', async () => {
      check.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.handlePermissionRequest('camera');
      expect(result).toBe(true);
      expect(request).not.toHaveBeenCalled();
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    test('should show alert and return false when camera permission blocked', async () => {
      check.mockResolvedValue(RESULTS.BLOCKED);

      const result = await PermissionHandler.handlePermissionRequest('camera');
      expect(result).toBe(false);
      expect(Alert.alert).toHaveBeenCalled();
      expect(request).not.toHaveBeenCalled();
    });

    test('should request permission and return true when granted', async () => {
      check.mockResolvedValue(RESULTS.DENIED);
      request.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.handlePermissionRequest('camera');
      expect(result).toBe(true);
      expect(request).toHaveBeenCalled();
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    test('should request permission and show alert when still denied', async () => {
      check.mockResolvedValue(RESULTS.DENIED);
      request.mockResolvedValue(RESULTS.DENIED);

      const result = await PermissionHandler.handlePermissionRequest('camera');
      expect(result).toBe(false);
      expect(request).toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalled();
    });

    test('should handle gallery permission requests', async () => {
      check.mockResolvedValue(RESULTS.DENIED);
      request.mockResolvedValue(RESULTS.GRANTED);

      const result = await PermissionHandler.handlePermissionRequest('gallery');
      expect(result).toBe(true);
    });
  });

  describe('_mapPermissionResult', () => {
    test('should map GRANTED result correctly', () => {
      const result = PermissionHandler._mapPermissionResult(RESULTS.GRANTED);
      expect(result).toBe('granted');
    });

    test('should map DENIED result correctly', () => {
      const result = PermissionHandler._mapPermissionResult(RESULTS.DENIED);
      expect(result).toBe('denied');
    });

    test('should map BLOCKED result correctly', () => {
      const result = PermissionHandler._mapPermissionResult(RESULTS.BLOCKED);
      expect(result).toBe('blocked');
    });

    test('should map UNAVAILABLE result correctly', () => {
      const result = PermissionHandler._mapPermissionResult(RESULTS.UNAVAILABLE);
      expect(result).toBe('unavailable');
    });

    test('should map unknown result to unavailable', () => {
      const result = PermissionHandler._mapPermissionResult('unknown');
      expect(result).toBe('unavailable');
    });
  });
});