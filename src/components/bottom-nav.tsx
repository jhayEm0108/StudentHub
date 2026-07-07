import { MaterialIcons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { listAssignments, listSubmissionsByAssignment, listSubmissionsByStudent } from '../services/assignments';
import { auth } from '../services/firebase';
import { loadUserProfile } from '../services/firestoreStorage';

function NotificationBadge({ count }: { count: number }) {
  if (!count || count === 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
    </View>
  );
}

function NotificationDot() {
  return <View style={styles.dot} />;
}

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const currentRoute = pathname?.split('?')[0] || '';
  const isActive = (route: string) => currentRoute === route || currentRoute.startsWith(`${route}/`);

  const featureOptions = useMemo(() => [
    { label: 'Assignments', icon: 'assignment', route: '/assignments' },
    isTeacher && { label: 'Teacher Dashboard', icon: 'dashboard', route: '/teacher-dashboard' },
    { label: 'Profile', icon: 'person-outline', route: '/profile' },
  ].filter(Boolean) as Array<{ label: string; icon: string; route: string }>, [isTeacher]);

  // Check for new submissions/updates
  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        if (!auth.currentUser) return;
        
        if (isTeacher) {
          const assignments = await listAssignments({ teacherId: auth.currentUser.uid });
          let newSubmissionCount = 0;
          
          for (const assignment of assignments) {
            const submissions = await listSubmissionsByAssignment(assignment.id);
            // Count ungraded submissions
            const ungradedCount = submissions.filter((s: any) => !s.grade || s.status !== 'Graded').length;
            newSubmissionCount += ungradedCount;
          }
          
          setUnreadCount(newSubmissionCount);
        } else {
          // For students: check for unsubmitted assignments
          const allAssignments = await listAssignments({});
          const studentSubmissions = await listSubmissionsByStudent(auth.currentUser.uid);
          
          // Count unsubmitted assignments
          const submittedAssignmentIds = new Set(studentSubmissions.map((s: any) => s.assignmentId));
          const unsubmittedCount = allAssignments.filter((a: any) => !a.completed && !submittedAssignmentIds.has(a.id)).length;
          
          setUnreadCount(unsubmittedCount);
        }
      } catch (err) {
        console.warn('Failed to check for updates', err);
      }
    };

    checkForUpdates();
    // Check every 30 seconds for new updates
    const interval = setInterval(checkForUpdates, 30000);
    return () => clearInterval(interval);
  }, [isTeacher, pathname]);

  const handleNavigate = (route: string) => {
    setMenuOpen(false);
    router.push(route as any);
  };

  // Clear notification on component mount (refresh)
  useEffect(() => {
    setUnreadCount(0);
  }, []);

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
            {featureOptions.map((option, index) => {
              const hasUpdate = (option.route === '/assignments' && !isTeacher && unreadCount > 0);
              return (
                <TouchableOpacity
                  key={option.route}
                  style={[styles.menuItem, index === featureOptions.length - 1 && styles.menuItemLast]}
                  onPress={() => handleNavigate(option.route)}
                >
                  <View style={{ position: 'relative' }}>
                    <MaterialIcons name={option.icon as any} size={20} color="#2563EB" />
                    {hasUpdate && <NotificationDot />}
                  </View>
                  <Text style={styles.menuItemLabel}>{option.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      ) : null}

      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navBtn, isActive('/assignments') && styles.activeNavBtn]}
          onPress={() => router.push('/assignments')}
        >
          <View style={styles.iconContainer}>
            <MaterialIcons name="assignment" size={24} color={isActive('/assignments') ? '#2563EB' : '#64748B'} />
            {!isTeacher && unreadCount > 0 && <NotificationDot />}
          </View>
          <Text style={[styles.navLabel, isActive('/assignments') && styles.activeNavLabel]}>Assignments</Text>
        </TouchableOpacity>

        {isTeacher ? (
          <TouchableOpacity
            style={[styles.navBtn, isActive('/teacher-dashboard') && styles.activeNavBtn]}
            onPress={() => router.push('/teacher-dashboard')}
          >
            <View style={styles.iconContainer}>
              <MaterialIcons name="dashboard" size={24} color={isActive('/teacher-dashboard') ? '#2563EB' : '#64748B'} />
              {isTeacher && unreadCount > 0 && <NotificationDot />}
            </View>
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
    ...StyleSheet.absoluteFill,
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
  iconContainer: {
    position: 'relative',
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  dot: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});
