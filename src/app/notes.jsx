import { useEffect, useMemo, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TouchableWithoutFeedback, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, BackToDashboard, Card, InputField, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { loadUserData, saveUserData } from '../services/firestoreStorage';
import { validateInput } from '../services/validation';

export default function NotesScreen() {
  const checkingAuth = useRequireAuth();
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    async function loadNotes() {
      try {
        const saved = await loadUserData('notes', []);
        setNotes(saved);
      } catch (error) {
        console.error('Failed to load notes:', error);
        setNotes([]);
      }
    }

    loadNotes();
  }, []);

  async function persistNotes(data) {
    try {
      await saveUserData('notes', data);
    } catch (error) {
      console.error('Failed to save notes:', error);
      alert('Failed to save. Please try again.');
    }
  }

  function resetForm() {
    setTitle('');
    setContent('');
    setEditingId(null);
    setShowForm(false);
  }

  function handleAddOrUpdate() {
    const titleValidation = validateInput.required(title, 1, 100);
    if (!titleValidation.valid) {
      alert(titleValidation.message);
      return;
    }

    const newNote = {
      id: editingId || Date.now().toString(),
      title: validateInput.text(title, 100),
      content: validateInput.text(content, 5000),
    };

    if (editingId) {
      const updated = notes.map((note) => (note.id === editingId ? newNote : note));
      setNotes(updated);
      persistNotes(updated);
    } else {
      const updated = [newNote, ...notes];
      setNotes(updated);
      persistNotes(updated);
    }

    resetForm();
  }

  function handleEdit(note) {
    setTitle(note.title);
    setContent(note.content);
    setEditingId(note.id);
    setShowForm(true);
  }

  function handleDelete(id) {
    const updated = notes.filter((note) => note.id !== id);
    setNotes(updated);
    persistNotes(updated);
  }

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const search = query.toLowerCase();
      return note.title.toLowerCase().includes(search) || note.content.toLowerCase().includes(search);
    });
  }, [notes, query]);
  if (checkingAuth) return null;

  return (
    <View style={{ flex: 1 }}>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.page}>
            <View style={styles.headerRowFull}>
              <BackToDashboard />
              <SectionHeader title="Notes" subtitle="Write and search quick-study notes." style={{ marginBottom: 0, marginLeft: 8 }} />
            </View>
            {showForm || editingId ? (
              <Card style={styles.card}>
                <Text style={styles.sectionText}>Capture important study ideas, lecture notes, or review prompts.</Text>
                <InputField label="Note title" value={title} onChangeText={setTitle} placeholder="Title" />
                <InputField label="Content" value={content} onChangeText={setContent} placeholder="Write your note" multiline />
                <View style={styles.formButtonRow}>
                  <AppButton label={editingId ? 'Update Note' : 'Save Note'} onPress={handleAddOrUpdate} color="#16A34A" />
                  <AppButton label="Cancel" onPress={resetForm} color="#64748B" />
                </View>
              </Card>
            ) : (
              <View style={styles.listHeaderRow}>
                <Text style={styles.listHeading}>Saved notes</Text>
                <Pressable style={styles.addCircleButton} onPress={() => setShowForm(true)}>
                  <Text style={styles.addButtonText}>Add</Text>
                </Pressable>
              </View>
            )}

            {!showForm && !editingId ? null : <Text style={styles.listHeading}>Saved notes</Text>}
            <InputField label="Search notes" value={query} onChangeText={setQuery} placeholder="Search by title or content" />
            <FlatList
              data={filteredNotes}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              ListEmptyComponent={<Text style={styles.emptyText}>No matching notes yet.</Text>}
              renderItem={({ item }) => (
                <Card style={styles.noteCard}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.noteContent}>{item.content || 'No details added.'}</Text>
                  <View style={styles.rowButtons}>
                    <AppButton label="Edit" onPress={() => handleEdit(item)} color="#2563EB" />
                    <AppButton label="Delete" onPress={() => handleDelete(item.id)} color="#DC2626" />
                  </View>
                </Card>
              )}
            />
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: 5,
    paddingVertical: 10,
    paddingBottom: 10,
    backgroundColor: '#F8FAFC',
  },
  headerRowFull: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 0,
  },
  card: {
    marginBottom: 18,
    padding: -10,
  },
  sectionText: {
    color: '#475569',
    lineHeight: 22,
    marginBottom: 10,
  },
  listHeading: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginVertical: 12,
  },
  list: {
    paddingBottom: 140,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  addCircleButton: {
    minWidth: 110,
    height: 42,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: '#2563EB',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  formButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 16,
    marginTop: 12,
  },
  noteCard: {
    marginBottom: 14,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  noteContent: {
    marginTop: 8,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 10,
  },
  rowButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
});
