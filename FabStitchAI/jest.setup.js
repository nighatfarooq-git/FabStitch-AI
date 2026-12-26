/**
 * Jest setup file for React Native testing
 * Mocks native modules and provides test utilities
 */

import 'react-native-gesture-handler/jestSetup';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock Clipboard with state
let mockClipboardContent = '';
let mockHasClipboardString = false;

jest.mock('@react-native-clipboard/clipboard', () => ({
  getString: jest.fn(() => Promise.resolve(mockClipboardContent)),
  setString: jest.fn((content) => {
    mockClipboardContent = content;
    mockHasClipboardString = content.length > 0;
    return Promise.resolve();
  }),
  hasString: jest.fn(() => Promise.resolve(mockHasClipboardString)),
  hasImage: jest.fn(() => Promise.resolve(false)),
  hasURL: jest.fn(() => Promise.resolve(false)),
  hasWebURL: jest.fn(() => Promise.resolve(false)),
  getImage: jest.fn(() => Promise.resolve('')),
  getImageJPG: jest.fn(() => Promise.resolve('')),
  getImagePNG: jest.fn(() => Promise.resolve('')),
  setImage: jest.fn(() => Promise.resolve()),
  getURL: jest.fn(() => Promise.resolve('')),
  setURL: jest.fn(() => Promise.resolve()),
  getWebURL: jest.fn(() => Promise.resolve('')),
  setWebURL: jest.fn(() => Promise.resolve()),
}));

// Mock React Native FS with state
const mockFileSystem = {};
const mockDirectories = new Set();

jest.mock('react-native-fs', () => ({
  DocumentDirectoryPath: '/mock/documents',
  CachesDirectoryPath: '/mock/caches',
  ExternalDirectoryPath: '/mock/external',
  writeFile: jest.fn((path, content) => {
    mockFileSystem[path] = content;
    return Promise.resolve();
  }),
  readFile: jest.fn((path) => {
    return Promise.resolve(mockFileSystem[path] || 'mock file content');
  }),
  exists: jest.fn((path) => {
    return Promise.resolve(mockFileSystem.hasOwnProperty(path) || mockDirectories.has(path));
  }),
  stat: jest.fn((path) => {
    const isDirectory = mockDirectories.has(path);
    return Promise.resolve({
      isFile: () => !isDirectory,
      isDirectory: () => isDirectory,
      size: mockFileSystem[path] ? mockFileSystem[path].length : 1024,
      mtime: new Date(),
      ctime: new Date(),
    });
  }),
  readDir: jest.fn(() => Promise.resolve([
    {
      name: 'mock-file.txt',
      path: '/mock/documents/mock-file.txt',
      size: 1024,
      isFile: () => true,
      isDirectory: () => false,
      mtime: new Date(),
      ctime: new Date(),
    }
  ])),
  mkdir: jest.fn((path) => {
    mockDirectories.add(path);
    return Promise.resolve();
  }),
  unlink: jest.fn((path) => {
    delete mockFileSystem[path];
    mockDirectories.delete(path);
    return Promise.resolve();
  }),
  appendFile: jest.fn((path, content) => {
    mockFileSystem[path] = (mockFileSystem[path] || '') + content;
    return Promise.resolve();
  }),
  copyFile: jest.fn(() => Promise.resolve()),
  moveFile: jest.fn(() => Promise.resolve()),
}));

// Mock Image Picker
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn((options, callback) => {
    callback({
      didCancel: false,
      errorMessage: undefined,
      assets: [
        {
          uri: 'file://mock-image.jpg',
          width: 1920,
          height: 1080,
          fileSize: 500000,
          type: 'image/jpeg',
          fileName: 'mock-image.jpg',
        },
      ],
    });
  }),
  launchCamera: jest.fn((options, callback) => {
    callback({
      didCancel: false,
      errorMessage: undefined,
      assets: [
        {
          uri: 'file://mock-camera-image.jpg',
          width: 1920,
          height: 1080,
          fileSize: 500000,
          type: 'image/jpeg',
          fileName: 'mock-camera-image.jpg',
        },
      ],
    });
  }),
}));

// Mock Camera Roll
jest.mock('@react-native-camera-roll/camera-roll', () => ({
  CameraRoll: {
    getPhotos: jest.fn(() => Promise.resolve({
      edges: [
        {
          node: {
            image: {
              uri: 'file://mock-photo.jpg',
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
    })),
    save: jest.fn(() => Promise.resolve('mock-saved-uri')),
  },
}));

// Mock Vision Camera (commented out as package is not installed)
// jest.mock('react-native-vision-camera', () => ({
//   Camera: {
//     getCameraPermissionStatus: jest.fn(() => 'authorized'),
//     requestCameraPermission: jest.fn(() => Promise.resolve('authorized')),
//     getMicrophonePermissionStatus: jest.fn(() => 'authorized'),
//     requestMicrophonePermission: jest.fn(() => Promise.resolve('authorized')),
//   },
//   useCameraDevices: jest.fn(() => ({
//     back: {
//       id: 'back-camera',
//       position: 'back',
//       hasFlash: true,
//       hasTorch: true,
//       minFocusDistance: 0,
//       isMultiCam: false,
//       supportsDepthCapture: false,
//       supportsRawCapture: false,
//       supportsLowLightBoost: false,
//       supportsFocus: true,
//       hardwareLevel: 'full',
//       sensorOrientation: 90,
//       formats: [],
//     },
//     front: {
//       id: 'front-camera',
//       position: 'front',
//       hasFlash: false,
//       hasTorch: false,
//       minFocusDistance: 0,
//       isMultiCam: false,
//       supportsDepthCapture: false,
//       supportsRawCapture: false,
//       supportsLowLightBoost: false,
//       supportsFocus: true,
//       hardwareLevel: 'full',
//       sensorOrientation: 270,
//       formats: [],
//     },
//   })),
// }));

// Mock React Navigation
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      dispatch: jest.fn(),
    }),
    useRoute: () => ({
      params: {},
    }),
  };
});

// Mock Reanimated
jest.mock('react-native-reanimated', () => {
  const { View, Text, ScrollView, Image } = require('react-native');
  
  const AnimatedView = View;
  const AnimatedText = Text;
  const AnimatedScrollView = ScrollView;
  const AnimatedImage = Image;
  
  return {
    default: {
      View: AnimatedView,
      Text: AnimatedText,
      ScrollView: AnimatedScrollView,
      Image: AnimatedImage,
      createAnimatedComponent: (component) => component,
      call: () => {},
    },
    View: AnimatedView,
    Text: AnimatedText,
    ScrollView: AnimatedScrollView,
    Image: AnimatedImage,
    useSharedValue: jest.fn((initial) => ({ value: initial })),
    useAnimatedStyle: jest.fn((callback) => {
      return callback ? callback() : {};
    }),
    withTiming: jest.fn((value, config) => ({ 
      value, 
      config, 
      type: 'timing' 
    })),
    withSpring: jest.fn((value, config) => ({ 
      value, 
      config, 
      type: 'spring' 
    })),
    runOnJS: jest.fn((callback) => callback),
    Easing: {
      linear: jest.fn(),
      ease: jest.fn(),
      quad: jest.fn(),
      cubic: jest.fn(),
    },
  };
});

// Mock Gesture Handler
jest.mock('react-native-gesture-handler', () => {
  const View = require('react-native/Libraries/Components/View/View');
  return {
    GestureHandlerRootView: View,
    PanGestureHandler: View,
    TapGestureHandler: View,
    FlingGestureHandler: View,
    ForceTouchGestureHandler: View,
    LongPressGestureHandler: View,
    PinchGestureHandler: View,
    RotationGestureHandler: View,
    State: {
      UNDETERMINED: 0,
      FAILED: 1,
      BEGAN: 2,
      CANCELLED: 3,
      ACTIVE: 4,
      END: 5,
    },
    Directions: {
      RIGHT: 1,
      LEFT: 2,
      UP: 4,
      DOWN: 8,
    },
  };
});

// Mock Safe Area Context
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }) => children,
  SafeAreaView: ({ children }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
}));

// Mock Vector Icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('react-native-vector-icons/FontAwesome', () => 'Icon');
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');

// Mock Permissions
jest.mock('react-native-permissions', () => ({
  PERMISSIONS: {
    ANDROID: {
      CAMERA: 'android.permission.CAMERA',
      WRITE_EXTERNAL_STORAGE: 'android.permission.WRITE_EXTERNAL_STORAGE',
      READ_EXTERNAL_STORAGE: 'android.permission.READ_EXTERNAL_STORAGE',
    },
    IOS: {
      CAMERA: 'ios.permission.CAMERA',
      PHOTO_LIBRARY: 'ios.permission.PHOTO_LIBRARY',
    },
  },
  RESULTS: {
    GRANTED: 'granted',
    DENIED: 'denied',
    BLOCKED: 'blocked',
    UNAVAILABLE: 'unavailable',
  },
  request: jest.fn(() => Promise.resolve('granted')),
  check: jest.fn(() => Promise.resolve('granted')),
  requestMultiple: jest.fn(() => Promise.resolve({})),
}));

// Silence the warning: Animated: `useNativeDriver` is not supported
// Note: This mock is not needed for React Native 0.80+

// Mock other native modules
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  
  const MockSvgComponent = (props) => React.createElement(View, props, props.children);
  
  return {
    default: MockSvgComponent,
    Svg: MockSvgComponent,
    Circle: MockSvgComponent,
    Path: MockSvgComponent,
    G: MockSvgComponent,
    Rect: MockSvgComponent,
    Line: MockSvgComponent,
    Polygon: MockSvgComponent,
    Polyline: MockSvgComponent,
    Text: MockSvgComponent,
    Ellipse: MockSvgComponent,
  };
});
jest.mock('react-native-share', () => ({
  default: {
    open: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock('react-native-splash-screen', () => ({
  hide: jest.fn(),
  show: jest.fn(),
}));

// Global test setup
global.__DEV__ = true;