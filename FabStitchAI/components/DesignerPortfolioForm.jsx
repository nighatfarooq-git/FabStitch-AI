// DesignerPortfolioForm.js
import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { ThemeContext } from './ThemeContext';
import * as ImagePicker from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';
import LinearGradient from 'react-native-linear-gradient';

const DesignerPortfolioForm = ({ route, navigation }) => {
  const { darkMode } = useContext(ThemeContext);
  const styles = getStyles(darkMode);

  const [userId, setUserId] = useState('');
  const [username, setUsername] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [fathersName, setFathersName] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState('');

  const [portfolioImage, setPortfolioImage] = useState(null);
  const [cnicImage, setCnicImage] = useState(null);
  const [previousWorkImages, setPreviousWorkImages] = useState([]);

  const [projects, setProjects] = useState([]);

  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const id = await AsyncStorage.getItem('userId');
      const name = await AsyncStorage.getItem('userUsername');
      setUserId(id || '');
      setUsername(name || '');
      setLoadingUser(false);
    };
    loadUser();
  }, []);
  useEffect(() => {
    if (!route.params) return;

    console.log('EDITING DATA => ', route.params.portfolio);
  }, [route.params]);

  const editingPortfolio = route.params?.portfolio || null;
  // --- Prefill form if editingPortfolio exists ---
  useEffect(() => {
    if (!editingPortfolio) return;

    console.log('PREFILLING DESIGNER FORM');

    setUserId(editingPortfolio.userId || '');
    setUsername(editingPortfolio.username || '');
    setMobileNumber(editingPortfolio.mobileNumber || '');
    setDateOfBirth(editingPortfolio.dateOfBirth || '');
    setFathersName(editingPortfolio.fathersName || '');
    setAddress(editingPortfolio.address || '');
    setGender(editingPortfolio.gender || '');

    // Main Images
    if (editingPortfolio.portfolioImage) {
      setPortfolioImage({ uri: editingPortfolio.portfolioImage });
    }

    if (editingPortfolio.cnicImage) {
      setCnicImage({ uri: editingPortfolio.cnicImage });
    }

    // Work Images
    if (editingPortfolio.previousWorkImages) {
      setPreviousWorkImages(
        editingPortfolio.previousWorkImages.map(url => ({ uri: url })),
      );
    }

    // Projects
    if (editingPortfolio.projects) {
      setProjects(
        editingPortfolio.projects.map(p => ({
          ...p,
          images: p.images.map(url => ({ uri: url })),
        })),
      );
    }
  }, [editingPortfolio]);

  const pickPortfolioImage = () => {
    ImagePicker.launchImageLibrary({ mediaType: 'photo' }, res => {
      if (!res.didCancel && !res.errorCode) setPortfolioImage(res.assets[0]);
    });
  };

  const pickCnicImage = () => {
    ImagePicker.launchImageLibrary({ mediaType: 'photo' }, res => {
      if (!res.didCancel && !res.errorCode) setCnicImage(res.assets[0]);
    });
  };

  const pickPreviousWorkImages = () => {
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 0 },
      res => {
        if (!res.didCancel && !res.errorCode)
          setPreviousWorkImages(prev => [...prev, ...res.assets]);
      },
    );
  };

  const addProject = () => {
    if (projects.length >= 5) {
      Alert.alert('Limit Reached', 'You can add up to 5 projects only.');
      return;
    }
    setProjects(prev => [...prev, { name: '', company: '', images: [] }]);
  };

  const removeProject = index => {
    setProjects(prev => prev.filter((_, i) => i !== index));
  };

  const updateProjectField = (index, field, value) => {
    setProjects(prev => {
      const updated = [...prev];
      updated[index][field] = value;
      return updated;
    });
  };

  const pickProjectImages = index => {
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 0 },
      res => {
        if (!res.didCancel && !res.errorCode) {
          setProjects(prev => {
            const updated = [...prev];
            updated[index].images = [...updated[index].images, ...res.assets];
            return updated;
          });
        }
      },
    );
  };

  const removeProjectImage = (projectIndex, imageIndex) => {
    setProjects(prev => {
      const updated = [...prev];
      updated[projectIndex].images = updated[projectIndex].images.filter(
        (_, i) => i !== imageIndex,
      );
      return updated;
    });
  };

  const handleSubmit = async () => {
    if (loadingUser) {
      Alert.alert('Please wait', 'Loading user data...');
      return;
    }
    if (!userId) {
      Alert.alert('Error', 'User ID missing.');
      return;
    }

    const missing = [];
    if (!username) missing.push('Username');
    if (!mobileNumber) missing.push('Mobile Number');
    if (!address) missing.push('Address');
    if (!gender) missing.push('Gender');

    if (missing.length > 0) {
      Alert.alert('Missing Fields', `Please fill:\n${missing.join('\n')}`);
      return;
    }

    for (let i = 0; i < projects.length; i++) {
      const proj = projects[i];
      if (!proj.name.trim()) {
        Alert.alert('Project Error', `Project ${i + 1}: Name is required.`);
        return;
      }
      if (!proj.company.trim()) {
        Alert.alert('Project Error', `Project ${i + 1}: Company is required.`);
        return;
      }
      if (proj.images.length === 0) {
        Alert.alert(
          'Project Error',
          `Project ${i + 1}: At least one image is required.`,
        );
        return;
      }
    }

    const token = await AsyncStorage.getItem('token');
    const formData = new FormData();
    formData.append('userId', userId);
    formData.append('username', username);
    formData.append('mobileNumber', mobileNumber);
    formData.append('dateOfBirth', dateOfBirth);
    formData.append('fathersName', fathersName);
    formData.append('address', address);
    formData.append('gender', gender);

    if (portfolioImage && !portfolioImage.uri.startsWith('http')) {
      formData.append('portfolioImage', {
        uri: portfolioImage.uri,
        name: 'portfolio.jpg',
        type: portfolioImage.type || 'image/jpeg',
      });
    }

    if (cnicImage && !cnicImage.uri.startsWith('http')) {
      formData.append('cnicImage', {
        uri: cnicImage.uri,
        name: 'cnic.jpg',
        type: cnicImage.type || 'image/jpeg',
      });
    }

    previousWorkImages.forEach((image, idx) => {
      if (!image.uri.startsWith('http')) {
        formData.append('previousWorkImages', {
          uri: image.uri,
          name: `work${idx}.jpg`,
          type: image.type || 'image/jpeg',
        });
      }
    });

    const projectsData = projects.map((proj, projIdx) => ({
      name: proj.name,
      company: proj.company,
      imageCount: proj.images.filter(img => !img.uri.startsWith('http')).length,
    }));
    formData.append('projects', JSON.stringify(projectsData));

    projects.forEach((proj, projIdx) => {
      proj.images.forEach((img, imgIdx) => {
        if (!img.uri.startsWith('http')) {
          formData.append(`project_${projIdx}_images`, {
            uri: img.uri,
            name: `project${projIdx}_${imgIdx}.jpg`,
            type: img.type || 'image/jpeg',
          });
        }
      });
    });

    try {
      const endpoint = editingPortfolio
        ? `${API_URL}/api/designers/${editingPortfolio._id}`
        : `${API_URL}/api/designer`;
      const method = editingPortfolio ? 'put' : 'post';
      const res = await axios[method](endpoint, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      Alert.alert(
        'Success',
        editingPortfolio ? 'Portfolio updated!' : 'Portfolio created!',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (err) {
      console.error(err.response?.data || err.message);
      Alert.alert('Error', err.response?.data?.error || 'Submission failed.');
    }
  };

  return (
    <ScrollView style={styles.page}>
      {/* Header */}
      <LinearGradient
        colors={['#F7931E', '#FF6B35']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <Text style={styles.heading}>Create Designer Portfolio</Text>
        <Text style={styles.subheading}>Showcase your creative excellence</Text>
      </LinearGradient>

      <View style={styles.card}>
        {/* Portfolio Image */}
        <View style={styles.centerSection}>
          <TouchableOpacity
            onPress={pickPortfolioImage}
            style={styles.portfolioImageWrapper}
          >
            {portfolioImage ? (
              <Image
                source={{ uri: portfolioImage.uri }}
                style={styles.portfolioImage}
              />
            ) : (
              <LinearGradient
                colors={['#F7931E', '#FF6B35']}
                style={styles.portfolioPlaceholder}
              >
                <Text style={styles.portfolioPlaceholderText}>+</Text>
                <Text style={styles.portfolioText}>Add Photo</Text>
              </LinearGradient>
            )}
          </TouchableOpacity>
        </View>

        {/* Personal Details */}
        <Text style={styles.sectionTitle}>📋 Personal Details</Text>

        <Text style={styles.label}>Username</Text>
        <TextInput
          style={styles.inputDisabled}
          value={username}
          editable={false}
        />

        <Text style={styles.label}>Mobile Number *</Text>
        <TextInput
          style={styles.input}
          value={mobileNumber}
          onChangeText={setMobileNumber}
          keyboardType="phone-pad"
          placeholder="Enter mobile number"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>Date of Birth</Text>
        <TextInput
          style={styles.input}
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>Father's Name</Text>
        <TextInput
          style={styles.input}
          value={fathersName}
          onChangeText={setFathersName}
          placeholder="Enter father's name"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>Address *</Text>
        <TextInput
          style={styles.input}
          value={address}
          onChangeText={setAddress}
          placeholder="Enter your address"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>Gender *</Text>
        <View style={styles.row}>
          {['Male', 'Female', 'Prefer not to say'].map(g => (
            <TouchableOpacity
              key={g}
              onPress={() => setGender(g)}
              style={[styles.option, gender === g && styles.selectedOption]}
            >
              <Text
                style={[
                  styles.optionText,
                  gender === g && styles.selectedOptionText,
                ]}
              >
                {g}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* CNIC Image */}
        <Text style={styles.sectionTitle}>🆔 CNIC Image</Text>
        <TouchableOpacity style={styles.uploadBtn} onPress={pickCnicImage}>
          <LinearGradient
            colors={['#F7931E', '#FF6B35']}
            style={styles.uploadBtnGradient}
          >
            <Text style={styles.uploadBtnText}>
              {cnicImage ? '✓ CNIC Uploaded' : '+ Upload CNIC Image'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
        {cnicImage && (
          <Image source={{ uri: cnicImage.uri }} style={styles.previewImage} />
        )}

        {/* Previous Work Images */}
        <Text style={styles.sectionTitle}>🎨 Previous Work Images</Text>
        <Text style={styles.helperText}>
          Upload images of your previous design work (optional)
        </Text>
        <TouchableOpacity
          style={styles.uploadBtn}
          onPress={pickPreviousWorkImages}
        >
          <LinearGradient
            colors={['#4CD964', '#34C759']}
            style={styles.uploadBtnGradient}
          >
            <Text style={styles.uploadBtnText}>+ Add Work Images</Text>
          </LinearGradient>
        </TouchableOpacity>
        <ScrollView
          horizontal
          style={styles.imageScroll}
          showsHorizontalScrollIndicator={false}
        >
          {previousWorkImages.map((img, idx) => (
            <View key={idx} style={styles.imageContainer}>
              <Image source={{ uri: img.uri }} style={styles.workImage} />
              <TouchableOpacity
                style={styles.removeImageBtn}
                onPress={() =>
                  setPreviousWorkImages(prev =>
                    prev.filter((_, i) => i !== idx),
                  )
                }
              >
                <Text style={styles.removeImageText}>×</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        {/* Projects Section */}
        <Text style={styles.sectionTitle}>🚀 Previous Projects (Optional)</Text>
        <Text style={styles.helperText}>
          Add up to 5 projects with details and images
        </Text>

        {projects.map((project, projIdx) => (
          <View key={projIdx} style={styles.projectCard}>
            <View style={styles.projectHeader}>
              <Text style={styles.projectTitle}>Project {projIdx + 1}</Text>
              <TouchableOpacity
                onPress={() => removeProject(projIdx)}
                style={styles.removeProjectBtn}
              >
                <Text style={styles.removeProjectText}>Remove</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Project Name *</Text>
            <TextInput
              style={styles.input}
              value={project.name}
              onChangeText={val => updateProjectField(projIdx, 'name', val)}
              placeholder="e.g., Brand Identity Design"
              placeholderTextColor="#999"
            />

            <Text style={styles.label}>Company/Client *</Text>
            <TextInput
              style={styles.input}
              value={project.company}
              onChangeText={val => updateProjectField(projIdx, 'company', val)}
              placeholder="e.g., ABC Corporation"
              placeholderTextColor="#999"
            />

            <Text style={styles.label}>Project Images *</Text>
            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => pickProjectImages(projIdx)}
            >
              <View style={styles.uploadBtnSecondary}>
                <Text style={styles.uploadBtnTextSecondary}>
                  + Add Project Images
                </Text>
              </View>
            </TouchableOpacity>

            <ScrollView
              horizontal
              style={styles.imageScroll}
              showsHorizontalScrollIndicator={false}
            >
              {project.images.map((img, imgIdx) => (
                <View key={imgIdx} style={styles.imageContainer}>
                  <Image source={{ uri: img.uri }} style={styles.workImage} />
                  <TouchableOpacity
                    style={styles.removeImageBtn}
                    onPress={() => removeProjectImage(projIdx, imgIdx)}
                  >
                    <Text style={styles.removeImageText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        ))}

        {projects.length < 5 && (
          <TouchableOpacity style={styles.addProjectBtn} onPress={addProject}>
            <LinearGradient
              colors={['#007AFF', '#0051D5']}
              style={styles.addProjectBtnGradient}
            >
              <Text style={styles.addProjectText}>+ Add New Project</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
            <LinearGradient
              colors={['#4CD964', '#34C759']}
              style={styles.submitBtnGradient}
            >
              <Text style={styles.submitText}>Submit Portfolio</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

export default DesignerPortfolioForm;

const getStyles = darkMode =>
  StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: darkMode ? '#1A1A1A' : '#F8F9FA',
    },
    headerGradient: {
      paddingVertical: 30,
      paddingHorizontal: 20,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
      marginBottom: 20,
    },
    heading: {
      fontSize: 26,
      fontWeight: 'bold',
      color: '#FFFFFF',
      textAlign: 'center',
    },
    subheading: {
      fontSize: 14,
      color: '#FFFFFF',
      textAlign: 'center',
      marginTop: 5,
      opacity: 0.9,
    },
    card: {
      backgroundColor: darkMode ? '#2B2B2B' : '#FFFFFF',
      borderRadius: 20,
      padding: 20,
      marginHorizontal: 15,
      marginBottom: 30,
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
    },
    centerSection: {
      alignItems: 'center',
      marginBottom: 20,
    },
    portfolioImageWrapper: {
      marginTop: 10,
    },
    portfolioImage: {
      width: 120,
      height: 120,
      borderRadius: 60,
      borderWidth: 4,
      borderColor: '#F7931E',
    },
    portfolioPlaceholder: {
      width: 120,
      height: 120,
      borderRadius: 60,
      justifyContent: 'center',
      alignItems: 'center',
    },
    portfolioPlaceholderText: {
      fontSize: 40,
      color: '#FFFFFF',
      fontWeight: 'bold',
    },
    portfolioText: {
      fontSize: 12,
      color: '#FFFFFF',
      marginTop: 5,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      marginTop: 25,
      marginBottom: 15,
    },
    helperText: {
      fontSize: 13,
      color: '#999',
      marginBottom: 12,
      fontStyle: 'italic',
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: darkMode ? '#DDDDDD' : '#555555',
      marginTop: 15,
      marginBottom: 8,
    },
    input: {
      backgroundColor: darkMode ? '#3A3A3A' : '#F5F5F5',
      borderRadius: 12,
      padding: 14,
      fontSize: 15,
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      borderWidth: 1,
      borderColor: darkMode ? '#4A4A4A' : '#E0E0E0',
    },
    inputDisabled: {
      backgroundColor: darkMode ? '#2A2A2A' : '#E8E8E8',
      borderRadius: 12,
      padding: 14,
      fontSize: 15,
      color: darkMode ? '#888888' : '#999999',
      borderWidth: 1,
      borderColor: darkMode ? '#3A3A3A' : '#D0D0D0',
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 10,
      gap: 10,
    },
    option: {
      backgroundColor: darkMode ? '#3A3A3A' : '#F5F5F5',
      borderRadius: 20,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderWidth: 2,
      borderColor: darkMode ? '#4A4A4A' : '#E0E0E0',
    },
    selectedOption: {
      backgroundColor: '#FFF6EB',
      borderColor: '#F7931E',
    },
    optionText: {
      fontSize: 14,
      color: darkMode ? '#FFFFFF' : '#555555',
      fontWeight: '500',
    },
    selectedOptionText: {
      color: '#F7931E',
      fontWeight: '700',
    },
    uploadBtn: {
      marginTop: 10,
      marginBottom: 15,
    },
    uploadBtnGradient: {
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderRadius: 12,
      alignItems: 'center',
    },
    uploadBtnText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: 15,
    },
    uploadBtnSecondary: {
      backgroundColor: darkMode ? '#3A3A3A' : '#F5F5F5',
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderRadius: 12,
      alignItems: 'center',
      borderWidth: 2,
      borderColor: '#F7931E',
      borderStyle: 'dashed',
    },
    uploadBtnTextSecondary: {
      color: '#F7931E',
      fontWeight: 'bold',
      fontSize: 14,
    },
    previewImage: {
      width: '100%',
      height: 200,
      borderRadius: 12,
      marginTop: 10,
    },
    imageScroll: {
      marginTop: 10,
    },
    imageContainer: {
      position: 'relative',
      marginRight: 10,
    },
    workImage: {
      width: 120,
      height: 120,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: darkMode ? '#4A4A4A' : '#E0E0E0',
    },
    removeImageBtn: {
      position: 'absolute',
      top: -8,
      right: -8,
      backgroundColor: '#FF3B30',
      width: 28,
      height: 28,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 3,
    },
    removeImageText: {
      color: '#FFFFFF',
      fontSize: 20,
      fontWeight: 'bold',
    },
    projectCard: {
      backgroundColor: darkMode ? '#333333' : '#FFF6EB',
      borderRadius: 16,
      padding: 16,
      marginTop: 15,
      borderWidth: 2,
      borderColor: '#F7931E',
    },
    projectHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    projectTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#F7931E',
    },
    removeProjectBtn: {
      backgroundColor: '#FF3B30',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    removeProjectText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: 'bold',
    },
    addProjectBtn: {
      marginTop: 20,
    },
    addProjectBtnGradient: {
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderRadius: 12,
      alignItems: 'center',
    },
    addProjectText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: 15,
    },
    buttonRow: {
      flexDirection: 'row',
      marginTop: 30,
      gap: 12,
    },
    cancelBtn: {
      flex: 1,
      backgroundColor: '#FF3B30',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
    },
    cancelText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: 16,
    },
    submitBtn: {
      flex: 1,
    },
    submitBtnGradient: {
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
    },
    submitText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: 16,
    },
  });
