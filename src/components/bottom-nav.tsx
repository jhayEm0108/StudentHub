import { MaterialIcons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { loadUserProfile } from '../services/firestoreStorage';

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);

  const currentRoute = pathname?.split('?')[0] || '';
  const isActive = (route) => currentRoute === route || currentRoute.startsWith(`${route}/`);

  const featureOptions = [
    { label: 'Assignments', icon: 'assignment', route: '/assignments' },
    isTeacher && { label: 'Teacher Dashboard', icon: 'dashboard', route: '/teacher-dashboard' },
    { label: 'Profile', icon: 'person-outline', route: '/profile' },
  ].filter(Boolean);


  const handleNavigate = (route) => {
    setMenuOpen(false);
    router.push(route);
  };

  useEffect(() => {
    (async () => {
      try {
        const profile = await loadUserProfile();
        setIsTeacher(profile.role === 'Teacher');
      } catch (err) {
        setIsTeacher(false);
      }
    })();
  }, []);

  return (
    <View style={styles.navWrapper} pointerEvents="box-none">
      {menuOpen ? (
        <Pressable style={styles.menuOverlay} onPress={() => setMenuOpen(false)}>
          <View style={styles.menuCard}>
            {featureOptions.map((option, index) => (
              <TouchableOpacity
                key={option.route}
                style={[styles.menuItem, index === featureOptions.length - 1 && styles.menuItemLast]}
                onPress={() => handleNavigate(option.route)}
              >
                <MaterialIcons name={option.icon} size={20} color="#2563EB" />
                <Text style={styles.menuItemLabel}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      ) : null}

      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navBtn, isActive('/assignments') && styles.activeNavBtn]}
          onPress={() => router.push('/assignments')}
        >
          <MaterialIcons name="assignment" size={24} color={isActive('/assignments') ? '#2563EB' : '#64748B'} />
          <Text style={[styles.navLabel, isActive('/assignments') && styles.activeNavLabel]}>Assignments</Text>
        </TouchableOpacity>

        {isTeacher ? (
          <TouchableOpacity
            style={[styles.navBtn, isActive('/teacher-dashboard') && styles.activeNavBtn]}
            onPress={() => router.push('/teacher-dashboard')}
          >
            <MaterialIcons name="dashboard" size={24} color={isActive('/teacher-dashboard') ? '#2563EB' : '#64748B'} />
            <Text style={[styles.navLabel, isActive('/teacher-dashboard') && styles.activeNavLabel]}>Teacher</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={[styles.navBtn, isActive('/profile') && styles.activeNavBtn]}
          onPress={() => router.push('/profile')}
        >
          <MaterialIcons name="person-outline" size={24} color={isActive('/profile') ? '#2563EB' : '#64748B'} />
          <Text style={[styles.navLabel, isActive('/profile') && styles.activeNavLabel]}>Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  menuOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 100,
  },
  menuCard: {
    width: '92%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemLabel: {
    marginLeft: 10,
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '500',
  },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  navBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
  },
  activeNavBtn: {
    backgroundColor: '#E0E7FF',
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  centerAction: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    bottom: 48,
    left: '50%',
    transform: [{ translateX: -32 }],
    elevation: 15,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  navLabel: {
    marginTop: 2,
    fontSize: 10,
    color: '#64748B',
  },
  activeNavLabel: {
    color: '#2563EB',
    fontWeight: '700',
  },
});
