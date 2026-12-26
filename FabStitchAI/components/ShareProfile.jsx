import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  PermissionsAndroid,
  Platform,
  Share as NativeShare,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import QRCode from 'react-native-qrcode-svg';
import ViewShot from 'react-native-view-shot';
import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';
import CameraRoll from '@react-native-camera-roll/camera-roll';
import { API_URL } from '../config';
import { useRoute } from '@react-navigation/native';

const ShareProfile = () => {
  const viewShotRef = useRef();
  const route = useRoute();
  const passedUsername = route.params?.username || '';

  const [profileLink, setProfileLink] = useState('');
  const [username, setUsername] = useState('');

  useEffect(() => {
    if (passedUsername !== '') {
      setUsername(passedUsername);
      setProfileLink(`${API_URL}/api/ProfileScreen?username=${passedUsername}`);
    } else {
      Alert.alert('Error', 'Username not available.');
    }
  }, [passedUsername]);

  const handleShare = async () => {
    try {
      const base64 = await viewShotRef.current.capture();
      const fileName = `FabStitch_QR_${Date.now()}.png`;
      const filePath = `${RNFS.CachesDirectoryPath}/${fileName}`;

      await RNFS.writeFile(filePath, base64, 'base64');

      await NativeShare.share({
        title: 'My FabStitchAI Profile',
        message: `Check out my FabStitchAI profile:\n${profileLink}`,
        url: `file://${filePath}`,
      });
    } catch (error) {
      console.log('Share error:', error);
      Alert.alert('Error', 'Failed to share image.');
    }
  };

  const handleCopy = () => {
    Clipboard.setString(profileLink);
    Alert.alert('Copied', 'Profile link copied to clipboard!');
  };

  return (
    <View style={styles.container}>
      <View style={styles.gradientBg}>
        {profileLink !== '' && (
          <ViewShot
            ref={viewShotRef}
            options={{ format: 'png', quality: 1, result: 'base64' }}
          >
            <View style={styles.qrCard}>
              <QRCode value={profileLink} size={220} />
              <Text style={styles.usernameText}>@{username}</Text>
            </View>
          </ViewShot>
        )}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
            <Icon name="share-social-outline" size={24} color="#000" />
            <Text style={styles.btnLabel}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
            <Icon name="link-outline" size={24} color="#000" />
            <Text style={styles.btnLabel}>Copy</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default ShareProfile;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFDC80',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradientBg: {
    flex: 1,
    width: '100%',
    backgroundColor: '#FFDC80',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  qrCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    marginBottom: 40,
  },
  usernameText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#EF476F',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 24,
  },
  actionBtn: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 50,
    alignItems: 'center',
    width: 80,
    height: 80,
    justifyContent: 'center',
    elevation: 5,
  },
  btnLabel: {
    fontSize: 12,
    marginTop: 6,
    color: '#000',
  },
});
