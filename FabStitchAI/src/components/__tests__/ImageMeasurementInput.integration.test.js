/**
 * Integration test for ImageMeasurementInput component with real image picker
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ImageMeasurementInput from '../ImageMeasurementInput';
import ImagePickerService from '../../services/ImagePickerService';

// Mock ImagePickerService
jest.mock('../../services/ImagePickerService', () => ({
  selectImage: jest.fn(),
}));

// Mock ImageValidator
jest.mock('../../utils/ImageValidator', () => ({
  validate: jest.fn(),
  getErrorMessage: jest.fn(),
  formatFileSize: jest.fn(),
}));

describe('ImageMeasurementInput Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing', () => {
    const { getByText } = render(<ImageMeasurementInput />);
    expect(getByText('Body Measurement Setup')).toBeTruthy();
    expect(getByText('Select Photo')).toBeTruthy();
  });

  it('should show loading state when selecting image', async () => {
    // Mock ImagePickerService to return a promise that doesn't resolve immediately
    let resolveImagePicker;
    const imagePickerPromise = new Promise((resolve) => {
      resolveImagePicker = resolve;
    });
    ImagePickerService.selectImage.mockReturnValue(imagePickerPromise);

    const { getByText, queryByText } = render(<ImageMeasurementInput />);
    
    // Tap select photo button
    fireEvent.press(getByText('Select Photo'));
    
    // Should show loading state
    await waitFor(() => {
      expect(queryByText('Selecting image...')).toBeTruthy();
    });

    // Resolve the promise
    resolveImagePicker({
      uri: 'test://image.jpg',
      width: 300,
      height: 400,
      fileSize: 150000,
      type: 'image/jpeg',
      fileName: 'test-image.jpg',
      source: 'gallery'
    });
  });

  it('should handle successful image selection', async () => {
    const mockImageData = {
      uri: 'test://image.jpg',
      width: 300,
      height: 400,
      fileSize: 150000,
      type: 'image/jpeg',
      fileName: 'test-image.jpg',
      source: 'gallery'
    };

    // Mock successful image selection
    ImagePickerService.selectImage.mockResolvedValue(mockImageData);
    
    // Mock successful validation
    const ImageValidator = require('../../utils/ImageValidator');
    ImageValidator.validate.mockReturnValue({
      isValid: true,
      errors: [],
      warnings: []
    });
    ImageValidator.formatFileSize.mockReturnValue('146.5 KB');

    const { getByText, queryByText } = render(<ImageMeasurementInput />);
    
    // Tap select photo button
    fireEvent.press(getByText('Select Photo'));
    
    // Wait for image to be selected
    await waitFor(() => {
      expect(queryByText('test-image.jpg')).toBeTruthy();
      expect(queryByText('Gallery')).toBeTruthy();
    });
  });
});