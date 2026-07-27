import React, { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

type Task = {
  id: string;
  text: string;
  completed: boolean;
};

const STORAGE_KEY = '@todo_app_tasks';

// Web fallback using localStorage when AsyncStorage is not available
const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
      return;
    }
    return AsyncStorage.setItem(key, value);
  },
};

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const stored = await storage.getItem(STORAGE_KEY);
        console.log('Loading tasks from storage:', stored);
        if (stored) {
          const parsed = JSON.parse(stored) as Task[];
          setTasks(parsed);
        }
      } catch (error) {
        console.warn('Could not load tasks', error);
      } finally {
        setIsReady(true);
      }
    };

    loadTasks();
  }, []);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    console.log('Saving tasks to storage:', tasks);
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks)).catch((error) => {
      console.warn('Could not save tasks', error);
    });
  }, [tasks, isReady]);

  const pendingCount = useMemo(() => tasks.filter((task) => !task.completed).length, [tasks]);

  const addTask = () => {
    const value = draft.trim();
    if (!value) {
      return;
    }

    const task: Task = {
      id: Date.now().toString(),
      text: value,
      completed: false,
    };

    setTasks((current) => [task, ...current]);
    setDraft('');
  };

  const toggleTask = (id: string) => {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task))
    );
  };

  const startEditing = (task: Task) => {
    setEditingId(task.id);
    setEditingText(task.text);
  };

  const saveEdit = (id: string) => {
    const value = editingText.trim();
    if (!value) {
      return;
    }

    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, text: value } : task))
    );
    setEditingId(null);
    setEditingText('');
  };

  const deleteTask = (id: string) => {
    setTasks((current) => current.filter((task) => task.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditingText('');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.card}>
        <Text style={styles.title}>My Todo List</Text>
        <Text style={styles.subtitle}>Stay organised and keep your tasks saved locally.</Text>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Add a task"
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={addTask}
            returnKeyType="done"
          />
          <Pressable style={styles.addButton} onPress={addTask}>
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>{pendingCount} pending</Text>
          <Text style={styles.summaryText}>{tasks.length} total</Text>
        </View>

        {tasks.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateEmoji}>✨</Text>
            <Text style={styles.emptyStateTitle}>No tasks yet</Text>
            <Text style={styles.emptyStateText}>Add your first task and it will stay here after restart.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {tasks.map((task) => (
              <View key={task.id} style={styles.taskItem}>
                <Pressable style={styles.taskMain} onPress={() => toggleTask(task.id)}>
                  <View style={[styles.checkbox, task.completed && styles.checkboxChecked]}>
                    {task.completed ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>

                  {editingId === task.id ? (
                    <TextInput
                      style={[styles.taskText, styles.editInput]}
                      value={editingText}
                      onChangeText={setEditingText}
                      onSubmitEditing={() => saveEdit(task.id)}
                      autoFocus
                    />
                  ) : (
                    <Text style={[styles.taskText, task.completed && styles.completedText]}>
                      {task.text}
                    </Text>
                  )}
                </Pressable>

                <View style={styles.taskActions}>
                  {editingId === task.id ? (
                    <Pressable style={styles.actionButton} onPress={() => saveEdit(task.id)}>
                      <Text style={styles.actionButtonText}>Save</Text>
                    </Pressable>
                  ) : (
                    <Pressable style={styles.actionButton} onPress={() => startEditing(task)}>
                      <Text style={styles.actionButtonText}>Edit</Text>
                    </Pressable>
                  )}
                  <Pressable style={[styles.actionButton, styles.deleteButton]} onPress={() => deleteTask(task.id)}>
                    <Text style={styles.actionButtonText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f7ff',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 24,
  },
  card: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#f8fafc',
  },
  addButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  summaryText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyStateEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  list: {
    gap: 10,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  taskMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#94a3b8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  taskText: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#94a3b8',
  },
  editInput: {
    borderWidth: 1,
    borderColor: '#93c5fd',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  taskActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  deleteButton: {
    backgroundColor: '#fee2e2',
  },
  actionButtonText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
  },
});
