import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '../theme/tokens';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
}) => {
  const bg =
    variant === 'primary'
      ? Colors.primary
      : variant === 'secondary'
      ? Colors.accent
      : variant === 'danger'
      ? Colors.danger
      : 'transparent';
  const textColor = variant === 'outline' ? Colors.primary : Colors.white;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[
        styles.button,
        { backgroundColor: bg },
        variant === 'outline' && styles.buttonOutline,
        (disabled || loading) && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.buttonContent}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={textColor}
              style={{ marginRight: Spacing.sm }}
            />
          ) : null}
          <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

interface AppCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

export const AppCard: React.FC<AppCardProps> = ({ children, style, onPress }) => {
  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={[styles.card, style]}
      >
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
};

interface AppInputProps extends TextInputProps {
  label: string;
  error?: string;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  error,
  style,
  ...props
}) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      placeholderTextColor={Colors.textMuted}
      style={[styles.input, error ? styles.inputError : undefined, style]}
      {...props}
    />
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const StatusBadge: React.FC<{ label: string; tone?: BadgeTone }> = ({
  label,
  tone = 'neutral',
}) => {
  const palette: Record<BadgeTone, { bg: string; fg: string }> = {
    success: { bg: Colors.successBg, fg: Colors.success },
    warning: { bg: Colors.warningBg, fg: Colors.warning },
    danger: { bg: Colors.dangerBg, fg: Colors.danger },
    info: { bg: Colors.infoBg, fg: Colors.info },
    neutral: { bg: Colors.surfaceAlt, fg: Colors.textSecondary },
  };
  const { bg, fg } = palette[tone];

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label.toUpperCase()}</Text>
    </View>
  );
};

export const LoadingState: React.FC<{ message?: string }> = ({
  message = 'Loading...',
}) => (
  <View style={styles.centerBox}>
    <ActivityIndicator size="large" color={Colors.primary} />
    <Text style={[Typography.caption, { marginTop: Spacing.md }]}>{message}</Text>
  </View>
);

export const EmptyState: React.FC<{
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}> = ({ icon = 'folder-open-outline', title, subtitle }) => (
  <View style={styles.centerBox}>
    <Ionicons name={icon} size={44} color={Colors.textMuted} />
    <Text style={[Typography.h3, { marginTop: Spacing.md, textAlign: 'center' }]}>
      {title}
    </Text>
    {subtitle ? (
      <Text
        style={[
          Typography.caption,
          { marginTop: Spacing.xs, textAlign: 'center', maxWidth: 280 },
        ]}
      >
        {subtitle}
      </Text>
    ) : null}
  </View>
);

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <View style={styles.centerBox}>
    <Ionicons name="alert-circle-outline" size={44} color={Colors.danger} />
    <Text
      style={[
        Typography.bodyBold,
        { marginTop: Spacing.md, color: Colors.danger, textAlign: 'center' },
      ]}
    >
      {message}
    </Text>
    {onRetry ? (
      <AppButton
        title="Retry"
        onPress={onRetry}
        variant="outline"
        style={{ marginTop: Spacing.md, paddingHorizontal: Spacing.xl }}
      />
    ) : null}
  </View>
);

export const OfflineBanner: React.FC<{
  isOnline: boolean;
  pendingCount: number;
  onSyncPress?: () => void;
}> = ({ isOnline, pendingCount, onSyncPress }) => {
  if (isOnline && pendingCount === 0) return null;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onSyncPress}
      disabled={!isOnline || !onSyncPress}
      style={[
        styles.banner,
        { backgroundColor: isOnline ? Colors.infoBg : Colors.warningBg },
      ]}
    >
      <Ionicons
        name={isOnline ? 'cloud-upload-outline' : 'cloud-offline-outline'}
        size={16}
        color={isOnline ? Colors.info : Colors.warning}
      />
      <Text
        style={[
          styles.bannerText,
          { color: isOnline ? Colors.info : Colors.warning },
        ]}
      >
        {isOnline
          ? `${pendingCount} pending change(s) ready to sync. Tap to sync.`
          : `Offline mode active${pendingCount > 0 ? ` • ${pendingCount} queued` : ''}`}
      </Text>
    </TouchableOpacity>
  );
};

export const ScreenHeader: React.FC<{
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
}> = ({ title, subtitle, rightAction }) => (
  <View style={styles.header}>
    <View style={{ flex: 1 }}>
      <Text style={Typography.h1}>{title}</Text>
      {subtitle ? <Text style={Typography.caption}>{subtitle}</Text> : null}
    </View>
    {rightAction}
  </View>
);

const styles = StyleSheet.create({
  button: {
    height: 46,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  buttonOutline: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    ...Typography.label,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.text,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 12,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.full,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
});
