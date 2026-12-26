import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';

import {
  validateHeight,
  convertHeight,
  sanitizeHeightInput,
  getHeightPresets,
  formatHeight,
} from '../utils/heightValidation';

const HeightInputComponent = ({
  onHeightChange,
  initialHeight = '',
  initialUnit = 'cm',
  style = {},
}) => {
  const [height, setHeight] = useState(initialHeight.toString());
  const [unit, setUnit] = useState(initialUnit);
  const [isValid, setIsValid] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    validateHeightInput(height, unit);
  }, [height, unit]);

  const validateHeightInput = (heightValue, currentUnit) => {
    const validation = validateHeight(heightValue, currentUnit);

    setIsValid(validation.isValid);
    setErrorMessage(validation.error || '');

    if (onHeightChange) {
      onHeightChange({
        value: validation.value || '',
        unit: currentUnit,
        heightInCm: validation.heightInCm || 0,
        isValid: validation.isValid,
      });
    }

    return validation.isValid;
  };

  const handleHeightChange = value => {
    const sanitizedValue = sanitizeHeightInput(value);
    setHeight(sanitizedValue);
  };

  const handleUnitToggle = () => {
    const newUnit = unit === 'cm' ? 'inches' : 'cm';
    const currentHeight = parseFloat(height);

    if (!isNaN(currentHeight)) {
      const convertedHeight = convertHeight(currentHeight, unit, newUnit);
      setHeight(convertedHeight);
    }

    setUnit(newUnit);
  };

  const clearHeight = () => {
    setHeight('');
    setIsValid(false);
    setErrorMessage('');

    if (onHeightChange) {
      onHeightChange({
        value: '',
        unit: unit,
        heightInCm: 0,
        isValid: false,
      });
    }
  };

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.label}>Height *</Text>

      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={[
              styles.input,
              !isValid && height ? styles.inputError : null,
              isValid ? styles.inputValid : null,
            ]}
            value={height}
            onChangeText={handleHeightChange}
            placeholder={`Enter height in ${unit}`}
            keyboardType="numeric"
            returnKeyType="done"
            maxLength={6}
            autoCorrect={false}
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={styles.unitButton}
            onPress={handleUnitToggle}
            activeOpacity={0.7}
          >
            <Text style={styles.unitText}>{unit}</Text>
          </TouchableOpacity>
        </View>

        {height && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={clearHeight}
            activeOpacity={0.7}
          >
            <Text style={styles.clearButtonText}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Validation feedback */}
      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : isValid ? (
        <Text style={styles.successText}>
          ✓ {formatHeight(parseFloat(height), unit, unit === 'inches')}
        </Text>
      ) : null}

      {/* Helper text */}
      <Text style={styles.helperText}>
        Tap "{unit}" to switch between centimeters and inches
      </Text>

      {/* Quick height presets */}
      <View style={styles.presetsContainer}>
        <Text style={styles.presetsLabel}>Quick select:</Text>
        <View style={styles.presetButtons}>
          {getHeightPresets(unit).map(preset => (
            <TouchableOpacity
              key={preset.value}
              style={styles.presetButton}
              onPress={() => handleHeightChange(preset.value.toString())}
              activeOpacity={0.7}
            >
              <Text style={styles.presetButtonText}>{preset.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#FAFAFA',
  },
  input: {
    flex: 1,
    height: 50,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#333',
  },
  inputError: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  inputValid: {
    borderColor: '#34C759',
    backgroundColor: '#F0FFF4',
  },
  unitButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#007AFF',
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    minWidth: 60,
    alignItems: 'center',
  },
  unitText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    marginLeft: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    marginTop: 4,
    marginLeft: 4,
  },
  successText: {
    color: '#34C759',
    fontSize: 14,
    marginTop: 4,
    marginLeft: 4,
  },
  helperText: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  presetsContainer: {
    marginTop: 12,
  },
  presetsLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  presetButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F0F0F0',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  presetButtonText: {
    fontSize: 12,
    color: '#666',
  },
});

export default HeightInputComponent;
