import React, { useContext, useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Modal from 'react-native-modal';
import { API_URL } from '../config';
import { UserContext } from './UserContext';
import { ThemeContext } from './ThemeContext';
import UltraSimpleImagePicker from '../src/utils/UltraSimpleImagePicker';

const defaultImage = require('../assets/default-profile.png');

const EditProfile = ({ route, navigation }) => {
  const { darkMode } = useContext(ThemeContext);
  const styles = useMemo(() => getStyles(darkMode), [darkMode]);
  const { updateUser } = useContext(UserContext);

  const {
    name: initName,
    username,
    role,
    bio: initBio,
    profileImage: initProfileImage,
    userId,
  } = route.params;

  const [name, setName] = useState(initName || '');
  const [bio, setBio] = useState(initBio || '');
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setModalVisible] = useState(false);

  const profileImageSource = useMemo(() => {
    if (selectedImage?.uri) {
      return { uri: `${selectedImage.uri}?t=${Date.now()}` };
    }

    if (
      typeof initProfileImage === 'string' &&
      initProfileImage.startsWith('http')
    ) {
      return { uri: `${initProfileImage}?t=${Date.now()}` };
    }

    if (typeof initProfileImage === 'number') {
      return initProfileImage;
    }

    return defaultImage;
  }, [selectedImage, initProfileImage]);

  const selectImage = () => {
    setModalVisible(true);
  };

  const handleCamera = async () => {
    setModalVisible(false);

    try {
      const imageData = await UltraSimpleImagePicker.openCamera();
      setSelectedImage({ uri: imageData.uri });
    } catch (error) {
      if (error !== 'cancelled' && error !== 'permission_denied') {
        Alert.alert('Error', 'Failed to take photo');
      }
    }
  };

  const handleGallery = async () => {
    setModalVisible(false);

    try {
      const imageData = await UltraSimpleImagePicker.openGallery();
      setSelectedImage({ uri: imageData.uri });
    } catch (error) {
      if (error !== 'cancelled' && error !== 'permission_denied') {
        Alert.alert('Error', 'Failed to select image');
      }
    }
  };

  const handleRemoveImage = async () => {
    const token = await AsyncStorage.getItem('token');
    setModalVisible(false);
    Alert.alert('Remove Profile Image', 'Are you sure?', [
      {
        text: 'Yes',
        onPress: async () => {
          try {
            const res = await axios.post(
              `${API_URL}/api/removeProfileImage`,
              {
                userId,
              },
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              },
            );
            if (res.status === 200) {
              setSelectedImage(null);
              updateUser(prev => ({
                ...prev,
                profileImage: 'default-profile.png',
              }));
              Alert.alert('Success', 'Profile image removed');
            }
          } catch (err) {
            console.error('Remove image error:', err);
            Alert.alert('Error', 'Failed to remove image');
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const changesMade = useMemo(() => {
    return (
      name !== initName ||
      bio !== initBio ||
      (selectedImage && selectedImage.uri !== initProfileImage)
    );
  }, [name, bio, selectedImage]);

  const handleUpdate = async () => {
    const token = await AsyncStorage.getItem('token');
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('userId', userId);
      formData.append('name', name);
      formData.append('bio', bio);

      if (
        selectedImage &&
        selectedImage.uri &&
        !selectedImage.uri.includes('http')
      ) {
        formData.append('profileImage', {
          uri: selectedImage.uri,
          type: 'image/*',
          name: 'profile.jpg',
        });
      }

      const res = await axios.post(`${API_URL}/api/updateProfile`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.data.status === 'ok') {
        updateUser(res.data.data);
        await AsyncStorage.setItem('userName', name);
        await AsyncStorage.setItem('userBio', bio);
        await AsyncStorage.setItem(
          'userProfileImage',
          res.data.data.profileImage,
        );

        Alert.alert('Success', 'Profile updated successfully', [
          {
            text: 'OK',
            onPress: () => {
              setLoading(false);
              navigation.goBack();
            },
          },
        ]);
      } else {
        Alert.alert('Error', res.data.data || 'Something went wrong');
        setLoading(false);
      }
    } catch (err) {
      console.error('Update error:', err.message);
      Alert.alert('Error', 'Failed to update profile');
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Edit Profile</Text>

      <TouchableOpacity onPress={selectImage}>
        <Image source={profileImageSource} style={styles.profileImage} />
        <Text style={styles.editPicText}>Tap to change</Text>
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Name"
        placeholderTextColor={darkMode ? '#aaa' : '#888'}
      />

      <TextInput
        style={styles.input}
        value={username}
        placeholder="Username"
        editable={false}
        placeholderTextColor={darkMode ? '#aaa' : '#888'}
      />

      <TextInput
        style={styles.input}
        value={role}
        placeholder="Role"
        editable={false}
        placeholderTextColor={darkMode ? '#aaa' : '#888'}
      />

      <TextInput
        style={[styles.input, styles.bioInput]}
        value={bio}
        onChangeText={setBio}
        placeholder="Bio"
        multiline
        placeholderTextColor={darkMode ? '#aaa' : '#888'}
      />

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.button, styles.buttonCommon]}
          onPress={() => navigation.goBack()}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.buttonCommon,
            (!changesMade || loading) && styles.disabledButton,
          ]}
          onPress={handleUpdate}
          disabled={!changesMade || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Slide-up Modal for Image Options */}
      <Modal
        isVisible={isModalVisible}
        onBackdropPress={() => setModalVisible(false)}
        style={styles.modal}
      >
        <View style={styles.modalContent}>
          <TouchableOpacity style={styles.modalButton} onPress={handleCamera}>
            <Text style={styles.modalButtonText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.modalButton} onPress={handleGallery}>
            <Text style={styles.modalButtonText}>Choose from Gallery</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalButton, { backgroundColor: '#e74c3c' }]}
            onPress={handleRemoveImage}
          >
            <Text style={styles.modalButtonText}>Remove Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.modalCancel}
            onPress={() => setModalVisible(false)}
          >
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

export default EditProfile;

const getStyles = (darkMode = false) =>
  StyleSheet.create({
    container: {
      padding: 20,
      flex: 1,
      backgroundColor: darkMode ? '#121212' : '#fff',
    },
    header: {
      fontSize: 24,
      marginBottom: 20,
      fontWeight: 'bold',
      textAlign: 'center',
      color: darkMode ? '#fff' : '#000',
    },
    profileImage: {
      width: 120,
      height: 120,
      borderRadius: 60,
      alignSelf: 'center',
      marginBottom: 5,
      borderColor: '#888',
      borderWidth: 1,
    },
    editPicText: {
      textAlign: 'center',
      color: darkMode ? '#aaa' : '#666',
      fontSize: 12,
      marginBottom: 10,
    },
    input: {
      borderWidth: 1,
      borderColor: darkMode ? '#444' : '#aaa',
      backgroundColor: darkMode ? '#1e1e1e' : '#fff',
      color: darkMode ? '#fff' : '#000',
      borderRadius: 8,
      padding: 12,
      marginBottom: 15,
      fontSize: 16,
    },
    bioInput: {
      height: 100,
      textAlignVertical: 'top',
    },
    buttonRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    button: {
      flex: 1,
      borderRadius: 10,
      padding: 14,
      alignItems: 'center',
      marginTop: 10,
    },
    buttonCommon: {
      backgroundColor: '#F7931E',
    },
    buttonText: {
      color: '#fff',
      fontSize: 16,
    },
    disabledButton: {
      backgroundColor: '#aaa',
    },
    modal: {
      justifyContent: 'flex-end',
      margin: 0,
    },
    modalContent: {
      backgroundColor: '#fff',
      padding: 20,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
    },
    modalButton: {
      padding: 15,
      backgroundColor: '#F7931E',
      marginBottom: 10,
      borderRadius: 10,
      alignItems: 'center',
    },
    modalButtonText: {
      color: '#fff',
      fontSize: 16,
    },
    modalCancel: {
      padding: 15,
      alignItems: 'center',
    },
    modalCancelText: {
      fontSize: 16,
      color: '#888',
    },
  });
