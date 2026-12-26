/**
 * Validation script for SimpleImagePicker
 * This checks the implementation without requiring React Native runtime
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating SimpleImagePicker implementation...');

// Check if SimpleImagePicker file exists
const imagePickerPath = path.join(__dirname, 'src/utils/SimpleImagePicker.js');
if (!fs.existsSync(imagePickerPath)) {
  console.error('❌ SimpleImagePicker.js not found');
  process.exit(1);
}

// Read and validate the file content
const content = fs.readFileSync(imagePickerPath, 'utf8');

const validations = [
  {
    name: 'Has openCamera method',
    test: () => content.includes('static openCamera()'),
    required: true
  },
  {
    name: 'Has openGallery method',
    test: () => content.includes('static openGallery()'),
    required: true
  },
  {
    name: 'Has selectImage method',
    test: () => content.includes('static selectImage()'),
    required: true
  },
  {
    name: 'Has handleError method',
    test: () => content.includes('static handleError('),
    required: true
  },
  {
    name: 'Has _handleResponse method',
    test: () => content.includes('static _handleResponse('),
    required: true
  },
  {
    name: 'Has _createSafeError method',
    test: () => content.includes('static _createSafeError('),
    required: true
  },
  {
    name: 'Imports react-native-image-picker',
    test: () => content.includes("from 'react-native-image-picker'"),
    required: true
  },
  {
    name: 'Imports Alert from react-native',
    test: () => content.includes("Alert") && content.includes("from 'react-native'"),
    required: true
  },
  {
    name: 'Handles user cancellation',
    test: () => content.includes('didCancel') || content.includes('cancelled'),
    required: true
  },
  {
    name: 'Handles error messages',
    test: () => content.includes('errorMessage') || content.includes('error'),
    required: true
  },
  {
    name: 'Handles assets array',
    test: () => content.includes('assets') && content.includes('Array.isArray'),
    required: true
  },
  {
    name: 'Returns normalized data',
    test: () => content.includes('uri:') && content.includes('width:') && content.includes('height:'),
    required: true
  }
];

let passed = 0;
let failed = 0;

console.log('\n📋 Running validations...\n');

validations.forEach(validation => {
  const result = validation.test();
  if (result) {
    console.log(`✅ ${validation.name}`);
    passed++;
  } else {
    console.log(`${validation.required ? '❌' : '⚠️'} ${validation.name}`);
    if (validation.required) {
      failed++;
    }
  }
});

console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);

if (failed === 0) {
  console.log('🎉 All validations passed! SimpleImagePicker implementation looks good.');
  
  // Check if test component exists
  const testComponentPath = path.join(__dirname, 'TestSimpleImagePicker.jsx');
  if (fs.existsSync(testComponentPath)) {
    console.log('✅ Test component found: TestSimpleImagePicker.jsx');
  }
  
  // Check if manual test exists
  const manualTestPath = path.join(__dirname, 'ManualImagePickerTest.js');
  if (fs.existsSync(manualTestPath)) {
    console.log('✅ Manual test found: ManualImagePickerTest.js');
  }
  
  console.log('\n🚀 Ready for testing!');
  console.log('Next steps:');
  console.log('1. Import TestSimpleImagePicker in your app to test UI');
  console.log('2. Use ManualImagePickerTest for console testing');
  console.log('3. Test with real device for camera/gallery functionality');
  
} else {
  console.log('❌ Some validations failed. Please check the implementation.');
  process.exit(1);
}

// Additional file structure check
console.log('\n📁 Checking file structure...');

const filesToCheck = [
  'src/utils/SimpleImagePicker.js',
  'TestSimpleImagePicker.jsx',
  'ManualImagePickerTest.js',
  '__tests__/SimpleImagePicker.test.js',
  '__tests__/ImagePickerIntegration.test.js'
];

filesToCheck.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - Missing`);
  }
});

console.log('\n✨ Validation complete!');