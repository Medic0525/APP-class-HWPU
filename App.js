import React, { useState, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { 
  StyleSheet, Text, View, Image, ScrollView, SafeAreaView, 
  TouchableOpacity, TextInput, Animated, PanResponder, Alert 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import ViewShot from "react-native-view-shot";

const Stack = createNativeStackNavigator();

// --- 1. 初始頁面：包含原本的 Home 邏輯與「+」號功能 ---
function HomeScreen({ navigation }) {
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) {
      navigation.navigate('Editor', { imageUri: result.assets[0].uri });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.centerContent}>
        <Text style={styles.h1}>上傳圖片</Text>
        {/* 設計圖左側的 + 號按鈕 */}
        <TouchableOpacity style={styles.uploadBox} onPress={pickImage}>
          <Text style={{ fontSize: 60, color: '#ccc' }}>+</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// --- 2. 編輯器頁面：實作旋轉、縮放、移動 (右圖) ---
function EditorScreen({ route, navigation }) {
  const { imageUri } = route.params;
  const [text, setText] = useState('點擊輸入文字');
  const [mode, setMode] = useState('move'); // 'move', 'rotate', 'scale'
  const viewShotRef = useRef();

  // 手勢座標與變換值
  const pan = useRef(new Animated.ValueXY()).current;
  const rotate = useRef(new Animated.Value(0)).current; 
  const scale = useRef(new Animated.Value(1)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (e, gestureState) => {
        if (mode === 'move') {
          Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false })(e, gestureState);
        } else if (mode === 'rotate') {
          rotate.setValue(gestureState.dx); // 水平滑動控制旋轉
        } else if (mode === 'scale') {
          const s = 1 - (gestureState.dy / 200); // 垂直滑動控制縮放
          scale.setValue(s < 0.3 ? 0.3 : s);
        }
      },
      onPanResponderRelease: () => {
        if (mode === 'move') pan.extractOffset();
      },
    })
  ).current;

  const saveToAlbum = async () => {
    try {
      const uri = await viewShotRef.current.capture();
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status === 'granted') {
        await MediaLibrary.saveToLibraryAsync(uri);
        Alert.alert("儲存成功", "圖片已存入你的相簿！");
      }
    } catch (err) {
      Alert.alert("錯誤", "無法儲存圖片");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.iconBtn}>✕</Text></TouchableOpacity>
        
        {/* 工具列：旋轉、文字(移動)、縮放 */}
        <View style={styles.toolGroup}>
          <TouchableOpacity onPress={() => setMode('rotate')} style={[styles.toolItem, mode==='rotate' && styles.activeTool]}>
            <Text style={styles.toolIcon}>🔄</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMode('move')} style={[styles.toolItem, mode==='move' && styles.activeTool]}>
            <Text style={styles.toolIcon}>TT</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMode('scale')} style={[styles.toolItem, mode==='scale' && styles.activeTool]}>
            <Text style={styles.toolIcon}>↔️</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={saveToAlbum}>
          <Text style={styles.saveText}>儲存</Text>
        </TouchableOpacity>
      </View>

      <ViewShot ref={viewShotRef} style={styles.canvas}>
        <Image source={{ uri: imageUri }} style={styles.mainImage} />
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.textContainer,
            {
              transform: [
                { translateX: pan.x },
                { translateY: pan.y },
                { rotate: rotate.interpolate({ inputRange: [-200, 200], outputRange: ['-360deg', '360deg'] }) },
                { scale: scale }
              ]
            }
          ]}
        >
          <TextInput
            style={styles.editableText}
            value={text}
            onChangeText={setText}
            multiline
          />
        </Animated.View>
      </ViewShot>
    </SafeAreaView>
  );
}

// --- 3. 主導覽結構 ---
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Editor" component={EditorScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  h1: { fontSize: 22, fontWeight: 'bold', marginBottom: 30 },
  uploadBox: {
    width: 200, height: 280, borderWidth: 1, borderColor: '#ccc',
    borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', borderRadius: 15
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15
  },
  toolGroup: {
    flexDirection: 'row', backgroundColor: '#F2F2F2', borderRadius: 25, padding: 5
  },
  toolItem: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20 },
  activeTool: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.1, elevation: 2 },
  toolIcon: { fontSize: 18 },
  saveText: { color: '#6200EE', fontWeight: 'bold', fontSize: 16 },
  canvas: { flex: 1, margin: 15, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' },
  mainImage: { width: '100%', height: '100%', resizeMode: 'contain' },
  textContainer: { position: 'absolute', top: '40%', alignSelf: 'center', padding: 10 },
  editableText: { fontSize: 28, color: '#fff', fontWeight: 'bold', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
  iconBtn: { fontSize: 24, color: '#333' }
});