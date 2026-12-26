/**
 * HeightInputComponent Tests
 * Tests height input validation, unit conversion, and user interactions
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import HeightInputComponent from '../src/components/HeightInputComponent';

describe('HeightInputComponent', () => {
  const mockOnHeightChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render with default props', () => {
      const { getByText, getByPlaceholderText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      expect(getByText('Height *')).toBeTruthy();
      expect(getByPlaceholderText('Enter height in cm')).toBeTruthy();
      expect(getByText('cm')).toBeTruthy();
    });

    it('should render with initial height and unit', () => {
      const { getByDisplayValue, getByText } = render(
        <HeightInputComponent
          onHeightChange={mockOnHeightChange}
          initialHeight="170"
          initialUnit="cm"
        />
      );

      expect(getByDisplayValue('170')).toBeTruthy();
      expect(getByText('cm')).toBeTruthy();
    });

    it('should render with inches unit', () => {
      const { getByText, getByPlaceholderText } = render(
        <HeightInputComponent
          onHeightChange={mockOnHeightChange}
          initialUnit="inches"
        />
      );

      expect(getByText('inches')).toBeTruthy();
      expect(getByPlaceholderText('Enter height in inches')).toBeTruthy();
    });
  });

  describe('Height Input Validation', () => {
    it('should validate height within cm range', async () => {
      const { getByPlaceholderText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      
      // Valid height
      fireEvent.changeText(input, '170');
      
      await waitFor(() => {
        expect(mockOnHeightChange).toHaveBeenCalledWith({
          value: 170,
          unit: 'cm',
          heightInCm: 170,
          isValid: true
        });
      });
    });

    it('should reject height below minimum cm range', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, '90');

      await waitFor(() => {
        expect(getByText('Height must be between 100 and 250 cm')).toBeTruthy();
      });
    });

    it('should reject height above maximum cm range', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, '300');

      await waitFor(() => {
        expect(getByText('Height must be between 100 and 250 cm')).toBeTruthy();
      });
    });

    it('should validate height within inches range', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent
          onHeightChange={mockOnHeightChange}
          initialUnit="inches"
        />
      );

      const input = getByPlaceholderText('Enter height in inches');
      fireEvent.changeText(input, '67');

      await waitFor(() => {
        expect(mockOnHeightChange).toHaveBeenCalledWith({
          value: 67,
          unit: 'inches',
          heightInCm: 170.18, // 67 inches * 2.54
          isValid: true
        });
      });
    });

    it('should reject non-numeric input', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, 'abc');

      // Should not contain letters due to sanitization
      expect(input.props.value).toBe('');
    });

    it('should handle decimal values', async () => {
      const { getByPlaceholderText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, '170.5');

      await waitFor(() => {
        expect(mockOnHeightChange).toHaveBeenCalledWith({
          value: 170.5,
          unit: 'cm',
          heightInCm: 170.5,
          isValid: true
        });
      });
    });

    it('should reject empty input', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, '');

      await waitFor(() => {
        expect(getByText('Height is required')).toBeTruthy();
      });
    });
  });

  describe('Unit Conversion', () => {
    it('should convert from cm to inches', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, '170');

      // Click unit button to convert to inches
      const unitButton = getByText('cm');
      fireEvent.press(unitButton);

      await waitFor(() => {
        expect(getByText('inches')).toBeTruthy();
        // 170 cm = 66.9 inches
        expect(input.props.value).toBe('66.9');
      });
    });

    it('should convert from inches to cm', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent
          onHeightChange={mockOnHeightChange}
          initialUnit="inches"
        />
      );

      const input = getByPlaceholderText('Enter height in inches');
      fireEvent.changeText(input, '67');

      // Click unit button to convert to cm
      const unitButton = getByText('inches');
      fireEvent.press(unitButton);

      await waitFor(() => {
        expect(getByText('cm')).toBeTruthy();
        // 67 inches = 170.2 cm
        expect(input.props.value).toBe('170.2');
      });
    });
  });

  describe('User Interactions', () => {
    it('should clear height when clear button is pressed', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, '170');

      // Find and press clear button
      const clearButton = getByText('×');
      fireEvent.press(clearButton);

      await waitFor(() => {
        expect(input.props.value).toBe('');
        expect(mockOnHeightChange).toHaveBeenCalledWith({
          value: '',
          unit: 'cm',
          heightInCm: 0,
          isValid: false
        });
      });
    });

    it('should set height from preset buttons', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      
      // Click preset button for 170 cm
      const presetButton = getByText('170 cm');
      fireEvent.press(presetButton);

      await waitFor(() => {
        expect(input.props.value).toBe('170');
      });
    });
  });

  describe('Success States', () => {
    it('should show success message for valid height', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      fireEvent.changeText(input, '170');

      await waitFor(() => {
        expect(getByText('✓ Height: 170 cm')).toBeTruthy();
      });
    });

    it('should show conversion in success message for inches', async () => {
      const { getByPlaceholderText, getByText } = render(
        <HeightInputComponent
          onHeightChange={mockOnHeightChange}
          initialUnit="inches"
        />
      );

      const input = getByPlaceholderText('Enter height in inches');
      fireEvent.changeText(input, '67');

      await waitFor(() => {
        expect(getByText(/✓ Height: 67 inches \(170.2 cm\)/)).toBeTruthy();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper keyboard type for numeric input', () => {
      const { getByPlaceholderText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      expect(input.props.keyboardType).toBe('numeric');
    });

    it('should have proper return key type', () => {
      const { getByPlaceholderText } = render(
        <HeightInputComponent onHeightChange={mockOnHeightChange} />
      );

      const input = getByPlaceholderText('Enter height in cm');
      expect(input.props.returnKeyType).toBe('done');
    });
  });
});