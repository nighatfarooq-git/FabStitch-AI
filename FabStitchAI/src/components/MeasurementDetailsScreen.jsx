import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../config';

const MeasurementDetailsScreen = ({ route, navigation }) => {
  const { measurement } = route.params;
  const [isExporting, setIsExporting] = useState(false);

  const deleteMeasurement = () => {
    Alert.alert(
      'Delete Measurement',
      'Are you sure you want to delete this measurement? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');

              const response = await axios.delete(
                `${API_URL}/api/measurements/${measurement.id}`,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                },
              );

              if (response.data.status === 'ok') {
                Alert.alert('Deleted', 'Measurement deleted successfully');
                navigation.goBack();
              } else {
                Alert.alert('Error', 'Failed to delete measurement');
              }
            } catch (error) {
              console.error('Failed to delete measurement:', error);
              Alert.alert('Error', 'Failed to delete measurement');
            }
          },
        },
      ],
    );
  };

  const exportMeasurement = async format => {
    try {
      setIsExporting(true);

      let exportContent = '';

      if (format === 'json') {
        exportContent = JSON.stringify(measurement, null, 2);
      } else if (format === 'csv') {
        const headers = ['Measurement', 'Value (cm)'];
        exportContent = headers.join(',') + '\n';

        Object.entries(measurement.measurements).forEach(([key, value]) => {
          if (!key.startsWith('_') && typeof value === 'number') {
            const label = formatMeasurementLabel(key);
            exportContent += `${label},${value.toFixed(1)}\n`;
          }
        });
      } else {
        // Text format
        const date = new Date(measurement.timestamp);
        exportContent = `Measurement Details\n`;
        exportContent += `Date: ${date.toLocaleDateString()} ${date.toLocaleTimeString()}\n`;
        exportContent += `Accuracy: ${(measurement.confidence * 100).toFixed(
          0,
        )}%\n\n`;
        exportContent += `Body Measurements:\n`;

        Object.entries(measurement.measurements).forEach(([key, value]) => {
          if (!key.startsWith('_') && typeof value === 'number') {
            const label = formatMeasurementLabel(key);
            exportContent += `${label}: ${value.toFixed(1)} cm\n`;
          }
        });

        if (measurement.notes) {
          exportContent += `\nNotes: ${measurement.notes}\n`;
        }
      }

      await Share.share({
        message: exportContent,
        title: `Measurement Export (${format.toUpperCase()})`,
      });
    } catch (error) {
      console.error('Export failed:', error);
      Alert.alert('Export Failed', 'Unable to export measurement');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Use this measurement for a new order
   */
  const useMeasurement = () => {
    Alert.alert('Use Measurements', 'Use these measurements for a new order?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Use',
        onPress: () => {
          if (route.params?.onMeasurementSelected) {
            route.params.onMeasurementSelected(measurement.measurements);
          }
          navigation.goBack();
        },
      },
    ]);
  };

  const showExportOptions = () => {
    Alert.alert('Export Format', 'Choose export format:', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'JSON', onPress: () => exportMeasurement('json') },
      { text: 'CSV', onPress: () => exportMeasurement('csv') },
      { text: 'Text', onPress: () => exportMeasurement('txt') },
    ]);
  };

  const formatMeasurementLabel = key => {
    const labels = {
      chest: 'Chest',
      waist: 'Waist',
      hips: 'Hips',
      shoulderWidth: 'Shoulder Width',
      armLength: 'Arm Length',
      legLength: 'Leg Length',
      neckCircumference: 'Neck Circumference',
      bicep: 'Bicep',
    };
    return (
      labels[key] ||
      key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())
    );
  };

  const getConfidenceColor = confidence => {
    if (confidence > 0.8) return '#34C759';
    if (confidence > 0.6) return '#FF9500';
    return '#FF3B30';
  };

  const date = new Date(measurement.timestamp);
  const formattedDate = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Measurement Details</Text>
          <Text style={styles.subtitle}>
            {formattedDate} at {formattedTime}
          </Text>
        </View>

        {/* Confidence Score */}
        <View style={styles.confidenceCard}>
          <Text style={styles.cardTitle}>Accuracy Score</Text>
          <View style={styles.confidenceContainer}>
            <Text
              style={[
                styles.confidenceValue,
                { color: getConfidenceColor(measurement.confidence) },
              ]}
            >
              {(measurement.confidence * 100).toFixed(0)}%
            </Text>
            <Text style={styles.confidenceLabel}>
              {measurement.confidence > 0.8
                ? 'Excellent'
                : measurement.confidence > 0.6
                ? 'Good'
                : 'Fair'}
            </Text>
          </View>
        </View>

        {/* Measurements */}
        <View style={styles.measurementsCard}>
          <Text style={styles.cardTitle}>Body Measurements</Text>
          <View style={styles.measurementsGrid}>
            {Object.entries(measurement.measurements).map(([key, value]) => {
              if (key.startsWith('_') || typeof value !== 'number') return null;

              return (
                <View key={key} style={styles.measurementItem}>
                  <Text style={styles.measurementLabel}>
                    {formatMeasurementLabel(key)}
                  </Text>
                  <Text style={styles.measurementValue}>
                    {value.toFixed(1)} cm
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Notes */}
        {measurement.notes && (
          <View style={styles.notesCard}>
            <Text style={styles.cardTitle}>Notes</Text>
            <Text style={styles.notesText}>{measurement.notes}</Text>
          </View>
        )}

        {/* Warnings */}
        {measurement.measurements._warnings &&
          measurement.measurements._warnings.length > 0 && (
            <View style={styles.warningsCard}>
              <Text style={styles.cardTitle}>⚠️ Measurement Notes</Text>
              {measurement.measurements._warnings.map((warning, index) => (
                <Text key={index} style={styles.warningText}>
                  • {warning}
                </Text>
              ))}
            </View>
          )}

        {/* Action Buttons */}
        <View style={styles.actionsCard}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={useMeasurement}
          >
            <Text style={styles.primaryButtonText}>Use for Order</Text>
          </TouchableOpacity>

          <View style={styles.secondaryButtons}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={showExportOptions}
              disabled={isExporting}
            >
              <Text style={styles.secondaryButtonText}>
                {isExporting ? 'Exporting...' : 'Export'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, styles.deleteButton]}
              onPress={deleteMeasurement}
            >
              <Text
                style={[styles.secondaryButtonText, styles.deleteButtonText]}
              >
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  confidenceCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  confidenceContainer: {
    alignItems: 'center',
  },
  confidenceValue: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  confidenceLabel: {
    fontSize: 16,
    color: '#666',
  },
  measurementsCard: {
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
  },
  measurementsGrid: {
    gap: 12,
  },
  measurementItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
  },
  measurementLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  measurementValue: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  notesCard: {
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
  },
  notesText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  warningsCard: {
    backgroundColor: '#FFF3CD',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFEAA7',
  },
  warningText: {
    fontSize: 14,
    color: '#856404',
    marginBottom: 8,
    lineHeight: 20,
  },
  actionsCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 32,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  deleteButtonText: {
    color: 'white',
  },
});

export default MeasurementDetailsScreen;
