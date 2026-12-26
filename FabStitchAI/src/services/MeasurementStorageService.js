/**
 * MeasurementStorageService - Handles measurement persistence and profile management
 * Provides AsyncStorage integration for saving measurements, history, and export capabilities
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Share, Alert } from 'react-native';

// Storage keys
const STORAGE_KEYS = {
  MEASUREMENTS: '@FabStitchAI:measurements',
  MEASUREMENT_HISTORY: '@FabStitchAI:measurement_history',
  USER_PROFILE: '@FabStitchAI:user_profile',
  SETTINGS: '@FabStitchAI:measurement_settings'
};

// Default settings
const DEFAULT_SETTINGS = {
  units: 'cm', // cm or inches
  autoSave: true,
  maxHistoryEntries: 50,
  exportFormat: 'json' // json or csv
};

class MeasurementStorageService {
  constructor() {
    this.cache = new Map();
    this.initialized = false;
  }

  /**
   * Initialize the storage service
   */
  async initialize() {
    try {
      // Load settings
      const settings = await this.getSettings();
      this.settings = { ...DEFAULT_SETTINGS, ...settings };
      this.initialized = true;
      console.log('MeasurementStorageService initialized');
    } catch (error) {
      console.error('Failed to initialize MeasurementStorageService:', error);
      throw error;
    }
  }

  /**
   * Save current measurements to profile and history
   * @param {Object} measurementData - Complete measurement data from MeasurementCalculator
   * @param {Object} metadata - Additional metadata (image info, timestamp, etc.)
   * @returns {Promise<string>} Measurement ID
   */
  async saveMeasurements(measurementData, metadata = {}) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const measurementId = this._generateMeasurementId();
      const timestamp = new Date().toISOString();

      const measurementRecord = {
        id: measurementId,
        timestamp,
        measurements: measurementData.measurements,
        confidence: measurementData.confidence,
        scaleFactor: measurementData.scaleFactor,
        metadata: {
          ...measurementData.metadata,
          ...metadata,
          version: '1.0',
          deviceInfo: await this._getDeviceInfo()
        }
      };

      // Save as current measurements (overwrites previous)
      await this._setStorageItem(STORAGE_KEYS.MEASUREMENTS, measurementRecord);

      // Add to history
      await this._addToHistory(measurementRecord);

      // Update cache
      this.cache.set('current_measurements', measurementRecord);

      console.log(`Measurements saved with ID: ${measurementId}`);
      return measurementId;

    } catch (error) {
      console.error('Failed to save measurements:', error);
      throw new Error(`Failed to save measurements: ${error.message}`);
    }
  }

  /**
   * Get current saved measurements
   * @returns {Promise<Object|null>} Current measurement record or null
   */
  async getCurrentMeasurements() {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      // Check cache first
      if (this.cache.has('current_measurements')) {
        return this.cache.get('current_measurements');
      }

      const measurements = await this._getStorageItem(STORAGE_KEYS.MEASUREMENTS);
      
      if (measurements) {
        this.cache.set('current_measurements', measurements);
      }

      return measurements;
    } catch (error) {
      console.error('Failed to get current measurements:', error);
      return null;
    }
  }

  /**
   * Get measurement history with pagination and filtering
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Array of measurement records
   */
  async getMeasurementHistory(options = {}) {
    try {
      const {
        limit = 20,
        offset = 0,
        sortBy = 'timestamp',
        sortOrder = 'desc',
        dateFrom = null,
        dateTo = null
      } = options;

      if (!this.initialized) {
        await this.initialize();
      }

      let history = await this._getStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY) || [];

      // Apply date filtering
      if (dateFrom || dateTo) {
        history = history.filter(record => {
          const recordDate = new Date(record.timestamp);
          if (dateFrom && recordDate < new Date(dateFrom)) return false;
          if (dateTo && recordDate > new Date(dateTo)) return false;
          return true;
        });
      }

      // Sort
      history.sort((a, b) => {
        const aValue = a[sortBy];
        const bValue = b[sortBy];
        
        if (sortOrder === 'desc') {
          return bValue > aValue ? 1 : -1;
        } else {
          return aValue > bValue ? 1 : -1;
        }
      });

      // Apply pagination
      return history.slice(offset, offset + limit);

    } catch (error) {
      console.error('Failed to get measurement history:', error);
      return [];
    }
  }

  /**
   * Delete a measurement from history
   * @param {string} measurementId - ID of measurement to delete
   * @returns {Promise<boolean>} Success status
   */
  async deleteMeasurement(measurementId) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      let history = await this._getStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY) || [];
      const initialLength = history.length;
      
      history = history.filter(record => record.id !== measurementId);
      
      if (history.length === initialLength) {
        return false; // Measurement not found
      }

      await this._setStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY, history);

      // Clear current measurements if it matches the deleted ID
      const current = await this.getCurrentMeasurements();
      if (current && current.id === measurementId) {
        await AsyncStorage.removeItem(STORAGE_KEYS.MEASUREMENTS);
        this.cache.delete('current_measurements');
      }

      console.log(`Measurement ${measurementId} deleted`);
      return true;

    } catch (error) {
      console.error('Failed to delete measurement:', error);
      return false;
    }
  }

  /**
   * Update measurement metadata (e.g., add notes, tags)
   * @param {string} measurementId - ID of measurement to update
   * @param {Object} updates - Updates to apply
   * @returns {Promise<boolean>} Success status
   */
  async updateMeasurement(measurementId, updates) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      let history = await this._getStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY) || [];
      let updated = false;

      history = history.map(record => {
        if (record.id === measurementId) {
          updated = true;
          return {
            ...record,
            ...updates,
            updatedAt: new Date().toISOString()
          };
        }
        return record;
      });

      if (!updated) {
        return false; // Measurement not found
      }

      await this._setStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY, history);

      // Update current measurements if it matches
      const current = await this.getCurrentMeasurements();
      if (current && current.id === measurementId) {
        const updatedCurrent = { ...current, ...updates, updatedAt: new Date().toISOString() };
        await this._setStorageItem(STORAGE_KEYS.MEASUREMENTS, updatedCurrent);
        this.cache.set('current_measurements', updatedCurrent);
      }

      return true;

    } catch (error) {
      console.error('Failed to update measurement:', error);
      return false;
    }
  }

  /**
   * Export measurements in various formats
   * @param {Array} measurementIds - IDs of measurements to export (empty = all)
   * @param {string} format - Export format ('json', 'csv', 'txt')
   * @returns {Promise<Object>} Export result with data and metadata
   */
  async exportMeasurements(measurementIds = [], format = 'json') {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      let measurements;
      
      if (measurementIds.length === 0) {
        // Export all measurements
        measurements = await this.getMeasurementHistory({ limit: 1000 });
      } else {
        // Export specific measurements
        const history = await this._getStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY) || [];
        measurements = history.filter(record => measurementIds.includes(record.id));
      }

      if (measurements.length === 0) {
        throw new Error('No measurements found to export');
      }

      const exportData = {
        exportDate: new Date().toISOString(),
        totalRecords: measurements.length,
        format,
        data: measurements
      };

      let formattedData;
      let mimeType;
      let fileExtension;

      switch (format.toLowerCase()) {
        case 'csv':
          formattedData = this._formatAsCSV(measurements);
          mimeType = 'text/csv';
          fileExtension = 'csv';
          break;
        
        case 'txt':
          formattedData = this._formatAsText(measurements);
          mimeType = 'text/plain';
          fileExtension = 'txt';
          break;
        
        case 'json':
        default:
          formattedData = JSON.stringify(exportData, null, 2);
          mimeType = 'application/json';
          fileExtension = 'json';
          break;
      }

      return {
        success: true,
        data: formattedData,
        metadata: {
          format,
          mimeType,
          fileExtension,
          recordCount: measurements.length,
          exportDate: exportData.exportDate
        }
      };

    } catch (error) {
      console.error('Failed to export measurements:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Share measurements using React Native Share API
   * @param {Array} measurementIds - IDs of measurements to share
   * @param {string} format - Share format
   * @returns {Promise<boolean>} Success status
   */
  async shareMeasurements(measurementIds = [], format = 'json') {
    try {
      const exportResult = await this.exportMeasurements(measurementIds, format);
      
      if (!exportResult.success) {
        throw new Error(exportResult.error);
      }

      const shareOptions = {
        title: 'Body Measurements',
        message: `My body measurements from FabStitchAI (${exportResult.metadata.recordCount} records)`,
        url: `data:${exportResult.metadata.mimeType};base64,${Buffer.from(exportResult.data).toString('base64')}`,
        type: exportResult.metadata.mimeType,
        filename: `measurements_${new Date().toISOString().split('T')[0]}.${exportResult.metadata.fileExtension}`
      };

      const result = await Share.share(shareOptions);
      
      if (result.action === Share.sharedAction) {
        console.log('Measurements shared successfully');
        return true;
      }
      
      return false;

    } catch (error) {
      console.error('Failed to share measurements:', error);
      Alert.alert('Share Failed', `Unable to share measurements: ${error.message}`);
      return false;
    }
  }

  /**
   * Get storage statistics
   * @returns {Promise<Object>} Storage statistics
   */
  async getStorageStats() {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const history = await this._getStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY) || [];
      const current = await this.getCurrentMeasurements();
      
      const stats = {
        totalMeasurements: history.length,
        hasCurrentMeasurements: !!current,
        oldestMeasurement: history.length > 0 ? history[history.length - 1].timestamp : null,
        newestMeasurement: history.length > 0 ? history[0].timestamp : null,
        storageSize: await this._calculateStorageSize(),
        settings: this.settings
      };

      return stats;

    } catch (error) {
      console.error('Failed to get storage stats:', error);
      return null;
    }
  }

  /**
   * Clear all measurement data
   * @param {boolean} keepSettings - Whether to keep settings
   * @returns {Promise<boolean>} Success status
   */
  async clearAllData(keepSettings = true) {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.MEASUREMENTS);
      await AsyncStorage.removeItem(STORAGE_KEYS.MEASUREMENT_HISTORY);
      await AsyncStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
      
      if (!keepSettings) {
        await AsyncStorage.removeItem(STORAGE_KEYS.SETTINGS);
      }

      this.cache.clear();
      console.log('All measurement data cleared');
      return true;

    } catch (error) {
      console.error('Failed to clear data:', error);
      return false;
    }
  }

  /**
   * Get and set settings
   */
  async getSettings() {
    try {
      const settings = await this._getStorageItem(STORAGE_KEYS.SETTINGS);
      return { ...DEFAULT_SETTINGS, ...settings };
    } catch (error) {
      console.error('Failed to get settings:', error);
      return DEFAULT_SETTINGS;
    }
  }

  async updateSettings(newSettings) {
    try {
      const currentSettings = await this.getSettings();
      const updatedSettings = { ...currentSettings, ...newSettings };
      await this._setStorageItem(STORAGE_KEYS.SETTINGS, updatedSettings);
      this.settings = updatedSettings;
      return true;
    } catch (error) {
      console.error('Failed to update settings:', error);
      return false;
    }
  }

  // Private helper methods

  async _addToHistory(measurementRecord) {
    try {
      let history = await this._getStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY) || [];
      
      // Add new record at the beginning
      history.unshift(measurementRecord);
      
      // Limit history size
      const maxEntries = this.settings?.maxHistoryEntries || DEFAULT_SETTINGS.maxHistoryEntries;
      if (history.length > maxEntries) {
        history = history.slice(0, maxEntries);
      }
      
      await this._setStorageItem(STORAGE_KEYS.MEASUREMENT_HISTORY, history);
      
    } catch (error) {
      console.error('Failed to add to history:', error);
      throw error;
    }
  }

  async _getStorageItem(key) {
    try {
      const item = await AsyncStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Failed to get storage item ${key}:`, error);
      return null;
    }
  }

  async _setStorageItem(key, value) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Failed to set storage item ${key}:`, error);
      throw error;
    }
  }

  _generateMeasurementId() {
    return `measurement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  async _getDeviceInfo() {
    // In a real app, you might use react-native-device-info
    return {
      platform: 'react-native',
      timestamp: new Date().toISOString()
    };
  }

  async _calculateStorageSize() {
    try {
      const keys = Object.values(STORAGE_KEYS);
      let totalSize = 0;
      
      for (const key of keys) {
        const item = await AsyncStorage.getItem(key);
        if (item) {
          totalSize += item.length;
        }
      }
      
      return totalSize;
    } catch (error) {
      console.error('Failed to calculate storage size:', error);
      return 0;
    }
  }

  _formatAsCSV(measurements) {
    if (measurements.length === 0) return '';
    
    const headers = [
      'ID', 'Timestamp', 'Chest', 'Waist', 'Hips', 'Shoulder Width', 
      'Arm Length', 'Leg Length', 'Neck', 'Bicep', 'Confidence', 'Scale Factor'
    ];
    
    const rows = measurements.map(record => [
      record.id,
      record.timestamp,
      record.measurements.chest?.toFixed(1) || '',
      record.measurements.waist?.toFixed(1) || '',
      record.measurements.hips?.toFixed(1) || '',
      record.measurements.shoulderWidth?.toFixed(1) || '',
      record.measurements.armLength?.toFixed(1) || '',
      record.measurements.legLength?.toFixed(1) || '',
      record.measurements.neckCircumference?.toFixed(1) || '',
      record.measurements.bicep?.toFixed(1) || '',
      record.confidence?.toFixed(3) || '',
      record.scaleFactor?.toFixed(6) || ''
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  _formatAsText(measurements) {
    let text = `Body Measurements Export\n`;
    text += `Generated: ${new Date().toLocaleString()}\n`;
    text += `Total Records: ${measurements.length}\n\n`;
    
    measurements.forEach((record, index) => {
      text += `--- Measurement ${index + 1} ---\n`;
      text += `ID: ${record.id}\n`;
      text += `Date: ${new Date(record.timestamp).toLocaleString()}\n`;
      text += `Confidence: ${(record.confidence * 100).toFixed(1)}%\n\n`;
      
      text += `Measurements (cm):\n`;
      Object.entries(record.measurements).forEach(([key, value]) => {
        if (!key.startsWith('_') && typeof value === 'number') {
          text += `  ${key}: ${value.toFixed(1)} cm\n`;
        }
      });
      text += '\n';
    });
    
    return text;
  }
}

// Create singleton instance
const measurementStorageService = new MeasurementStorageService();

export default measurementStorageService;
export { MeasurementStorageService, STORAGE_KEYS, DEFAULT_SETTINGS };