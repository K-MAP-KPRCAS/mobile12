import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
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
import { Machine, ServiceRecord } from '../types/models';
import { formatCurrency, formatDate, generateUuid, Permissions } from '../utils/helpers';

export const ServicesScreen: React.FC = () => {
  const { user, isOnline, pendingSyncCount, refreshPendingCount, syncNow } = useAuth();
  const route = useRoute<any>();
  const canRecord = Permissions.canRecordService(user?.role);

  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [machineFilter, setMachineFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedMachineId, setSelectedMachineId] = useState<string>('');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [cost, setCost] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sList, mList] = await Promise.all([api.listServices(), api.listMachines()]);
      setServices(sList);
      setMachines(mList);
      await offlineStore.saveServices(sList);
      await offlineStore.saveMachines(mList);
    } catch {
      const [cachedS, cachedM] = await Promise.all([
        offlineStore.getServices(),
        offlineStore.getMachines(),
      ]);
      setServices(cachedS);
      setMachines(cachedM);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
      if (route.params?.preselectMachineId && canRecord) {
        setSelectedMachineId(route.params.preselectMachineId);
        setModalVisible(true);
      }
    }, [loadData, route.params?.preselectMachineId, canRecord])
  );

  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m]));

  const filtered = services.filter((s) => {
    if (machineFilter !== 'all' && s.machine_id !== machineFilter) return false;
    if (dateFilter.trim() && !s.service_date.startsWith(dateFilter.trim())) return false;
    return true;
  });

  const openNewModal = () => {
    setSelectedMachineId(machines[0]?.id || '');
    setServiceDate(new Date().toISOString().slice(0, 10));
    setDescription('');
    setPartsReplaced('');
    setCost('0');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!selectedMachineId || description.trim().length < 3) {
      Alert.alert('Validation', 'Select a machine and enter a service description.');
      return;
    }
    setSaving(true);
    const payload = {
      machine_id: selectedMachineId,
      technician_id: user?.id,
      technician_name: user?.full_name,
      service_date: serviceDate,
      description: description.trim(),
      parts_replaced: partsReplaced.trim() || undefined,
      cost: Math.max(0, parseFloat(cost) || 0),
    };

    try {
      if (isOnline) {
        await api.createService(payload);
      } else {
        const id = generateUuid();
        const now = new Date().toISOString();
        const localRecord: ServiceRecord = {
          id,
          workshop_id: user?.workshop_id || '',
          machine_id: payload.machine_id,
          technician_id: payload.technician_id || null,
          technician_name: payload.technician_name || null,
          service_date: payload.service_date,
          description: payload.description,
          parts_replaced: payload.parts_replaced || null,
          cost: payload.cost,
          status: 'completed',
          created_at: now,
          updated_at: now,
        };
        await offlineStore.saveServices([localRecord, ...services]);
        await offlineStore.enqueueSync({
          client_op_id: generateUuid(),
          entity_type: 'service_records',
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
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to record service.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <OfflineBanner
        isOnline={isOnline}
        pendingCount={pendingSyncCount}
        onSyncPress={() => syncNow().then(loadData)}
      />
      <View style={styles.headerPad}>
        <ScreenHeader
          title="Service History"
          subtitle={`${filtered.length} record(s)`}
          rightAction={
            canRecord ? (
              <AppButton
                title="Record"
                icon="add"
                onPress={openNewModal}
                style={{ height: 38, paddingHorizontal: Spacing.md }}
              />
            ) : null
          }
        />

        <AppInput
          label="Filter by Date (YYYY-MM or YYYY-MM-DD)"
          value={dateFilter}
          onChangeText={setDateFilter}
          placeholder="e.g. 2026-12"
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.sm }}>
          <TouchableOpacity
            onPress={() => setMachineFilter('all')}
            style={[styles.chip, machineFilter === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipText, machineFilter === 'all' && styles.chipTextActive]}>
              ALL MACHINES
            </Text>
          </TouchableOpacity>
          {machines.map((m) => (
            <TouchableOpacity
              key={m.id}
              onPress={() => setMachineFilter(m.id)}
              style={[styles.chip, machineFilter === m.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, machineFilter === m.id && styles.chipTextActive]}>
                {m.code}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && services.length === 0 ? (
        <LoadingState message="Loading service records..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listPad}
          ListEmptyComponent={
            <EmptyState
              icon="build-outline"
              title="No service records"
              subtitle="Record a servicing activity to build machine maintenance history."
            />
          }
          renderItem={({ item }) => {
            const m = machineMap[item.machine_id];
            return (
              <AppCard>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={Typography.h3}>{m ? `${m.name} (${m.code})` : 'Machine'}</Text>
                    <Text style={Typography.caption}>
                      Serviced {formatDate(item.service_date)} • Next: {formatDate(item.next_service_date)}
                    </Text>
                  </View>
                  <Text style={styles.costText}>{formatCurrency(item.cost)}</Text>
                </View>
                <Text style={[Typography.body, { marginTop: Spacing.sm }]}>{item.description}</Text>
                {item.parts_replaced ? (
                  <Text style={[Typography.caption, { marginTop: 4 }]}>
                    Parts: {item.parts_replaced}
                  </Text>
                ) : null}
                <View style={styles.footerRow}>
                  <Text style={Typography.caption}>
                    Tech: {item.technician_name || 'Workshop Tech'}
                  </Text>
                  <StatusBadge label={item.status} tone="success" />
                </View>
              </AppCard>
            );
          }}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={[Typography.h2, { marginBottom: Spacing.md }]}>Record Servicing</Text>
            <ScrollView>
              <Text style={[Typography.label, { marginBottom: Spacing.xs }]}>Machine *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
                {machines.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => setSelectedMachineId(m.id)}
                    style={[styles.chip, selectedMachineId === m.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, selectedMachineId === m.id && styles.chipTextActive]}>
                      {m.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <AppInput label="Service Date (YYYY-MM-DD) *" value={serviceDate} onChangeText={setServiceDate} />
              <AppInput label="Description *" value={description} onChangeText={setDescription} multiline placeholder="Oil change, belt inspection, calibration..." />
              <AppInput label="Parts Replaced" value={partsReplaced} onChangeText={setPartsReplaced} placeholder="Coolant filter CF-12" />
              <AppInput label="Maintenance Cost ($)" value={cost} onChangeText={setCost} keyboardType="decimal-pad" />
            </ScrollView>
            <View style={styles.modalActions}>
              <AppButton title="Cancel" variant="outline" onPress={() => setModalVisible(false)} style={{ flex: 1 }} />
              <AppButton title="Save Service" onPress={handleSave} loading={saving} style={{ flex: 1 }} />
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
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.xs,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  costText: { fontSize: 15, fontWeight: '800', color: Colors.primary },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '85%',
  },
  modalActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
});
