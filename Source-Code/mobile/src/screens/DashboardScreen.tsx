import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  AppCard,
  EmptyState,
  ErrorState,
  LoadingState,
  OfflineBanner,
  ScreenHeader,
  StatusBadge,
} from '../components/UI';
import { offlineStore } from '../db/sqliteStore';
import { api } from '../services/api';
import { scheduleMachineReminders } from '../services/notificationService';
import { useAuth } from '../store/AuthContext';
import { Colors, Radii, Spacing, Typography } from '../theme/tokens';
import { DashboardSummary, Machine } from '../types/models';
import { daysUntil, formatDate } from '../utils/helpers';

export const DashboardScreen: React.FC = () => {
  const { user, isOnline, pendingSyncCount, syncNow } = useAuth();
  const navigation = useNavigation<any>();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduledAlerts, setScheduledAlerts] = useState<number>(0);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await api.getDashboardSummary();
      setSummary(data);
      const machines = await api.listMachines();
      await offlineStore.saveMachines(machines);
      const count = await scheduleMachineReminders(machines);
      setScheduledAlerts(count);
    } catch (err: any) {
      // Offline fallback from SQLite
      const cachedMachines = await offlineStore.getMachines();
      const cachedBreakdowns = await offlineStore.getBreakdowns();
      if (cachedMachines.length > 0) {
        const overdue = cachedMachines.filter((m) => (daysUntil(m.next_service_date) ?? 99) < 0);
        const upcoming = cachedMachines.filter((m) => {
          const d = daysUntil(m.next_service_date);
          return d !== null && d >= 0 && d <= 14;
        });
        setSummary({
          total_machines: cachedMachines.length,
          active_machines: cachedMachines.filter((m) => m.status === 'active').length,
          maintenance_machines: cachedMachines.filter((m) => m.status === 'maintenance').length,
          breakdown_machines: cachedMachines.filter((m) => m.status === 'breakdown').length,
          upcoming_services_count: upcoming.length,
          due_today_count: cachedMachines.filter((m) => daysUntil(m.next_service_date) === 0).length,
          overdue_services_count: overdue.length,
          open_breakdowns_count: cachedBreakdowns.filter((b) => b.status !== 'resolved').length,
          upcoming_services: upcoming,
          overdue_services: overdue,
          active_breakdowns: cachedBreakdowns.filter((b) => b.status !== 'resolved'),
          recent_activities: [],
        });
      } else {
        setError(err?.message || 'Unable to load dashboard.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (loading && !summary) return <LoadingState message="Loading workshop overview..." />;
  if (error && !summary) return <ErrorState message={error} onRetry={() => loadData()} />;

  return (
    <View style={styles.screen}>
      <OfflineBanner
        isOnline={isOnline}
        pendingCount={pendingSyncCount}
        onSyncPress={() => syncNow().then(() => loadData(true))}
      />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
      >
        <ScreenHeader
          title="Workshop Dashboard"
          subtitle={`Welcome, ${user?.full_name || ''} • ${user?.role.toUpperCase()}`}
          rightAction={
            <View style={styles.alertPill}>
              <Ionicons name="notifications-outline" size={16} color={Colors.primary} />
              <Text style={styles.alertPillText}>{scheduledAlerts} alerts</Text>
            </View>
          }
        />

        {/* KPI Grid */}
        <View style={styles.grid}>
          <KpiCard label="Total Machines" value={summary?.total_machines ?? 0} icon="hardware-chip-outline" color={Colors.primary} />
          <KpiCard label="Active" value={summary?.active_machines ?? 0} icon="checkmark-circle-outline" color={Colors.success} />
          <KpiCard label="Upcoming Services" value={(summary?.upcoming_services_count ?? 0) + (summary?.due_today_count ?? 0)} icon="calendar-outline" color={Colors.info} />
          <KpiCard label="Overdue Services" value={summary?.overdue_services_count ?? 0} icon="time-outline" color={Colors.warning} />
          <KpiCard label="Open Breakdowns" value={summary?.open_breakdowns_count ?? 0} icon="warning-outline" color={Colors.danger} />
        </View>

        {/* Overdue Alerts */}
        <Text style={styles.sectionTitle}>Overdue & Due-Today Services</Text>
        {(summary?.overdue_services?.length || 0) === 0 &&
        (summary?.upcoming_services?.length || 0) === 0 ? (
          <AppCard>
            <EmptyState
              icon="checkmark-done-circle-outline"
              title="All machines are on schedule"
              subtitle="No overdue or upcoming maintenance alerts."
            />
          </AppCard>
        ) : (
          <>
            {summary?.overdue_services.map((m: Machine) => (
              <AppCard
                key={m.id}
                onPress={() => navigation.navigate('Machines', { screen: 'MachineDetail', params: { machineId: m.id } })}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={Typography.bodyBold}>{m.name}</Text>
                    <Text style={Typography.caption}>
                      {m.code} • Due {formatDate(m.next_service_date)}
                    </Text>
                  </View>
                  <StatusBadge label="OVERDUE" tone="danger" />
                </View>
              </AppCard>
            ))}
            {summary?.upcoming_services.map((m: Machine) => {
              const diff = daysUntil(m.next_service_date);
              return (
                <AppCard
                  key={m.id}
                  onPress={() => navigation.navigate('Machines', { screen: 'MachineDetail', params: { machineId: m.id } })}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={Typography.bodyBold}>{m.name}</Text>
                      <Text style={Typography.caption}>
                        {m.code} • Scheduled {formatDate(m.next_service_date)}
                      </Text>
                    </View>
                    <StatusBadge
                      label={diff === 0 ? 'DUE TODAY' : `IN ${diff}D`}
                      tone={diff === 0 ? 'warning' : 'info'}
                    />
                  </View>
                </AppCard>
              );
            })}
          </>
        )}

        {/* Active Breakdown Alerts */}
        <Text style={styles.sectionTitle}>Breakdown Alerts</Text>
        {(summary?.active_breakdowns?.length || 0) === 0 ? (
          <AppCard>
            <Text style={Typography.caption}>No active machine breakdowns reported.</Text>
          </AppCard>
        ) : (
          summary?.active_breakdowns.map((b) => (
            <AppCard key={b.id} onPress={() => navigation.navigate('Breakdowns')}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: Spacing.sm }}>
                  <Text style={Typography.bodyBold}>{b.title}</Text>
                  <Text style={Typography.caption} numberOfLines={2}>
                    {b.description}
                  </Text>
                </View>
                <StatusBadge label={b.priority} tone="danger" />
              </View>
            </AppCard>
          ))
        )}

        {/* Recent Activities */}
        <Text style={styles.sectionTitle}>Recent Activities</Text>
        {(summary?.recent_activities?.length || 0) === 0 ? (
          <AppCard>
            <Text style={Typography.caption}>No recent activity logs.</Text>
          </AppCard>
        ) : (
          summary?.recent_activities.map((act) => (
            <AppCard key={act.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={Typography.bodyBold}>{act.title}</Text>
                  <Text style={Typography.caption}>{act.subtitle}</Text>
                </View>
                <StatusBadge label={act.type} tone={act.type === 'breakdown' ? 'danger' : 'info'} />
              </View>
            </AppCard>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const KpiCard: React.FC<{
  label: string;
  value: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = ({ label, value, icon, color }) => (
  <View style={styles.kpiCard}>
    <View style={[styles.kpiIcon, { backgroundColor: color + '18' }]}>
      <Ionicons name={icon} size={20} color={color} />
    </View>
    <Text style={styles.kpiValue}>{value}</Text>
    <Text style={styles.kpiLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  alertPillText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  kpiIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  kpiValue: { fontSize: 22, fontWeight: '800', color: Colors.text },
  kpiLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  sectionTitle: {
    ...Typography.h3,
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
