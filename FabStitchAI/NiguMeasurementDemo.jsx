/**
 * Simple demo using nigu.jpg for measurements
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import nigu from './assets/nigu.jpg';

const NiguMeasurementDemo = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [measurements, setMeasurements] = useState(null);

  const processMeasurements = async () => {
    setIsProcessing(true);
    
    try {
      // Simulate measurement processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock measurements for nigu.jpg
      const mockMeasurements = {
        chest: 96.2,
        waist: 79.5,
        hips: 99.1,
        shoulderWidth: 43.7,
        armLength: 59.3,
        legLength: 96.8,
        height: 175.0,
        neckCircumference: 38.5,
        bicepCircumference: 32.1,
        thighCircumference: 58.4
      };
      
      setMeasurements(mockMeasurements);
      Alert.alert('Success!', 'Body measurements calculated from nigu.jpg');
      
    } catch (error) {
      Alert.alert('Error', 'Failed to process measurements');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetDemo = () => {
    setMeasurements(null);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nigu Measurement Demo</Text>
      <Text style={styles.subtitle}>
        Using nigu.jpg asset for body measurements
      </Text>

      <View style={styles.imageContainer}>
        <Image source={nigu} style={styles.image} />
        <View style={styles.imageOverlay}>
          <Text style={styles.imageLabel}>nigu.jpg</Text>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        {!measurements ? (
          <TouchableOpacity 
            style={styles.processButton}
            onPress={processMeasurements}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.buttonText}>📏 Calculate Measurements</Text>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.resetButton}
            onPress={resetDemo}
          >
            <Text style={styles.buttonText}>🔄 Reset Demo</Text>
          </TouchableOpacity>
        )}
      </View>

      {measurements && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsTitle}>📊 Measurement Results</Text>
          
          <View style={styles.measurementsList}>
            {Object.entries(measurements).map(([key, value]) => (
              <View key={key} style={styles.measurementRow}>
                <Text style={styles.measurementName}>
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:
                </Text>
                <Text style={styles.measurementValue}>
                  {value.toFixed(1)} cm
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>ℹ️ Demo Information</Text>
            <Text style={styles.infoText}>
              • Image: nigu.jpg from assets folder{'\n'}
              • Measurements: Mock data for demonstration{'\n'}
              • In production: Would use actual pose detection{'\n'}
              • Ready for integration with measurement system
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 30,
    position: 'relative',
  },
  image: {
    width: 250,
    height: 350,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#F7931E',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  imageLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    marginBottom: 30,
  },
  processButton: {
    backgroundColor: '#F7931E',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  resetButton: {
    backgroundColor: '#6c757d',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  resultsContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  resultsTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  measurementsList: {
    marginBottom: 20,
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  measurementName: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  measurementValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F7931E',
  },
  infoBox: {
    backgroundColor: '#e8f4fd',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007bff',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default NiguMeasurementDemo;