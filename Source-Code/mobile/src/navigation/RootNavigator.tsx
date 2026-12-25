import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LoadingState } from '../components/UI';
import { useAuth } from '../store/AuthContext';
import { Colors } from '../theme/tokens';
import { Permissions } from '../utils/helpers';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { MachinesScreen } from '../screens/MachinesScreen';
import { MachineDetailScreen } from '../screens/MachineDetailScreen';
import { ServicesScreen } from '../screens/ServicesScreen';
import { BreakdownsScreen } from '../screens/BreakdownsScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

const AuthStack = createNativeStackNavigator();
const MachineStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MachinesNavigator = () => (
  <MachineStack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: Colors.primary },
      headerTintColor: Colors.white,
    }}
  >
    <MachineStack.Screen
      name="MachinesList"
      component={MachinesScreen}
      options={{ headerShown: false }}
    />
    <MachineStack.Screen
      name="MachineDetail"
      component={MachineDetailScreen}
      options={{ title: 'Machine Details' }}
    />
  </MachineStack.Navigator>
);

const MainTabs = () => {
  const { user } = useAuth();
  const canViewReports = Permissions.canViewReports(user?.role);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          height: 60,
          paddingBottom: 6,
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Dashboard: 'grid-outline',
            Machines: 'hardware-chip-outline',
            Services: 'build-outline',
            Breakdowns: 'warning-outline',
            Reports: 'bar-chart-outline',
            Profile: 'person-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Machines" component={MachinesNavigator} />
      <Tab.Screen name="Services" component={ServicesScreen} />
      <Tab.Screen name="Breakdowns" component={BreakdownsScreen} />
      {canViewReports ? <Tab.Screen name="Reports" component={ReportsScreen} /> : null}
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingState message="Restoring session..." />;
  }

  return (
    <NavigationContainer>
      {user ? (
        <MainTabs />
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
};
