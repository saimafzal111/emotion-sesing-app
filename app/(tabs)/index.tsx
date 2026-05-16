import { FileText, LayoutGrid, Mic, Zap, Target, BarChart2, Sun, Moon } from 'lucide-react-native';
import React from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Circle, Svg, Path, Line } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useThemeContext } from '@/components/ThemeContext';
import { useEmotionContext } from '@/components/EmotionContext';

const { width } = Dimensions.get('window');

export default function HomePremium() {
  const router = useRouter();
  const { theme, toggleTheme } = useThemeContext();
  const { history } = useEmotionContext();
  const isDark = theme === 'dark';

  const gradientColors = isDark ? ['#0F172A', '#1E293B', '#020617'] as const : ['#F8FAFC', '#F1F5F9', '#E2E8F0'] as const;
  const textColor = isDark ? '#fff' : '#0F172A';
  const cardBg = isDark ? 'rgba(255,255,255,0.06)' : '#fff';
  const cardBorder = isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0';
  const subText = isDark ? '#94A3B8' : '#64748B';

  const isToday = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  const todaysHistory = history.filter(h => isToday(h.timestamp));

  const total = todaysHistory.length;
  const posCount = todaysHistory.filter(h => h.category === 'positive').length;
  const neuCount = todaysHistory.filter(h => h.category === 'neutral').length;
  const negCount = todaysHistory.filter(h => h.category === 'negative').length;

  const posPct = total > 0 ? Math.round((posCount / total) * 100) : 0;
  const neuPct = total > 0 ? Math.round((neuCount / total) * 100) : 0;
  const negPct = total > 0 ? Math.round((negCount / total) * 100) : 0;

  const generatePathForWidth = (chartWidth: number) => {
    if (todaysHistory.length < 2) {
      return `M0,40 L${chartWidth},40`;
    }
    const step = chartWidth / (todaysHistory.length - 1);
    const getVal = (cat: string) => cat === 'positive' ? 10 : cat === 'neutral' ? 40 : 70;
    
    let d = `M0,${getVal(todaysHistory[0].category)}`;
    for (let i = 1; i < todaysHistory.length; i++) {
      const x = i * step;
      const y = getVal(todaysHistory[i].category);
      const prevX = (i - 1) * step;
      const prevY = getVal(todaysHistory[i - 1].category);
      d += ` C${prevX + step / 2},${prevY} ${prevX + step / 2},${y} ${x},${y}`;
    }
    return d;
  };

  return (
    <LinearGradient colors={gradientColors} style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.headerTopRow}>
          <Text style={[styles.logoText, { color: textColor }]}>Emotion Sensing AI</Text>
          <TouchableOpacity onPress={toggleTheme} style={styles.themeToggle}>
            {isDark ? <Sun color={textColor} size={24} /> : <Moon color={textColor} size={24} />}
          </TouchableOpacity>
        </View>
        <Text style={styles.statusLabel}>NEURAL NETWORK ACTIVE</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Current State Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Neural Overview</Text>
          <Text style={styles.liveSync}>LIVE BIOMETRICS</Text>
        </View>

        <View style={[styles.stateCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <View style={styles.gaugesRow}>
            <CircularProgress percentage={posPct} label="POSITIVE" color="#10B981" isDark={isDark} textColor={textColor} subText={subText} />
            <CircularProgress percentage={neuPct} label="NEUTRAL" color="#8B5CF6" isDark={isDark} textColor={textColor} subText={subText} />
            <CircularProgress percentage={negPct} label="NEGATIVE" color="#EF4444" isDark={isDark} textColor={textColor} subText={subText} />
          </View>
          
          <View style={styles.tipBox}>
            <Zap size={18} color="#8B5CF6" />
            <Text style={styles.tipText}>
              {total === 0 ? 'No data yet. Run an analysis to see insights.' 
                : posPct >= negPct ? 'Neural state is leaning positive. Optimal resonance.' 
                : 'Neural state indicates higher stress. Rest recommended.'}
            </Text>
          </View>
        </View>

        {/* Action Lab Cards */}
        <View style={styles.labsRow}>
          <LabCard 
            title="Text Lab" 
            desc="Sentiment Extraction" 
            icon={<FileText size={28} color="#fff" />} 
            color="#4F46E5" 
            onPress={() => router.push('/two')}
            textColor={textColor}
            subText={subText}
            cardBg={cardBg}
            cardBorder={cardBorder}
          />
          <LabCard 
            title="Voice Lab" 
            desc="Vocal Diagnostics" 
            icon={<Mic size={28} color="#fff" />} 
            color="#7C3AED" 
            onPress={() => router.push('/three')}
            textColor={textColor}
            subText={subText}
            cardBg={cardBg}
            cardBorder={cardBorder}
          />
        </View>

        {/* Pulse Visualizer */}
        <Text style={[styles.sectionTitle, { color: textColor, marginTop: 25 }]}>Daily Resonance</Text>
        <View style={[styles.pulseCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <View style={styles.pulseHeader}>
             <Text style={styles.pulseTag}>{history.length > 0 ? 'LIVE ANALYSIS HISTORY' : 'AWAITING DATA'}</Text>
          </View>
          
          <View style={styles.chartContainer}>
            {/* Axis Labels */}
            <View style={styles.axisLabels}>
              <Text style={styles.axisText}>POS</Text>
              <Text style={styles.axisText}>NEU</Text>
              <Text style={styles.axisText}>NEG</Text>
            </View>

            <Svg height="80" width={width - 120}>
              {/* Horizontal Guide Lines */}
              <Line x1="0" y1="10" x2={width - 120} y2="10" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} strokeDasharray="4,4" />
              <Line x1="0" y1="40" x2={width - 120} y2="40" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} strokeDasharray="4,4" />
              <Line x1="0" y1="70" x2={width - 120} y2="70" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} strokeDasharray="4,4" />
              
              <Path
                d={generatePathForWidth(width - 120)}
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="3"
              />
            </Svg>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </LinearGradient>
  );
}

// --- Components ---

function CircularProgress({ percentage, label, color, isDark, textColor, subText }: any) {
  return (
    <View style={styles.gaugeContainer}>
      <Svg height="85" width="85" viewBox="0 0 100 100">
        <Circle cx="50" cy="50" r="42" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} strokeWidth="6" fill="none" />
        <Circle 
          cx="50" cy="50" r="42" stroke={color} strokeWidth="6" fill="none"
          strokeDasharray={`${percentage * 2.64}, 264`}
          strokeLinecap="round"
        />
      </Svg>
      <View style={styles.gaugeOverlay}>
        <Text style={[styles.gaugePercent, { color: textColor }]}>{percentage}%</Text>
      </View>
      <Text style={[styles.gaugeLabel, { color: subText }]}>{label}</Text>
    </View>
  );
}

function LabCard({ title, desc, icon, color, onPress, textColor, subText, cardBg, cardBorder }: any) {
  return (
    <TouchableOpacity style={[styles.labCard, { backgroundColor: cardBg, borderColor: cardBorder }]} onPress={onPress} activeOpacity={0.8}>
      <LinearGradient colors={[color, color + 'CC']} style={styles.labIconContainer}>
        {icon}
      </LinearGradient>
      <Text style={[styles.labTitle, { color: textColor }]}>{title}</Text>
      <Text style={[styles.labDesc, { color: subText }]}>{desc}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerContainer: { paddingTop: 60, marginBottom: 15, paddingHorizontal: 25 },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logoText: { fontSize: 22, fontWeight: '900', color: '#fff', letterSpacing: 1 },
  statusLabel: { color: '#8B5CF6', fontSize: 10, fontWeight: '800', marginTop: 4, letterSpacing: 2 },
  themeToggle: { padding: 4 },
  scrollContent: { paddingHorizontal: 25 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 30, marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  liveSync: { fontSize: 10, fontWeight: '700', color: '#10B981', letterSpacing: 1 },
  stateCard: { borderRadius: 32, padding: 25, borderWidth: 1 },
  gaugesRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 25, backgroundColor: 'transparent' },
  gaugeContainer: { alignItems: 'center' },
  gaugeOverlay: { position: 'absolute', top: 28, width: 85, alignItems: 'center' },
  gaugePercent: { fontSize: 18, fontWeight: '900' },
  gaugeLabel: { fontSize: 9, fontWeight: '800', color: '#94A3B8', marginTop: 12, letterSpacing: 1 },
  tipBox: { flexDirection: 'row', backgroundColor: 'rgba(139, 92, 246, 0.1)', padding: 15, borderRadius: 16, alignItems: 'center' },
  tipText: { color: '#A78BFA', fontSize: 12, fontWeight: '600', marginLeft: 12, flex: 1 },
  labsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 25 },
  labCard: { width: '48%', borderRadius: 28, padding: 20, borderWidth: 1 },
  labIconContainer: { width: 50, height: 50, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  labTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 5 },
  labDesc: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },
  pulseCard: { borderRadius: 32, padding: 25, marginTop: 10, borderWidth: 1 },
  pulseHeader: { alignItems: 'flex-end', marginBottom: 15 },
  pulseTag: { fontSize: 9, fontWeight: '900', color: '#8B5CF6', letterSpacing: 1 },
  chartContainer: { flexDirection: 'row', alignItems: 'center' },
  axisLabels: { 
    height: 80, 
    justifyContent: 'space-between', 
    marginRight: 12, 
    paddingVertical: 5, // Centers labels precisely on the 10, 40, 70 lines
  },
  axisText: { fontSize: 7, fontWeight: '900', color: '#94A3B8', opacity: 0.8 },
});
