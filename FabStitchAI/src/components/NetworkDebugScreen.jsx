import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  runNetworkDiagnostics,
  pingServer,
  testLoginEndpoint,
} from '../utils/networkTest';
import { API_URL } from '../../config';

const NetworkDebugScreen = ({ navigation }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [diagnosticsResult, setDiagnosticsResult] = useState(null);
  const [pingResult, setPingResult] = useState(null);

  const runDiagnostics = async () => {
    setIsLoading(true);
    try {
      const result = await runNetworkDiagnostics();
      setDiagnosticsResult(result);
    } catch (error) {
      Alert.alert('Error', 'Failed to run diagnostics: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const testPing = async () => {
    setIsLoading(true);
    try {
      const result = await pingServer();
      setPingResult(result);
    } catch (error) {
      Alert.alert('Error', 'Failed to ping server: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const testLogin = async () => {
    setIsLoading(true);
    try {
      const result = await testLoginEndpoint();
      Alert.alert(
        'Login Test Result',
        result.success
          ? `✅ Login endpoint accessible\n${result.note || ''}`
          : `❌ Login endpoint failed: ${result.error}`,
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to test login: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const renderDiagnosticsResult = () => {
    if (!diagnosticsResult) return null;

    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultTitle}>Diagnostics Results</Text>

        <View style={styles.resultSection}>
          <Text style={styles.sectionTitle}>Main Connection</Text>
          <Text
            style={[
              styles.statusText,
              {
                color: diagnosticsResult.mainConnection.success
                  ? '#4CAF50'
                  : '#F44336',
              },
            ]}
          >
            {diagnosticsResult.mainConnection.success
              ? '✅ Success'
              : '❌ Failed'}
          </Text>
          <Text style={styles.urlText}>
            URL: {diagnosticsResult.mainConnection.url}
          </Text>
          {diagnosticsResult.mainConnection.error && (
            <Text style={styles.errorText}>
              Error: {diagnosticsResult.mainConnection.error}
            </Text>
          )}
        </View>

        {diagnosticsResult.alternativeConnections.length > 0 && (
          <View style={styles.resultSection}>
            <Text style={styles.sectionTitle}>Alternative Connections</Text>
            {diagnosticsResult.alternativeConnections.map((alt, index) => (
              <View key={index} style={styles.altConnection}>
                <Text
                  style={[
                    styles.statusText,
                    { color: alt.success ? '#4CAF50' : '#F44336' },
                  ]}
                >
                  {alt.success ? '✅' : '❌'} {alt.url}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.resultSection}>
          <Text style={styles.sectionTitle}>Login Endpoint</Text>
          <Text
            style={[
              styles.statusText,
              {
                color: diagnosticsResult.loginEndpoint.success
                  ? '#4CAF50'
                  : '#F44336',
              },
            ]}
          >
            {diagnosticsResult.loginEndpoint.success
              ? '✅ Accessible'
              : '❌ Failed'}
          </Text>
        </View>

        <View style={styles.resultSection}>
          <Text style={styles.sectionTitle}>Recommendations</Text>
          {diagnosticsResult.recommendations.map((rec, index) => (
            <Text key={index} style={styles.recommendationText}>
              {rec}
            </Text>
          ))}
        </View>
      </View>
    );
  };

  const renderPingResult = () => {
    if (!pingResult) return null;

    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultTitle}>Ping Result</Text>
        <Text
          style={[
            styles.statusText,
            { color: pingResult.success ? '#4CAF50' : '#F44336' },
          ]}
        >
          {pingResult.success ? '✅ Success' : '❌ Failed'}
        </Text>
        <Text style={styles.urlText}>URL: {pingResult.url}</Text>
        <Text style={styles.durationText}>
          Duration: {pingResult.duration}ms
        </Text>
        {pingResult.error && (
          <Text style={styles.errorText}>Error: {pingResult.error}</Text>
        )}
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Network Debug</Text>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>Current Configuration</Text>
        <Text style={styles.infoText}>API URL: {API_URL}</Text>
        <Text style={styles.infoText}>
          Timestamp: {new Date().toLocaleString()}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.button}
          onPress={runDiagnostics}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Run Full Diagnostics</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={testPing}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Test Ping</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={testLogin}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Test Login Endpoint</Text>
        </TouchableOpacity>
      </View>

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Testing connection...</Text>
        </View>
      )}

      {renderDiagnosticsResult()}
      {renderPingResult()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    marginRight: 16,
  },
  backButtonText: {
    fontSize: 16,
    color: '#F7931E',
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  infoContainer: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F7931E',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  buttonContainer: {
    padding: 16,
  },
  button: {
    backgroundColor: '#F7931E',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  resultContainer: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 8,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  resultSection: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  urlText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  durationText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  errorText: {
    fontSize: 12,
    color: '#F44336',
    fontStyle: 'italic',
  },
  altConnection: {
    marginBottom: 4,
  },
  recommendationText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
    paddingLeft: 8,
  },
});

export default NetworkDebugScreen;
