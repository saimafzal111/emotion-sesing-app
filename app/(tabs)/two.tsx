import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { FileText, Send, Zap, Activity, Smile, Frown, Wind, Sparkles, AlertCircle, RotateCcw } from 'lucide-react-native';
import { analyzeText } from '../../services/api';
import { useThemeContext } from '@/components/ThemeContext';
import { useEmotionContext } from '@/components/EmotionContext';

const { width } = Dimensions.get('window');

export default function TextLabPremium() {
  const [text, setText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const { theme } = useThemeContext();
  const { addEmotion } = useEmotionContext();
  const isDark = theme === 'dark';

  const gradientColors = isDark ? ['#0F172A', '#1E293B', '#020617'] as const : ['#F8FAFC', '#F1F5F9', '#E2E8F0'] as const;
  const textColor = isDark ? '#fff' : '#0F172A';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : '#fff';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0';
  const subText = isDark ? '#94A3B8' : '#64748B';
  const placeholderColor = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.3)';
  const charCountColor = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.4)';
  const resultCardBg = isDark ? 'rgba(255,255,255,0.03)' : '#fff';

  const handleAnalysis = async () => {
    if (text.trim().length < 3) return;
    setIsAnalyzing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const data = await analyzeText(text);
      setResult(data);
      if (data && data.emotion) {
        addEmotion(data.emotion, 'text');
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      alert("Neural link failed. Check server.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setText('');
    setResult(null);
    Haptics.selectionAsync();
  };

  return (
    <LinearGradient colors={gradientColors} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.brandText, { color: textColor }]}>TEXT ANALYTICS</Text>
        <Text style={styles.statusLabel}>{isAnalyzing ? 'DECODING SENTIMENT' : 'WAITING FOR INPUT'}</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <View style={[styles.inputCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <View style={styles.cardHeader}>
               <FileText size={18} color="#7C3AED" />
               <Text style={[styles.cardTitle, { color: subText }]}>NEURAL INPUT</Text>
            </View>
            <TextInput
              style={[styles.textInput, { color: textColor }]}
              placeholder="Type or paste your data stream here..."
              placeholderTextColor={placeholderColor}
              multiline
              value={text}
              onChangeText={setText}
            />
            <View style={[styles.cardFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.05)' : '#E2E8F0' }]}>
               <Text style={[styles.charCount, { color: charCountColor }]}>{text.length}/500 chars</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <TouchableOpacity 
              activeOpacity={0.8}
              style={[styles.actionBtn, { flex: 1 }, text.length < 3 && styles.btnDisabled]}
              onPress={handleAnalysis}
              disabled={isAnalyzing || text.length < 3}
            >
              <LinearGradient 
                colors={text.length < 3 ? ['#334155', '#1E293B'] : ['#7C3AED', '#4F46E5']} 
                style={styles.gradientBtn}
              >
                {isAnalyzing ? <ActivityIndicator color="#fff" /> : (
                  <View style={styles.btnContent}>
                     <Send size={18} color="#fff" style={{ marginRight: 8 }} />
                     <Text style={styles.btnText}>{result ? 'RE-ANALYZE' : 'INITIATE EXTRACTION'}</Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {result && (
              <TouchableOpacity 
                activeOpacity={0.8}
                style={[styles.actionBtn, { flex: 0.8, marginLeft: 15 }]}
                onPress={handleReset}
              >
                <View style={[styles.gradientBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#E2E8F0', borderWidth: 1, borderColor: cardBorder }]}>
                  <View style={styles.btnContent}>
                     <RotateCcw size={18} color={textColor} style={{ marginRight: 8 }} />
                     <Text style={[styles.btnText, { color: textColor }]}>CLEAR</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          </View>

          {/* Result Engine */}
          {result && (
            <View style={[styles.resultEngine, { backgroundColor: resultCardBg, borderColor: cardBorder }]}>
              <View style={styles.resultHeader}>
                <Zap size={20} color="#F59E0B" />
                <Text style={[styles.resultHeaderTitle, { color: subText }]}>ANALYSIS COMPLETE</Text>
              </View>
              
              <View style={styles.emotionDisplay}>
                {getEmotionIcon(result.emotion, getEmotionColor(result.emotion))}
                <Text style={[styles.emotionResult, { color: getEmotionColor(result.emotion), marginTop: 15 }]}>
                  {result.emotion.toUpperCase()}
                </Text>
              </View>

              <View style={styles.metricsContainer}>
                <View style={styles.metricRow}>
                  <Text style={[styles.metricLabel, { color: subText }]}>Confidence Score</Text>
                  <Text style={[styles.metricValue, { color: textColor }]}>{(result.confidence * 100).toFixed(1)}%</Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#E2E8F0' }]}>
                   <View style={[styles.progressFill, { width: `${result.confidence * 100}%`, backgroundColor: getEmotionColor(result.emotion) }]} />
                </View>
              </View>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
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
  header: { paddingTop: 60, alignItems: 'center', marginBottom: 30 },
  brandText: { color: '#fff', fontSize: 12, fontWeight: '900', letterSpacing: 4, opacity: 0.6 },
  statusLabel: { color: '#7C3AED', fontSize: 10, fontWeight: '800', marginTop: 8, letterSpacing: 2 },
  scrollContent: { paddingHorizontal: 25 },
  inputCard: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', minHeight: 250 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  cardTitle: { color: '#94A3B8', fontSize: 10, fontWeight: '800', marginLeft: 10, letterSpacing: 2 },
  textInput: { color: '#fff', fontSize: 18, fontWeight: '500', textAlignVertical: 'top', flex: 1, paddingBottom: 20 },
  cardFooter: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', paddingTop: 15 },
  charCount: { color: 'rgba(255,255,255,0.3)', fontSize: 11, textAlign: 'right', fontWeight: '700' },
  actionBtn: { marginTop: 25, height: 60, borderRadius: 18, overflow: 'hidden', elevation: 10 },
  gradientBtn: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  btnContent: { flexDirection: 'row', alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '900', letterSpacing: 1 },
  btnDisabled: { opacity: 0.5 },
  resultEngine: { marginTop: 40, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 32, padding: 30, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  resultHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  resultHeaderTitle: { color: '#94A3B8', fontSize: 10, fontWeight: '900', marginLeft: 10, letterSpacing: 3 },
  emotionDisplay: { alignItems: 'center', marginVertical: 15 },
  emotionResult: { fontSize: 42, fontWeight: '900', textAlign: 'center', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.15)', textShadowOffset: {width: 0, height: 4}, textShadowRadius: 10 },
  metricsContainer: { width: '100%' },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  metricLabel: { color: '#64748B', fontSize: 12, fontWeight: '700' },
  metricValue: { color: '#fff', fontSize: 12, fontWeight: '900' },
  progressTrack: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%' },
});
