import React, { useContext, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ThemeContext } from './ThemeContext';
import { UserContext } from './UserContext';
import { API_URL } from '../config';

const defaultImage = require('../assets/default-profile.png');

const Settings = () => {
  const { darkMode, toggleDarkMode } = useContext(ThemeContext);
  const { updateUser } = useContext(UserContext);
  const navigation = useNavigation();

  const styles = getStyles(darkMode);
  const [profileImage, setProfileImage] = useState(defaultImage);
  const [name, setName] = useState('');

  useFocusEffect(
    useCallback(() => {
      const fetchLatestProfile = async () => {
        try {
          const storedImage = await AsyncStorage.getItem('userProfileImage');
          const storedName = await AsyncStorage.getItem('userName');

          if (
            storedImage &&
            storedImage !== '' &&
            storedImage !== 'default-profile.png'
          ) {
            setProfileImage({
              uri: `${API_URL}/uploads/${storedImage}?t=${Date.now()}`,
            });
          } else {
            setProfileImage(defaultImage);
          }

          if (storedName) {
            setName(storedName);
          } else {
            setName('User Name');
          }
        } catch (err) {
          console.error(
            'Failed to load profile image in settings:',
            err.message,
          );
          setProfileImage(defaultImage);
          setName('User Name');
        }
      };

      fetchLatestProfile();
    }, []),
  );

  const handleLogout = async () => {
    Alert.alert('Confirm Logout', 'Are you sure you want to logout?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('token');

            await axios.post(
              `${API_URL}/api/logout`,
              {},
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              },
            );

            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });

            setTimeout(async () => {
              await AsyncStorage.clear();
              updateUser(null);
            }, 300);
          } catch (err) {
            console.error('Logout error:', err);
            Alert.alert('Error', 'Failed to logout');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Image source={profileImage} style={styles.profileImage} />
        <Text style={styles.username}>{name}</Text>
      </View>

      {/* Dark Mode */}
      <View style={styles.row}>
        <Text style={styles.label}>Dark Mode</Text>
        <Switch
          value={darkMode}
          onValueChange={toggleDarkMode}
          thumbColor={darkMode ? '#fff' : '#000'}
          trackColor={{ false: '#ccc', true: '#666' }}
        />
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.optionRow} onPress={handleLogout}>
        <Text style={[styles.optionText, { color: 'red' }]}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

const getStyles = darkMode =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: darkMode ? '#121212' : '#f2f2f2',
      padding: 20,
    },
    headerRow: {
      alignItems: 'center',
      marginBottom: 30,
    },
    profileImage: {
      width: 80,
      height: 80,
      borderRadius: 40,
      marginBottom: 10,
    },
    username: {
      fontSize: 20,
      fontWeight: 'bold',
      color: darkMode ? '#fff' : '#000',
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    label: {
      fontSize: 18,
      color: darkMode ? '#fff' : '#000',
    },
    optionRow: {
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: '#ccc',
    },
    optionText: {
      fontSize: 18,
      color: darkMode ? '#fff' : '#000',
    },
  });

export default Settings;
