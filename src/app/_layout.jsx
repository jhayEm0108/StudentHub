import { Stack } from 'expo-router';
import { AuthProvider } from '../services/authContext';
import { ThemeProvider } from '../services/themeContext';

export default function Layout() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: '#E6F4FE', borderBottomWidth: 0, elevation: 20, shadowOpacity: 0 },
            headerShadowVisible: false,
            headerTintColor: '#E6F4FE',
            headerTitleStyle: { fontWeight: '10' },
            contentStyle: { backgroundColor: '#F8FAFC' },
          }}
        />
      </ThemeProvider>
    </AuthProvider>
  );
}
