import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { AppButton, Card, InputField, SectionHeader } from '../../components/ui';
import { createAssignment } from '../../services/assignments';
import { auth } from '../../services/firebase';

export default function CreateAssignment() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [assignmentFile, setAssignmentFile] = useState(null);
  const [showDateOptions, setShowDateOptions] = useState(false);
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [loading, setLoading] = useState(false);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const formatDisplayDate = (isoDate) => {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return `${monthNames[date.getMonth()]},${date.getDate()},${date.getFullYear()}`;
  };

  const formatIsoDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getMonthCalendar = (monthDate) => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const start = new Date(firstOfMonth);
    start.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());

    const weeks = [];
    for (let week = 0; week < 6; week += 1) {
      const days = [];
      for (let day = 0; day < 7; day += 1) {
        const current = new Date(start);
        current.setDate(start.getDate() + week * 7 + day);
        days.push({
          date: current,
          iso: formatIsoDate(current),
          inMonth: current.getMonth() === month,
        });
      }
      weeks.push(days);
    }

    return weeks;
  };

  const calendarGrid = useMemo(() => getMonthCalendar(calendarDate), [calendarDate]);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const payload = await createAssignment({
        title: title.trim(),
        description: description.trim(),
        subject: subject.trim() || null,
        dueDate: dueDate || null,
        priority,
        teacherId: auth.currentUser?.uid || null,
        file: assignmentFile,
      });
      router.replace(`/assignments/${payload.id}`);
    } catch (err) {
      console.warn('createAssignment failed', err);
    } finally {
      setLoading(false);
    }
  };

  async function pickAssignmentFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (res.type === 'success') {
        let blob = null;
        try {
          const response = await fetch(res.uri);
          blob = await response.blob();
        } catch (err) {
          console.warn('Failed to fetch assignment file blob', err);
        }
        setAssignmentFile({ name: res.name, uri: res.uri, size: res.size, blob });
      }
    } catch (err) {
      console.warn('DocumentPicker error', err);
    }
  }

  const handleRemoveFile = () => {
    Alert.alert(
      'Remove Attachment',
      'Are you sure you want to remove this attachment?',
      [
        { text: 'Cancel', onPress: () => {} },
        { text: 'Remove', onPress: () => setAssignmentFile(null), style: 'destructive' },
      ]
    );
  };

  return (
    <ScrollView>
      <View style={{ padding: 18 }}>
      <SectionHeader title="Create Assignment" subtitle="Add a new assignment" />
      <Card>
        <InputField label="Title" value={title} onChangeText={setTitle} placeholder="Homework 1" />
        <InputField label="Subject" value={subject} onChangeText={setSubject} placeholder="e.g. Math" />
        <InputField label="Description" value={description} onChangeText={setDescription} placeholder="Details and instructions" multiline />

        <View style={{ marginBottom: 14 }}>
          <Text style={{ color: '#374151', marginBottom: 6, fontSize: 14, fontWeight: '600' }}>Due Date</Text>
          <Pressable
            style={({ pressed }) => ([
              { backgroundColor: '#E0F2FE', borderColor: '#BAE6FD', borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
              showDateOptions && { borderColor: '#2563EB', backgroundColor: '#DBEAFE' },
              pressed && { opacity: 0.9 },
            ])}
            onPress={() => setShowDateOptions((prev) => !prev)}
          >
            <Text style={{ color: dueDate ? '#0F172A' : '#64748B', fontSize: 16 }}>{dueDate ? formatDisplayDate(dueDate) : 'Select a due date'}</Text>
          </Pressable>
          {showDateOptions ? (
            <View style={{ marginTop: 8, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#EFF6FF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
                <Pressable onPress={() => setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}>
                  <Text style={{ fontSize: 20, color: '#2563EB' }}>‹</Text>
                </Pressable>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#1D4ED8' }}>{`${monthNames[calendarDate.getMonth()]} ${calendarDate.getFullYear()}`}</Text>
                <Pressable onPress={() => setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}>
                  <Text style={{ fontSize: 20, color: '#2563EB' }}>›</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 6 }}>
                {weekdayNames.map((weekday) => (
                  <Text key={weekday} style={{ width: 34, textAlign: 'center', color: '#64748B', fontSize: 12, fontWeight: '700' }}>{weekday}</Text>
                ))}
              </View>
              {calendarGrid.map((week, weekIndex) => (
                <View key={weekIndex} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 6 }}>
                  {week.map((day) => {
                    const isSelected = day.iso === dueDate;
                    const todayIso = formatIsoDate(new Date());
                    const isPast = day.iso < todayIso;
                    return (
                      <Pressable
                        key={day.iso}
                        disabled={!day.inMonth || isPast}
                        style={[
                          { width: 34, height: 34, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginVertical: 4 },
                          !day.inMonth && { opacity: 0.45 },
                          isSelected && { backgroundColor: '#2563EB' },
                          isPast && { opacity: 0.35 },
                        ]}
                        onPress={() => {
                          setDueDate(day.iso);
                          setShowDateOptions(false);
                          setCalendarDate(new Date(day.iso));
                        }}
                      >
                        <Text style={[
                          { color: '#0F172A', fontSize: 14 },
                          !day.inMonth && { color: '#94A3B8' },
                          isSelected && { color: '#FFFFFF', fontWeight: '700' },
                          isPast && { color: '#94A3B8' },
                        ]}>{day.date.getDate()}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          ) : null}
        </View>
          <Text style={{ color: '#374151', marginBottom: 6, fontSize: 14, fontWeight: '600' }}>Attachment (optional)</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <AppButton label={assignmentFile ? `Attached: ${assignmentFile.name}` : 'Attach File'} onPress={pickAssignmentFile} color={assignmentFile ? '#16A34A' : '#2563EB'} />
            {assignmentFile ? (
              <AppButton label="Remove" color="#64748B" onPress={handleRemoveFile} />
            ) : null}
          </View>
          {assignmentFile ? <Text style={{ color: '#475569', marginTop: 8 }}>{assignmentFile.name}</Text> : null}

        <View style={{ marginBottom: 12 }}>
          <Text style={{ color: '#374151', marginBottom: 6, fontSize: 14, fontWeight: '600' }}>Priority</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            {['High', 'Medium', 'Low'].map((opt) => {
              const selected = opt === priority;
              const getPriorityColor = (o) => (o === 'High' ? '#DC2626' : o === 'Medium' ? '#2563EB' : '#16A34A');
              const bg = selected ? getPriorityColor(opt) : '#F8FAFC';
              const textColor = selected ? '#FFFFFF' : '#0F172A';
              return (
                <AppButton
                  key={opt}
                  label={opt}
                  onPress={() => setPriority(opt)}
                  color={selected ? bg : '#F8FAFC'}
                  textColor={textColor}
                />
              );
            })}
          </View>
        </View>

        <AppButton label="Create" onPress={handleCreate} disabled={!title.trim() || loading} />
      </Card>
    </View>
    </ScrollView>
  );
}
