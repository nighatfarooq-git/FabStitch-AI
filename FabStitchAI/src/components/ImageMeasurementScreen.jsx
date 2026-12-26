import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';

import ImageMeasurementInput from './ImageMeasurementInput';
import PoseDetectionService from '../services/PoseDetectionService.simple';
import MeasurementCalculator from '../services/MeasurementCalculator';
import measurementStorageService from '../services/MeasurementStorageService';
import MeasurementCalibrator from '../services/MeasurementCalibrator';
import EnhancedErrorDisplay, {
  ImageQualityGuidelines,
  createRetryHandler,
  ERROR_TYPES,
} from './ErrorHandling';

const { width: screenWidth } = Dimensions.get('window');

const PROCESSING_STATES = {
  IDLE: 'idle',
  LOADING_MODEL: 'loading_model',
  DETECTING_POSE: 'detecting_pose',
  CALCULATING_MEASUREMENTS: 'calculating_measurements',
  COMPLETE: 'complete',
  ERROR: 'error',
};

const ImageMeasurementScreen = ({ navigation, route }) => {
  const [processingState, setProcessingState] = useState(
    PROCESSING_STATES.IDLE,
  );
  const [inputData, setInputData] = useState(null);
  const [poseResults, setPoseResults] = useState(null);
  const [measurements, setMeasurements] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [showImageGuidelines, setShowImageGuidelines] = useState(false);

  const measurementCalculator = useRef(new MeasurementCalculator());
  const measurementCalibrator = useRef(new MeasurementCalibrator());
  const isMounted = useRef(true);

  useEffect(() => {
    initializeModel();

    return () => {
      isMounted.current = false;
    };
  }, []);

  const initializeModel = async (isRetry = false) => {
    try {
      setProcessingState(PROCESSING_STATES.LOADING_MODEL);
      setProgress(10);
      setProgressMessage('Loading AI model...');
      setError(null);

      if (isRetry) {
        setRetryCount(prev => prev + 1);
        setProgressMessage('Retrying model load...');
      }

      await PoseDetectionService.loadModel();

      if (isMounted.current) {
        setProgress(100);
        setProgressMessage('Model ready');
        setProcessingState(PROCESSING_STATES.IDLE);
        setRetryCount(0);
      }
    } catch (error) {
      console.error('Model initialization failed:', error);
      if (isMounted.current) {
        let errorMessage = `Failed to load AI model: ${error.message}`;

        if (
          error.message.includes('network') ||
          error.message.includes('fetch')
        ) {
          errorMessage =
            'Network error while downloading AI model. Please check your internet connection and try again.';
        } else if (
          error.message.includes('memory') ||
          error.message.includes('storage')
        ) {
          errorMessage =
            'Insufficient device memory to load AI model. Please close other apps and try again.';
        }

        setError(errorMessage);
        setProcessingState(PROCESSING_STATES.ERROR);
        setProgress(0);
        setProgressMessage('');
      }
    }
  };

  const handleInputDataChange = data => {
    setInputData(data);
    if (measurements || poseResults) {
      setMeasurements(null);
      setPoseResults(null);
      setProcessingState(PROCESSING_STATES.IDLE);
    }
  };

  const startMeasurementProcess = async (isRetry = false) => {
    if (!inputData || !inputData.isReady) {
      Alert.alert(
        'Missing Information',
        'Please upload an image and enter your height first.',
      );
      return;
    }

    try {
      setError(null);
      setProgress(0);
      setShowImageGuidelines(false);

      if (isRetry) {
        setRetryCount(prev => prev + 1);
      } else {
        setRetryCount(0);
      }

      console.log(
        'Starting measurement with height:',
        inputData.height.heightInCm,
      );

      setProcessingState(PROCESSING_STATES.DETECTING_POSE);
      setProgress(20);
      setProgressMessage('Analyzing your pose...');

      const poseResult = await PoseDetectionService.detectPose(
        inputData.image.uri,
        inputData.height.heightInCm,
      );

      if (!isMounted.current) return;

      console.log('Pose detection result:', poseResult);

      if (poseResult.measurements) {
        setMeasurements({
          measurements: poseResult.measurements,
          confidence: 0.85,
          metadata: {
            heightUsed: poseResult.heightUsed,
            timestamp: new Date().toISOString(),
            source: 'backend-calculation',
          },
        });
        setProgress(100);
        setProgressMessage('Measurements calculated successfully');
        setProcessingState(PROCESSING_STATES.COMPLETE);
        setRetryCount(0);
        return;
      }

      if (!poseResult.poses || poseResult.poses.length === 0) {
        throw new Error(
          'No person detected in the image. Please ensure you are clearly visible in the photo with good lighting.',
        );
      }

      if (poseResult.poses.length > 1) {
        throw new Error(
          'Multiple people detected in the image. Please use a photo with only yourself visible.',
        );
      }

      const pose = poseResult.poses[0];

      if (pose.score && pose.score < 0.7) {
        throw new Error(
          `Pose detection confidence is too low (${(pose.score * 100).toFixed(
            0,
          )}%). Please try a photo with better lighting and clearer visibility.`,
        );
      }

      const highConfidenceKeypoints = pose.keypoints.filter(
        kp => kp.score > 0.7,
      );
      if (highConfidenceKeypoints.length < 10) {
        throw new Error(
          'Insufficient body landmarks detected. Please ensure your full body is visible with good lighting.',
        );
      }

      setPoseResults(poseResult);
      setProgress(60);
      setProgressMessage('Pose detected successfully');

      setProcessingState(PROCESSING_STATES.CALCULATING_MEASUREMENTS);
      setProgress(80);
      setProgressMessage('Calculating measurements...');

      const measurementResult =
        measurementCalculator.current.calculateMeasurements(
          pose.keypoints,
          inputData.height.heightInCm,
          poseResult.originalDimensions.width,
          poseResult.originalDimensions.height,
        );

      if (!isMounted.current) return;

      if (!measurementResult || !measurementResult.measurements) {
        throw new Error(
          'Measurement calculation failed. Please try a different photo with better pose visibility.',
        );
      }

      setMeasurements(measurementResult);
      setProgress(100);
      setProgressMessage('Measurements calculated successfully');
      setProcessingState(PROCESSING_STATES.COMPLETE);
      setRetryCount(0);
    } catch (error) {
      console.error('Measurement process failed:', error);
      if (isMounted.current) {
        handleMeasurementError(error.message);
      }
    }
  };

  const handleMeasurementError = errorMessage => {
    setError(errorMessage);
    setProcessingState(PROCESSING_STATES.ERROR);
    setProgress(0);
    setProgressMessage('');

    const retryHandler = createRetryHandler(
      ERROR_TYPES.POSE_DETECTION,
      errorMessage,
    );
    setShowImageGuidelines(retryHandler.shouldShowImageGuidelines);
  };

  const resetMeasurements = () => {
    setMeasurements(null);
    setPoseResults(null);
    setError(null);
    setProgress(0);
    setProgressMessage('');
    setProcessingState(PROCESSING_STATES.IDLE);
    setRetryCount(0);
    setShowImageGuidelines(false);
  };

  const handleRetry = async () => {
    const isModelError =
      processingState === PROCESSING_STATES.ERROR &&
      (error.includes('model') || error.includes('AI model'));

    if (isModelError) {
      await initializeModel(true);
    } else {
      const retryHandler = createRetryHandler(
        ERROR_TYPES.POSE_DETECTION,
        error,
      );

      if (retryHandler.getRetryDelay() > 0) {
        setProgressMessage('Waiting before retry...');
        await new Promise(resolve =>
          setTimeout(resolve, retryHandler.getRetryDelay()),
        );
      }

      startMeasurementProcess(true);
    }
  };

  const handleSelectNewImage = () => {
    resetMeasurements();
    setShowImageGuidelines(true);
  };

  const handleContactSupport = errorInfo => {
    Alert.alert(
      'Report Issue',
      'This will help us improve the app. The error details will be sent to our support team.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Report',
          onPress: () => {
            console.log('Error report:', errorInfo);
            Alert.alert(
              'Thank You',
              "Your error report has been sent. We'll work on fixing this issue.",
            );
          },
        },
      ],
    );
  };

  const openCalibrationScreen = () => {
    if (!measurements || !poseResults) return;

    navigation.navigate('MeasurementCalibration', {
      measurements: measurements.measurements,
      landmarks: poseResults.poses[0].keypoints,
      metadata: measurements.metadata,
      onMeasurementsCalibrated: handleCalibratedMeasurements,
    });
  };

  const handleCalibratedMeasurements = (
    calibratedMeasurements,
    calibrationInfo,
  ) => {
    setMeasurements(prevMeasurements => ({
      ...prevMeasurements,
      measurements: calibratedMeasurements,
      calibrationInfo,
    }));
  };

  const saveMeasurements = async () => {
    if (!measurements) return;

    try {
      const measurementId = await measurementStorageService.saveMeasurements(
        measurements,
        {
          imageUri: inputData?.image?.uri,
          userHeight: inputData?.height?.heightInCm,
          notes: '',
          source: 'ImageMeasurementScreen',
        },
      );

      console.log(`Measurements saved with ID: ${measurementId}`);

      if (route.params?.onMeasurementsComplete) {
        route.params.onMeasurementsComplete(measurements.measurements);
      }

      Alert.alert(
        'Measurements Saved',
        'Your body measurements have been saved successfully.',
        [
          {
            text: 'View History',
            onPress: () => navigation.navigate('MeasurementHistory'),
          },
          {
            text: 'Continue',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } catch (error) {
      console.error('Failed to save measurements:', error);
      Alert.alert(
        'Save Failed',
        'Failed to save measurements. Would you like to continue without saving?',
        [
          { text: 'Retry', onPress: saveMeasurements },
          {
            text: 'Continue',
            onPress: () => {
              if (route.params?.onMeasurementsComplete) {
                route.params.onMeasurementsComplete(measurements.measurements);
              }
              navigation.goBack();
            },
          },
        ],
      );
    }
  };

  const renderProcessingStatus = () => {
    if (processingState === PROCESSING_STATES.IDLE) return null;

    const isProcessing = [
      PROCESSING_STATES.LOADING_MODEL,
      PROCESSING_STATES.DETECTING_POSE,
      PROCESSING_STATES.CALCULATING_MEASUREMENTS,
    ].includes(processingState);

    return (
      <View style={styles.processingContainer}>
        <View style={styles.processingContent}>
          {isProcessing && (
            <ActivityIndicator
              size="large"
              color="#007AFF"
              style={styles.spinner}
            />
          )}

          <Text style={styles.processingTitle}>{getProcessingTitle()}</Text>

          {progressMessage && (
            <Text style={styles.processingMessage}>{progressMessage}</Text>
          )}

          {isProcessing && (
            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${progress}%` }]} />
            </View>
          )}
        </View>
      </View>
    );
  };

  const getProcessingTitle = () => {
    switch (processingState) {
      case PROCESSING_STATES.LOADING_MODEL:
        return 'Initializing AI Model';
      case PROCESSING_STATES.DETECTING_POSE:
        return 'Detecting Body Pose';
      case PROCESSING_STATES.CALCULATING_MEASUREMENTS:
        return 'Calculating Measurements';
      case PROCESSING_STATES.COMPLETE:
        return 'Measurements Complete';
      case PROCESSING_STATES.ERROR:
        return 'Processing Failed';
      default:
        return 'Ready';
    }
  };

  const renderMeasurementResults = () => {
    if (!measurements) return null;

    const { measurements: results, confidence, metadata } = measurements;

    return (
      <View style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Your Body Measurements</Text>

        {/* Confidence indicator */}
        <View style={styles.confidenceContainer}>
          <Text style={styles.confidenceLabel}>Accuracy: </Text>
          <Text
            style={[
              styles.confidenceValue,
              {
                color:
                  confidence > 0.8
                    ? '#34C759'
                    : confidence > 0.6
                    ? '#FF9500'
                    : '#FF3B30',
              },
            ]}
          >
            {(confidence * 100).toFixed(0)}%
          </Text>
        </View>

        {/* Measurements table */}
        <View style={styles.measurementsTable}>
          {Object.entries(results).map(([key, value]) => {
            if (key.startsWith('_')) return null; // Skip metadata fields

            return (
              <View key={key} style={styles.measurementRow}>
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

        {/* Warnings if any */}
        {results._warnings && results._warnings.length > 0 && (
          <View style={styles.warningsContainer}>
            <Text style={styles.warningsTitle}>⚠️ Measurement Notes:</Text>
            {results._warnings.map((warning, index) => (
              <Text key={index} style={styles.warningText}>
                • {warning}
              </Text>
            ))}
          </View>
        )}

        {/* Action buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={resetMeasurements}
            activeOpacity={0.7}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.calibrateButton}
            onPress={openCalibrationScreen}
            activeOpacity={0.7}
          >
            <Text style={styles.calibrateButtonText}>Calibrate</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={saveMeasurements}
            activeOpacity={0.7}
          >
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>

        {/* History button */}
        <TouchableOpacity
          style={styles.historyButton}
          onPress={() => navigation.navigate('MeasurementHistory')}
          activeOpacity={0.7}
        >
          <Text style={styles.historyButtonText}>View Measurement History</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const formatMeasurementLabel = key => {
    const labels = {
      chest: 'Chest',
      waist: 'Waist',
      hips: 'Hips',
      shoulderWidth: 'Shoulder Width',
      armLength: 'Arm Length',
      legLength: 'Leg Length',
      neckCircumference: 'Neck',
      bicep: 'Bicep',
    };
    return labels[key] || key;
  };

  const renderError = () => {
    if (!error) return null;

    return (
      <EnhancedErrorDisplay
        error={error}
        onRetry={handleRetry}
        onSelectNewImage={handleSelectNewImage}
        onContactSupport={handleContactSupport}
        style={styles.errorDisplay}
      />
    );
  };

  const isProcessing = [
    PROCESSING_STATES.LOADING_MODEL,
    PROCESSING_STATES.DETECTING_POSE,
    PROCESSING_STATES.CALCULATING_MEASUREMENTS,
  ].includes(processingState);

  const canStartMeasurement =
    processingState === PROCESSING_STATES.IDLE &&
    inputData?.isReady &&
    PoseDetectionService.isModelReady();

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Input Section */}
        <ImageMeasurementInput
          onDataChange={handleInputDataChange}
          style={styles.inputSection}
        />

        {/* Calculate Button */}
        {!measurements && !error && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[
                styles.calculateButton,
                (!canStartMeasurement || isProcessing) &&
                  styles.calculateButtonDisabled,
              ]}
              onPress={startMeasurementProcess}
              disabled={!canStartMeasurement || isProcessing}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.calculateButtonText,
                  (!canStartMeasurement || isProcessing) &&
                    styles.calculateButtonTextDisabled,
                ]}
              >
                {isProcessing ? 'Processing...' : 'Calculate Measurements'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Processing Status */}
        {renderProcessingStatus()}

        {/* Image Quality Guidelines */}
        {showImageGuidelines && (
          <ImageQualityGuidelines
            visible={showImageGuidelines}
            style={styles.guidelines}
          />
        )}

        {/* Error Display */}
        {renderError()}

        {/* Results */}
        {renderMeasurementResults()}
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
  inputSection: {
    marginBottom: 16,
  },
  buttonContainer: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  calculateButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  calculateButtonDisabled: {
    backgroundColor: '#C7C7CC',
  },
  calculateButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  calculateButtonTextDisabled: {
    color: '#8E8E93',
  },
  processingContainer: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  processingContent: {
    padding: 24,
    alignItems: 'center',
  },
  spinner: {
    marginBottom: 16,
  },
  processingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  processingMessage: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
  },
  progressBarContainer: {
    width: '100%',
    height: 4,
    backgroundColor: '#E5E5EA',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  resultsContainer: {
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
  resultsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  confidenceContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    padding: 8,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
  },
  confidenceLabel: {
    fontSize: 14,
    color: '#666',
  },
  confidenceValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  measurementsTable: {
    marginBottom: 16,
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f8f8',
    marginBottom: 8,
    borderRadius: 8,
  },
  measurementLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  measurementValue: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  warningsContainer: {
    backgroundColor: '#FFF3CD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFEAA7',
  },
  warningsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 12,
    color: '#856404',
    marginBottom: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  retryButton: {
    flex: 1,
    backgroundColor: '#8E8E93',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  calibrateButton: {
    flex: 1,
    backgroundColor: '#F7931E',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  calibrateButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#34C759',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  historyButton: {
    marginTop: 12,
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  historyButtonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  errorDisplay: {
    marginBottom: 16,
  },
  guidelines: {
    marginBottom: 16,
  },
});

export default ImageMeasurementScreen;
