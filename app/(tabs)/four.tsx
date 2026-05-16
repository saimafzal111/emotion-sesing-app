import React from 'react';
import {
  Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FileText, Mic, Trash2, Activity, Smile, Frown, Wind, Sparkles, AlertCircle, Zap } from 'lucide-react-native';
import { useThemeContext } from '@/components/ThemeContext';
import { useEmotionContext, EmotionRecord } from '@/components/EmotionContext';

const { width } = Dimensions.get('window');

const getEmotionColor = (emotion: string) => {
  const map: any = { happy: '#F59E0B', sad: '#3B82F6', angry: '#EF4444', neutral: '#10B981', fear: '#8B5CF6', surprise: '#EC4899', disgust: '#14B8A6' };
  return map[emotion.toLowerCase()] || '#8B5CF6';
};

const getCategoryColor = (category: string) => {
  if (category === 'positive') return '#10B981';
  if (category === 'negative') return '#EF4444';
  return '#8B5CF6';
};

const getEmotionIcon = (emotion: string, color: string, size = 20) => {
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

const formatDate = (ts: number) => {
  const d = new Date(ts);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatTime = (ts: number) => {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

// Group records by date
const groupByDate = (records: EmotionRecord[]) => {
  const groups: Record<string, EmotionRecord[]> = {};
  [...records].reverse().forEach((r) => {
    const key = formatDate(r.timestamp);
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  });
  return groups;
};

export default function HistoryScreen() {
  const { theme } = useThemeContext();
  const { history, clearHistory } = useEmotionContext();
  const isDark = theme === 'dark';

  const gradientColors = isDark ? ['#0F172A', '#1E293B', '#020617'] as const : ['#F8FAFC', '#F1F5F9', '#E2E8F0'] as const;
  const textColor = isDark ? '#fff' : '#0F172A';
  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : '#fff';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0';
  const subText = isDark ? '#94A3B8' : '#64748B';

  const grouped = groupByDate(history);
  const hasHistory = history.length > 0;

  return (
    <LinearGradient colors={gradientColors} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: textColor }]}>Emotion History</Text>
          <Text style={styles.subtitle}>{hasHistory ? `${history.length} RECORDS LOGGED` : 'NO DATA YET'}</Text>
        </View>
        {hasHistory && (
          <TouchableOpacity onPress={clearHistory} style={[styles.clearBtn, { borderColor: cardBorder }]}>
            <Trash2 size={18} color="#EF4444" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {!hasHistory ? (
          <View style={styles.emptyState}>
            <Activity size={64} color={subText} style={{ opacity: 0.4 }} />
            <Text style={[styles.emptyTitle, { color: textColor }]}>No History Yet</Text>
            <Text style={[styles.emptyDesc, { color: subText }]}>Run a text or voice analysis to start building your emotional profile.</Text>
          </View>
        ) : (
          Object.entries(grouped).map(([date, records]) => (
            <View key={date}>
              {/* Date Group Header */}
              <View style={styles.dateHeader}>
                <Text style={[styles.dateLabel, { color: subText }]}>{date}</Text>
                <View style={[styles.dateLine, { backgroundColor: cardBorder }]} />
              </View>

              {/* Records for this date */}
              {records.map((record) => {
                const emotionColor = getEmotionColor(record.emotion);
                const catColor = getCategoryColor(record.category);
                return (
                  <View key={record.id} style={[styles.recordCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                    {/* Left: colored stripe */}
                    <View style={[styles.stripe, { backgroundColor: emotionColor }]} />

                    {/* Icon */}
                    <View style={[styles.iconBox, { backgroundColor: emotionColor + '20' }]}>
                      {getEmotionIcon(record.emotion, emotionColor)}
                    </View>

                    {/* Content */}
                    <View style={styles.recordContent}>
                      <Text style={[styles.emotionName, { color: textColor }]}>{record.emotion.toUpperCase()}</Text>
                      <View style={styles.tagRow}>
                        <View style={[styles.categoryTag, { backgroundColor: catColor + '20' }]}>
                          <Text style={[styles.categoryText, { color: catColor }]}>{record.category.toUpperCase()}</Text>
                        </View>
                        <View style={[styles.sourceTag, { backgroundColor: cardBorder }]}>
                          {record.source === 'voice'
                            ? <Mic size={10} color={subText} />
                            : <FileText size={10} color={subText} />}
                          <Text style={[styles.sourceText, { color: subText }]}>{record.source === 'voice' ? 'Voice' : 'Text'}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Time */}
                    <Text style={[styles.timeText, { color: subText }]}>{formatTime(record.timestamp)}</Text>
                  </View>
                );
              })}
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 60, paddingHorizontal: 25, paddingBottom: 15, flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '900', letterSpacing: 0.5 },
  subtitle: { fontSize: 10, fontWeight: '800', color: '#8B5CF6', marginTop: 4, letterSpacing: 2 },
  clearBtn: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingHorizontal: 25, paddingTop: 10 },
  emptyState: { alignItems: 'center', marginTop: 80, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 22, fontWeight: '500' },
  dateHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 25, marginBottom: 12 },
  dateLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginRight: 12 },
  dateLine: { flex: 1, height: 1 },
  recordCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, marginBottom: 10, overflow: 'hidden' },
  stripe: { width: 4, alignSelf: 'stretch' },
  iconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', margin: 12 },
  recordContent: { flex: 1 },
  emotionName: { fontSize: 14, fontWeight: '800', marginBottom: 5 },
  tagRow: { flexDirection: 'row', gap: 6 },
  categoryTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  categoryText: { fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sourceTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, gap: 4 },
  sourceText: { fontSize: 9, fontWeight: '700' },
  timeText: { fontSize: 11, fontWeight: '700', marginRight: 14 },
});
