import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';

function getUserSubcollectionRef(user, key) {
  return collection(db, 'users', user.uid, key);
}

export async function loadUserData(key, fallback = []) {
  const user = auth.currentUser;
  if (!user) {
    return fallback;
  }

  try {
    const snapshot = await getDocs(getUserSubcollectionRef(user, key));
    return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  } catch (error) {
    console.warn(`Failed to load ${key} from Firestore for uid=${user.uid}:`, error);
    return fallback;
  }
}

export async function saveUserData(key, value) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('No authenticated user; cannot save user data to Firestore.');
  }

  try {
    const collectionRef = getUserSubcollectionRef(user, key);
    const existingSnapshot = await getDocs(collectionRef);
    const batch = writeBatch(db);
    const incomingIds = new Set(value.map((item) => item.id));

    existingSnapshot.docs.forEach((docSnap) => {
      if (!incomingIds.has(docSnap.id)) {
        batch.delete(docSnap.ref);
      }
    });

    value.forEach((item) => {
      const itemRef = item.id
        ? doc(db, 'users', user.uid, key, item.id)
        : doc(collectionRef);
      const savedItem = item.id ? item : { ...item, id: itemRef.id };
      batch.set(itemRef, savedItem);
    });

    await batch.commit();
  } catch (error) {
    console.warn(`Failed to save ${key} to Firestore for uid=${user.uid}:`, error);
    throw error;
  }
}

export async function loadUserProfile(fallback = { fullName: '', major: '', year: 'Freshman', school: '', bio: '', role: 'Student' }) {
  const user = auth.currentUser;
  if (!user) {
    return fallback;
  }

  try {
    const docRef = doc(db, 'users', user.uid);
    const snapshotDoc = await getDoc(docRef);
    if (snapshotDoc.exists()) {
      const data = snapshotDoc.data();
      return {
        fullName: data?.fullName ?? fallback.fullName,
        major: data?.major ?? fallback.major,
        year: data?.year ?? fallback.year,
        school: data?.school ?? fallback.school,
        bio: data?.bio ?? fallback.bio,
        role: data?.role ?? fallback.role,
        email: data?.email ?? user.email,
        uid: data?.uid ?? user.uid,
      };
    }
  } catch (error) {
    console.warn('Failed to load user profile from Firestore:', error);
  }

  return fallback;
}

export async function getUserByEmail(email) {
  if (!email) return null;
  try {
    const q = query(collection(db, 'users'), where('email', '==', email));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docSnap = snap.docs[0];
    return { id: docSnap.id, ...docSnap.data() };
  } catch (err) {
    console.warn('getUserByEmail failed', err);
    return null;
  }
}

export async function saveUserProfile(profile, userOverride = null) {
  const user = userOverride ?? auth.currentUser;
  if (!user) {
    throw new Error('No authenticated user; cannot save profile to Firestore.');
  }

  try {
    const docRef = doc(db, 'users', user.uid);
    await setDoc(
      docRef,
      {
        ...profile,
        email: user.email ?? profile.email,
        uid: user.uid,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    console.warn('Failed to save user profile to Firestore:', error);
    throw error;
  }
}

export async function deleteUserProfile(userOverride = null) {
  const user = userOverride ?? auth.currentUser;
  if (!user) {
    throw new Error('No authenticated user; cannot delete profile from Firestore.');
  }

  try {
    const docRef = doc(db, 'users', user.uid);
    await deleteDoc(docRef);
  } catch (error) {
    console.warn('Failed to delete user profile from Firestore:', error);
    throw error;
  }
}

export async function getUserProfileById(userId) {
  if (!userId) return null;
  try {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
  } catch (error) {
    console.warn(`Failed to load user profile for userId=${userId}:`, error);
  }
  return null;
}
