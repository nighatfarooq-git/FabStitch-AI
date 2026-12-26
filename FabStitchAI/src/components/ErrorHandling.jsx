import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';

const ERROR_TYPES = {
  MODEL_LOADING: 'model_loading',
  POSE_DETECTION: 'pose_detection',
  LOW_CONFIDENCE: 'low_confidence',
  NO_PERSON: 'no_person',
  MULTIPLE_PEOPLE: 'multiple_people',
  IMAGE_PROCESSING: 'image_processing',
  MEASUREMENT_CALCULATION: 'measurement_calculation',
  NETWORK: 'network',
  UNKNOWN: 'unknown',
};

const analyzeError = errorMessage => {
  const message = errorMessage.toLowerCase();

  if (
    message.includes('model') &&
    (message.includes('load') || message.includes('download'))
  ) {
    return ERROR_TYPES.MODEL_LOADING;
  }
  if (message.includes('no person') || message.includes('nobody')) {
    return ERROR_TYPES.NO_PERSON;
  }
  if (
    message.includes('multiple people') ||
    message.includes('more than one')
  ) {
    return ERROR_TYPES.MULTIPLE_PEOPLE;
  }
  if (message.includes('confidence') || message.includes('quality')) {
    return ERROR_TYPES.LOW_CONFIDENCE;
  }
  if (message.includes('pose') && message.includes('detect')) {
    return ERROR_TYPES.POSE_DETECTION;
  }
  if (
    message.includes('image') &&
    (message.includes('format') || message.includes('corrupt'))
  ) {
    return ERROR_TYPES.IMAGE_PROCESSING;
  }
  if (message.includes('measurement') || message.includes('calculat')) {
    return ERROR_TYPES.MEASUREMENT_CALCULATION;
  }
  if (message.includes('network') || message.includes('connection')) {
    return ERROR_TYPES.NETWORK;
  }

  return ERROR_TYPES.UNKNOWN;
};

const getErrorDetails = (errorType, originalMessage) => {
  const errorDetails = {
    [ERROR_TYPES.MODEL_LOADING]: {
      title: 'AI Model Loading Failed',
      icon: '🤖',
      description:
        'The AI model needed for pose detection could not be loaded.',
      suggestions: [
        'Check your internet connection',
        'Restart the app and try again',
        'Clear app cache if the problem persists',
        'Ensure you have sufficient storage space',
      ],
      canRetry: true,
      severity: 'high',
    },
    [ERROR_TYPES.NO_PERSON]: {
      title: 'No Person Detected',
      icon: '👤',
      description: 'The AI could not detect a person in your photo.',
      suggestions: [
        'Make sure you are clearly visible in the photo',
        'Use good lighting - avoid shadows and backlighting',
        'Stand against a plain, contrasting background',
        'Ensure your full body is in the frame',
        'Remove any objects that might obscure your body',
      ],
      canRetry: true,
      severity: 'medium',
    },
    [ERROR_TYPES.MULTIPLE_PEOPLE]: {
      title: 'Multiple People Detected',
      icon: '👥',
      description: 'The photo contains more than one person.',
      suggestions: [
        'Take a photo with only yourself in the frame',
        'Ask others to step out of the photo',
        'Crop the photo to show only yourself',
        'Use a plain background without people in mirrors or reflections',
      ],
      canRetry: true,
      severity: 'medium',
    },
    [ERROR_TYPES.LOW_CONFIDENCE]: {
      title: 'Poor Image Quality',
      icon: '📷',
      description:
        'The pose detection confidence is too low for accurate measurements.',
      suggestions: [
        'Use better lighting - natural daylight works best',
        'Stand straight with arms slightly away from your body',
        'Wear fitted clothing or minimal clothing',
        'Ensure the camera is at chest level',
        'Use a plain background',
        'Make sure the image is not blurry',
      ],
      canRetry: true,
      severity: 'medium',
    },
    [ERROR_TYPES.POSE_DETECTION]: {
      title: 'Pose Detection Failed',
      icon: '🤸',
      description: 'The AI could not analyze your body pose properly.',
      suggestions: [
        'Stand in a natural, upright position',
        'Face the camera directly',
        'Keep your arms slightly away from your body',
        'Ensure good lighting on your entire body',
        'Try a different photo angle',
        'Make sure your full body is visible',
      ],
      canRetry: true,
      severity: 'medium',
    },
    [ERROR_TYPES.IMAGE_PROCESSING]: {
      title: 'Image Processing Error',
      icon: '🖼️',
      description: 'There was a problem processing your image.',
      suggestions: [
        'Try a different image format (JPG or PNG)',
        'Ensure the image file is not corrupted',
        'Check that the image size is under 10MB',
        'Try taking a new photo',
        'Restart the app if the problem persists',
      ],
      canRetry: true,
      severity: 'medium',
    },
    [ERROR_TYPES.MEASUREMENT_CALCULATION]: {
      title: 'Measurement Calculation Failed',
      icon: '📏',
      description:
        'The measurements could not be calculated from the detected pose.',
      suggestions: [
        'Ensure your height is entered correctly',
        'Try a photo where your full body is clearly visible',
        'Stand straight with good posture',
        'Make sure key body parts (shoulders, hips) are visible',
        'Use a photo with better lighting',
      ],
      canRetry: true,
      severity: 'medium',
    },
    [ERROR_TYPES.NETWORK]: {
      title: 'Network Connection Error',
      icon: '📶',
      description: 'Could not connect to download the AI model.',
      suggestions: [
        'Check your internet connection',
        'Try switching between WiFi and mobile data',
        'Wait a moment and try again',
        'Restart your network connection',
      ],
      canRetry: true,
      severity: 'high',
    },
    [ERROR_TYPES.UNKNOWN]: {
      title: 'Unexpected Error',
      icon: '⚠️',
      description:
        originalMessage || 'An unexpected error occurred during processing.',
      suggestions: [
        'Try again with a different photo',
        'Restart the app',
        'Check your internet connection',
        'Contact support if the problem persists',
      ],
      canRetry: true,
      severity: 'medium',
    },
  };

  return errorDetails[errorType] || errorDetails[ERROR_TYPES.UNKNOWN];
};

const EnhancedErrorDisplay = ({
  error,
  onRetry,
  onSelectNewImage,
  onContactSupport,
  style = {},
}) => {
  if (!error) return null;

  const errorType = analyzeError(error);
  const errorDetails = getErrorDetails(errorType, error);

  const handleContactSupport = () => {
    Alert.alert('Contact Support', 'Would you like to report this issue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report Issue',
        onPress: () => {
          if (onContactSupport) {
            onContactSupport({
              error,
              errorType,
              timestamp: new Date().toISOString(),
            });
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.errorContainer, style]}>
      <View style={styles.errorHeader}>
        <Text style={styles.errorIcon}>{errorDetails.icon}</Text>
        <Text style={styles.errorTitle}>{errorDetails.title}</Text>
      </View>

      <Text style={styles.errorDescription}>{errorDetails.description}</Text>

      {/* Suggestions */}
      <View style={styles.suggestionsContainer}>
        <Text style={styles.suggestionsTitle}>💡 How to fix this:</Text>
        {errorDetails.suggestions.map((suggestion, index) => (
          <Text key={index} style={styles.suggestionText}>
            • {suggestion}
          </Text>
        ))}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {errorDetails.canRetry && onRetry && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={onRetry}
            activeOpacity={0.7}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        )}

        {onSelectNewImage && (
          <TouchableOpacity
            style={styles.newImageButton}
            onPress={onSelectNewImage}
            activeOpacity={0.7}
          >
            <Text style={styles.newImageButtonText}>New Photo</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Support option for persistent errors */}
      {errorDetails.severity === 'high' && (
        <TouchableOpacity
          style={styles.supportButton}
          onPress={handleContactSupport}
          activeOpacity={0.7}
        >
          <Text style={styles.supportButtonText}>Contact Support</Text>
        </TouchableOpacity>
      )}

      {/* Technical details (collapsible) */}
      <TouchableOpacity
        style={styles.technicalDetailsButton}
        onPress={() => {
          Alert.alert('Technical Details', error, [{ text: 'OK' }]);
        }}
        activeOpacity={0.7}
      >
        <Text style={styles.technicalDetailsText}>View Technical Details</Text>
      </TouchableOpacity>
    </View>
  );
};

/**
 * Image Quality Guidelines Component
 */
const ImageQualityGuidelines = ({ visible = true, style = {} }) => {
  if (!visible) return null;

  return (
    <View style={[styles.guidelinesContainer, style]}>
      <Text style={styles.guidelinesTitle}>📸 Photo Guidelines</Text>
      <Text style={styles.guidelinesSubtitle}>
        For best results, follow these tips:
      </Text>

      <View style={styles.guidelinesList}>
        <View style={styles.guidelineItem}>
          <Text style={styles.guidelineIcon}>✅</Text>
          <View style={styles.guidelineContent}>
            <Text style={styles.guidelineTitle}>Good Lighting</Text>
            <Text style={styles.guidelineDescription}>
              Use natural daylight or bright, even lighting
            </Text>
          </View>
        </View>

        <View style={styles.guidelineItem}>
          <Text style={styles.guidelineIcon}>✅</Text>
          <View style={styles.guidelineContent}>
            <Text style={styles.guidelineTitle}>Full Body Visible</Text>
            <Text style={styles.guidelineDescription}>
              Make sure your entire body is in the frame
            </Text>
          </View>
        </View>

        <View style={styles.guidelineItem}>
          <Text style={styles.guidelineIcon}>✅</Text>
          <View style={styles.guidelineContent}>
            <Text style={styles.guidelineTitle}>Stand Straight</Text>
            <Text style={styles.guidelineDescription}>
              Face the camera with arms slightly away from body
            </Text>
          </View>
        </View>

        <View style={styles.guidelineItem}>
          <Text style={styles.guidelineIcon}>✅</Text>
          <View style={styles.guidelineContent}>
            <Text style={styles.guidelineTitle}>Plain Background</Text>
            <Text style={styles.guidelineDescription}>
              Use a simple, contrasting background
            </Text>
          </View>
        </View>

        <View style={styles.guidelineItem}>
          <Text style={styles.guidelineIcon}>✅</Text>
          <View style={styles.guidelineContent}>
            <Text style={styles.guidelineTitle}>Fitted Clothing</Text>
            <Text style={styles.guidelineDescription}>
              Wear form-fitting clothes or minimal clothing
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

/**
 * Retry Handler with Smart Suggestions
 */
const createRetryHandler = (errorType, originalError) => {
  return {
    shouldShowImageGuidelines: [
      ERROR_TYPES.NO_PERSON,
      ERROR_TYPES.LOW_CONFIDENCE,
      ERROR_TYPES.POSE_DETECTION,
    ].includes(errorType),

    shouldSuggestNewImage: [
      ERROR_TYPES.NO_PERSON,
      ERROR_TYPES.MULTIPLE_PEOPLE,
      ERROR_TYPES.IMAGE_PROCESSING,
    ].includes(errorType),

    shouldRetryImmediately: [
      ERROR_TYPES.NETWORK,
      ERROR_TYPES.MODEL_LOADING,
    ].includes(errorType),

    maxRetries: errorType === ERROR_TYPES.NETWORK ? 3 : 1,

    getRetryDelay: () => {
      return errorType === ERROR_TYPES.NETWORK ? 2000 : 0;
    },
  };
};

const styles = StyleSheet.create({
  errorContainer: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  errorHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF3B30',
    textAlign: 'center',
  },
  errorDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  suggestionsContainer: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  suggestionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  suggestionText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 8,
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  retryButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  newImageButton: {
    flex: 1,
    backgroundColor: '#34C759',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  newImageButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  supportButton: {
    backgroundColor: '#8E8E93',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    marginBottom: 8,
  },
  supportButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  technicalDetailsButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  technicalDetailsText: {
    color: '#8E8E93',
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  guidelinesContainer: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  guidelinesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  guidelinesSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  guidelinesList: {
    gap: 12,
  },
  guidelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  guidelineIcon: {
    fontSize: 16,
    marginRight: 12,
    marginTop: 2,
  },
  guidelineContent: {
    flex: 1,
  },
  guidelineTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  guidelineDescription: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
});

export default EnhancedErrorDisplay;
export {
  ImageQualityGuidelines,
  createRetryHandler,
  analyzeError,
  getErrorDetails,
  ERROR_TYPES,
};
