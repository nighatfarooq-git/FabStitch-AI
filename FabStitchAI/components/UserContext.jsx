import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const loadUser = async () => {
    const storedName = await AsyncStorage.getItem('userName');
    const storedRole = await AsyncStorage.getItem('userRole');
    const storedUsername = await AsyncStorage.getItem('userUsername');
    const storedBio = await AsyncStorage.getItem('userBio');
    const storedImage = await AsyncStorage.getItem('userProfileImage');
    const storedId = await AsyncStorage.getItem('userId');

    const loadedUser = {
      name: storedName,
      role: storedRole,
      username: storedUsername,
      bio: storedBio,
      profileImage: storedImage,
      userId: storedId,
    };

    setUser(loadedUser);
    return loadedUser;
  };

  useEffect(() => {
    loadUser();
  }, []);

  const updateUser = async newUser => {
    setUser(newUser);
    await AsyncStorage.setItem('userName', newUser.name || '');
    await AsyncStorage.setItem('userRole', newUser.role || '');
    await AsyncStorage.setItem('userUsername', newUser.username || '');
    await AsyncStorage.setItem('userBio', newUser.bio || '');
    await AsyncStorage.setItem('userProfileImage', newUser.profileImage || '');
    await AsyncStorage.setItem('userId', newUser.userId || '');
  };

  return (
    <UserContext.Provider value={{ user, updateUser, refreshUser: loadUser }}>
      {children}
    </UserContext.Provider>
  );
};
