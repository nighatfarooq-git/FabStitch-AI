/**
 * @format
 * Native Modules Functionality Tests
 * Tests core native modules: async-storage, clipboard, filesystem access
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Clipboard from '@react-native-clipboard/clipboard';
import RNFS from 'react-native-fs';

// Clear all mocks before each test suite
beforeAll(() => {
  jest.clearAllMocks();
});

describe('Core Native Modules', () => {
  beforeEach(async () => {
    // Clear AsyncStorage before each test
    await AsyncStorage.clear();
  });

  describe('AsyncStorage', () => {
    it('should store and retrieve string data', async () => {
      const testKey = 'test_string_key';
      const testValue = 'test_string_value';

      await AsyncStorage.setItem(testKey, testValue);
      const retrievedValue = await AsyncStorage.getItem(testKey);

      expect(retrievedValue).toBe(testValue);
    });

    it('should store and retrieve JSON data', async () => {
      const testKey = 'test_json_key';
      const testObject = { name: 'Test User', id: 123, active: true };
      const testValue = JSON.stringify(testObject);

      await AsyncStorage.setItem(testKey, testValue);
      const retrievedValue = await AsyncStorage.getItem(testKey);
      const parsedValue = JSON.parse(retrievedValue || '{}');

      expect(parsedValue).toEqual(testObject);
    });

    it('should handle multiple items with multiSet and multiGet', async () => {
      const testData = [
        ['key1', 'value1'],
        ['key2', 'value2'],
        ['key3', 'value3'],
      ];

      await AsyncStorage.multiSet(testData);
      const retrievedData = await AsyncStorage.multiGet(['key1', 'key2', 'key3']);

      expect(retrievedData).toEqual(testData);
    });

    it('should remove items correctly', async () => {
      const testKey = 'test_remove_key';
      const testValue = 'test_remove_value';

      await AsyncStorage.setItem(testKey, testValue);
      await AsyncStorage.removeItem(testKey);
      const retrievedValue = await AsyncStorage.getItem(testKey);

      expect(retrievedValue).toBeNull();
    });

    it('should get all keys', async () => {
      const testData = [
        ['getAllKeys1', 'value1'],
        ['getAllKeys2', 'value2'],
      ];

      await AsyncStorage.multiSet(testData);
      const allKeys = await AsyncStorage.getAllKeys();

      expect(allKeys).toContain('getAllKeys1');
      expect(allKeys).toContain('getAllKeys2');
    });
  });

  describe('Clipboard', () => {
    it('should set and get string content', async () => {
      const testString = 'Hello, Clipboard!';

      await Clipboard.setString(testString);
      const clipboardContent = await Clipboard.getString();

      expect(clipboardContent).toBe(testString);
    });

    it('should handle empty clipboard', async () => {
      // Clear clipboard by setting empty string
      await Clipboard.setString('');
      const clipboardContent = await Clipboard.getString();

      expect(clipboardContent).toBe('');
    });

    it('should handle special characters and unicode', async () => {
      const testString = 'Special chars: 🚀 ñáéíóú @#$%^&*()';

      await Clipboard.setString(testString);
      const clipboardContent = await Clipboard.getString();

      expect(clipboardContent).toBe(testString);
    });

    it('should check if clipboard has string content', async () => {
      await Clipboard.setString('test content');
      const hasString = await Clipboard.hasString();

      expect(hasString).toBe(true);
    });
  });

  describe('React Native FS (Filesystem)', () => {
    const testFileName = 'test_file.txt';
    const testContent = 'This is test file content';
    let testFilePath: string;

    beforeEach(() => {
      testFilePath = `${RNFS.DocumentDirectoryPath}/${testFileName}`;
    });

    afterEach(async () => {
      // Clean up test files
      try {
        if (await RNFS.exists(testFilePath)) {
          await RNFS.unlink(testFilePath);
        }
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should write and read file content', async () => {
      await RNFS.writeFile(testFilePath, testContent, 'utf8');
      const readContent = await RNFS.readFile(testFilePath, 'utf8');

      expect(readContent).toBe(testContent);
    });

    it('should check if file exists', async () => {
      // File should not exist initially
      let exists = await RNFS.exists(testFilePath);
      expect(exists).toBe(false);

      // Create file and check again
      await RNFS.writeFile(testFilePath, testContent, 'utf8');
      exists = await RNFS.exists(testFilePath);
      expect(exists).toBe(true);
    });

    it('should get file stats', async () => {
      await RNFS.writeFile(testFilePath, testContent, 'utf8');
      const stats = await RNFS.stat(testFilePath);

      expect(stats.isFile()).toBe(true);
      expect(stats.isDirectory()).toBe(false);
      expect(stats.size).toBeGreaterThan(0);
    });

    it('should list directory contents', async () => {
      const dirContents = await RNFS.readDir(RNFS.DocumentDirectoryPath);

      expect(Array.isArray(dirContents)).toBe(true);
      // Each item should have name and isFile/isDirectory methods
      if (dirContents.length > 0) {
        expect(dirContents[0]).toHaveProperty('name');
        expect(typeof dirContents[0].isFile).toBe('function');
        expect(typeof dirContents[0].isDirectory).toBe('function');
      }
    });

    it('should create and remove directories', async () => {
      const testDirPath = `${RNFS.DocumentDirectoryPath}/test_directory`;

      // Create directory
      await RNFS.mkdir(testDirPath);
      let exists = await RNFS.exists(testDirPath);
      expect(exists).toBe(true);

      // Check it's a directory
      const stats = await RNFS.stat(testDirPath);
      expect(stats.isDirectory()).toBe(true);

      // Remove directory
      await RNFS.unlink(testDirPath);
      exists = await RNFS.exists(testDirPath);
      expect(exists).toBe(false);
    });

    it('should append to existing file', async () => {
      const initialContent = 'Initial content\n';
      const appendedContent = 'Appended content';

      await RNFS.writeFile(testFilePath, initialContent, 'utf8');
      await RNFS.appendFile(testFilePath, appendedContent, 'utf8');

      const finalContent = await RNFS.readFile(testFilePath, 'utf8');
      expect(finalContent).toBe(initialContent + appendedContent);
    });
  });
});