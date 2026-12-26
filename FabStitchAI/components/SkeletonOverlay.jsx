import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Circle, Line, G } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const POSE_CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 7],
  [0, 4],
  [4, 5],
  [5, 6],
  [6, 8],
  [9, 10],

  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],

  [11, 13],
  [13, 15],
  [15, 17],
  [15, 19],
  [15, 21],
  [17, 19],
  [19, 21],

  [12, 14],
  [14, 16],
  [16, 18],
  [16, 20],
  [16, 22],
  [18, 20],
  [20, 22],

  [23, 25],
  [25, 27],
  [27, 29],
  [27, 31],
  [29, 31],

  [24, 26],
  [26, 28],
  [28, 30],
  [28, 32],
  [30, 32],
];

const SkeletonOverlay = ({
  landmarks,
  imageWidth,
  imageHeight,
  containerWidth,
  containerHeight,
  showConfidenceColors = true,
  minConfidence = 0.5,
}) => {
  if (!landmarks || landmarks.length === 0) {
    return null;
  }

  const scaleX = containerWidth / imageWidth;
  const scaleY = containerHeight / imageHeight;

  const validLandmarks = landmarks.filter(
    landmark => landmark.visibility >= minConfidence,
  );

  const getConfidenceColor = confidence => {
    if (!showConfidenceColors) return '#F7931E';

    if (confidence >= 0.9) return '#00FF00'; // Green - high confidence
    if (confidence >= 0.7) return '#F7931E'; // Orange - medium confidence
    if (confidence >= 0.5) return '#FFFF00'; // Yellow - low confidence
    return '#FF0000'; // Red - very low confidence
  };

  const getLandmarkRadius = confidence => {
    if (confidence >= 0.9) return 6;
    if (confidence >= 0.7) return 5;
    if (confidence >= 0.5) return 4;
    return 3;
  };

  const renderLandmarks = () => {
    return validLandmarks.map((landmark, index) => {
      if (!landmark || landmark.visibility < minConfidence) return null;

      const x = landmark.x * scaleX;
      const y = landmark.y * scaleY;
      const confidence = landmark.visibility;

      return (
        <Circle
          key={`landmark-${index}`}
          cx={x}
          cy={y}
          r={getLandmarkRadius(confidence)}
          fill={getConfidenceColor(confidence)}
          stroke="#FFFFFF"
          strokeWidth="1"
          opacity={0.8}
        />
      );
    });
  };

  const renderConnections = () => {
    return POSE_CONNECTIONS.map((connection, index) => {
      const [startIdx, endIdx] = connection;

      const startLandmark = landmarks[startIdx];
      const endLandmark = landmarks[endIdx];

      if (
        !startLandmark ||
        !endLandmark ||
        startLandmark.visibility < minConfidence ||
        endLandmark.visibility < minConfidence
      ) {
        return null;
      }

      const x1 = startLandmark.x * scaleX;
      const y1 = startLandmark.y * scaleY;
      const x2 = endLandmark.x * scaleX;
      const y2 = endLandmark.y * scaleY;

      const avgConfidence =
        (startLandmark.visibility + endLandmark.visibility) / 2;
      const lineColor = getConfidenceColor(avgConfidence);
      const strokeWidth = avgConfidence >= 0.7 ? 3 : 2;

      return (
        <Line
          key={`connection-${index}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={lineColor}
          strokeWidth={strokeWidth}
          opacity={0.7}
          strokeLinecap="round"
        />
      );
    });
  };

  return (
    <View
      style={[
        styles.container,
        { width: containerWidth, height: containerHeight },
      ]}
    >
      <Svg
        width={containerWidth}
        height={containerHeight}
        style={StyleSheet.absoluteFillObject}
      >
        <G>
          {/* Render connections first (behind landmarks) */}
          {renderConnections()}
          {/* Render landmarks on top */}
          {renderLandmarks()}
        </G>
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});

export default SkeletonOverlay;
