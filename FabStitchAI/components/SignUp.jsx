import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { API_URL } from '../config';
import { useNavigation } from '@react-navigation/native';
import { ThemeContext } from './ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import axios from 'axios';

const { width, height } = Dimensions.get('window');

function SignUp() {
  const navigation = useNavigation();
  const { darkMode } = useContext(ThemeContext);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('');
  const [username, setUsername] = useState('');
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const roles = [
    {
      value: 'customer',
      label: 'Customer',
      icon: 'person-outline',
      description: 'Browse and order',
      gradient: ['#667eea', '#764ba2'],
    },
    {
      value: 'tailor',
      label: 'Tailor',
      icon: 'cut-outline',
      description: 'Offer stitching services',
      gradient: ['#f093fb', '#f5576c'],
    },
    {
      value: 'textile_designer',
      label: 'Designer',
      icon: 'color-palette-outline',
      description: 'Create designs',
      gradient: ['#4facfe', '#00f2fe'],
    },
    {
      value: 'fabric_vendor',
      label: 'Vendor',
      icon: 'storefront-outline',
      description: 'Sell fabrics',
      gradient: ['#43e97b', '#38f9d7'],
    },
  ];

  const handleSubmit = async () => {
    const newErrors = {};
    setErrors({});

    if (!name) newErrors.name = 'Name is required.';
    if (!email) newErrors.email = 'Email is required.';
    if (!password) newErrors.password = 'Password is required.';
    if (!confirmPassword)
      newErrors.confirmPassword = 'Please confirm your password.';
    if (!username) newErrors.username = 'Username is required.';
    if (!role) newErrors.role = 'Please select a role.';

    if (password && confirmPassword && password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(newErrors).length > 0) {
      return setErrors(newErrors);
    }

    try {
      const res = await axios.post(`${API_URL}/api/SignUp`, {
        name: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        role,
        username: username.trim(),
      });

      if (res.data.status === 'ok') {
        Alert.alert(
          'Verify Email',
          'Registration successful! A verification link has been sent to your email. Please verify to activate your account.',
          [{ text: 'OK', onPress: () => navigation.replace('Login') }],
        );
      } else {
        setErrors({ general: res.data.data });
      }
    } catch (error) {
      if (error.response && error.response.status === 400) {
        const serverMessage =
          error.response.data.data || error.response.data.error;
        const suggestions = error.response.data.suggestions || [];

        const message = serverMessage;
        if (message.includes('username')) {
          newErrors.username = suggestions.length
            ? `${message}\nSuggestions: ${suggestions.join(', ')}`
            : message;
        } else if (message.includes('email')) {
          newErrors.email = message;
        } else if (message.includes('name')) {
          newErrors.name = message;
        } else if (message.includes('Password')) {
          newErrors.password = message;
        } else {
          newErrors.general = message;
        }

        setErrors(newErrors);
      } else {
        console.error('Unexpected Signup Error:', error.message);
        Alert.alert('Network error', error.message || 'Request failed.');
      }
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

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.heading}>Welcome to</Text>
            <Text style={styles.brand}>FabStitchAI</Text>
            <Text style={styles.subHeading}>Create your account</Text>
          </View>

          {/* Input Fields */}
          <InputField
            icon="person"
            value={name}
            placeholder="Full Name"
            onChangeText={setName}
            darkMode={darkMode}
            error={errors.name}
          />

          <InputField
            icon="email"
            value={email}
            placeholder="Email Address"
            onChangeText={setEmail}
            darkMode={darkMode}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <InputField
            icon="lock"
            value={password}
            placeholder="Password"
            onChangeText={setPassword}
            darkMode={darkMode}
            error={errors.password}
            secureTextEntry={!showPassword}
            rightIcon={showPassword ? 'visibility' : 'visibility-off'}
            onRightIconPress={() => setShowPassword(!showPassword)}
          />

          <InputField
            icon="lock-outline"
            value={confirmPassword}
            placeholder="Confirm Password"
            onChangeText={setConfirmPassword}
            darkMode={darkMode}
            error={errors.confirmPassword}
            secureTextEntry={!showConfirmPassword}
            rightIcon={showConfirmPassword ? 'visibility' : 'visibility-off'}
            onRightIconPress={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }
          />

          <InputField
            icon="supervised-user-circle"
            placeholder="Username"
            value={username}
            onChangeText={setUsername}
            error={errors.username}
            darkMode={darkMode}
            autoCapitalize="none"
          />

          {/* Role Selection - Card Based */}
          <View style={styles.roleSection}>
            <Text style={styles.roleLabel}>Select Your Role</Text>
            {errors.role && <Text style={styles.errorText}>{errors.role}</Text>}

            <View style={styles.rolesGrid}>
              {roles.map(roleItem => (
                <TouchableOpacity
                  key={roleItem.value}
                  style={[
                    styles.roleCard,
                    role === roleItem.value && styles.roleCardSelected,
                  ]}
                  onPress={() => setRole(roleItem.value)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.roleIconContainer,
                      role === roleItem.value && {
                        backgroundColor: '#F7931E',
                      },
                    ]}
                  >
                    <Ionicons
                      name={roleItem.icon}
                      size={28}
                      color={role === roleItem.value ? '#FFFFFF' : '#F7931E'}
                    />
                  </View>

                  <Text
                    style={[
                      styles.roleCardTitle,
                      role === roleItem.value && styles.roleCardTitleSelected,
                    ]}
                  >
                    {roleItem.label}
                  </Text>

                  <Text
                    style={[
                      styles.roleCardDescription,
                      role === roleItem.value &&
                        styles.roleCardDescriptionSelected,
                    ]}
                  >
                    {roleItem.description}
                  </Text>

                  {role === roleItem.value && (
                    <View style={styles.checkmarkContainer}>
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#F7931E"
                      />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Sign Up Button */}
          <TouchableOpacity
            onPress={handleSubmit}
            style={styles.gradientButton}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#F7931E', '#FFA726']}
              style={styles.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.buttonText}>Sign Up</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>

          {/* Verification Note */}
          <Text style={styles.verificationNote}>
            A verification link will be sent to your email. Please verify to
            activate your account.
          </Text>

          {/* Resend Verification */}
          <TouchableOpacity
            style={styles.resendButton}
            onPress={async () => {
              try {
                if (!email.trim()) {
                  Alert.alert('Error', 'Please enter your email first.');
                  return;
                }

                const res = await axios.post(
                  `${API_URL}/api/resend-verification`,
                  { email: email.trim() },
                );

                if (res.data.status === 'ok') {
                  Alert.alert('Success', res.data.data);
                } else {
                  Alert.alert(
                    'Error',
                    res.data.data || 'Failed to resend email.',
                  );
                }
              } catch (error) {
                console.error('Resend Error:', error);
                Alert.alert('Network Error', 'Could not resend email.');
              }
            }}
          >
            <Ionicons name="mail-outline" size={18} color="#F7931E" />
            <Text style={styles.resendText}>Resend Verification Email</Text>
          </TouchableOpacity>

          {/* Login Link */}
          <View style={styles.loginLinkContainer}>
            <Text style={styles.loginPrompt}>Already have an account?</Text>
            <TouchableOpacity onPress={() => navigation.replace('Login')}>
              <Text style={styles.loginLink}> Login</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomSpacing} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InputField({
  icon,
  value,
  placeholder,
  onChangeText,
  darkMode,
  error,
  rightIcon,
  onRightIconPress,
  ...props
}) {
  const styles = getStyles(darkMode);

  return (
    <View style={styles.inputWrapper}>
      {error && <Text style={styles.errorText}>{error}</Text>}
      <View
        style={[styles.inputContainer, error && styles.inputContainerError]}
      >
        <Icon name={icon} size={22} color="#F7931E" style={styles.inputIcon} />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={darkMode ? '#888' : '#999'}
          style={styles.textInput}
          value={value}
          onChangeText={onChangeText}
          {...props}
        />
        {rightIcon && (
          <TouchableOpacity
            onPress={onRightIconPress}
            style={styles.rightIconButton}
          >
            <Icon
              name={rightIcon}
              size={22}
              color={darkMode ? '#888' : '#999'}
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const getStyles = darkMode =>
  StyleSheet.create({
    container: {
      flex: 1,
      padding: 20,
      paddingTop: 40,
      backgroundColor: darkMode ? '#0F0F0F' : '#F8F9FA',
    },

    // Decorative Elements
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
      left: -100,
    },
    circleBottom: {
      backgroundColor: '#FFA726',
      bottom: -120,
      right: -120,
    },

    // Header
    header: {
      alignItems: 'center',
      marginBottom: 32,
    },
    heading: {
      fontSize: 18,
      fontWeight: '500',
      color: darkMode ? '#CCC' : '#666',
      marginBottom: 4,
    },
    brand: {
      fontSize: 36,
      fontWeight: '800',
      color: '#F7931E',
      marginBottom: 8,
      letterSpacing: 1,
    },
    subHeading: {
      fontSize: 15,
      color: darkMode ? '#999' : '#666',
    },

    // Input Fields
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
    errorText: {
      color: '#FF5252',
      fontSize: 13,
      marginBottom: 6,
      marginLeft: 4,
    },

    // Role Selection
    roleSection: {
      marginBottom: 24,
      marginTop: 8,
    },
    roleLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 16,
    },
    rolesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: 12,
    },
    roleCard: {
      width: (width - 56) / 2,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 16,
      padding: 16,
      alignItems: 'center',
      borderWidth: 2,
      borderColor: darkMode ? '#2A2A2A' : '#E8E8E8',
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      position: 'relative',
    },
    roleCardSelected: {
      borderColor: '#F7931E',
      backgroundColor: darkMode ? '#1F1A15' : '#FFF5E6',
      elevation: 4,
      shadowOpacity: 0.15,
    },
    roleIconContainer: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: darkMode ? '#2A2A2A' : '#FFF5E6',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
    },
    roleCardTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 4,
      textAlign: 'center',
    },
    roleCardTitleSelected: {
      color: '#F7931E',
    },
    roleCardDescription: {
      fontSize: 12,
      color: darkMode ? '#999' : '#666',
      textAlign: 'center',
    },
    roleCardDescriptionSelected: {
      color: darkMode ? '#CCC' : '#555',
    },
    checkmarkContainer: {
      position: 'absolute',
      top: 8,
      right: 8,
    },

    // Button
    gradientButton: {
      marginTop: 8,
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

    // Verification & Links
    verificationNote: {
      textAlign: 'center',
      fontSize: 13,
      color: darkMode ? '#999' : '#666',
      marginTop: 16,
      lineHeight: 18,
      paddingHorizontal: 16,
    },
    resendButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 16,
      paddingVertical: 12,
      paddingHorizontal: 20,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFF5E6',
      borderRadius: 10,
      alignSelf: 'center',
      borderWidth: 1,
      borderColor: darkMode ? '#2A2A2A' : '#FFE0B2',
    },
    resendText: {
      color: '#F7931E',
      fontSize: 14,
      fontWeight: '600',
    },
    loginLinkContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 24,
    },
    loginPrompt: {
      color: darkMode ? '#999' : '#666',
      fontSize: 15,
    },
    loginLink: {
      color: '#F7931E',
      fontWeight: '700',
      fontSize: 15,
    },
    bottomSpacing: {
      height: 40,
    },
  });

export default SignUp;
