import React from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Animated,
} from 'react-native';

const LoadingIndicator = ({
  visible = false,
  message = 'Loading...',
  subMessage = null,
  size = 'large',
  color = '#007AFF',
  style = {},
  overlay = true,
}) => {
  const [fadeAnim] = React.useState(new Animated.Value(0));
  const [scaleAnim] = React.useState(new Animated.Value(0.8));

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim, scaleAnim]);

  if (!visible) return null;

  const containerStyle = overlay
    ? styles.overlayContainer
    : styles.inlineContainer;

  return (
    <Animated.View
      style={[
        containerStyle,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
        style,
      ]}
    >
      <View style={styles.content}>
        <ActivityIndicator size={size} color={color} style={styles.spinner} />

        <Text style={[styles.message, { color }]}>{message}</Text>

        {subMessage && <Text style={styles.subMessage}>{subMessage}</Text>}

        {/* Animated dots for visual appeal */}
        <View style={styles.dotsContainer}>
          <AnimatedDots color={color} />
        </View>
      </View>
    </Animated.View>
  );
};

const AnimatedDots = ({ color }) => {
  const [dot1] = React.useState(new Animated.Value(0));
  const [dot2] = React.useState(new Animated.Value(0));
  const [dot3] = React.useState(new Animated.Value(0));

  React.useEffect(() => {
    const animateDots = () => {
      const duration = 400;
      const delay = 200;

      Animated.sequence([
        Animated.timing(dot1, { toValue: 1, duration, useNativeDriver: true }),
        Animated.timing(dot2, { toValue: 1, duration, useNativeDriver: true }),
        Animated.timing(dot3, { toValue: 1, duration, useNativeDriver: true }),
        Animated.timing(dot1, { toValue: 0, duration, useNativeDriver: true }),
        Animated.timing(dot2, { toValue: 0, duration, useNativeDriver: true }),
        Animated.timing(dot3, { toValue: 0, duration, useNativeDriver: true }),
      ]).start(() => animateDots());
    };

    animateDots();
  }, [dot1, dot2, dot3]);

  return (
    <View style={styles.dots}>
      <Animated.View
        style={[styles.dot, { backgroundColor: color, opacity: dot1 }]}
      />
      <Animated.View
        style={[styles.dot, { backgroundColor: color, opacity: dot2 }]}
      />
      <Animated.View
        style={[styles.dot, { backgroundColor: color, opacity: dot3 }]}
      />
    </View>
  );
};

export const LoadingConfigs = {
  imageSelection: {
    message: 'Opening image picker...',
    subMessage: 'Please wait while we prepare the image selection options',
    color: '#007AFF',
  },
  cameraOpening: {
    message: 'Opening camera...',
    subMessage: 'Preparing camera for photo capture',
    color: '#34C759',
  },
  galleryOpening: {
    message: 'Opening photo gallery...',
    subMessage: 'Loading your photos',
    color: '#5856D6',
  },
  imageProcessing: {
    message: 'Processing image...',
    subMessage: 'Analyzing and optimizing your selected image',
    color: '#FF9500',
  },
  imageValidation: {
    message: 'Validating image...',
    subMessage: 'Checking image format and quality',
    color: '#FF3B30',
  },
  permissionCheck: {
    message: 'Checking permissions...',
    subMessage: 'Verifying camera and photo library access',
    color: '#8E8E93',
  },
  saving: {
    message: 'Saving image...',
    subMessage: 'Storing your image securely',
    color: '#30D158',
  },
};

const styles = StyleSheet.create({
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  inlineContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    minWidth: 200,
    maxWidth: 300,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  spinner: {
    marginBottom: 16,
  },
  message: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  subMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  dotsContainer: {
    height: 20,
    justifyContent: 'center',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 2,
  },
});

export default LoadingIndicator;
