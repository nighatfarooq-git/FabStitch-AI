import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import Svg, { Circle, Line } from 'react-native-svg';

const POSE_API_URL = 'http://10.201.76.118:8000/detect_pose/';

const SKELETON = [
  [11, 12],
  [12, 24],
  [11, 23],
  [23, 24],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

export default function PoseScanner({ navigation, route }) {
  const [photo, setPhoto] = useState(null);
  const [keypoints, setKeypoints] = useState([]);
  const [loading, setLoading] = useState(false);

  const IMG_W = Dimensions.get('window').width * 0.9;
  const IMG_H = Dimensions.get('window').height * 0.6;

  const openImagePicker = async (fromCamera = false) => {
    const picker = fromCamera ? launchCamera : launchImageLibrary;

    const result = await picker({
      mediaType: 'photo',
      quality: 1,
      maxWidth: 1024,
      maxHeight: 1024,
      cameraType: fromCamera ? 'back' : undefined,
    });

    if (result.didCancel) return;

    if (result.errorMessage) {
      return Alert.alert('Error', result.errorMessage);
    }

    if (!result.assets?.length) return;

    const uri = result.assets[0].uri;
    setPhoto(uri);

    requestHeight(uri);
  };

  const requestHeight = uri => {
    Alert.prompt(
      'Enter Your Height',
      'For better accuracy, enter your height in cm:',
      [
        { text: 'Skip', onPress: () => detectPose(uri, 165) },
        {
          text: 'Submit',
          onPress: h => detectPose(uri, parseFloat(h) || 165),
        },
      ],
      'plain-text',
      '165',
    );
  };

  const detectPose = async (uri, height) => {
    try {
      setLoading(true);
      setKeypoints([]);

      const formData = new FormData();
      formData.append('file', {
        uri,
        type: 'image/jpeg',
        name: 'photo.jpg',
      });
      formData.append('height_cm', String(height));

      const response = await fetch(POSE_API_URL, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Pose could not be detected.');
      }

      if (!data.success || !data.keypoints?.length) {
        throw new Error('No valid pose detected.');
      }

      setKeypoints(data.keypoints);

      if (data.measurements) {
        return Alert.alert('Success ✓', 'Measurements calculated.', [
          {
            text: 'OK',
            onPress: () => {
              if (route.params?.onMeasurementsComplete) {
                route.params.onMeasurementsComplete(data.measurements);
                navigation.goBack();
              } else {
                navigation.navigate('StitchingOrder', {
                  measurements: data.measurements,
                  scanImage: uri,
                });
              }
            },
          },
        ]);
      }
    } catch (err) {
      handlePoseError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePoseError = msg => {
    let title = 'Detection Failed';
    let body = msg;

    if (msg.includes('No human body detected')) {
      title = 'No Person Detected';
      body = 'Please upload a clear full-body photo of a person.';
    }
    if (msg.includes('Invalid')) title = 'Invalid Pose';
    if (msg.includes('unrealistic')) title = 'Measurement Error';

    Alert.alert(title, body, [
      {
        text: 'Try Again',
        onPress: () => {
          setPhoto(null);
          setKeypoints([]);
        },
      },
      {
        text: 'Tips',
        onPress: () => showPhotoTips(),
      },
    ]);
  };

  const showPhotoTips = () => {
    Alert.alert(
      'Photo Tips',
      '✓ Stand straight facing camera\n' +
        '✓ Show full body from head to toe\n' +
        '✓ Good lighting, clear background\n' +
        '✓ Camera at chest height\n' +
        '✓ Arms slightly away from body',
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AI Body Scanner</Text>
      <Text style={styles.subtitle}>Upload a full-body photo</Text>

      {/* IMAGE PREVIEW */}
      {photo ? (
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: photo }}
            style={styles.image}
            resizeMode="contain"
          />

          {/* SKELETON OVERLAY */}
          {keypoints.length > 0 && (
            <Svg style={styles.svg}>
              {keypoints.map(
                (p, i) =>
                  p.visibility > 0.5 && (
                    <Circle
                      key={i}
                      cx={p.x * IMG_W}
                      cy={p.y * IMG_H}
                      r={5}
                      fill="red"
                    />
                  ),
              )}

              {SKELETON.map(([a, b], idx) => {
                const p1 = keypoints[a];
                const p2 = keypoints[b];
                if (p1 && p2 && p1.visibility > 0.5 && p2.visibility > 0.5) {
                  return (
                    <Line
                      key={idx}
                      x1={p1.x * IMG_W}
                      y1={p1.y * IMG_H}
                      x2={p2.x * IMG_W}
                      y2={p2.y * IMG_H}
                      stroke="blue"
                      strokeWidth={2}
                    />
                  );
                }
                return null;
              })}
            </Svg>
          )}

          {!loading && (
            <TouchableOpacity
              style={styles.retake}
              onPress={() => {
                setPhoto(null);
                setKeypoints([]);
              }}
            >
              <Text style={styles.retakeText}>↺ Retake</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.bigIcon}>📸</Text>
          <Text style={styles.placeholderText}>No image selected</Text>
        </View>
      )}

      {/* PROCESSING OVERLAY */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Analyzing pose...</Text>
        </View>
      )}

      {/* ACTION BUTTONS */}
      <View style={styles.buttons}>
        <TouchableOpacity
          style={[styles.btn, styles.camera]}
          onPress={() => openImagePicker(true)}
          disabled={loading}
        >
          <Text style={styles.btnText}>📷 Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.gallery]}
          onPress={() => openImagePicker(false)}
          disabled={loading}
        >
          <Text style={styles.btnText}>🖼 Choose From Gallery</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// -----------------------
// STYLES
// -----------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },

  imageWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: {
    width: Dimensions.get('window').width * 0.9,
    height: Dimensions.get('window').height * 0.6,
  },
  svg: {
    position: 'absolute',
    width: Dimensions.get('window').width * 0.9,
    height: Dimensions.get('window').height * 0.6,
  },

  retake: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
  },
  retakeText: { color: '#fff', fontWeight: 'bold' },

  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    marginBottom: 20,
  },
  bigIcon: { fontSize: 70 },
  placeholderText: { fontSize: 16, color: '#777', marginTop: 10 },

  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: { marginTop: 10, fontSize: 16, color: '#333' },

  buttons: { gap: 10 },
  btn: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  camera: { backgroundColor: '#F7931E' },
  gallery: { backgroundColor: '#6c757d' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
