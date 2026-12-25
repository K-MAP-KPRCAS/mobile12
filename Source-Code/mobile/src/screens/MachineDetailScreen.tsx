import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppButton,
  AppCard,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../components/UI';
import { api } from '../services/api';
import { useAuth } from '../store/AuthContext';
import { Colors, Spacing, Typography } from '../theme/tokens';
import { Breakdown, Machine, ServiceRecord } from '../types/models';
import {
  breakdownStatusTone,
  formatCurrency,
  formatDate,
  machineStatusTone,
  Permissions,
} from '../utils/helpers';

type Props = NativeStackScreenProps<any, 'MachineDetail'>;

export const MachineDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { machineId } = (route.params || {}) as { machineId: string };
  const { user } = useAuth();
  const [machine, setMachine] = useState<Machine | null>(null);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [breakdowns, setBreakdowns] = useState<Breakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, s, b] = await Promise.all([
        api.getMachine(machineId),
        api.listServices({ machine_id: machineId }),
        api.listBreakdowns({ machine_id: machineId }),
      ]);
      setMachine(m);
      setServices(s);
      setBreakdowns(b);
    } catch (err: any) {
      setError(err?.message || 'Failed to load machine details.');
    } finally {
      setLoading(false);
    }
  }, [machineId]);

  React.useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleDeactivate = () => {
    if (!machine) return;
    Alert.alert('Deactivate Machine', `Mark ${machine.name} as inactive?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          await api.deactivateMachine(machine.id);
          await loadDetail();
        },
      },
    ]);
  };

  if (loading) return <LoadingState message="Loading machine details..." />;
  if (error || !machine) return <ErrorState message={error || 'Machine not found'} onRetry={loadDetail} />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <AppCard>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={Typography.h1}>{machine.name}</Text>
            <Text style={Typography.caption}>
              {machine.code} • {machine.category}
            </Text>
          </View>
          <StatusBadge label={machine.status} tone={machineStatusTone(machine.status)} />
        </View>

        <View style={styles.infoGrid}>
          <InfoRow label="Location" value={machine.location || 'Not set'} />
          <InfoRow label="Manufacturer" value={machine.manufacturer || '—'} />
          <InfoRow label="Model / Serial" value={`${machine.model || '—'} / ${machine.serial_number || '—'}`} />
          <InfoRow label="Service Interval" value={`Every ${machine.service_interval_days} days`} />
          <InfoRow label="Last Service" value={formatDate(machine.last_service_date)} />
          <InfoRow label="Next Service" value={formatDate(machine.next_service_date)} />
        </View>

        {Permissions.canRecordService(user?.role) ? (
          <View style={styles.actionsRow}>
            <AppButton
              title="Record Service"
              icon="construct-outline"
              onPress={() => navigation.navigate('Services', { preselectMachineId: machine.id })}
              style={{ flex: 1 }}
            />
            <AppButton
              title="Report Issue"
              variant="secondary"
              icon="warning-outline"
              onPress={() => navigation.navigate('Breakdowns', { preselectMachineId: machine.id })}
              style={{ flex: 1 }}
            />
          </View>
        ) : null}

        {Permissions.canManageMachines(user?.role) && machine.status !== 'inactive' ? (
          <AppButton
            title="Deactivate Machine"
            variant="danger"
            onPress={handleDeactivate}
            style={{ marginTop: Spacing.sm }}
          />
        ) : null}
      </AppCard>

      <Text style={styles.sectionTitle}>Service History ({services.length})</Text>
      {services.length === 0 ? (
        <AppCard>
          <Text style={Typography.caption}>No servicing records yet.</Text>
        </AppCard>
      ) : (
        services.map((s) => (
          <AppCard key={s.id}>
            <View style={styles.rowBetween}>
              <Text style={Typography.bodyBold}>{formatDate(s.service_date)}</Text>
              <Text style={styles.costText}>{formatCurrency(s.cost)}</Text>
            </View>
            <Text style={[Typography.body, { marginTop: 4 }]}>{s.description}</Text>
            <Text style={[Typography.caption, { marginTop: 4 }]}>
              Technician: {s.technician_name || 'Assigned Tech'}
            </Text>
          </AppCard>
        ))
      )}

      <Text style={styles.sectionTitle}>Breakdown History ({breakdowns.length})</Text>
      {breakdowns.length === 0 ? (
        <AppCard>
          <Text style={Typography.caption}>No breakdown reports recorded.</Text>
        </AppCard>
      ) : (
        breakdowns.map((b) => (
          <AppCard key={b.id}>
            <View style={styles.rowBetween}>
              <Text style={Typography.bodyBold}>{b.title}</Text>
              <StatusBadge label={b.status} tone={breakdownStatusTone(b.status)} />
            </View>
            <Text style={[Typography.body, { marginTop: 4 }]}>{b.description}</Text>
            {b.resolution_notes ? (
              <Text style={[Typography.caption, { marginTop: 4 }]}>
                Resolution: {b.resolution_notes}
              </Text>
            ) : null}
          </AppCard>
        ))
      )}
    </ScrollView>
  );
};

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={Typography.caption}>{label}</Text>
    <Text style={Typography.bodyBold}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoGrid: { marginTop: Spacing.md, gap: Spacing.xs },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceAlt,
  },
  actionsRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  sectionTitle: { ...Typography.h3, marginTop: Spacing.md, marginBottom: Spacing.sm },
  costText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
});
