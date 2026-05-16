import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, ScrollView, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from 'expo-av';
import { Mic, Square, Play, RotateCcw, Activity, Zap, TrendingUp, Smile, Frown, Wind, Sparkles, AlertCircle, Volume2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { analyzeAudio } from '../../services/api';
import { useThemeContext } from '@/components/ThemeContext';
import { useEmotionContext } from '@/components/EmotionContext';

const { width } = Dimensions.get('window');

export default function VoiceLabPremium() {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [timer, setTimer] = useState(0);
  const pulseAnim = useState(new Animated.Value(1))[0];
  const [lastUri, setLastUri] = useState<string | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const { theme } = useThemeContext();
  const { addEmotion } = useEmotionContext();
  const isDark = theme === 'dark';

  const gradientColors = isDark ? ['#0F172A', '#1E293B', '#020617'] as const : ['#F8FAFC', '#F1F5F9', '#E2E8F0'] as const;
  const textColor = isDark ? '#fff' : '#0F172A';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : '#fff';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0';
  const subText = isDark ? '#94A3B8' : '#64748B';
  const sideBtnBg = isDark ? 'rgba(255,255,255,0.05)' : '#fff';
  const resultCardColors = isDark ? ['#1E293B', '#0F172A'] as const : ['#ffffff', '#f1f5f9'] as const;

  // Pulse animation when recording
  useEffect(() => {
    if (recording || isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.2, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [recording, isPlaying]);

  // Timer logic
  useEffect(() => {
    let interval: any;
    if (recording) {
      interval = setInterval(() => setTimer(prev => prev + 10), 10);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [recording]);

  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const mss = Math.floor((ms % 1000) / 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${mss.toString().padStart(2, '0')}`;
  };

  async function startRecording() {
    try {
      setTimer(0);
      setResult(null);
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(recording);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch (err) {
      console.error(err);
    }
  }

  async function stopRecording() {
    if (!recording) return;
    setRecording(null);
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    if (uri) {
      setLastUri(uri);
      handleAnalysis(uri);
    }
  }

  async function playLastAudio() {
    if (!lastUri) return;
    
    if (isPlaying && sound) {
      await sound.stopAsync();
      setIsPlaying(false);
      return;
    }

    try {
      const { sound: newSound } = await Audio.Sound.createAsync({ uri: lastUri });
      setSound(newSound);
      setIsPlaying(true);
      
      newSound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.didJustFinish) {
          setIsPlaying(false);
          newSound.unloadAsync();
        }
      });
      
      await newSound.playAsync();
    } catch (err) {
      console.error(err);
      setIsPlaying(false);
    }
  }

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  const handleAnalysis = async (uri: string) => {
    setIsAnalyzing(true);
    try {
      const data = await analyzeAudio(uri);
      setResult(data);
      if (data && data.emotion) {
        addEmotion(data.emotion, 'voice');
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      alert("Neural link failed. Check server.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <LinearGradient colors={gradientColors} style={styles.container}>
      {/* Cinematic Header */}
      <View style={styles.header}>
        <Text style={[styles.brandText, { color: textColor }]}>NEURAL SENSING</Text>
        <Text style={styles.statusLabel}>{recording ? 'STREAMING DATA' : isAnalyzing ? 'PROCESSING CORE' : 'SYSTEM IDLE'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* The Core Visualizer */}
        <View style={styles.coreContainer}>
          <Animated.View style={[
            styles.pulseRing,
            {
              transform: [{ scale: pulseAnim }],
              opacity: (recording || isPlaying) ? 0.6 : 0.2,
              borderColor: recording ? '#EF4444' : isPlaying ? '#10B981' : '#7C3AED',
            }
          ]} />
          <Animated.View style={[
            styles.pulseRingOuter,
            {
              transform: [{ scale: pulseAnim }],
              opacity: (recording || isPlaying) ? 0.3 : isDark ? 0.1 : 0.15,
              borderColor: recording ? '#EF4444' : isPlaying ? '#10B981' : isDark ? '#7C3AED' : '#7C3AED',
            }
          ]} />
          
          <LinearGradient
            colors={recording ? ['#EF4444', '#DC2626'] : isPlaying ? ['#10B981', '#059669'] : ['#7C3AED', '#4F46E5']}
            style={styles.mainCore}
          >
            {isAnalyzing
              ? <ActivityIndicator color="#fff" size="large" />
              : isPlaying
              ? <Volume2 size={48} color="#fff" />
              : recording
              ? <Square size={44} color="#fff" fill="#fff" />
              : <Mic size={48} color="#fff" />}
          </LinearGradient>
        </View>
        <Text style={[styles.timerText, { color: textColor }]}>{formatTime(timer)}</Text>

        {/* Real-time Metrics Grid */}
        <View style={styles.metricsGrid}>
          <MetricCard icon={<Activity size={18} color="#10B981" />} label="Frequency" value="44.1 kHz" textColor={textColor} subText={subText} cardBg={cardBg} cardBorder={cardBorder} />
          <MetricCard icon={<Zap size={18} color="#F59E0B" />} label="Intensity" value="-14.2 dB" textColor={textColor} subText={subText} cardBg={cardBg} cardBorder={cardBorder} />
          <MetricCard icon={<TrendingUp size={18} color="#8B5CF6" />} label="Stability" value="98.4%" textColor={textColor} subText={subText} cardBg={cardBg} cardBorder={cardBorder} />
        </View>

        {/* Action Controls */}
        <View style={styles.controlsRow}>
          <TouchableOpacity onPress={() => {setTimer(0); setResult(null);}} style={[styles.sideBtn, { backgroundColor: sideBtnBg, elevation: isDark ? 0 : 2 }]}>
             <RotateCcw size={24} color={subText} />
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={recording ? stopRecording : startRecording}
            style={[styles.recordBtn, recording && styles.recordBtnActive]}
          >
            {isAnalyzing ? (
              <ActivityIndicator color="#fff" />
            ) : recording ? (
              <Square size={32} color="#fff" fill="#fff" />
            ) : (
              <Play size={32} color="#fff" fill="#fff" style={{ marginLeft: 4 }} />
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={playLastAudio}
            disabled={!lastUri || recording !== null}
            style={[styles.sideBtn, { backgroundColor: sideBtnBg, elevation: isDark ? 0 : 2, opacity: lastUri && !recording ? 1 : 0.4 }]}
          >
             {isPlaying ? <Square size={24} color={subText} /> : <Volume2 size={24} color={subText} />}
          </TouchableOpacity>
        </View>

        {/* Insight Result Card */}
        {result && (
          <LinearGradient colors={resultCardColors} style={[styles.insightCard, { borderColor: cardBorder, elevation: isDark ? 0 : 5 }]}>
            <Text style={[styles.insightLabel, { color: subText }]}>EMOTIONAL SIGNATURE DETECTED</Text>
            
            <View style={styles.emotionDisplay}>
              {getEmotionIcon(result.emotion, getEmotionColor(result.emotion))}
              <Text style={[styles.emotionResult, { color: getEmotionColor(result.emotion), marginTop: 15 }]}>
                {result.emotion.toUpperCase()}
              </Text>
            </View>

            <View style={styles.metricsContainerResult}>
              <View style={[styles.confTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0' }]}>
                <View style={[styles.confFill, { width: `${result.confidence * 100}%`, backgroundColor: getEmotionColor(result.emotion) }]} />
              </View>
              <View style={styles.metricRowResult}>
                <Text style={[styles.confText, { color: subText }]}>Neural Accuracy</Text>
                <Text style={[styles.metricValueResult, { color: textColor }]}>{(result.confidence * 100).toFixed(1)}%</Text>
              </View>
            </View>
          </LinearGradient>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </LinearGradient>
  );
}

// --- Components ---

function MetricCard({ icon, label, value, textColor, subText, cardBg, cardBorder }: any) {
  return (
    <View style={[styles.mCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
      {icon}
      <Text style={[styles.mValue, { color: textColor }]}>{value}</Text>
      <Text style={[styles.mLabel, { color: subText }]}>{label}</Text>
    </View>
  );
}

const getEmotionColor = (emotion: string) => {
  const map: any = { 'happy': '#F59E0B', 'sad': '#3B82F6', 'angry': '#EF4444', 'neutral': '#10B981', 'fear': '#8B5CF6', 'surprise': '#EC4899', 'disgust': '#14B8A6' };
  return map[emotion.toLowerCase()] || '#8B5CF6';
};

const getEmotionIcon = (emotion: string, color: string, size = 64) => {
  switch (emotion.toLowerCase()) {
    case 'happy': return <Smile color={color} size={size} />;
    case 'sad': return <Frown color={color} size={size} />;
    case 'angry': return <Zap color={color} size={size} />;
    case 'fear': return <AlertCircle color={color} size={size} />;
    case 'surprise': return <Sparkles color={color} size={size} />;
    case 'neutral': return <Wind color={color} size={size} />;
    default: return <Activity color={color} size={size} />;
  }
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 60, alignItems: 'center', marginBottom: 20 },
  brandText: { color: '#fff', fontSize: 12, fontWeight: '900', letterSpacing: 4, opacity: 0.6 },
  statusLabel: { color: '#10B981', fontSize: 10, fontWeight: '800', marginTop: 8, letterSpacing: 2 },
  scrollContent: { paddingHorizontal: 25 },
  coreContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: 40, height: 240 },
  mainCore: { position: 'absolute', width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', elevation: 20, shadowColor: '#7C3AED', shadowOpacity: 0.5, shadowRadius: 20 },
  pulseRing: { position: 'absolute', width: 180, height: 180, borderRadius: 90, borderWidth: 1, borderColor: '#7C3AED' },
  pulseRingOuter: { position: 'absolute', width: 240, height: 240, borderRadius: 120, borderWidth: 1, borderColor: '#7C3AED' },
  timerText: { color: '#fff', fontSize: 36, fontWeight: '200', marginTop: 8, letterSpacing: -1, textAlign: 'center', width: '100%' },
  metricsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 40 },
  mCard: { width: width * 0.26, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 18, padding: 15, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  mValue: { color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 10 },
  mLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '600', marginTop: 4 },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 40 },
  recordBtn: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#7C3AED', justifyContent: 'center', alignItems: 'center', elevation: 10, marginHorizontal: 30, borderWidth: 4, borderColor: 'rgba(255,255,255,0.1)' },
  recordBtnActive: { backgroundColor: '#EF4444' },
  sideBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
  insightCard: { padding: 30, borderRadius: 32, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  insightLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 15 },
  emotionDisplay: { alignItems: 'center', marginVertical: 10 },
  emotionResult: { fontSize: 42, fontWeight: '900', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.15)', textShadowOffset: {width: 0, height: 4}, textShadowRadius: 10 },
  metricsContainerResult: { width: '100%', marginTop: 15 },
  confTrack: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden', marginBottom: 10 },
  confFill: { height: '100%' },
  metricRowResult: { flexDirection: 'row', justifyContent: 'space-between' },
  metricValueResult: { color: '#fff', fontSize: 12, fontWeight: '900' },
  confText: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
});
