import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import Svg, {
  Line,
  Text as SvgText,
  G,
  Defs,
  Marker,
  Path,
} from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MEASUREMENT_TYPES = {
  chest: {
    label: 'Chest',
    icon: '👕',
    description: 'Around the fullest part of chest',
    unit: 'cm',
    landmarkPairs: [[11, 12]],
    color: '#FF6B6B',
  },
  waist: {
    label: 'Waist',
    icon: '📏',
    description: 'Around the narrowest part of waist',
    unit: 'cm',
    landmarkPairs: [[23, 24]],
    color: '#4ECDC4',
  },
  hips: {
    label: 'Hips',
    icon: '📐',
    description: 'Around the widest part of hips',
    unit: 'cm',
    landmarkPairs: [[23, 24]],
    color: '#45B7D1',
  },
  shoulderWidth: {
    label: 'Shoulder Width',
    icon: '↔️',
    description: 'Distance between shoulder points',
    unit: 'cm',
    landmarkPairs: [[11, 12]],
    color: '#96CEB4',
  },
  armLength: {
    label: 'Arm Length',
    icon: '💪',
    description: 'Shoulder to wrist distance',
    unit: 'cm',
    landmarkPairs: [
      [11, 15],
      [12, 16],
    ],
    color: '#FFEAA7',
  },
  legLength: {
    label: 'Leg Length',
    icon: '🦵',
    description: 'Hip to ankle distance',
    unit: 'cm',
    landmarkPairs: [
      [23, 27],
      [24, 28],
    ],
    color: '#DDA0DD',
  },
};

const ACCURACY_LEVELS = {
  high: { label: 'High', color: '#00C851', threshold: 0.9 },
  medium: { label: 'Medium', color: '#F7931E', threshold: 0.7 },
  low: { label: 'Low', color: '#FF4444', threshold: 0.5 },
};

const MeasurementDisplay = ({
  measurements,
  landmarks,
  imageWidth,
  imageHeight,
  containerWidth,
  containerHeight,
  showOverlay = true,
  onMeasurementSelect,
}) => {
  const [selectedMeasurement, setSelectedMeasurement] = useState(null);

  if (!measurements) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No measurements available</Text>
      </View>
    );
  }

  const scaleX = containerWidth / imageWidth;
  const scaleY = containerHeight / imageHeight;

  const getAccuracyLevel = confidence => {
    if (confidence >= ACCURACY_LEVELS.high.threshold)
      return ACCURACY_LEVELS.high;
    if (confidence >= ACCURACY_LEVELS.medium.threshold)
      return ACCURACY_LEVELS.medium;
    return ACCURACY_LEVELS.low;
  };

  const calculateMeasurementConfidence = measurementType => {
    if (
      !landmarks ||
      !Array.isArray(landmarks) ||
      !MEASUREMENT_TYPES[measurementType]
    )
      return 0.5;

    const landmarkPairs = MEASUREMENT_TYPES[measurementType].landmarkPairs;
    if (!landmarkPairs || !Array.isArray(landmarkPairs)) return 0.5;

    let totalConfidence = 0;
    let validPairs = 0;

    landmarkPairs.forEach(pair => {
      if (!Array.isArray(pair) || pair.length < 2) return;

      const [startIdx, endIdx] = pair;
      const startLandmark = landmarks[startIdx];
      const endLandmark = landmarks[endIdx];

      if (
        startLandmark &&
        endLandmark &&
        typeof startLandmark.visibility === 'number' &&
        typeof endLandmark.visibility === 'number'
      ) {
        const avgConfidence =
          (startLandmark.visibility + endLandmark.visibility) / 2;
        totalConfidence += avgConfidence;
        validPairs++;
      }
    });

    return validPairs > 0 ? totalConfidence / validPairs : 0.5;
  };

  const renderMeasurementOverlay = () => {
    if (!showOverlay || !landmarks || !Array.isArray(landmarks)) return null;

    return (
      <Svg
        width={containerWidth}
        height={containerHeight}
        style={StyleSheet.absoluteFillObject}
      >
        <Defs>
          <Marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="7"
            refX="9"
            refY="3.5"
            orient="auto"
          >
            <Path d="M0,0 L0,7 L10,3.5 z" fill="#F7931E" />
          </Marker>
        </Defs>

        <G>
          {Object.keys(measurements).map(measurementType => {
            const config = MEASUREMENT_TYPES[measurementType];
            if (
              !config ||
              !selectedMeasurement ||
              selectedMeasurement === measurementType
            ) {
              const landmarkPairs = config.landmarkPairs;
              if (!landmarkPairs || !Array.isArray(landmarkPairs)) return null;

              return landmarkPairs.map((pair, pairIndex) => {
                if (!Array.isArray(pair) || pair.length < 2) return null;

                const [startIdx, endIdx] = pair;
                const startLandmark = landmarks[startIdx];
                const endLandmark = landmarks[endIdx];

                if (
                  !startLandmark ||
                  !endLandmark ||
                  typeof startLandmark.x !== 'number' ||
                  typeof startLandmark.y !== 'number' ||
                  typeof endLandmark.x !== 'number' ||
                  typeof endLandmark.y !== 'number'
                )
                  return null;

                const x1 = startLandmark.x * scaleX;
                const y1 = startLandmark.y * scaleY;
                const x2 = endLandmark.x * scaleX;
                const y2 = endLandmark.y * scaleY;

                const confidence =
                  calculateMeasurementConfidence(measurementType);
                const isSelected = selectedMeasurement === measurementType;

                return (
                  <G key={`${measurementType}-${pairIndex}`}>
                    <Line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isSelected ? config.color : '#F7931E'}
                      strokeWidth={isSelected ? 4 : 2}
                      strokeDasharray={confidence < 0.7 ? '5,5' : '0'}
                      opacity={isSelected ? 1 : 0.7}
                      markerEnd="url(#arrowhead)"
                    />

                    {/* Measurement label */}
                    <SvgText
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 10}
                      fontSize="12"
                      fill={isSelected ? config.color : '#333'}
                      textAnchor="middle"
                      fontWeight="bold"
                    >
                      {measurements[measurementType]?.toFixed(1)} cm
                    </SvgText>
                  </G>
                );
              });
            }
            return null;
          })}
        </G>
      </Svg>
    );
  };

  // Render measurement item
  const renderMeasurementItem = (measurementType, value) => {
    const config = MEASUREMENT_TYPES[measurementType];
    if (!config || value === undefined || value === null) return null;

    const confidence = calculateMeasurementConfidence(measurementType);
    const accuracy = getAccuracyLevel(confidence);
    const isSelected = selectedMeasurement === measurementType;

    return (
      <TouchableOpacity
        key={measurementType}
        style={[
          styles.measurementItem,
          isSelected && styles.selectedMeasurementItem,
        ]}
        onPress={() => {
          const newSelection =
            selectedMeasurement === measurementType ? null : measurementType;
          setSelectedMeasurement(newSelection);
          onMeasurementSelect?.(newSelection);
        }}
      >
        <View style={styles.measurementHeader}>
          <View style={styles.measurementTitleContainer}>
            <Text style={styles.measurementIcon}>{config.icon}</Text>
            <View style={styles.measurementInfo}>
              <Text style={styles.measurementLabel}>{config.label}</Text>
              <Text style={styles.measurementDescription}>
                {config.description}
              </Text>
            </View>
          </View>

          <View style={styles.measurementValueContainer}>
            <Text style={styles.measurementValue}>
              {value.toFixed(1)} {config.unit}
            </Text>
            <View
              style={[
                styles.accuracyIndicator,
                { backgroundColor: accuracy.color },
              ]}
            >
              <Text style={styles.accuracyText}>{accuracy.label}</Text>
            </View>
          </View>
        </View>

        {/* Confidence bar */}
        <View style={styles.confidenceContainer}>
          <View style={styles.confidenceBar}>
            <View
              style={[
                styles.confidenceFill,
                {
                  width: `${confidence * 100}%`,
                  backgroundColor: accuracy.color,
                },
              ]}
            />
          </View>
          <Text style={styles.confidenceText}>
            {(confidence * 100).toFixed(0)}% confidence
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Measurement overlay */}
      {showOverlay && (
        <View
          style={[
            styles.overlayContainer,
            { width: containerWidth, height: containerHeight },
          ]}
        >
          {renderMeasurementOverlay()}
        </View>
      )}

      {/* Measurements list */}
      <ScrollView
        style={styles.measurementsList}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Body Measurements</Text>
          <Text style={styles.subtitle}>
            Tap on a measurement to highlight it on the image
          </Text>
        </View>

        <View style={styles.measurementsContainer}>
          {Object.keys(measurements).map(measurementType =>
            renderMeasurementItem(
              measurementType,
              measurements[measurementType],
            ),
          )}
        </View>

        {/* Accuracy legend */}
        <View style={styles.legendContainer}>
          <Text style={styles.legendTitle}>Accuracy Levels</Text>
          <View style={styles.legendItems}>
            {Object.values(ACCURACY_LEVELS).map(level => (
              <View key={level.label} style={styles.legendItem}>
                <View
                  style={[styles.legendColor, { backgroundColor: level.color }]}
                />
                <Text style={styles.legendText}>{level.label}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.legendNote}>
            Accuracy depends on pose detection confidence and image quality
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  measurementsList: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 20,
    paddingBottom: 10,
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
  measurementsContainer: {
    paddingHorizontal: 20,
  },
  measurementItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedMeasurementItem: {
    borderColor: '#F7931E',
    backgroundColor: '#fff5f0',
  },
  measurementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  measurementTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  measurementIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  measurementInfo: {
    flex: 1,
  },
  measurementLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  measurementDescription: {
    fontSize: 14,
    color: '#666',
  },
  measurementValueContainer: {
    alignItems: 'flex-end',
  },
  measurementValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F7931E',
    marginBottom: 4,
  },
  accuracyIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  accuracyText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  confidenceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  confidenceBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    marginRight: 8,
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 2,
  },
  confidenceText: {
    fontSize: 12,
    color: '#666',
    minWidth: 80,
  },
  legendContainer: {
    margin: 20,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#F7931E',
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  legendItems: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  legendText: {
    fontSize: 14,
    color: '#333',
  },
  legendNote: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
  },
});

export default MeasurementDisplay;
