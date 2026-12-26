# PoseDetectionService

A React Native service for pose detection using TensorFlow.js and MediaPipe BlazePose models.

## Features

- **Model Loading**: Automatic loading and caching of pose detection models
- **Image Preprocessing**: Handles image resizing, normalization, and validation
- **Pose Detection**: Detects human poses with confidence scoring
- **Landmark Validation**: Filters poses based on confidence and anatomical consistency
- **Memory Management**: Efficient tensor memory management and cleanup
- **Error Handling**: Comprehensive error handling with detailed error messages

## Installation

The service requires the following dependencies (already included in package.json):

```json
{
  "@tensorflow/tfjs": "^4.22.0",
  "@tensorflow/tfjs-react-native": "^1.0.0",
  "@tensorflow-models/pose-detection": "^2.1.3",
  "@react-native-async-storage/async-storage": "^1.24.0",
  "react-native-fs": "^2.20.0"
}
```

## Usage

### Basic Usage

```javascript
import PoseDetectionService from '../services/PoseDetectionService';

// Load the model (call once at app startup)
await PoseDetectionService.loadModel();

// Check if model is ready
if (PoseDetectionService.isModelReady()) {
  // Detect poses in an image
  const result = await PoseDetectionService.detectPose('file://path/to/image.jpg');
  
  console.log(`Found ${result.validCount} valid poses`);
  console.log('Poses:', result.poses);
}
```

### Advanced Usage

```javascript
// Load model with error handling
try {
  await PoseDetectionService.loadModel();
  console.log('Model loaded successfully');
} catch (error) {
  console.error('Failed to load model:', error.message);
}

// Detect poses with custom options
const options = {
  maxWidth: 640,
  maxHeight: 480,
  maintainAspectRatio: true
};

const result = await PoseDetectionService.detectPose(imageUri, options);

// Process results
if (result.validCount > 0) {
  result.poses.forEach((pose, index) => {
    console.log(`Pose ${index + 1}:`);
    console.log(`  Confidence: ${pose.score}`);
    console.log(`  Keypoints: ${pose.keypoints.length}`);
    
    // Access specific keypoints
    const leftShoulder = pose.keypoints.find(kp => kp.name === 'left_shoulder');
    if (leftShoulder && leftShoulder.score > 0.7) {
      console.log(`  Left shoulder: (${leftShoulder.x}, ${leftShoulder.y})`);
    }
  });
} else {
  console.log('No valid poses detected');
  console.log('Rejection reasons:', result.rejectedPoses.map(r => r.rejectionReason));
}
```

## API Reference

### Methods

#### `loadModel(): Promise<void>`
Loads the pose detection model. Should be called once at app startup.

**Throws**: Error if model loading fails

#### `detectPose(imageUri: string, options?: Object): Promise<Object>`
Detects poses in the given image.

**Parameters**:
- `imageUri`: Local file URI or base64 data URI
- `options`: Optional configuration object
  - `maxWidth`: Maximum image width (default: 512)
  - `maxHeight`: Maximum image height (default: 512)
  - `maintainAspectRatio`: Whether to maintain aspect ratio (default: true)

**Returns**: Promise resolving to detection results:
```javascript
{
  poses: Array,           // Valid poses found
  rejectedPoses: Array,   // Poses rejected due to low confidence
  originalDimensions: Object, // Original image dimensions
  totalDetected: number,  // Total poses detected
  validCount: number      // Number of valid poses
}
```

#### `isModelReady(): boolean`
Returns true if the model is loaded and ready for inference.

#### `getModelStatus(): Object`
Returns detailed model status:
```javascript
{
  isLoaded: boolean,    // Whether model is loaded
  isLoading: boolean,   // Whether model is currently loading
  hasDetector: boolean  // Whether detector instance exists
}
```

#### `getMemoryInfo(): Object`
Returns memory usage information:
```javascript
{
  tensorflowMemory: Object, // TensorFlow.js memory stats
  modelLoaded: boolean,     // Model loading status
  detectorExists: boolean   // Detector existence status
}
```

#### `clearModelCache(): Promise<void>`
Clears the model cache, forcing a reload on next use.

#### `dispose(): void`
Disposes of the service and frees memory. Call when no longer needed.

## Pose Keypoints

The service detects 17 keypoints using the MoveNet model:

- `nose`
- `left_eye`, `right_eye`
- `left_ear`, `right_ear`
- `left_shoulder`, `right_shoulder`
- `left_elbow`, `right_elbow`
- `left_wrist`, `right_wrist`
- `left_hip`, `right_hip`
- `left_knee`, `right_knee`
- `left_ankle`, `right_ankle`

Each keypoint has:
```javascript
{
  name: string,    // Keypoint name
  x: number,       // X coordinate in pixels
  y: number,       // Y coordinate in pixels
  score: number    // Confidence score (0-1)
}
```

## Error Handling

The service provides detailed error messages for common issues:

- **Model Loading Errors**: Network issues, insufficient memory
- **Image Processing Errors**: Invalid format, file not found, too large
- **Pose Detection Errors**: Low confidence, no person detected
- **Validation Errors**: Anatomical inconsistencies, missing keypoints

```javascript
try {
  const result = await PoseDetectionService.detectPose(imageUri);
} catch (error) {
  if (error.message.includes('Model not loaded')) {
    // Handle model not loaded
    await PoseDetectionService.loadModel();
  } else if (error.message.includes('Image validation failed')) {
    // Handle invalid image
    console.error('Invalid image:', error.message);
  } else {
    // Handle other errors
    console.error('Detection failed:', error.message);
  }
}
```

## Performance Tips

1. **Load model once**: Call `loadModel()` at app startup, not before each detection
2. **Resize images**: Large images are automatically resized, but pre-resizing can improve performance
3. **Monitor memory**: Use `getMemoryInfo()` to monitor tensor memory usage
4. **Dispose properly**: Call `dispose()` when the service is no longer needed

## Troubleshooting

### Model Loading Issues
- Ensure device has internet connection for initial model download
- Check available device memory (models require ~50MB)
- Verify TensorFlow.js is properly initialized

### Detection Issues
- Ensure image contains a clear view of a person
- Check image quality and lighting
- Verify image format is supported (JPG, PNG, WebP)
- Try different poses or camera angles

### Memory Issues
- Monitor tensor memory with `getMemoryInfo()`
- Dispose of unused tensors
- Restart the service if memory usage is high

## Demo Component

See `PoseDetectionDemo.jsx` for a complete example of how to use the service in a React Native component.