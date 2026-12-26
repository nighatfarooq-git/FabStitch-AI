/**
 * Example usage of MeasurementCalibrator
 * Demonstrates the three main calibration features:
 * 1. Measurement adjustment based on pose quality
 * 2. Manual measurement correction options
 * 3. Measurement comparison with standard sizing
 */

import MeasurementCalibrator from '../services/MeasurementCalibrator';

// Example measurement data from pose detection
const exampleMeasurements = {
  chest: 95.2,
  waist: 82.1,
  hips: 98.5,
  shoulderWidth: 45.3,
  armLength: 64.7,
  legLength: 84.2,
  neckCircumference: 38.1,
  bicep: 32.4
};

// Example pose landmarks with confidence scores
const exampleLandmarks = [
  { name: 'nose', x: 240, y: 50, score: 0.92 },
  { name: 'left_shoulder', x: 200, y: 120, score: 0.88 },
  { name: 'right_shoulder', x: 280, y: 125, score: 0.85 },
  { name: 'left_elbow', x: 180, y: 180, score: 0.79 },
  { name: 'right_elbow', x: 300, y: 185, score: 0.82 },
  { name: 'left_wrist', x: 160, y: 240, score: 0.75 },
  { name: 'right_wrist', x: 320, y: 245, score: 0.78 },
  { name: 'left_hip', x: 210, y: 280, score: 0.86 },
  { name: 'right_hip', x: 270, y: 285, score: 0.84 },
  { name: 'left_knee', x: 205, y: 360, score: 0.81 },
  { name: 'right_knee', x: 275, y: 365, score: 0.83 },
  { name: 'left_ankle', x: 200, y: 440, score: 0.77 },
  { name: 'right_ankle', x: 280, y: 445, score: 0.79 }
];

/**
 * Example 1: Basic measurement calibration based on pose quality
 */
function demonstrateBasicCalibration() {
  console.log('=== Example 1: Basic Measurement Calibration ===');
  
  const calibrator = new MeasurementCalibrator();
  
  // Calibrate measurements based on pose quality
  const calibrationResult = calibrator.calibrateMeasurements(
    exampleMeasurements,
    exampleLandmarks
  );
  
  console.log('Original measurements:', exampleMeasurements);
  console.log('Calibrated measurements:', calibrationResult.measurements);
  console.log('Pose quality:', calibrationResult.poseQuality);
  console.log('Calibration recommendations:', calibrationResult.calibrationInfo.recommendations);
  
  return calibrationResult;
}

/**
 * Example 2: Manual measurement adjustments
 */
function demonstrateManualAdjustments() {
  console.log('\n=== Example 2: Manual Measurement Adjustments ===');
  
  const calibrator = new MeasurementCalibrator();
  
  // Set manual adjustments based on user preferences
  calibrator.setManualAdjustment('chest', 2.5, 'Prefer looser fit for comfort');
  calibrator.setManualAdjustment('waist', -1.0, 'Measurements seem too loose');
  calibrator.setManualAdjustment('armLength', 1.5, 'Sleeves usually run short');
  
  console.log('Manual adjustments set:', calibrator.getManualAdjustments());
  
  // Apply calibration with manual adjustments
  const calibrationResult = calibrator.calibrateMeasurements(
    exampleMeasurements,
    exampleLandmarks
  );
  
  console.log('Original chest:', exampleMeasurements.chest);
  console.log('Calibrated chest (with manual adjustment):', calibrationResult.measurements.chest);
  console.log('Applied adjustments:', calibrationResult.calibrationInfo.adjustmentsApplied);
  
  return calibrationResult;
}

/**
 * Example 3: Standard sizing comparison
 */
function demonstrateSizingComparison() {
  console.log('\n=== Example 3: Standard Sizing Comparison ===');
  
  const calibrator = new MeasurementCalibrator();
  
  // First calibrate the measurements
  const calibrationResult = calibrator.calibrateMeasurements(
    exampleMeasurements,
    exampleLandmarks
  );
  
  // Compare with men's standard sizing
  const mensSizeComparison = calibrator.compareWithStandardSizing(
    calibrationResult.measurements,
    'men'
  );
  
  console.log('Best fitting men\'s size:', mensSizeComparison.bestFit);
  console.log('Size recommendations:', mensSizeComparison.recommendations);
  console.log('Custom fit assessment:', mensSizeComparison.customFit);
  
  // Compare with women's standard sizing
  const womensSizeComparison = calibrator.compareWithStandardSizing(
    calibrationResult.measurements,
    'women'
  );
  
  console.log('\nBest fitting women\'s size:', womensSizeComparison.bestFit);
  console.log('Women\'s size recommendations:', womensSizeComparison.recommendations);
  
  return { mensSizeComparison, womensSizeComparison };
}

/**
 * Example 4: Complete calibration workflow
 */
function demonstrateCompleteWorkflow() {
  console.log('\n=== Example 4: Complete Calibration Workflow ===');
  
  const calibrator = new MeasurementCalibrator();
  
  // Step 1: Set user preferences (manual adjustments)
  calibrator.setManualAdjustment('chest', 1.5, 'Prefer slightly looser fit');
  calibrator.setManualAdjustment('waist', -0.5, 'Measurements seem a bit loose');
  
  // Step 2: Calibrate measurements
  const calibrationResult = calibrator.calibrateMeasurements(
    exampleMeasurements,
    exampleLandmarks
  );
  
  console.log('Pose quality level:', calibrationResult.poseQuality.level);
  console.log('Overall quality score:', (calibrationResult.poseQuality.overall * 100).toFixed(1) + '%');
  
  // Step 3: Compare with standard sizing
  const sizeComparison = calibrator.compareWithStandardSizing(
    calibrationResult.measurements,
    'men'
  );
  
  // Step 4: Generate final recommendations
  const finalRecommendations = [
    ...calibrationResult.calibrationInfo.recommendations,
    ...sizeComparison.recommendations
  ];
  
  console.log('\nFinal calibrated measurements:');
  Object.entries(calibrationResult.measurements).forEach(([key, value]) => {
    if (!key.startsWith('_')) {
      const original = exampleMeasurements[key];
      const difference = value - original;
      console.log(`${key}: ${value.toFixed(1)}cm (${difference >= 0 ? '+' : ''}${difference.toFixed(1)}cm)`);
    }
  });
  
  console.log('\nRecommended size:', sizeComparison.bestFit.size);
  console.log('Fit confidence:', sizeComparison.bestFit.confidence);
  console.log('Custom fit needed:', sizeComparison.customFit.needed);
  
  console.log('\nAll recommendations:');
  finalRecommendations.forEach((rec, index) => {
    console.log(`${index + 1}. ${rec}`);
  });
  
  return {
    calibrationResult,
    sizeComparison,
    finalRecommendations
  };
}

/**
 * Example 5: Handling poor quality pose
 */
function demonstratePoorQualityHandling() {
  console.log('\n=== Example 5: Poor Quality Pose Handling ===');
  
  const calibrator = new MeasurementCalibrator();
  
  // Create poor quality landmarks (low confidence scores)
  const poorQualityLandmarks = exampleLandmarks.map(landmark => ({
    ...landmark,
    score: 0.4 // Low confidence
  }));
  
  const calibrationResult = calibrator.calibrateMeasurements(
    exampleMeasurements,
    poorQualityLandmarks
  );
  
  console.log('Pose quality level:', calibrationResult.poseQuality.level);
  console.log('Quality recommendations:');
  calibrationResult.calibrationInfo.recommendations.forEach((rec, index) => {
    console.log(`${index + 1}. ${rec}`);
  });
  
  // Show how measurements are adjusted for poor quality
  console.log('\nQuality-based adjustments:');
  Object.entries(calibrationResult.calibrationInfo.adjustmentsApplied).forEach(([key, adjustment]) => {
    console.log(`${key}: ${adjustment.difference.toFixed(1)}cm (${adjustment.percentChange.toFixed(1)}%)`);
  });
  
  return calibrationResult;
}

/**
 * Run all examples
 */
function runAllExamples() {
  console.log('🔧 MeasurementCalibrator Examples\n');
  
  try {
    demonstrateBasicCalibration();
    demonstrateManualAdjustments();
    demonstrateSizingComparison();
    demonstrateCompleteWorkflow();
    demonstratePoorQualityHandling();
    
    console.log('\n✅ All examples completed successfully!');
  } catch (error) {
    console.error('❌ Example failed:', error.message);
  }
}

// Export functions for use in other files
export {
  demonstrateBasicCalibration,
  demonstrateManualAdjustments,
  demonstrateSizingComparison,
  demonstrateCompleteWorkflow,
  demonstratePoorQualityHandling,
  runAllExamples
};

// Run examples if this file is executed directly
if (require.main === module) {
  runAllExamples();
}