import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../config';

const MeasurementHistoryScreen = ({ navigation, route }) => {
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMeasurements, setSelectedMeasurements] = useState(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState(null);
  const [editNotes, setEditNotes] = useState('');
  const [storageStats, setStorageStats] = useState(null);

  useEffect(() => {
    loadMeasurements();
  }, []);

  useEffect(() => {
    if (measurements.length >= 0) {
      loadStorageStats();
    }
  }, [measurements]);

  const loadMeasurements = useCallback(async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        Alert.alert('Error', 'Please login to view measurements');
        navigation.navigate('Login');
        return;
      }

      const response = await axios.get(`${API_URL}/api/getMeasurements`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      if (response.data.status === 'ok') {
        const transformedData = response.data.data.map(item => ({
          id: item.id,
          measurements: item.measurements,
          timestamp: new Date(item.timestamp).toISOString(),
          notes: item.notes || '',
          confidence: 0.95,
          metadata: {
            notes: item.notes || '',
          },
        }));
        setMeasurements(transformedData);
      } else {
        Alert.alert(
          'Error',
          response.data.data || 'Failed to load measurements',
        );
        setMeasurements([]);
      }
    } catch (error) {
      console.error('Failed to load measurements:', error);
      Alert.alert(
        'Error',
        error.response?.data?.data || 'Failed to load measurement history',
      );
      setMeasurements([]);
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  const loadStorageStats = useCallback(() => {
    try {
      const stats = {
        totalMeasurements: measurements.length,
        totalSize: 0, // Not applicable for API data
        oldestMeasurement:
          measurements.length > 0
            ? new Date(
                Math.min(
                  ...measurements.map(m => new Date(m.timestamp).getTime()),
                ),
              )
            : null,
        newestMeasurement:
          measurements.length > 0
            ? new Date(
                Math.max(
                  ...measurements.map(m => new Date(m.timestamp).getTime()),
                ),
              )
            : null,
      };
      setStorageStats(stats);
    } catch (error) {
      console.error('Failed to load storage stats:', error);
    }
  }, [measurements]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMeasurements();
    setRefreshing(false);
  }, [loadMeasurements]);

  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedMeasurements(new Set());
  };

  const toggleMeasurementSelection = measurementId => {
    const newSelection = new Set(selectedMeasurements);
    if (newSelection.has(measurementId)) {
      newSelection.delete(measurementId);
    } else {
      newSelection.add(measurementId);
    }
    setSelectedMeasurements(newSelection);
  };

  const deleteSelectedMeasurements = () => {
    const count = selectedMeasurements.size;
    Alert.alert(
      'Delete Measurements',
      `Are you sure you want to delete ${count} measurement${
        count > 1 ? 's' : ''
      }? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const deletePromises = Array.from(selectedMeasurements).map(id =>
                axios.delete(`${API_URL}/api/measurements/${id}`, {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                }),
              );

              await Promise.all(deletePromises);

              setSelectedMeasurements(new Set());
              setSelectionMode(false);
              await loadMeasurements();

              Alert.alert(
                'Success',
                `${count} measurement${count > 1 ? 's' : ''} deleted`,
              );
            } catch (error) {
              console.error('Failed to delete measurements:', error);
              Alert.alert('Error', 'Failed to delete measurements');
            }
          },
        },
      ],
    );
  };

  const exportSelectedMeasurements = () => {
    const measurementIds = Array.from(selectedMeasurements);

    Alert.alert('Export Format', 'Choose export format:', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'JSON', onPress: () => handleExport(measurementIds, 'json') },
      { text: 'CSV', onPress: () => handleExport(measurementIds, 'csv') },
      { text: 'Text', onPress: () => handleExport(measurementIds, 'txt') },
    ]);
  };

  const handleExport = async (measurementIds, format) => {
    try {
      const selectedData = measurements.filter(m =>
        measurementIds.includes(m.id),
      );

      let exportContent = '';

      if (format === 'json') {
        exportContent = JSON.stringify(selectedData, null, 2);
      } else if (format === 'csv') {
        // Create CSV header
        const headers = ['Date', 'Time', 'Chest', 'Waist', 'Hips', 'Notes'];
        exportContent = headers.join(',') + '\n';

        // Add data rows
        selectedData.forEach(m => {
          const date = new Date(m.timestamp);
          const row = [
            date.toLocaleDateString(),
            date.toLocaleTimeString(),
            m.measurements.chest?.toFixed(1) || 'N/A',
            m.measurements.waist?.toFixed(1) || 'N/A',
            m.measurements.hips?.toFixed(1) || 'N/A',
            `"${m.notes || ''}"`,
          ];
          exportContent += row.join(',') + '\n';
        });
      } else {
        // Text format
        selectedData.forEach(m => {
          const date = new Date(m.timestamp);
          exportContent += `Date: ${date.toLocaleDateString()} ${date.toLocaleTimeString()}\n`;
          exportContent += `Chest: ${
            m.measurements.chest?.toFixed(1) || 'N/A'
          } cm\n`;
          exportContent += `Waist: ${
            m.measurements.waist?.toFixed(1) || 'N/A'
          } cm\n`;
          exportContent += `Hips: ${
            m.measurements.hips?.toFixed(1) || 'N/A'
          } cm\n`;
          if (m.notes) {
            exportContent += `Notes: ${m.notes}\n`;
          }
          exportContent += '\n---\n\n';
        });
      }

      await Share.share({
        message: exportContent,
        title: `Measurements Export (${format.toUpperCase()})`,
      });

      setSelectedMeasurements(new Set());
      setSelectionMode(false);
    } catch (error) {
      console.error('Export failed:', error);
      Alert.alert('Export Failed', 'Unable to export measurements');
    }
  };

  const startEditingMeasurement = measurement => {
    setEditingMeasurement(measurement);
    setEditNotes(measurement.metadata?.notes || '');
  };

  const saveMeasurementNotes = async () => {
    if (!editingMeasurement) return;

    try {
      const token = await AsyncStorage.getItem('token');

      const response = await axios.put(
        `${API_URL}/api/measurements/${editingMeasurement.id}`,
        {
          notes: editNotes.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );

      if (response.data.status === 'ok') {
        setEditingMeasurement(null);
        setEditNotes('');
        await loadMeasurements();
        Alert.alert('Success', 'Notes saved successfully');
      } else {
        Alert.alert('Error', 'Failed to save notes');
      }
    } catch (error) {
      console.error('Failed to save notes:', error);
      Alert.alert('Error', 'Failed to save notes');
    }
  };

  const viewMeasurementDetails = measurement => {
    navigation.navigate('MeasurementDetails', {
      measurement,
      onMeasurementSelected: route.params?.onMeasurementSelected,
    });
  };

  const useMeasurementForOrder = measurement => {
    Alert.alert('Use Measurements', 'Use these measurements for a new order?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Use',
        onPress: () => {
          // Navigate back to order screen with measurements
          if (route.params?.onMeasurementSelected) {
            route.params.onMeasurementSelected(measurement.measurements);
          }
          navigation.goBack();
        },
      },
    ]);
  };

  const clearAllData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all saved measurements and history. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');

              const deletePromises = measurements.map(m =>
                axios.delete(`${API_URL}/api/measurements/${m.id}`, {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                }),
              );

              await Promise.all(deletePromises);

              setMeasurements([]);
              setStorageStats(null);
              Alert.alert('Success', 'All measurement data cleared');
            } catch (error) {
              console.error('Failed to clear data:', error);
              Alert.alert('Error', 'Failed to clear data');
            }
          },
        },
      ],
    );
  };

  const isAICalculated = confidence => {
    return confidence * 100 >= 85;
  };

  const renderMeasurementItem = ({ item }) => {
    const isSelected = selectedMeasurements.has(item.id);
    const date = new Date(item.timestamp).toLocaleDateString();
    const time = new Date(item.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const aiCalculated = isAICalculated(item.confidence);

    return (
      <TouchableOpacity
        style={[
          styles.measurementItem,
          isSelected && styles.measurementItemSelected,
        ]}
        onPress={() => {
          if (selectionMode) {
            toggleMeasurementSelection(item.id);
          } else {
            viewMeasurementDetails(item);
          }
        }}
        onLongPress={() => {
          if (!selectionMode) {
            setSelectionMode(true);
            toggleMeasurementSelection(item.id);
          }
        }}
        activeOpacity={0.7}
      >
        <View style={styles.measurementHeader}>
          <View style={styles.measurementInfo}>
            <Text style={styles.measurementDate}>{date}</Text>
            <Text style={styles.measurementTime}>{time}</Text>
          </View>

          <View style={styles.confidenceContainer}>
            <Text style={styles.confidenceLabel}>Accuracy:</Text>
            <Text
              style={[
                styles.confidenceValue,
                { color: getConfidenceColor(item.confidence) },
              ]}
            >
              {(item.confidence * 100).toFixed(0)}%
            </Text>
          </View>
        </View>

        <View style={styles.measurementPreview}>
          <View style={styles.measurementRow}>
            <Text style={styles.measurementLabel}>Chest:</Text>
            <Text style={styles.measurementValue}>
              {item.measurements.chest?.toFixed(1) || 'N/A'} cm
            </Text>
          </View>
          <View style={styles.measurementRow}>
            <Text style={styles.measurementLabel}>Waist:</Text>
            <Text style={styles.measurementValue}>
              {item.measurements.waist?.toFixed(1) || 'N/A'} cm
            </Text>
          </View>
          <View style={styles.measurementRow}>
            <Text style={styles.measurementLabel}>Hips:</Text>
            <Text style={styles.measurementValue}>
              {item.measurements.hips?.toFixed(1) || 'N/A'} cm
            </Text>
          </View>
        </View>

        {item.metadata?.notes && (
          <View style={styles.notesContainer}>
            <Text style={styles.notesText} numberOfLines={2}>
              📝 {item.metadata.notes}
            </Text>
          </View>
        )}

        {/* Only show Edit and Use buttons if NOT AI-calculated (quality < 85) */}
        {!aiCalculated && (
          <View style={styles.measurementActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => startEditingMeasurement(item)}
            >
              <Text style={styles.actionButtonText}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => useMeasurementForOrder(item)}
            >
              <Text style={styles.actionButtonText}>Use</Text>
            </TouchableOpacity>
          </View>
        )}

        {selectionMode && (
          <View style={styles.selectionIndicator}>
            <Text style={styles.selectionText}>{isSelected ? '✓' : '○'}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  /**
   * Get confidence color based on value
   */
  const getConfidenceColor = confidence => {
    if (confidence > 0.8) return '#34C759';
    if (confidence > 0.6) return '#FF9500';
    return '#FF3B30';
  };

  /**
   * Render header with stats and actions
   */
  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Measurement History</Text>

      {storageStats && (
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>
            {storageStats.totalMeasurements} measurements saved
          </Text>
        </View>
      )}

      <View style={styles.headerActions}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={toggleSelectionMode}
        >
          <Text style={styles.headerButtonText}>
            {selectionMode ? 'Cancel' : 'Select'}
          </Text>
        </TouchableOpacity>

        {measurements.length > 0 && (
          <TouchableOpacity
            style={[styles.headerButton, styles.clearButton]}
            onPress={clearAllData}
          >
            <Text style={[styles.headerButtonText, styles.clearButtonText]}>
              Clear All
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {selectionMode && selectedMeasurements.size > 0 && (
        <View style={styles.selectionActions}>
          <Text style={styles.selectionCount}>
            {selectedMeasurements.size} selected
          </Text>

          <View style={styles.selectionButtons}>
            <TouchableOpacity
              style={styles.selectionButton}
              onPress={exportSelectedMeasurements}
            >
              <Text style={styles.selectionButtonText}>Export</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.selectionButton, styles.deleteButton]}
              onPress={deleteSelectedMeasurements}
            >
              <Text
                style={[styles.selectionButtonText, styles.deleteButtonText]}
              >
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );

  /**
   * Render empty state
   */
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateTitle}>No Measurements Yet</Text>
      <Text style={styles.emptyStateText}>
        Take your first body measurement to see it here
      </Text>
      <TouchableOpacity
        style={styles.emptyStateButton}
        onPress={() => navigation.navigate('ImageMeasurement')}
      >
        <Text style={styles.emptyStateButtonText}>Take Measurement</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading measurements...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={measurements}
        renderItem={renderMeasurementItem}
        keyExtractor={item => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#007AFF']}
          />
        }
        contentContainerStyle={
          measurements.length === 0 ? styles.emptyContainer : null
        }
        showsVerticalScrollIndicator={false}
      />

      {/* Edit Notes Modal */}
      <Modal
        visible={!!editingMeasurement}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditingMeasurement(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditingMeasurement(null)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Edit Notes</Text>

            <TouchableOpacity onPress={saveMeasurementNotes}>
              <Text style={styles.modalSaveText}>Save</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <TextInput
              style={styles.notesInput}
              value={editNotes}
              onChangeText={setEditNotes}
              placeholder="Add notes about this measurement..."
              multiline
              textAlignVertical="top"
              maxLength={500}
            />

            <Text style={styles.characterCount}>
              {editNotes.length}/500 characters
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  statsContainer: {
    marginBottom: 16,
  },
  statsText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  headerButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  headerButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    backgroundColor: '#FF3B30',
  },
  clearButtonText: {
    color: 'white',
  },
  selectionActions: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectionCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  selectionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  selectionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#007AFF',
    borderRadius: 6,
  },
  selectionButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  deleteButtonText: {
    color: 'white',
  },
  measurementItem: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  measurementItemSelected: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  measurementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  measurementInfo: {
    flex: 1,
  },
  measurementDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  measurementTime: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  confidenceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  confidenceLabel: {
    fontSize: 12,
    color: '#666',
    marginRight: 4,
  },
  confidenceValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  measurementPreview: {
    marginBottom: 12,
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  measurementLabel: {
    fontSize: 14,
    color: '#666',
  },
  measurementValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  notesContainer: {
    backgroundColor: '#f8f8f8',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  notesText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  measurementActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 6,
  },
  actionButtonText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
  },
  selectionIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#666',
  },
  modalSaveText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  notesInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  characterCount: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
    marginTop: 8,
  },
});

export default MeasurementHistoryScreen;
