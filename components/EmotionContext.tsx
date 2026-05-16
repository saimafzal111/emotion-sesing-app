import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type EmotionCategory = 'positive' | 'neutral' | 'negative';

const STORAGE_KEY = '@emotion_history';

export const categorizeEmotion = (emotion: string): EmotionCategory => {
  const e = emotion.toLowerCase();
  if (['happy', 'surprise', 'joy'].includes(e)) return 'positive';
  if (['sad', 'angry', 'fear', 'disgust'].includes(e)) return 'negative';
  return 'neutral';
};

export interface EmotionRecord {
  id: string;
  emotion: string;
  category: EmotionCategory;
  timestamp: number;
  source: 'text' | 'voice';
}

interface EmotionContextType {
  history: EmotionRecord[];
  addEmotion: (emotion: string, source?: 'text' | 'voice') => void;
  clearHistory: () => void;
  isLoaded: boolean;
}

const EmotionContext = createContext<EmotionContextType>({
  history: [],
  addEmotion: () => {},
  clearHistory: () => {},
  isLoaded: false,
});

export function useEmotionContext() {
  return useContext(EmotionContext);
}

export function EmotionProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<EmotionRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from AsyncStorage on mount
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setHistory(JSON.parse(stored));
        }
      } catch (e) {
        console.error('Failed to load emotion history', e);
      } finally {
        setIsLoaded(true);
      }
    };
    load();
  }, []);

  // Save to AsyncStorage whenever history changes
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(history)).catch(console.error);
  }, [history, isLoaded]);

  const addEmotion = (emotion: string, source: 'text' | 'voice' = 'text') => {
    const newRecord: EmotionRecord = {
      id: Math.random().toString(36).substring(7),
      emotion,
      category: categorizeEmotion(emotion),
      timestamp: Date.now(),
      source,
    };
    setHistory((prev) => [...prev, newRecord]);
  };

  const clearHistory = async () => {
    setHistory([]);
    await AsyncStorage.removeItem(STORAGE_KEY);
  };

  return (
    <EmotionContext.Provider value={{ history, addEmotion, clearHistory, isLoaded }}>
      {children}
    </EmotionContext.Provider>
  );
}
