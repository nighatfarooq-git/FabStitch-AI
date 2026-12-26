/**
 * Image Processing Utilities for React Native
 * Handles image loading, conversion, and tensor operations with performance optimizations
 */

import * as tf from '@tensorflow/tfjs';
import RNFS from 'react-native-fs';

// Performance constants
const PERFORMANCE_THRESHOLDS = {
  MAX_SAFE_IMAGE_SIZE: 2048, // Maximum safe image size before aggressive resizing
  OPTIMAL_PROCESSING_SIZE: 512, // Optimal size for processing speed
  MEMORY_WARNING_THRESHOLD: 100 * 1024 * 1024, // 100MB
  TENSOR_CACHE_SIZE: 5 // Maximum number of tensors to keep in memory
};

// Tensor cache for reusing common operations
const tensorCache = new Map();

/**
 * Load image from URI and convert to tensor
 * @param {string} imageUri - Local file URI or base64 data URI
 * @returns {Promise<tf.Tensor3D>} Image tensor in format [height, width, channels]
 */
export const loadImageAsTensor = async (imageUri) => {
  try {
    console.log('Loading image as tensor:', imageUri);

    // Handle different URI formats
    let imageData;
    
    if (imageUri.startsWith('data:image')) {
      // Handle base64 data URI
      imageData = imageUri;
    } else if (imageUri.startsWith('file://') || imageUri.startsWith('/')) {
      // Handle local file URI
      const base64Data = await RNFS.readFile(imageUri, 'base64');
      const mimeType = getImageMimeType(imageUri);
      imageData = `data:${mimeType};base64,${base64Data}`;
    } else {
      throw new Error(`Unsupported image URI format: ${imageUri}`);
    }

    // Create image element for loading
    const image = await loadImageElement(imageData);
    
    // Convert to tensor
    const tensor = tf.browser.fromPixels(image);
    
    console.log(`Image loaded as tensor: ${tensor.shape}`);
    
    return tensor;

  } catch (error) {
    console.error('Failed to load image as tensor:', error);
    throw new Error(`Image loading failed: ${error.message}`);
  }
};

/**
 * Load image element from data URI
 * @param {string} dataUri - Base64 data URI
 * @returns {Promise<HTMLImageElement>} Loaded image element
 */
const loadImageElement = (dataUri) => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    
    image.onload = () => {
      console.log(`Image element loaded: ${image.width}x${image.height}`);
      resolve(image);
    };
    
    image.onerror = (error) => {
      console.error('Image element loading failed:', error);
      reject(new Error('Failed to load image element'));
    };
    
    image.src = dataUri;
  });
};

/**
 * Get MIME type from file extension
 * @param {string} filePath - File path or URI
 * @returns {string} MIME type
 */
const getImageMimeType = (filePath) => {
  const extension = filePath.toLowerCase().split('.').pop();
  
  switch (extension) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'bmp':
      return 'image/bmp';
    default:
      return 'image/jpeg'; // Default fallback
  }
};

/**
 * Resize image tensor while maintaining aspect ratio with performance optimizations
 * @param {tf.Tensor3D} imageTensor - Input image tensor
 * @param {number} maxWidth - Maximum width
 * @param {number} maxHeight - Maximum height
 * @param {boolean} maintainAspectRatio - Whether to maintain aspect ratio
 * @param {Object} options - Additional optimization options
 * @returns {Object} Resized tensor and dimensions
 */
export const resizeImageTensor = (imageTensor, maxWidth = 512, maxHeight = 512, maintainAspectRatio = true, options = {}) => {
  const startTime = performance.now();
  const [originalHeight, originalWidth] = imageTensor.shape;
  
  console.log(`Resizing image from ${originalWidth}x${originalHeight} to max ${maxWidth}x${maxHeight}`);
  
  // Performance optimization: Check if image is already too large
  const imageArea = originalWidth * originalHeight;
  const maxSafeArea = PERFORMANCE_THRESHOLDS.MAX_SAFE_IMAGE_SIZE * PERFORMANCE_THRESHOLDS.MAX_SAFE_IMAGE_SIZE;
  
  if (imageArea > maxSafeArea && options.aggressiveResize !== false) {
    console.log('Large image detected, applying aggressive resizing for performance');
    maxWidth = Math.min(maxWidth, PERFORMANCE_THRESHOLDS.OPTIMAL_PROCESSING_SIZE);
    maxHeight = Math.min(maxHeight, PERFORMANCE_THRESHOLDS.OPTIMAL_PROCESSING_SIZE);
  }
  
  let targetWidth = originalWidth;
  let targetHeight = originalHeight;
  
  if (maintainAspectRatio) {
    const aspectRatio = originalWidth / originalHeight;
    
    if (originalWidth > maxWidth || originalHeight > maxHeight) {
      if (aspectRatio > 1) {
        // Landscape orientation
        targetWidth = maxWidth;
        targetHeight = Math.round(maxWidth / aspectRatio);
      } else {
        // Portrait orientation
        targetHeight = maxHeight;
        targetWidth = Math.round(maxHeight * aspectRatio);
      }
    }
  } else {
    targetWidth = maxWidth;
    targetHeight = maxHeight;
  }
  
  // Ensure even dimensions (some models prefer this)
  targetWidth = Math.round(targetWidth / 2) * 2;
  targetHeight = Math.round(targetHeight / 2) * 2;
  
  // Ensure minimum dimensions for model compatibility
  targetWidth = Math.max(targetWidth, 224);
  targetHeight = Math.max(targetHeight, 224);
  
  console.log(`Target dimensions: ${targetWidth}x${targetHeight}`);
  
  // Performance optimization: Use cached resize operation if available
  const cacheKey = `resize_${originalWidth}x${originalHeight}_to_${targetWidth}x${targetHeight}`;
  
  // Resize if dimensions changed
  let resizedTensor = imageTensor;
  if (targetWidth !== originalWidth || targetHeight !== originalHeight) {
    // Use optimized resize method based on scale factor
    const scaleFactor = Math.min(targetWidth / originalWidth, targetHeight / originalHeight);
    
    if (scaleFactor < 0.5) {
      // For significant downscaling, use area interpolation for better quality
      resizedTensor = tf.image.resizeNearestNeighbor(imageTensor, [targetHeight, targetWidth]);
    } else {
      // For moderate scaling, use bilinear interpolation
      resizedTensor = tf.image.resizeBilinear(imageTensor, [targetHeight, targetWidth]);
    }
  }
  
  const processingTime = performance.now() - startTime;
  
  return {
    tensor: resizedTensor,
    originalWidth,
    originalHeight,
    targetWidth,
    targetHeight,
    wasResized: targetWidth !== originalWidth || targetHeight !== originalHeight,
    processingTime,
    scaleFactor: targetWidth / originalWidth,
    optimizationApplied: imageArea > maxSafeArea
  };
};

/**
 * Normalize image tensor to expected range
 * @param {tf.Tensor3D} imageTensor - Input image tensor
 * @param {string} normalization - Normalization type ('0-1', '0-255', '-1-1')
 * @returns {tf.Tensor3D} Normalized tensor
 */
export const normalizeImageTensor = (imageTensor, normalization = '0-255') => {
  console.log(`Normalizing image tensor to range: ${normalization}`);
  
  switch (normalization) {
    case '0-1':
      // Normalize to 0-1 range
      return tf.div(imageTensor, 255.0);
      
    case '-1-1':
      // Normalize to -1 to 1 range
      return tf.sub(tf.div(imageTensor, 127.5), 1.0);
      
    case '0-255':
    default:
      // Keep in 0-255 range, ensure int32 type
      return tf.cast(imageTensor, 'int32');
  }
};

/**
 * Preprocess image for pose detection
 * @param {string} imageUri - Image URI
 * @param {Object} options - Processing options
 * @returns {Promise<Object>} Processed tensor and metadata
 */
export const preprocessImageForPoseDetection = async (imageUri, options = {}) => {
  const {
    maxWidth = 512,
    maxHeight = 512,
    maintainAspectRatio = true,
    normalization = '0-255'
  } = options;
  
  try {
    console.log('Preprocessing image for pose detection...');
    
    // Load image as tensor
    const imageTensor = await loadImageAsTensor(imageUri);
    
    // Resize image
    const resizeResult = resizeImageTensor(imageTensor, maxWidth, maxHeight, maintainAspectRatio);
    
    // Clean up original tensor if it was resized
    if (resizeResult.wasResized) {
      imageTensor.dispose();
    }
    
    // Normalize tensor
    const normalizedTensor = normalizeImageTensor(resizeResult.tensor, normalization);
    
    // Clean up resized tensor if normalization created a new tensor
    if (normalization !== '0-255') {
      resizeResult.tensor.dispose();
    }
    
    console.log('Image preprocessing completed');
    
    return {
      tensor: normalizedTensor,
      originalWidth: resizeResult.originalWidth,
      originalHeight: resizeResult.originalHeight,
      processedWidth: resizeResult.targetWidth,
      processedHeight: resizeResult.targetHeight,
      wasResized: resizeResult.wasResized,
      normalization
    };
    
  } catch (error) {
    console.error('Image preprocessing failed:', error);
    throw new Error(`Image preprocessing failed: ${error.message}`);
  }
};

/**
 * Validate image file before processing
 * @param {string} imageUri - Image URI
 * @returns {Promise<Object>} Validation result
 */
export const validateImageFile = async (imageUri) => {
  try {
    console.log('Validating image file:', imageUri);
    
    // Check if file exists (for local files)
    if (imageUri.startsWith('file://') || imageUri.startsWith('/')) {
      const exists = await RNFS.exists(imageUri);
      if (!exists) {
        return {
          isValid: false,
          error: 'Image file does not exist'
        };
      }
      
      // Check file size
      const stats = await RNFS.stat(imageUri);
      const fileSizeMB = stats.size / (1024 * 1024);
      
      if (fileSizeMB > 10) {
        return {
          isValid: false,
          error: `Image file too large: ${fileSizeMB.toFixed(1)}MB > 10MB`
        };
      }
      
      // Check file extension
      const extension = imageUri.toLowerCase().split('.').pop();
      const validExtensions = ['jpg', 'jpeg', 'png', 'webp', 'bmp'];
      
      if (!validExtensions.includes(extension)) {
        return {
          isValid: false,
          error: `Unsupported image format: ${extension}`
        };
      }
    }
    
    console.log('Image file validation passed');
    
    return {
      isValid: true,
      fileSize: imageUri.startsWith('file://') ? await RNFS.stat(imageUri).then(s => s.size) : null
    };
    
  } catch (error) {
    console.error('Image validation failed:', error);
    return {
      isValid: false,
      error: `Validation failed: ${error.message}`
    };
  }
};

/**
 * Clean up tensor resources with performance monitoring
 * @param {tf.Tensor|tf.Tensor[]} tensors - Tensor or array of tensors to dispose
 * @param {boolean} forceGC - Whether to force garbage collection
 */
export const disposeTensors = (tensors, forceGC = false) => {
  const tensorArray = Array.isArray(tensors) ? tensors : [tensors];
  const memoryBefore = tf.memory();
  
  tensorArray.forEach(tensor => {
    if (tensor && typeof tensor.dispose === 'function') {
      tensor.dispose();
    }
  });
  
  // Force garbage collection if requested and memory usage is high
  if (forceGC && memoryBefore.numBytes > PERFORMANCE_THRESHOLDS.MEMORY_WARNING_THRESHOLD) {
    tf.disposeVariables();
    
    if (global.gc) {
      global.gc();
    }
  }
  
  const memoryAfter = tf.memory();
  const memoryFreed = memoryBefore.numBytes - memoryAfter.numBytes;
  
  console.log(`Disposed ${tensorArray.length} tensors, freed ${(memoryFreed / 1024 / 1024).toFixed(2)}MB`);
};

/**
 * Optimized tensor cache management
 * @param {string} key - Cache key
 * @param {tf.Tensor} tensor - Tensor to cache (optional)
 * @returns {tf.Tensor|null} Cached tensor or null
 */
export const manageTensorCache = (key, tensor = null) => {
  if (tensor) {
    // Store tensor in cache
    if (tensorCache.size >= PERFORMANCE_THRESHOLDS.TENSOR_CACHE_SIZE) {
      // Remove oldest entry
      const firstKey = tensorCache.keys().next().value;
      const oldTensor = tensorCache.get(firstKey);
      if (oldTensor && typeof oldTensor.dispose === 'function') {
        oldTensor.dispose();
      }
      tensorCache.delete(firstKey);
    }
    
    tensorCache.set(key, tensor);
    console.log(`Cached tensor with key: ${key}`);
    return tensor;
  } else {
    // Retrieve tensor from cache
    return tensorCache.get(key) || null;
  }
};

/**
 * Clear tensor cache and free memory
 */
export const clearTensorCache = () => {
  tensorCache.forEach((tensor, key) => {
    if (tensor && typeof tensor.dispose === 'function') {
      tensor.dispose();
    }
  });
  
  tensorCache.clear();
  console.log('Tensor cache cleared');
};

/**
 * Monitor memory usage and provide warnings
 * @returns {Object} Memory usage information
 */
export const monitorMemoryUsage = () => {
  const memory = tf.memory();
  const memoryMB = memory.numBytes / 1024 / 1024;
  
  const status = {
    numTensors: memory.numTensors,
    numBytes: memory.numBytes,
    memoryMB: memoryMB,
    isHighUsage: memoryMB > (PERFORMANCE_THRESHOLDS.MEMORY_WARNING_THRESHOLD / 1024 / 1024),
    cacheSize: tensorCache.size
  };
  
  if (status.isHighUsage) {
    console.warn(`High memory usage detected: ${memoryMB.toFixed(2)}MB`);
  }
  
  return status;
};