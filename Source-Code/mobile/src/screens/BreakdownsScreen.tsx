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
import { Breakdown, BreakdownPriority, BreakdownStatus, Machine } from '../types/models';
import {
  breakdownStatusTone,
  formatCurrency,
  generateUuid,
  Permissions,
  priorityTone,
} from '../utils/helpers';

export const BreakdownsScreen: React.FC = () => {
  const { user, isOnline, pendingSyncCount, refreshPendingCount, syncNow } = useAuth();
  const route = useRoute<any>();
  const canManage = Permissions.canManageBreakdowns(user?.role);

  const [breakdowns, setBreakdowns] = useState<Breakdown[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | BreakdownStatus>('all');

  // Report modal
  const [reportModal, setReportModal] = useState(false);
  const [machineId, setMachineId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<BreakdownPriority>('high');
  const [saving, setSaving] = useState(false);

  // Resolve modal
  const [resolveTarget, setResolveTarget] = useState<Breakdown | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [repairCost, setRepairCost] = useState('0');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bList, mList] = await Promise.all([api.listBreakdowns(), api.listMachines()]);
      setBreakdowns(bList);
      setMachines(mList);
      await offlineStore.saveBreakdowns(bList);
      await offlineStore.saveMachines(mList);
    } catch {
      const [cachedB, cachedM] = await Promise.all([
        offlineStore.getBreakdowns(),
        offlineStore.getMachines(),
      ]);
      setBreakdowns(cachedB);
      setMachines(cachedM);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
      if (route.params?.preselectMachineId && canManage) {
        setMachineId(route.params.preselectMachineId);
        setReportModal(true);
      }
    }, [loadData, route.params?.preselectMachineId, canManage])
  );

  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m]));
  const filtered = breakdowns.filter((b) => statusFilter === 'all' || b.status === statusFilter);

  const handleReport = async () => {
    if (!machineId || title.trim().length < 3) {
      Alert.alert('Validation', 'Select a machine and enter a breakdown title.');
      return;
    }
    setSaving(true);
    const payload = {
      machine_id: machineId,
      title: title.trim(),
      description: description.trim() || title.trim(),
      priority,
    };
    try {
      if (isOnline) {
        await api.createBreakdown(payload);
      } else {
        const id = generateUuid();
        const now = new Date().toISOString();
        const local: Breakdown = {
          id,
          workshop_id: user?.workshop_id || '',
          machine_id: payload.machine_id,
          title: payload.title,
          description: payload.description,
          priority: payload.priority,
          status: 'open',
          reported_at: now,
          repair_cost: 0,
          created_at: now,
          updated_at: now,
        };
        await offlineStore.saveBreakdowns([local, ...breakdowns]);
        await offlineStore.enqueueSync({
          client_op_id: generateUuid(),
          entity_type: 'breakdowns',
          entity_id: id,
          operation: 'upsert',
          payload,
          client_updated_at: now,
          status: 'pending',
          retry_count: 0,
        });
        await refreshPendingCount();
      }
      setReportModal(false);
      setTitle('');
      setDescription('');
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to report breakdown.');
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async () => {
    if (!resolveTarget) return;
    setSaving(true);
    try {
      await api.updateBreakdown(resolveTarget.id, {
        status: 'resolved',
        resolution_notes: resolutionNotes.trim() || 'Resolved by technician.',
        repair_cost: Math.max(0, parseFloat(repairCost) || 0),
      });
      setResolveTarget(null);
      setResolutionNotes('');
      setRepairCost('0');
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update breakdown.');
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
          title="Breakdowns"
          subtitle={`${filtered.length} report(s)`}
          rightAction={
            canManage ? (
              <AppButton
                title="Report"
                variant="danger"
                icon="warning-outline"
                onPress={() => {
                  setMachineId(machines[0]?.id || '');
                  setReportModal(true);
                }}
                style={{ height: 38, paddingHorizontal: Spacing.md }}
              />
            ) : null
          }
        />

        <View style={styles.filterRow}>
          {(['all', 'open', 'in_progress', 'resolved'] as const).map((st) => (
            <TouchableOpacity
              key={st}
              onPress={() => setStatusFilter(st)}
              style={[styles.chip, statusFilter === st && styles.chipActive]}
            >
              <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
                {st.replace('_', ' ').toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading && breakdowns.length === 0 ? (
        <LoadingState message="Loading breakdown reports..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listPad}
          ListEmptyComponent={
            <EmptyState
              icon="shield-checkmark-outline"
              title="No breakdowns"
              subtitle="All workshop machines are operating normally."
            />
          }
          renderItem={({ item }) => {
            const m = machineMap[item.machine_id];
            return (
              <AppCard>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, paddingRight: Spacing.sm }}>
                    <Text style={Typography.h3}>{item.title}</Text>
                    <Text style={Typography.caption}>
                      {m ? `${m.name} (${m.code})` : 'Machine'}
                    </Text>
                  </View>
                  <StatusBadge label={item.priority} tone={priorityTone(item.priority)} />
                </View>

                <Text style={[Typography.body, { marginTop: Spacing.sm }]}>{item.description}</Text>

                {item.resolution_notes ? (
                  <Text style={[Typography.caption, { marginTop: 4 }]}>
                    Resolution: {item.resolution_notes} ({formatCurrency(item.repair_cost)})
                  </Text>
                ) : null}

                <View style={styles.footerRow}>
                  <StatusBadge label={item.status.replace('_', ' ')} tone={breakdownStatusTone(item.status)} />
                  {canManage && item.status !== 'resolved' ? (
                    <TouchableOpacity onPress={() => setResolveTarget(item)}>
                      <Text style={styles.resolveLink}>Mark Resolved</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </AppCard>
            );
          }}
        />
      )}

      {/* Report Modal */}
      <Modal visible={reportModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={[Typography.h2, { marginBottom: Spacing.md }]}>Report Breakdown</Text>
            <ScrollView>
              <Text style={[Typography.label, { marginBottom: Spacing.xs }]}>Machine *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
                {machines.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => setMachineId(m.id)}
                    style={[styles.chip, machineId === m.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, machineId === m.id && styles.chipTextActive]}>
                      {m.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <AppInput label="Issue Title *" value={title} onChangeText={setTitle} placeholder="Motor overheating" />
              <AppInput label="Description" value={description} onChangeText={setDescription} multiline placeholder="Detailed symptoms..." />
              <Text style={[Typography.label, { marginBottom: Spacing.xs }]}>Priority</Text>
              <View style={styles.filterRow}>
                {(['low', 'medium', 'high', 'critical'] as BreakdownPriority[]).map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[styles.chip, priority === p && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>
                      {p.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <View style={styles.modalActions}>
              <AppButton title="Cancel" variant="outline" onPress={() => setReportModal(false)} style={{ flex: 1 }} />
              <AppButton title="Submit" variant="danger" onPress={handleReport} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Resolve Modal */}
      <Modal visible={Boolean(resolveTarget)} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={[Typography.h2, { marginBottom: Spacing.md }]}>Resolve Breakdown</Text>
            <AppInput label="Resolution Notes" value={resolutionNotes} onChangeText={setResolutionNotes} multiline placeholder="Replaced faulty valve..." />
            <AppInput label="Repair Cost ($)" value={repairCost} onChangeText={setRepairCost} keyboardType="decimal-pad" />
            <View style={styles.modalActions}>
              <AppButton title="Cancel" variant="outline" onPress={() => setResolveTarget(null)} style={{ flex: 1 }} />
              <AppButton title="Resolve" onPress={handleResolve} loading={saving} style={{ flex: 1 }} />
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
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginBottom: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 4,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
  },
  resolveLink: { color: Colors.success, fontWeight: '700', fontSize: 13 },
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
