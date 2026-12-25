import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  AppButton,
  AppCard,
  AppInput,
  EmptyState,
  LoadingState,
  OfflineBanner,
  ScreenHeader,
  StatusBadge,
} from '../components/UI';
import { offlineStore } from '../db/sqliteStore';
import { api } from '../services/api';
import { useAuth } from '../store/AuthContext';
import { Colors, Radii, Spacing, Typography } from '../theme/tokens';
import { Machine, MachineStatus } from '../types/models';
import { formatDate, generateUuid, machineStatusTone, Permissions } from '../utils/helpers';

const STATUS_FILTERS: Array<'all' | MachineStatus> = [
  'all',
  'active',
  'maintenance',
  'breakdown',
  'inactive',
];

export const MachinesScreen: React.FC = () => {
  const { user, isOnline, pendingSyncCount, refreshPendingCount, syncNow } = useAuth();
  const navigation = useNavigation<any>();
  const canManage = Permissions.canManageMachines(user?.role);

  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MachineStatus>('all');

  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Machine | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('General');
  const [location, setLocation] = useState('');
  const [intervalDays, setIntervalDays] = useState('90');
  const [saving, setSaving] = useState(false);

  const loadMachines = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listMachines();
      setMachines(data);
      await offlineStore.saveMachines(data);
    } catch {
      const cached = await offlineStore.getMachines();
      setMachines(cached);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMachines();
    }, [loadMachines])
  );

  const filtered = machines.filter((m) => {
    if (statusFilter !== 'all' && m.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.location && m.location.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const openModal = (machine?: Machine) => {
    if (machine) {
      setEditing(machine);
      setName(machine.name);
      setCode(machine.code);
      setCategory(machine.category);
      setLocation(machine.location || '');
      setIntervalDays(String(machine.service_interval_days));
    } else {
      setEditing(null);
      setName('');
      setCode('');
      setCategory('General');
      setLocation('');
      setIntervalDays('90');
    }
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !code.trim()) {
      Alert.alert('Validation', 'Machine name and code are required.');
      return;
    }
    setSaving(true);
    const payload = {
      name: name.trim(),
      code: code.trim(),
      category: category.trim() || 'General',
      location: location.trim() || undefined,
      service_interval_days: Math.max(1, parseInt(intervalDays, 10) || 90),
    };

    try {
      if (isOnline) {
        if (editing) await api.updateMachine(editing.id, payload);
        else await api.createMachine(payload);
      } else {
        const id = editing?.id || generateUuid();
        const now = new Date().toISOString();
        const localMachine: Machine = {
          id,
          workshop_id: user?.workshop_id || '',
          name: payload.name,
          code: payload.code,
          category: payload.category,
          location: payload.location || null,
          status: editing?.status || 'active',
          service_interval_days: payload.service_interval_days,
          created_at: editing?.created_at || now,
          updated_at: now,
        };
        await offlineStore.saveMachines([localMachine, ...machines.filter((m) => m.id !== id)]);
        await offlineStore.enqueueSync({
          client_op_id: generateUuid(),
          entity_type: 'machines',
          entity_id: id,
          operation: 'upsert',
          payload,
          client_updated_at: now,
          status: 'pending',
          retry_count: 0,
        });
        await refreshPendingCount();
      }
      setModalVisible(false);
      await loadMachines();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save machine.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <OfflineBanner
        isOnline={isOnline}
        pendingCount={pendingSyncCount}
        onSyncPress={() => syncNow().then(loadMachines)}
      />
      <View style={styles.headerPad}>
        <ScreenHeader
          title="Machines"
          subtitle={`${filtered.length} machine(s)`}
          rightAction={
            canManage ? (
              <AppButton
                title="Add"
                icon="add"
                onPress={() => openModal()}
                style={{ height: 38, paddingHorizontal: Spacing.md }}
              />
            ) : null
          }
        />

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, code, location..."
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {STATUS_FILTERS.map((st) => (
            <TouchableOpacity
              key={st}
              onPress={() => setStatusFilter(st)}
              style={[styles.filterChip, statusFilter === st && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, statusFilter === st && styles.filterTextActive]}>
                {st.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && machines.length === 0 ? (
        <LoadingState message="Loading machines..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listPad}
          ListEmptyComponent={
            <EmptyState
              icon="hardware-chip-outline"
              title="No machines found"
              subtitle="Try adjusting your search or add a new workshop machine."
            />
          }
          renderItem={({ item }) => (
            <AppCard
              onPress={() => navigation.navigate('MachineDetail', { machineId: item.id })}
            >
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: Spacing.sm }}>
                  <Text style={Typography.h3}>{item.name}</Text>
                  <Text style={Typography.caption}>
                    {item.code} • {item.category} {item.location ? `• ${item.location}` : ''}
                  </Text>
                </View>
                <StatusBadge label={item.status} tone={machineStatusTone(item.status)} />
              </View>
              <View style={styles.metaRow}>
                <Text style={Typography.caption}>
                  Next Service: {formatDate(item.next_service_date)}
                </Text>
                {canManage ? (
                  <TouchableOpacity onPress={() => openModal(item)}>
                    <Text style={styles.editLink}>Edit</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </AppCard>
          )}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={[Typography.h2, { marginBottom: Spacing.md }]}>
              {editing ? 'Edit Machine' : 'Add Machine'}
            </Text>
            <ScrollView>
              <AppInput label="Machine Name *" value={name} onChangeText={setName} placeholder="Haas VF-2 CNC" />
              <AppInput label="Machine Code *" value={code} onChangeText={setCode} placeholder="CNC-001" />
              <AppInput label="Category" value={category} onChangeText={setCategory} placeholder="CNC Milling" />
              <AppInput label="Location" value={location} onChangeText={setLocation} placeholder="Bay A" />
              <AppInput label="Service Interval (Days)" value={intervalDays} onChangeText={setIntervalDays} keyboardType="number-pad" />
            </ScrollView>
            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <AppButton
                title="Save"
                onPress={handleSave}
                loading={saving}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  headerPad: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  listPad: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xxl },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    height: 42,
    marginBottom: Spacing.sm,
  },
  searchInput: { flex: 1, marginLeft: Spacing.sm, color: Colors.text, fontSize: 14 },
  filterRow: { flexDirection: 'row', marginBottom: Spacing.sm },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.xs,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  filterTextActive: { color: Colors.white },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
  },
  editLink: { color: Colors.primary, fontWeight: '700', fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '85%',
  },
  modalActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
});
