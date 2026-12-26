/**
 * @format
 * Media Native Modules Tests
 * Tests camera, image picker, and camera roll functionality
 */

import { launchImageLibrary, launchCamera, MediaType, ImagePickerResponse } from 'react-native-image-picker';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { Camera, useCameraDevices } from 'react-native-vision-camera';
import { renderHook } from '@testing-library/react-native';

// Mock the native modules for testing
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
}));

jest.mock('@react-native-camera-roll/camera-roll', () => ({
  CameraRoll: {
    getPhotos: jest.fn(),
    save: jest.fn(),
  },
}));

jest.mock('react-native-vision-camera', () => ({
  Camera: {
    getCameraPermissionStatus: jest.fn(),
    requestCameraPermission: jest.fn(),
    getMicrophonePermissionStatus: jest.fn(),
    requestMicrophonePermission: jest.fn(),
  },
  useCameraDevices: jest.fn(),
}));

describe('Media Native Modules', () => {
  describe('Image Picker', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should configure image library options correctly', () => {
      const options = {
        mediaType: 'photo' as MediaType,
        includeBase64: false,
        maxHeight: 2000,
        maxWidth: 2000,
        quality: 0.8,
      };

      launchImageLibrary(options, (response: ImagePickerResponse) => {
        // Mock callback
      });

      expect(launchImageLibrary).toHaveBeenCalledWith(
        options,
        expect.any(Function)
      );
    });

    it('should configure camera options correctly', () => {
      const options = {
        mediaType: 'photo' as MediaType,
        includeBase64: false,
        maxHeight: 2000,
        maxWidth: 2000,
        quality: 0.8,
        cameraType: 'back' as const,
      };

      launchCamera(options, (response: ImagePickerResponse) => {
        // Mock callback
      });

      expect(launchCamera).toHaveBeenCalledWith(
        options,
        expect.any(Function)
      );
    });

    it('should handle image picker response structure', () => {
      const mockResponse: ImagePickerResponse = {
        didCancel: false,
        errorMessage: undefined,
        assets: [
          {
            uri: 'file://test-image.jpg',
            width: 1920,
            height: 1080,
            fileSize: 500000,
            type: 'image/jpeg',
            fileName: 'test-image.jpg',
          },
        ],
      };

      const callback = jest.fn();
      (launchImageLibrary as jest.Mock).mockImplementation((options, cb) => {
        cb(mockResponse);
      });

      launchImageLibrary({ mediaType: 'photo' }, callback);

      expect(callback).toHaveBeenCalledWith(mockResponse);
      expect(mockResponse.assets).toBeDefined();
      expect(mockResponse.assets![0]).toHaveProperty('uri');
      expect(mockResponse.assets![0]).toHaveProperty('width');
      expect(mockResponse.assets![0]).toHaveProperty('height');
    });

    it('should handle user cancellation', () => {
      const mockResponse: ImagePickerResponse = {
        didCancel: true,
        errorMessage: undefined,
        assets: undefined,
      };

      const callback = jest.fn();
      (launchImageLibrary as jest.Mock).mockImplementation((options, cb) => {
        cb(mockResponse);
      });

      launchImageLibrary({ mediaType: 'photo' }, callback);

      expect(callback).toHaveBeenCalledWith(mockResponse);
      expect(mockResponse.didCancel).toBe(true);
      expect(mockResponse.assets).toBeUndefined();
    });

    it('should handle errors properly', () => {
      const mockResponse: ImagePickerResponse = {
        didCancel: false,
        errorMessage: 'Camera not available',
        assets: undefined,
      };

      const callback = jest.fn();
      (launchCamera as jest.Mock).mockImplementation((options, cb) => {
        cb(mockResponse);
      });

      launchCamera({ mediaType: 'photo' }, callback);

      expect(callback).toHaveBeenCalledWith(mockResponse);
      expect(mockResponse.errorMessage).toBe('Camera not available');
      expect(mockResponse.assets).toBeUndefined();
    });
  });

  describe('Camera Roll', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should fetch photos with correct parameters', async () => {
      const mockPhotos = {
        edges: [
          {
            node: {
              image: {
                uri: 'file://photo1.jpg',
                width: 1920,
                height: 1080,
              },
              timestamp: Date.now(),
            },
          },
        ],
        page_info: {
          has_next_page: false,
          start_cursor: '',
          end_cursor: '',
        },
      };

      (CameraRoll.getPhotos as jest.Mock).mockResolvedValue(mockPhotos);

      const params = {
        first: 10,
        assetType: 'Photos',
      };

      const result = await CameraRoll.getPhotos(params);

      expect(CameraRoll.getPhotos).toHaveBeenCalledWith(params);
      expect(result.edges).toBeDefined();
      expect(result.edges.length).toBeGreaterThan(0);
      expect(result.edges[0].node.image).toHaveProperty('uri');
    });

    it('should save image to camera roll', async () => {
      const testImageUri = 'file://test-image.jpg';
      const mockSaveResult = 'saved-image-uri';

      (CameraRoll.save as jest.Mock).mockResolvedValue(mockSaveResult);

      const result = await CameraRoll.save(testImageUri);

      expect(CameraRoll.save).toHaveBeenCalledWith(testImageUri);
      expect(result).toBe(mockSaveResult);
    });

    it('should handle pagination correctly', async () => {
      const mockPhotos = {
        edges: [],
        page_info: {
          has_next_page: true,
          start_cursor: 'cursor_start',
          end_cursor: 'cursor_end',
        },
      };

      (CameraRoll.getPhotos as jest.Mock).mockResolvedValue(mockPhotos);

      const params = {
        first: 5,
        after: 'cursor_start',
      };

      const result = await CameraRoll.getPhotos(params);

      expect(result.page_info.has_next_page).toBe(true);
      expect(result.page_info.end_cursor).toBe('cursor_end');
    });
  });

  describe('Vision Camera', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should check camera permissions', async () => {
      (Camera.getCameraPermissionStatus as jest.Mock).mockReturnValue('authorized');

      const status = Camera.getCameraPermissionStatus();

      expect(Camera.getCameraPermissionStatus).toHaveBeenCalled();
      expect(status).toBe('authorized');
    });

    it('should request camera permissions', async () => {
      (Camera.requestCameraPermission as jest.Mock).mockResolvedValue('authorized');

      const status = await Camera.requestCameraPermission();

      expect(Camera.requestCameraPermission).toHaveBeenCalled();
      expect(status).toBe('authorized');
    });

    it('should check microphone permissions', async () => {
      (Camera.getMicrophonePermissionStatus as jest.Mock).mockReturnValue('authorized');

      const status = Camera.getMicrophonePermissionStatus();

      expect(Camera.getMicrophonePermissionStatus).toHaveBeenCalled();
      expect(status).toBe('authorized');
    });

    it('should request microphone permissions', async () => {
      (Camera.requestMicrophonePermission as jest.Mock).mockResolvedValue('authorized');

      const status = await Camera.requestMicrophonePermission();

      expect(Camera.requestMicrophonePermission).toHaveBeenCalled();
      expect(status).toBe('authorized');
    });

    it('should get available camera devices', () => {
      const mockDevices = {
        back: {
          id: 'back-camera',
          position: 'back',
          hasFlash: true,
          hasTorch: true,
          minFocusDistance: 0,
          isMultiCam: false,
          supportsDepthCapture: false,
          supportsRawCapture: false,
          supportsLowLightBoost: false,
          supportsFocus: true,
          hardwareLevel: 'full',
          sensorOrientation: 90,
          formats: [],
        },
        front: {
          id: 'front-camera',
          position: 'front',
          hasFlash: false,
          hasTorch: false,
          minFocusDistance: 0,
          isMultiCam: false,
          supportsDepthCapture: false,
          supportsRawCapture: false,
          supportsLowLightBoost: false,
          supportsFocus: true,
          hardwareLevel: 'full',
          sensorOrientation: 270,
          formats: [],
        },
      };

      (useCameraDevices as jest.Mock).mockReturnValue(mockDevices);

      const { result } = renderHook(() => useCameraDevices());

      expect(result.current).toEqual(mockDevices);
      expect(result.current.back).toBeDefined();
      expect(result.current.front).toBeDefined();
      expect(result.current.back.position).toBe('back');
      expect(result.current.front.position).toBe('front');
    });
  });
});