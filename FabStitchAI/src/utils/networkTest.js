/**
 * Network connectivity test utility
 * Helps debug connection issues with the backend server
 */

import axios from 'axios';
import { API_URL, ALTERNATIVE_URLS } from '../../config';

/**
 * Test connection to the main API URL
 */
export const testMainConnection = async () => {
  try {
    console.log(`Testing connection to: ${API_URL}`);
    const response = await axios.get(API_URL, { timeout: 5000 });
    console.log('✅ Main API connection successful:', response.data);
    return { success: true, url: API_URL, data: response.data };
  } catch (error) {
    console.log('❌ Main API connection failed:', error.message);
    return { success: false, url: API_URL, error: error.message };
  }
};

/**
 * Test connection to alternative URLs
 */
export const testAlternativeConnections = async () => {
  const results = [];
  
  for (const url of ALTERNATIVE_URLS) {
    try {
      console.log(`Testing alternative URL: ${url}`);
      const response = await axios.get(url, { timeout: 3000 });
      console.log(`✅ ${url} - Success:`, response.data);
      results.push({ success: true, url, data: response.data });
    } catch (error) {
      console.log(`❌ ${url} - Failed:`, error.message);
      results.push({ success: false, url, error: error.message });
    }
  }
  
  return results;
};

/**
 * Test login endpoint specifically
 */
export const testLoginEndpoint = async (testEmail = 'test@example.com', testPassword = 'testpass') => {
  try {
    console.log(`Testing login endpoint: ${API_URL}/api/Login`);
    const response = await axios.post(`${API_URL}/api/Login`, {
      email: testEmail,
      password: testPassword
    }, { timeout: 5000 });
    
    console.log('✅ Login endpoint accessible:', response.data);
    return { success: true, data: response.data };
  } catch (error) {
    if (error.response) {
      // Server responded with error (expected for invalid credentials)
      console.log('✅ Login endpoint accessible (expected auth error):', error.response.data);
      return { success: true, data: error.response.data, note: 'Endpoint accessible but auth failed (expected)' };
    } else {
      console.log('❌ Login endpoint failed:', error.message);
      return { success: false, error: error.message };
    }
  }
};

/**
 * Run comprehensive network test
 */
export const runNetworkDiagnostics = async () => {
  console.log('🔍 Starting network diagnostics...');
  
  const results = {
    timestamp: new Date().toISOString(),
    mainConnection: null,
    alternativeConnections: [],
    loginEndpoint: null,
    recommendations: []
  };

  // Test main connection
  results.mainConnection = await testMainConnection();
  
  // Test alternative connections if main fails
  if (!results.mainConnection.success) {
    console.log('Main connection failed, testing alternatives...');
    results.alternativeConnections = await testAlternativeConnections();
  }
  
  // Test login endpoint
  results.loginEndpoint = await testLoginEndpoint();
  
  // Generate recommendations
  if (results.mainConnection.success) {
    results.recommendations.push('✅ Main API connection is working');
  } else {
    results.recommendations.push('❌ Main API connection failed');
    
    const workingAlternative = results.alternativeConnections.find(alt => alt.success);
    if (workingAlternative) {
      results.recommendations.push(`💡 Try updating config.js to use: ${workingAlternative.url}`);
    } else {
      results.recommendations.push('💡 Check if backend server is running on port 5000');
      results.recommendations.push('💡 Verify your IP address with: ipconfig (Windows) or ifconfig (Mac/Linux)');
      results.recommendations.push('💡 Make sure your device and server are on the same network');
    }
  }
  
  if (!results.loginEndpoint.success) {
    results.recommendations.push('❌ Login endpoint is not accessible');
    results.recommendations.push('💡 Check backend server logs for errors');
  }
  
  console.log('🔍 Network diagnostics complete:', results);
  return results;
};

/**
 * Simple ping test
 */
export const pingServer = async (url = API_URL) => {
  const start = Date.now();
  try {
    await axios.get(url, { timeout: 5000 });
    const duration = Date.now() - start;
    console.log(`🏓 Ping to ${url}: ${duration}ms`);
    return { success: true, duration, url };
  } catch (error) {
    const duration = Date.now() - start;
    console.log(`🏓 Ping to ${url} failed after ${duration}ms:`, error.message);
    return { success: false, duration, url, error: error.message };
  }
};