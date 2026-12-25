import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppCard, ErrorState, LoadingState, ScreenHeader } from '../components/UI';
import { api } from '../services/api';
import { Colors, Spacing, Typography } from '../theme/tokens';
import { AnalyticsReport } from '../types/models';
import { formatCurrency } from '../utils/helpers';

export const ReportsScreen: React.FC = () => {
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAnalytics();
      setReport(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAnalytics();
    }, [loadAnalytics])
  );

  if (loading && !report) return <LoadingState message="Generating analytics..." />;
  if (error || !report) return <ErrorState message={error || 'No report data'} onRetry={loadAnalytics} />;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAnalytics} />}
    >
      <ScreenHeader title="Reports & Analytics" subtitle="Workshop maintenance performance" />

      <AppCard>
        <Text style={Typography.label}>MACHINE AVAILABILITY</Text>
        <Text style={styles.bigNumber}>{report.machine_availability_pct}%</Text>
        <Text style={Typography.caption}>
          {report.total_services_completed} services completed • {report.open_breakdowns} open breakdown(s)
        </Text>
      </AppCard>

      <AppCard>
        <Text style={[Typography.h3, { marginBottom: Spacing.sm }]}>Maintenance Expenses</Text>
        <StatRow label="Preventive Service Cost" value={formatCurrency(report.total_service_cost)} />
        <StatRow label="Breakdown Repair Cost" value={formatCurrency(report.total_repair_cost)} />
        <StatRow label="Total Maintenance Expense" value={formatCurrency(report.total_maintenance_expense)} bold />
      </AppCard>

      <AppCard>
        <Text style={[Typography.h3, { marginBottom: Spacing.sm }]}>Breakdown Statistics</Text>
        <StatRow label="Total Breakdowns" value={String(report.total_breakdowns)} />
        <StatRow label="Resolved" value={String(report.resolved_breakdowns)} />
        <StatRow label="Open / In Progress" value={String(report.open_breakdowns)} />
        <StatRow
          label="Critical / High"
          value={`${report.breakdowns_by_priority.critical || 0} / ${report.breakdowns_by_priority.high || 0}`}
        />
      </AppCard>

      <AppCard>
        <Text style={[Typography.h3, { marginBottom: Spacing.sm }]}>Top Cost Machines</Text>
        {report.top_cost_machines.length === 0 ? (
          <Text style={Typography.caption}>No expense data recorded yet.</Text>
        ) : (
          report.top_cost_machines.map((m) => (
            <StatRow key={m.machine_id} label={m.machine_name} value={formatCurrency(m.total_cost)} />
          ))
        )}
      </AppCard>
    </ScrollView>
  );
};

const StatRow: React.FC<{ label: string; value: string; bold?: boolean }> = ({
  label,
  value,
  bold,
}) => (
  <View style={styles.statRow}>
    <Text style={bold ? Typography.bodyBold : Typography.body}>{label}</Text>
    <Text style={[bold ? Typography.h3 : Typography.bodyBold, { color: Colors.primary }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  bigNumber: { fontSize: 34, fontWeight: '800', color: Colors.success, marginVertical: 4 },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceAlt,
  },
});
