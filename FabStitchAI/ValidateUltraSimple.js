/**
 * Validation script for UltraSimpleImagePicker
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating UltraSimpleImagePicker...');

// Check if UltraSimpleImagePicker exists
const pickerPath = path.join(__dirname, 'src/utils/UltraSimpleImagePicker.js');
if (!fs.existsSync(pickerPath)) {
  console.error('❌ UltraSimpleImagePicker.js not found');
  process.exit(1);
}

// Check if EditProfile is using it
const editProfilePath = path.join(__dirname, 'components/EditProfile.jsx');
if (!fs.existsSync(editProfilePath)) {
  console.error('❌ EditProfile.jsx not found');
  process.exit(1);
}

const pickerContent = fs.readFileSync(pickerPath, 'utf8');
const editProfileContent = fs.readFileSync(editProfilePath, 'utf8');

const validations = [
  {
    name: 'UltraSimpleImagePicker has openCamera',
    test: () => pickerContent.includes('openCamera:'),
    required: true
  },
  {
    name: 'UltraSimpleImagePicker has openGallery',
    test: () => pickerContent.includes('openGallery:'),
    required: true
  },
  {
    name: 'Uses launchCamera from react-native-image-picker',
    test: () => pickerContent.includes('launchCamera'),
    required: true
  },
  {
    name: 'Uses launchImageLibrary from react-native-image-picker',
    test: () => pickerContent.includes('launchImageLibrary'),
    required: true
  },
  {
    name: 'No complex error handling dependencies',
    test: () => !pickerContent.includes('ErrorHandler') && !pickerContent.includes('IMAGE_PICKER_ERRORS'),
    required: true
  },
  {
    name: 'EditProfile imports UltraSimpleImagePicker',
    test: () => editProfileContent.includes('UltraSimpleImagePicker'),
    required: true
  },
  {
    name: 'EditProfile uses UltraSimpleImagePicker.openCamera',
    test: () => editProfileContent.includes('UltraSimpleImagePicker.openCamera'),
    required: true
  },
  {
    name: 'EditProfile uses UltraSimpleImagePicker.openGallery',
    test: () => editProfileContent.includes('UltraSimpleImagePicker.openGallery'),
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
    console.log(`❌ ${validation.name}`);
    if (validation.required) {
      failed++;
    }
  }
});

console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);

if (failed === 0) {
  console.log('🎉 All validations passed! UltraSimpleImagePicker is ready.');
  console.log('\n🚀 Next steps:');
  console.log('1. Test with UltraSimpleTest.jsx component');
  console.log('2. Try EditProfile image selection');
  console.log('3. Check if the undefined error is resolved');
} else {
  console.log('❌ Some validations failed. Please check the implementation.');
  process.exit(1);
}

console.log('\n✨ Validation complete!');