import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import PoseDetectionService from '../services/PoseDetectionService';

const PoseDetectionDemo = () => {
  const [modelStatus, setModelStatus] = useState({
    isLoaded: false,
    isLoading: false,
    hasDetector: false,
  });
  const [memoryInfo, setMemoryInfo] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  useEffect(() => {
    updateStatus();
  }, []);

  const updateStatus = () => {
    const status = PoseDetectionService.getModelStatus();
    const memory = PoseDetectionService.getMemoryInfo();
    setModelStatus(status);
    setMemoryInfo(memory);
  };

  const handleLoadModel = async () => {
    try {
      updateStatus();
      await PoseDetectionService.loadModel();
      updateStatus();
      Alert.alert('Success', 'Model loaded successfully!');
    } catch (error) {
      Alert.alert('Error', `Failed to load model: ${error.message}`);
      updateStatus();
    }
  };

  const handleTestDetection = async () => {
    if (!PoseDetectionService.isModelReady()) {
      Alert.alert('Error', 'Model not loaded. Please load the model first.');
      return;
    }

    setIsDetecting(true);
    try {
      const result = await PoseDetectionService.detectPose('demo-image.jpg');
      setLastResult(result);
      Alert.alert(
        'Success',
        `Detection completed! Found ${result.validCount} poses.`,
      );
    } catch (error) {
      Alert.alert(
        'Expected Error',
        `Detection failed (expected for demo): ${error.message}`,
      );
      setLastResult({ error: error.message });
    } finally {
      setIsDetecting(false);
    }
  };

  const handleClearCache = async () => {
    try {
      await PoseDetectionService.clearModelCache();
      updateStatus();
      Alert.alert('Success', 'Model cache cleared!');
    } catch (error) {
      Alert.alert('Error', `Failed to clear cache: ${error.message}`);
    }
  };

  const handleDispose = () => {
    PoseDetectionService.dispose();
    updateStatus();
    Alert.alert('Success', 'Service disposed!');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Pose Detection Service Demo</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Model Status</Text>
        <Text style={styles.statusText}>
          Loaded: {modelStatus.isLoaded ? '✅' : '❌'}
        </Text>
        <Text style={styles.statusText}>
          Loading: {modelStatus.isLoading ? '⏳' : '✅'}
        </Text>
        <Text style={styles.statusText}>
          Has Detector: {modelStatus.hasDetector ? '✅' : '❌'}
        </Text>
      </View>

      {memoryInfo && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Memory Info</Text>
          <Text style={styles.statusText}>
            TensorFlow Tensors:{' '}
            {memoryInfo.tensorflowMemory?.numTensors || 'N/A'}
          </Text>
          <Text style={styles.statusText}>
            TensorFlow Memory: {memoryInfo.tensorflowMemory?.numBytes || 'N/A'}{' '}
            bytes
          </Text>
        </View>
      )}

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={handleLoadModel}
          disabled={modelStatus.isLoading}
        >
          {modelStatus.isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Load Model</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={handleTestDetection}
          disabled={isDetecting || !modelStatus.isLoaded}
        >
          {isDetecting ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Test Detection</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.warningButton]}
          onPress={handleClearCache}
        >
          <Text style={styles.buttonText}>Clear Cache</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.dangerButton]}
          onPress={handleDispose}
        >
          <Text style={styles.buttonText}>Dispose Service</Text>
        </TouchableOpacity>
      </View>

      {lastResult && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Last Result</Text>
          <Text style={styles.resultText}>
            {JSON.stringify(lastResult, null, 2)}
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.button, styles.refreshButton]}
        onPress={updateStatus}
      >
        <Text style={styles.buttonText}>Refresh Status</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  section: {
    backgroundColor: 'white',
    padding: 15,
    marginBottom: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  statusText: {
    fontSize: 16,
    marginBottom: 5,
    color: '#666',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#34C759',
  },
  warningButton: {
    backgroundColor: '#FF9500',
  },
  dangerButton: {
    backgroundColor: '#FF3B30',
  },
  refreshButton: {
    backgroundColor: '#5856D6',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultText: {
    fontSize: 12,
    fontFamily: 'monospace',
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 4,
    color: '#333',
  },
});

export default PoseDetectionDemo;
