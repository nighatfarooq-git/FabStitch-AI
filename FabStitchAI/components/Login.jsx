import React, { useContext, useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { API_URL } from '../config';
import { useNavigation } from '@react-navigation/native';
import { ThemeContext } from './ThemeContext';
import { UserContext } from './UserContext';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

function Login() {
  const navigation = useNavigation();
  const { darkMode } = useContext(ThemeContext);
  const { updateUser } = useContext(UserContext);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setFieldErrors({});
    setGeneralError('');
    setShowResend(false);

    const newErrors = {};

    if (!email.trim()) newErrors.email = 'Email is required.';
    if (!password) newErrors.password = 'Password is required.';

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setIsLoading(true);

    try {
      // Add timeout and better error handling
      const res = await axios.post(
        `${API_URL}/api/Login`,
        { email, password },
        {
          timeout: 10000, // 10 second timeout
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      if (res.data.status === 'ok') {
        const { name, role, username, userId, bio, profileImage, token } =
          res.data;

        await AsyncStorage.setItem('userName', name);
        await AsyncStorage.setItem('userRole', role);
        await AsyncStorage.setItem('userUsername', res.data.username);
        await AsyncStorage.setItem('userBio', bio || '');
        await AsyncStorage.setItem('userId', userId);
        await AsyncStorage.setItem('token', token);
        await AsyncStorage.setItem(
          'userProfileImage',
          res.data.profileImage || '',
        );

        updateUser({
          name,
          role,
          username,
          userId,
          bio: bio || '',
          profileImage: profileImage || '',
        });

        setEmail('');
        setPassword('');

        setTimeout(() => {
          navigation.replace('MainTabs');
        }, 300);
      } else {
        const msg = res.data.data;

        if (msg === 'Please verify your email before logging in.') {
          setShowResend(true);
          Alert.alert('Email Not Verified', msg);
        } else if (msg === 'User does not exist!') {
          setGeneralError("User doesn't exist. Please ");
        } else if (msg === 'Invalid credentials.') {
          setFieldErrors({
            email: 'Invalid email or password.',
            password: 'Invalid email or password.',
          });
        } else {
          setGeneralError(msg || 'Login failed.');
        }
      }
    } catch (err) {
      console.error('Login error:', err);

      // Better error handling
      if (err.code === 'ECONNREFUSED' || err.code === 'NETWORK_ERROR') {
        setGeneralError(
          'Cannot connect to server. Please check your internet connection and try again.',
        );
      } else if (err.code === 'ENOTFOUND') {
        setGeneralError('Server not found. Please check the server address.');
      } else if (err.code === 'ETIMEDOUT') {
        setGeneralError('Connection timeout. Please try again.');
      } else if (err.response) {
        setGeneralError(
          `Server error: ${err.response.status}. Please try again later.`,
        );
      } else if (err.request) {
        setGeneralError(
          'No response from server. Please check your connection and try again.',
        );
      } else {
        setGeneralError('Network or server error. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const res = await axios.post(`${API_URL}/api/resend-verification`, {
        email,
      });

      if (res.data.status === 'ok') {
        Alert.alert('Success', res.data.data);
        setShowResend(false);
      } else {
        Alert.alert('Error', res.data.data || 'Could not resend email.');
      }
    } catch (err) {
      Alert.alert('Error', 'Server error, try again later.');
    }
  };

  const styles = getStyles(darkMode);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Decorative Circles */}
          <View style={[styles.circle, styles.circleTop]} />
          <View style={[styles.circle, styles.circleBottom]} />

          {/* Back Button */}
          <TouchableOpacity
            onPress={() => navigation.navigate('SignUp')}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#F7931E" />
          </TouchableOpacity>

          {/* Logo Section */}
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/logo.png')}
                style={styles.logo}
              />
            </View>
            <Text style={styles.welcomeText}>Welcome Back!</Text>
            <Text style={styles.subtitle}>Login to continue</Text>
          </View>

          {/* Form Section */}
          <View style={styles.formContainer}>
            {/* General Error Banner */}
            {generalError !== '' && (
              <View style={styles.errorBanner}>
                <View style={styles.errorIconContainer}>
                  <Ionicons name="alert-circle" size={20} color="#FF5252" />
                </View>
                <Text style={styles.errorText}>
                  {generalError}
                  {generalError.includes('Please') && (
                    <Text
                      style={styles.linkInline}
                      onPress={() => navigation.navigate('SignUp')}
                    >
                      Sign Up
                    </Text>
                  )}
                </Text>
              </View>
            )}

            {/* Email Input */}
            <View style={styles.inputWrapper}>
              {fieldErrors.email && (
                <Text style={styles.fieldErrorText}>{fieldErrors.email}</Text>
              )}
              <View
                style={[
                  styles.inputContainer,
                  fieldErrors.email && styles.inputContainerError,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={22}
                  color="#F7931E"
                  style={styles.inputIcon}
                />
                <TextInput
                  placeholder="Email Address"
                  placeholderTextColor={darkMode ? '#888' : '#999'}
                  style={styles.textInput}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.inputWrapper}>
              {fieldErrors.password && (
                <Text style={styles.fieldErrorText}>
                  {fieldErrors.password}
                </Text>
              )}
              <View
                style={[
                  styles.inputContainer,
                  fieldErrors.password && styles.inputContainerError,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={22}
                  color="#F7931E"
                  style={styles.inputIcon}
                />
                <TextInput
                  placeholder="Password"
                  placeholderTextColor={darkMode ? '#888' : '#999'}
                  style={styles.textInput}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.rightIconButton}
                >
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={22}
                    color={darkMode ? '#888' : '#999'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.forgotPassword}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#F7931E', '#FFA726']}
                style={styles.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {isLoading ? (
                  <Text style={styles.buttonText}>Logging in...</Text>
                ) : (
                  <>
                    <Text style={styles.buttonText}>Login</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Resend Verification Button */}
            {showResend && (
              <TouchableOpacity
                onPress={handleResendVerification}
                style={styles.resendButton}
              >
                <Ionicons name="mail-outline" size={20} color="#667eea" />
                <Text style={styles.resendButtonText}>
                  Resend Verification Email
                </Text>
              </TouchableOpacity>
            )}

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>
            {/* Debug Button (Development only) */}
            {__DEV__ && (
              <TouchableOpacity
                onPress={() => navigation.navigate('NetworkDebug')}
                style={styles.debugButton}
              >
                <Text style={styles.debugButtonText}>🔧 Network Debug</Text>
              </TouchableOpacity>
            )}
            {/* Sign Up Link */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Don't have an account?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
                <Text style={styles.signUpLink}> Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const getStyles = darkMode =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: darkMode ? '#0F0F0F' : '#F8F9FA',
    },
    circle: {
      position: 'absolute',
      width: 250,
      height: 250,
      borderRadius: 125,
      opacity: 0.15,
    },
    circleTop: {
      backgroundColor: '#F7931E',
      top: -100,
      right: -100,
    },
    circleBottom: {
      backgroundColor: '#FFA726',
      bottom: -120,
      left: -120,
    },

    // Back Button
    backButton: {
      position: 'absolute',
      top: 50,
      left: 20,
      zIndex: 10,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },

    // Logo Section
    logoSection: {
      alignItems: 'center',
      paddingTop: 60,
      paddingBottom: 40,
    },
    logoContainer: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 20,
      elevation: 8,
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
    },
    logo: {
      width: 100,
      height: 100,
      resizeMode: 'contain',
    },
    welcomeText: {
      fontSize: 28,
      fontWeight: '800',
      color: '#F7931E',
      marginBottom: 4,
    },
    subtitle: {
      fontSize: 15,
      color: darkMode ? '#999' : '#666',
    },

    // Form Container
    formContainer: {
      flex: 1,
      paddingHorizontal: 24,
      paddingTop: 8,
    },

    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: darkMode ? '#3A1E1E' : '#FFEBEE',
      borderLeftWidth: 4,
      borderLeftColor: '#FF5252',
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
    },
    errorIconContainer: {
      marginRight: 12,
    },
    errorText: {
      flex: 1,
      color: '#FF5252',
      fontSize: 14,
      lineHeight: 20,
    },
    linkInline: {
      color: '#F7931E',
      fontWeight: '700',
      textDecorationLine: 'underline',
    },

    inputWrapper: {
      marginBottom: 16,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 12,
      paddingHorizontal: 16,
      height: 56,
      borderWidth: 1,
      borderColor: darkMode ? '#2A2A2A' : '#E8E8E8',
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
    },
    inputContainerError: {
      borderColor: '#FF5252',
      borderWidth: 1.5,
    },
    inputIcon: {
      marginRight: 12,
    },
    textInput: {
      flex: 1,
      fontSize: 15,
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      paddingVertical: 8,
    },
    rightIconButton: {
      padding: 4,
    },
    fieldErrorText: {
      color: '#FF5252',
      fontSize: 13,
      marginBottom: 6,
      marginLeft: 4,
    },

    // Forgot Password
    forgotPassword: {
      alignSelf: 'flex-end',
      marginBottom: 24,
    },
    forgotPasswordText: {
      color: '#F7931E',
      fontSize: 14,
      fontWeight: '600',
    },
    loginButton: {
      borderRadius: 12,
      overflow: 'hidden',
      elevation: 4,
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
    },
    gradient: {
      flexDirection: 'row',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 17,
      fontWeight: '700',
    },

    resendButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: darkMode ? '#1A1A1A' : '#F0F0FF',
      paddingVertical: 14,
      borderRadius: 12,
      marginTop: 12,
      borderWidth: 1,
      borderColor: darkMode ? '#2A2A2A' : '#D0D0FF',
    },
    resendButtonText: {
      color: '#667eea',
      fontSize: 15,
      fontWeight: '600',
    },

    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 28,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: darkMode ? '#2A2A2A' : '#E8E8E8',
    },
    dividerText: {
      marginHorizontal: 16,
      color: darkMode ? '#666' : '#999',
      fontSize: 14,
      fontWeight: '500',
    },

    socialContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 16,
      marginBottom: 24,
    },
    socialButton: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: darkMode ? '#2A2A2A' : '#E8E8E8',
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
    },

    debugButton: {
      backgroundColor: darkMode ? '#2A2A2A' : '#f0f0f0',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
      marginBottom: 16,
      borderWidth: 1,
      borderColor: darkMode ? '#3A3A3A' : '#e0e0e0',
    },
    debugButtonText: {
      color: darkMode ? '#ccc' : '#666',
      fontSize: 14,
      fontWeight: '500',
    },

    footer: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: 40,
    },
    footerText: {
      color: darkMode ? '#999' : '#666',
      fontSize: 15,
    },
    signUpLink: {
      color: '#F7931E',
      fontWeight: '700',
      fontSize: 15,
    },
  });

export default Login;
