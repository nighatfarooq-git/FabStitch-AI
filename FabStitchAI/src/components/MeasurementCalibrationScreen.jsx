import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Switch,
  Dimensions,
} from 'react-native';
import MeasurementCalibrator from '../services/MeasurementCalibrator';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MEASUREMENT_CONFIG = {
  chest: { label: 'Chest', icon: '👕', unit: 'cm' },
  waist: { label: 'Waist', icon: '📏', unit: 'cm' },
  hips: { label: 'Hips', icon: '📐', unit: 'cm' },
  shoulderWidth: { label: 'Shoulder Width', icon: '↔️', unit: 'cm' },
  armLength: { label: 'Arm Length', icon: '💪', unit: 'cm' },
  legLength: { label: 'Leg Length', icon: '🦵', unit: 'cm' },
  neckCircumference: { label: 'Neck', icon: '👔', unit: 'cm' },
  bicep: { label: 'Bicep', icon: '💪', unit: 'cm' },
};

const MeasurementCalibrationScreen = ({
  route,
  navigation,
  initialMeasurements,
  landmarks,
  metadata = {},
}) => {
  const [calibrator] = useState(new MeasurementCalibrator());
  const [calibratedMeasurements, setCalibratedMeasurements] = useState(null);
  const [poseQuality, setPoseQuality] = useState(null);
  const [manualAdjustments, setManualAdjustments] = useState({});
  const [sizeComparison, setSizeComparison] = useState(null);
  const [selectedGender, setSelectedGender] = useState('men');
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [selectedMeasurement, setSelectedMeasurement] = useState(null);
  const [adjustmentValue, setAdjustmentValue] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [showQualityDetails, setShowQualityDetails] = useState(false);

  const measurements = route?.params?.measurements || initialMeasurements;
  const poseLandmarks = route?.params?.landmarks || landmarks;

  useEffect(() => {
    if (measurements && poseLandmarks) {
      performCalibration();
    }
  }, [measurements, poseLandmarks]);

  useEffect(() => {
    if (calibratedMeasurements) {
      performSizeComparison();
    }
  }, [calibratedMeasurements, selectedGender]);

  const performCalibration = async () => {
    try {
      const calibrationResult = calibrator.calibrateMeasurements(
        measurements,
        poseLandmarks,
        metadata,
      );

      setCalibratedMeasurements(calibrationResult.measurements);
      setPoseQuality(calibrationResult.poseQuality);

      setManualAdjustments(calibrator.getManualAdjustments());
    } catch (error) {
      console.error('Calibration failed:', error);
      Alert.alert(
        'Calibration Error',
        'Failed to calibrate measurements. Using original values.',
      );
      setCalibratedMeasurements(measurements);
    }
  };

  const performSizeComparison = async () => {
    try {
      const comparison = calibrator.compareWithStandardSizing(
        calibratedMeasurements,
        selectedGender,
      );
      setSizeComparison(comparison);
    } catch (error) {
      console.error('Size comparison failed:', error);
    }
  };

  const handleManualAdjustment = measurementType => {
    setSelectedMeasurement(measurementType);

    const existingAdjustment = manualAdjustments[measurementType];
    if (existingAdjustment) {
      setAdjustmentValue(existingAdjustment.value.toString());
      setAdjustmentReason(existingAdjustment.reason);
    } else {
      setAdjustmentValue('');
      setAdjustmentReason('');
    }

    setShowAdjustmentModal(true);
  };

  const applyManualAdjustment = () => {
    const value = parseFloat(adjustmentValue);

    if (isNaN(value)) {
      Alert.alert(
        'Invalid Input',
        'Please enter a valid number for the adjustment.',
      );
      return;
    }

    if (Math.abs(value) > 20) {
      Alert.alert(
        'Large Adjustment',
        'Adjustment values larger than 20cm may indicate measurement errors. Are you sure?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Apply', onPress: () => confirmAdjustment(value) },
        ],
      );
    } else {
      confirmAdjustment(value);
    }
  };

  const confirmAdjustment = value => {
    calibrator.setManualAdjustment(
      selectedMeasurement,
      value,
      adjustmentReason,
    );

    const newAdjustments = { ...manualAdjustments };
    newAdjustments[selectedMeasurement] = {
      value,
      reason: adjustmentReason,
      timestamp: new Date().toISOString(),
    };
    setManualAdjustments(newAdjustments);

    performCalibration();

    setShowAdjustmentModal(false);
    setSelectedMeasurement(null);
    setAdjustmentValue('');
    setAdjustmentReason('');
  };

  const removeAdjustment = measurementType => {
    Alert.alert(
      'Remove Adjustment',
      `Remove manual adjustment for ${MEASUREMENT_CONFIG[measurementType]?.label}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            calibrator.removeManualAdjustment(measurementType);

            const newAdjustments = { ...manualAdjustments };
            delete newAdjustments[measurementType];
            setManualAdjustments(newAdjustments);

            performCalibration();
          },
        },
      ],
    );
  };

  const saveCalibratedMeasurements = () => {
    if (!calibratedMeasurements) return;

    if (route?.params?.onMeasurementsCalibrated) {
      route.params.onMeasurementsCalibrated(calibratedMeasurements, {
        poseQuality,
        manualAdjustments,
        sizeComparison,
      });
    }

    navigation.goBack();
  };

  const renderPoseQuality = () => {
    if (!poseQuality) return null;

    const getQualityColor = level => {
      switch (level) {
        case 'excellent':
          return '#00C851';
        case 'good':
          return '#F7931E';
        case 'fair':
          return '#FF9500';
        case 'poor':
          return '#FF4444';
        default:
          return '#666';
      }
    };

    return (
      <View style={styles.qualityContainer}>
        <TouchableOpacity
          style={styles.qualityHeader}
          onPress={() => setShowQualityDetails(!showQualityDetails)}
        >
          <Text style={styles.qualityTitle}>Pose Quality Assessment</Text>
          <View
            style={[
              styles.qualityIndicator,
              { backgroundColor: getQualityColor(poseQuality.level) },
            ]}
          >
            <Text style={styles.qualityText}>
              {poseQuality.level.toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>

        {showQualityDetails && (
          <View style={styles.qualityDetails}>
            <View style={styles.qualityMetric}>
              <Text style={styles.metricLabel}>Overall Score:</Text>
              <Text style={styles.metricValue}>
                {(poseQuality.overall * 100).toFixed(0)}%
              </Text>
            </View>

            <View style={styles.qualityMetric}>
              <Text style={styles.metricLabel}>Visibility:</Text>
              <Text
                style={[
                  styles.metricValue,
                  { color: getQualityColor(poseQuality.visibility.level) },
                ]}
              >
                {poseQuality.visibility.level}
              </Text>
            </View>

            <View style={styles.qualityMetric}>
              <Text style={styles.metricLabel}>Symmetry:</Text>
              <Text
                style={[
                  styles.metricValue,
                  { color: getQualityColor(poseQuality.symmetry.level) },
                ]}
              >
                {poseQuality.symmetry.level}
              </Text>
            </View>

            <View style={styles.qualityMetric}>
              <Text style={styles.metricLabel}>Angle:</Text>
              <Text
                style={[
                  styles.metricValue,
                  { color: getQualityColor(poseQuality.angle.level) },
                ]}
              >
                {poseQuality.angle.level}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderMeasurementItem = (measurementType, value) => {
    const config = MEASUREMENT_CONFIG[measurementType];
    if (!config) return null;

    const hasAdjustment = manualAdjustments[measurementType];
    const originalValue = measurements[measurementType];
    const difference = value - originalValue;

    return (
      <View key={measurementType} style={styles.measurementItem}>
        <View style={styles.measurementHeader}>
          <View style={styles.measurementInfo}>
            <Text style={styles.measurementIcon}>{config.icon}</Text>
            <View style={styles.measurementLabels}>
              <Text style={styles.measurementLabel}>{config.label}</Text>
              {Math.abs(difference) > 0.1 && (
                <Text
                  style={[
                    styles.adjustmentIndicator,
                    { color: difference > 0 ? '#00C851' : '#FF4444' },
                  ]}
                >
                  {difference > 0 ? '+' : ''}
                  {difference.toFixed(1)}cm adjusted
                </Text>
              )}
            </View>
          </View>

          <View style={styles.measurementActions}>
            <Text style={styles.measurementValue}>
              {value.toFixed(1)} {config.unit}
            </Text>
            <TouchableOpacity
              style={styles.adjustButton}
              onPress={() => handleManualAdjustment(measurementType)}
            >
              <Text style={styles.adjustButtonText}>
                {hasAdjustment ? 'Edit' : 'Adjust'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {hasAdjustment && (
          <View style={styles.adjustmentInfo}>
            <Text style={styles.adjustmentText}>
              Manual adjustment: {hasAdjustment.value > 0 ? '+' : ''}
              {hasAdjustment.value}cm
            </Text>
            {hasAdjustment.reason && (
              <Text style={styles.adjustmentReason}>
                Reason: {hasAdjustment.reason}
              </Text>
            )}
            <TouchableOpacity
              style={styles.removeAdjustmentButton}
              onPress={() => removeAdjustment(measurementType)}
            >
              <Text style={styles.removeAdjustmentText}>Remove</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderSizeComparison = () => {
    if (!sizeComparison) return null;

    return (
      <View style={styles.sizeComparisonContainer}>
        <View style={styles.sizeComparisonHeader}>
          <Text style={styles.sizeComparisonTitle}>
            Standard Size Comparison
          </Text>

          <View style={styles.genderSelector}>
            <TouchableOpacity
              style={[
                styles.genderButton,
                selectedGender === 'men' && styles.genderButtonActive,
              ]}
              onPress={() => setSelectedGender('men')}
            >
              <Text
                style={[
                  styles.genderButtonText,
                  selectedGender === 'men' && styles.genderButtonTextActive,
                ]}
              >
                Men
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.genderButton,
                selectedGender === 'women' && styles.genderButtonActive,
              ]}
              onPress={() => setSelectedGender('women')}
            >
              <Text
                style={[
                  styles.genderButtonText,
                  selectedGender === 'women' && styles.genderButtonTextActive,
                ]}
              >
                Women
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Best fit recommendation */}
        <View style={styles.bestFitContainer}>
          <Text style={styles.bestFitTitle}>Recommended Size</Text>
          <View style={styles.bestFitInfo}>
            <Text style={styles.bestFitSize}>
              {sizeComparison.bestFit.size}
            </Text>
            <Text
              style={[
                styles.bestFitConfidence,
                {
                  color:
                    sizeComparison.bestFit.confidence === 'high'
                      ? '#00C851'
                      : sizeComparison.bestFit.confidence === 'medium'
                      ? '#F7931E'
                      : '#FF4444',
                },
              ]}
            >
              {sizeComparison.bestFit.confidence} confidence
            </Text>
          </View>
        </View>

        {/* Custom fit assessment */}
        {sizeComparison.customFit.needed && (
          <View style={styles.customFitContainer}>
            <Text style={styles.customFitTitle}>⚠️ Custom Fit Recommended</Text>
            <Text style={styles.customFitReason}>
              {sizeComparison.customFit.recommendation}
            </Text>
            {sizeComparison.customFit.reasons.map((reason, index) => (
              <Text key={index} style={styles.customFitDetail}>
                • {reason}
              </Text>
            ))}
          </View>
        )}

        {/* Size recommendations */}
        <View style={styles.recommendationsContainer}>
          <Text style={styles.recommendationsTitle}>Sizing Notes</Text>
          {sizeComparison.recommendations.map((recommendation, index) => (
            <Text key={index} style={styles.recommendationText}>
              • {recommendation}
            </Text>
          ))}
        </View>
      </View>
    );
  };

  /**
   * Render manual adjustment modal
   */
  const renderAdjustmentModal = () => {
    const config = selectedMeasurement
      ? MEASUREMENT_CONFIG[selectedMeasurement]
      : null;

    return (
      <Modal
        visible={showAdjustmentModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAdjustmentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Adjust {config?.label} Measurement
            </Text>

            <Text style={styles.modalSubtitle}>
              Current value:{' '}
              {calibratedMeasurements?.[selectedMeasurement]?.toFixed(1)} cm
            </Text>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Adjustment (cm):</Text>
              <TextInput
                style={styles.adjustmentInput}
                value={adjustmentValue}
                onChangeText={setAdjustmentValue}
                placeholder="e.g., +2.5 or -1.0"
                keyboardType="numeric"
                autoFocus
              />
              <Text style={styles.inputHint}>
                Positive values increase, negative values decrease
              </Text>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Reason (optional):</Text>
              <TextInput
                style={styles.reasonInput}
                value={adjustmentReason}
                onChangeText={setAdjustmentReason}
                placeholder="e.g., Prefer looser fit"
                multiline
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowAdjustmentModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalApplyButton}
                onPress={applyManualAdjustment}
              >
                <Text style={styles.modalApplyText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  if (!calibratedMeasurements) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Calibrating measurements...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Measurement Calibration</Text>
          <Text style={styles.subtitle}>
            Review and adjust your measurements for the best fit
          </Text>
        </View>

        {/* Pose Quality */}
        {renderPoseQuality()}

        {/* Calibrated Measurements */}
        <View style={styles.measurementsContainer}>
          <Text style={styles.sectionTitle}>Calibrated Measurements</Text>
          {Object.keys(calibratedMeasurements).map(measurementType => {
            if (measurementType.startsWith('_')) return null;
            return renderMeasurementItem(
              measurementType,
              calibratedMeasurements[measurementType],
            );
          })}
        </View>

        {/* Size Comparison */}
        {renderSizeComparison()}

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={saveCalibratedMeasurements}
          >
            <Text style={styles.saveButtonText}>
              Save Calibrated Measurements
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Adjustment Modal */}
      {renderAdjustmentModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    backgroundColor: 'white',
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
    fontSize: 14,
    color: '#666',
  },
  qualityContainer: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  qualityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qualityTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  qualityIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  qualityText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  qualityDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  qualityMetric: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 14,
    color: '#666',
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  measurementsContainer: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  measurementItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  measurementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  measurementInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  measurementIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  measurementLabels: {
    flex: 1,
  },
  measurementLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  adjustmentIndicator: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  measurementActions: {
    alignItems: 'flex-end',
  },
  measurementValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  adjustButton: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  adjustButtonText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
  },
  adjustmentInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  adjustmentText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  adjustmentReason: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  removeAdjustmentButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  removeAdjustmentText: {
    fontSize: 12,
    color: '#FF4444',
    fontWeight: '600',
  },
  sizeComparisonContainer: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sizeComparisonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sizeComparisonTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  genderSelector: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    padding: 2,
  },
  genderButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  genderButtonActive: {
    backgroundColor: '#007AFF',
  },
  genderButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  genderButtonTextActive: {
    color: 'white',
  },
  bestFitContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  bestFitTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  bestFitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bestFitSize: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  bestFitConfidence: {
    fontSize: 14,
    fontWeight: '600',
  },
  customFitContainer: {
    backgroundColor: '#FFF3CD',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFEAA7',
  },
  customFitTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 8,
  },
  customFitReason: {
    fontSize: 14,
    color: '#856404',
    marginBottom: 8,
  },
  customFitDetail: {
    fontSize: 12,
    color: '#856404',
    marginBottom: 4,
  },
  recommendationsContainer: {
    marginTop: 8,
  },
  recommendationsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  saveButton: {
    flex: 2,
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: SCREEN_WIDTH - 32,
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  adjustmentInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  inputHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  modalApplyButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalApplyText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
});

export default MeasurementCalibrationScreen;
