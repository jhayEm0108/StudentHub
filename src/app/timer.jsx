import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, BackToDashboard, Card, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { loadUserData, saveUserData } from '../services/firestoreStorage';
const STUDY_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const DURATION_MINUTES = Array.from({ length: 60 }, (_, i) => String(i + 1).padStart(2, '0'));
const TIME_ITEM_HEIGHT = 44;
const TIME_LIST_HEIGHT = TIME_ITEM_HEIGHT * 3;

export default function TimerScreen() {
  const checkingAuth = useRequireAuth();
  const [studyMinutes, setStudyMinutes] = useState('25');

  const parseMinutes = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };

  const studyDurationSeconds = parseMinutes(studyMinutes, 25) * 60;

  const [secondsLeft, setSecondsLeft] = useState(studyDurationSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState('Study');
  const [timerSessions, setTimerSessions] = useState([]);
  const [showDurationEditor, setShowDurationEditor] = useState(false);
  const [activeDurationPicker, setActiveDurationPicker] = useState(null);
  const [timeUp, setTimeUp] = useState(false);
  const sessions = timerSessions.length;

  useEffect(() => {
    async function loadSessions() {
      try {
        const saved = await loadUserData('timerSessions', []);
        setTimerSessions(saved);
      } catch (error) {
        console.error('Failed to load timer sessions:', error);
        setTimerSessions([]);
      }
    }

    loadSessions();
  }, []);

  useEffect(() => {
    let interval;

    if (isRunning) {
      interval = setInterval(() => {
        setSecondsLeft((current) => current - 1);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (isRunning) return;

    if (mode === 'Study') {
      setSecondsLeft(studyDurationSeconds);
    } else {
      setSecondsLeft(BREAK_SECONDS);
    }
  }, [studyDurationSeconds, mode, isRunning]);

  useEffect(() => {
    if (secondsLeft > 0) return;

    const nextMode = mode === 'Study' ? 'Break' : 'Study';
    const t = setTimeout(() => {
      if (Vibration && typeof Vibration.vibrate === 'function') {
        Vibration.vibrate([200, 100, 200]);
      } else if (Alert && typeof Alert.alert === 'function') {
        Alert.alert('Time is up!', 'Your study session has ended.');
      }

      setTimeUp(true);
      setTimeout(() => setTimeUp(false), 3000);
      setMode(nextMode);
      setSecondsLeft(nextMode === 'Study' ? studyDurationSeconds : BREAK_SECONDS);
      setIsRunning(false);

      if (mode === 'Study') {
        (async () => {
          const sessionItem = { id: Date.now().toString(), completedAt: new Date().toISOString() };
          const updated = [...timerSessions, sessionItem];
          setTimerSessions(updated);
          try {
            await saveUserData('timerSessions', updated);
          } catch (error) {
            console.error('Failed to save timer session:', error);
          }
        })();
      }
    }, 0);

    return () => clearTimeout(t);
  }, [secondsLeft, mode, timerSessions]);

  function formatTime(totalSeconds) {
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  function handleStartPause() {
    setIsRunning((current) => !current);
  }

  function handleReset() {
    setSecondsLeft(mode === 'Study' ? studyDurationSeconds : BREAK_SECONDS);
    setIsRunning(false);
  }

  if (checkingAuth) return null;

  return (
    <View style={styles.page}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <BackToDashboard />
        <SectionHeader title="Study Timer" subtitle="Use a Pomodoro rhythm for focused study sessions." style={{ marginBottom: 0, marginLeft: 8 }} />
      </View>
      {showDurationEditor ? (
        <Card style={styles.card}>
          <Text style={styles.inputLabel}>Study duration</Text>
          <Pressable
            style={[styles.selectInput, activeDurationPicker === 'study' && styles.selectInputActive]}
            onPress={() => setActiveDurationPicker(activeDurationPicker === 'study' ? null : 'study')}
          >
            <Text style={styles.selectInputText}>{studyMinutes} min</Text>
            <Text style={styles.selectInputText}>{activeDurationPicker === 'study' ? '▲' : '▼'}</Text>
          </Pressable>
          {activeDurationPicker === 'study' ? (
            <View style={styles.timeOptionsContainer}>
              <View style={styles.timePanel}>
                <Text style={styles.timePanelLabel}>Select study duration</Text>
                <ScrollView
                  style={[styles.timeColumnList, { height: TIME_LIST_HEIGHT }]}
                  contentContainerStyle={{ paddingVertical: (TIME_LIST_HEIGHT - TIME_ITEM_HEIGHT) / 2 }}
                  nestedScrollEnabled
                  snapToInterval={TIME_ITEM_HEIGHT}
                  decelerationRate="fast"
                  showsVerticalScrollIndicator={false}
                >
                  {DURATION_MINUTES.map((minute) => {
                    const selected = studyMinutes === minute;
                    return (
                      <Pressable
                        key={`study-${minute}`}
                        style={[styles.timeOption, selected && styles.timeOptionSelected]}
                        onPress={() => setStudyMinutes(minute)}
                      >
                        <Text style={[styles.timeOptionText, selected && styles.timeOptionTextSelected]}>{minute}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <View style={styles.formButtonRow}>
                  <AppButton
                    label="Done"
                    onPress={() => {
                      setActiveDurationPicker(null);
                      setShowDurationEditor(false);
                    }}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </Card>
      ) : null}
      <Card style={styles.card}>
        <Text style={styles.timerMode}>{mode} time</Text>
        <Text style={styles.timerValue}>{formatTime(secondsLeft)}</Text>
        {timeUp ? <Text style={styles.timeUpText}>Time's up!</Text> : null}
        <Text style={styles.timerSubtitle}>Complete {parseMinutes(studyMinutes, 25)} minutes of study.</Text>
        <View style={styles.buttonRow}>
          <AppButton
            label={showDurationEditor ? 'Close' : 'Edit'}
            onPress={() => setShowDurationEditor((current) => {
              if (current) {
                setActiveDurationPicker(null);
              }
              return !current;
            })}
            color="#2563EB"
            style={styles.buttonInline}
          />
          <AppButton label={isRunning ? 'Pause' : 'Start'} onPress={handleStartPause} color="#F59E0B" style={styles.buttonInline} />
          <AppButton label="Reset" onPress={handleReset} color="#64748B" style={styles.buttonInline} />
        </View>
      </Card>
      <Card style={styles.card}>
        <Text style={styles.sessionLabel}>Study sessions completed</Text>
        <Text style={styles.sessionNumber}>{sessions}</Text>
      </Card>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  card: {
    marginBottom: 18,
    alignItems: 'center',
  },
  timerMode: {
    fontSize: 16,
    color: '#475569',
    marginBottom: 4,
    fontWeight: '600',
  },
  timerValue: {
    fontSize: 60,
    color: '#0F172A',
    fontWeight: '800',
  },
  timerSubtitle: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 10,
    marginBottom: 18,
    lineHeight: 20,
  },
  timeUpText: {
    textAlign: 'center',
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 8,
  },
  durationPanel: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    padding: 12,
    marginTop: 8,
  },
  durationColumn: {
    flex: 1,
  },
  durationLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
    textAlign: 'center',
  },
  inputLabel: {
    width: '100%',
    color: '#374151',
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  timeColumnList: {
    maxHeight: 160,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
  },
  timeOption: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: '#F8FAFC',
  },
  timeOptionSelected: {
    backgroundColor: '#2563EB',
  },
  timeOptionText: {
    fontSize: 16,
    color: '#0F172A',
    textAlign: 'center',
  },
  timeOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  selectInputActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  selectInputText: {
    color: '#0F172A',
    fontSize: 16,
  },
  timeOptionsContainer: {
    marginTop: 12,
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  timePanel: {
    padding: 12,
  },
  timePanelLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
    textAlign: 'center',
  },
  formButtonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
  },
  buttonInline: {
    flex: 1,
    marginHorizontal: 4,
  },
  sessionLabel: {
    fontSize: 16,
    color: '#475569',
  },
  sessionNumber: {
    marginTop: 8,
    fontSize: 42,
    fontWeight: '800',
    color: '#0F172A',
  },
});
