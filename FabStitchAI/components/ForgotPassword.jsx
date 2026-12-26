import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config';
import { ThemeContext } from './ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';

const ForgotPassword = ({ navigation }) => {
  const { darkMode } = useContext(ThemeContext);
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);

  const handleReset = async () => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setErrorMsg('Please enter your email.');
      return;
    }

    try {
      const res = await axios.post(`${API_URL}/api/forgot-password`, {
        email: trimmedEmail,
      });

      if (res.data.status === 'ok') {
        setErrorMsg('');
        Alert.alert('Success', res.data.data);
      } else {
        setErrorMsg(res.data.data || 'Something went wrong.');
      }
    } catch (err) {
      const msg =
        err?.response?.data?.data ||
        err?.response?.data?.message ||
        'Something went wrong. Try again.';

      setErrorMsg(msg);
    }
  };

  const inputBorderColor = errorMsg ? '#FF4D4F' : '#ccc';
  const inputBackground = darkMode ? '#1e1e1e' : '#fff';
  const inputTextColor = darkMode ? '#fff' : '#000';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.container,
            { backgroundColor: darkMode ? '#121212' : '#fff' },
          ]}
        >
          <Text style={[styles.header, { color: inputTextColor }]}>
            Forgot Password
          </Text>

          {/* Error banner */}
          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <View
            style={[
              styles.inputGroup,
              {
                borderColor: inputBorderColor,
                backgroundColor: inputBackground,
              },
            ]}
          >
            <Icon name="email" size={24} color="#F7931E" style={styles.icon} />
            <TextInput
              placeholder="Enter your registered email"
              value={email}
              onChangeText={text => {
                setEmail(text);
                setErrorMsg('');
              }}
              onBlur={() => setEmailTouched(true)}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor="#aaa"
              style={[styles.input, { color: inputTextColor }]}
            />
          </View>

          <TouchableOpacity style={styles.button} onPress={handleReset}>
            <Text style={styles.buttonText}>Send Reset Link</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ForgotPassword;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  errorText: {
    color: '#FF4D4F',
    marginBottom: 10,
    textAlign: 'left',
    marginLeft: 4,
    fontSize: 14,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 50,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  icon: {
    marginRight: 10,
  },
  button: {
    backgroundColor: '#F7931E',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
