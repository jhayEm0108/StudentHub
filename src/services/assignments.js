import { collection, deleteDoc, doc, query as firestoreQuery, getDoc, getDocs, setDoc, updateDoc, where } from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from './firebase';

const ASSIGNMENTS_COLLECTION = 'assignments';
const SUBMISSIONS_COLLECTION = 'submissions';

export async function createAssignment(data) {
  const id = data.id || doc(collection(db, ASSIGNMENTS_COLLECTION)).id;
  const docRef = doc(db, ASSIGNMENTS_COLLECTION, id);
  let fileUrl = null;
  let fileName = null;

  if (data.file) {
    const storagePath = `assignments/${id}/${data.file.name || 'resource'}`;
    const ref = storageRef(storage, storagePath);
    try {
      await uploadBytes(ref, data.file.blob || data.file);
      fileUrl = await getDownloadURL(ref);
      fileName = data.file.name || null;
    } catch (err) {
      console.warn('Assignment file upload failed', err);
      throw err;
    }
  }

  const payload = {
    ...data,
    id,
    fileUrl: fileUrl || null,
    fileName: fileName || null,
    createdAt: data.createdAt || new Date().toISOString(),
  };

  await setDoc(docRef, payload, { merge: true });
  return payload;
}

export async function updateAssignment(id, updates) {
  const docRef = doc(db, ASSIGNMENTS_COLLECTION, id);
  await updateDoc(docRef, { ...updates, updatedAt: new Date().toISOString() });
}

export async function toggleAssignmentCompletion(id, completed) {
  const docRef = doc(db, ASSIGNMENTS_COLLECTION, id);
  await updateDoc(docRef, { completed, updatedAt: new Date().toISOString() });
}

export async function deleteAssignment(id) {
  const docRef = doc(db, ASSIGNMENTS_COLLECTION, id);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return;
  const data = snap.data();

  // delete assignment file from storage if present
  try {
    if (data?.fileName) {
      const storagePath = `assignments/${id}/${data.fileName}`;
      const ref = storageRef(storage, storagePath);
      await deleteObject(ref).catch((err) => {
        console.warn('Failed to delete assignment file from storage', err);
      });
    }
  } catch (err) {
    console.warn('deleteAssignment storage cleanup failed', err);
  }

  // delete related submissions and their files
  try {
    const subs = await listSubmissionsByAssignment(id);
    for (const s of subs) {
      await deleteSubmission(s.id);
    }
  } catch (err) {
    console.warn('Failed to delete related submissions for assignment', err);
  }

  await deleteDoc(docRef);
}

export async function getAssignment(id) {
  const docRef = doc(db, ASSIGNMENTS_COLLECTION, id);
  const snap = await getDoc(docRef);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function listAssignments({ subject, teacherId } = {}) {
  try {
    if (!auth.currentUser) {
      console.warn('listAssignments: no authenticated user; returning empty list to avoid permission error');
      return [];
    }
    let collRef = collection(db, ASSIGNMENTS_COLLECTION);
    let q = null;
    const filters = [];
    if (subject) filters.push(where('subject', '==', subject));
    if (teacherId) filters.push(where('teacherId', '==', teacherId));
    if (filters.length > 0) {
      q = firestoreQuery(collRef, ...filters);
    }
    const snap = q ? await getDocs(q) : await getDocs(collRef);
    let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
    return items;
  } catch (err) {
    console.warn('listAssignments failed, falling back to empty list', err);
    throw err;
  }
}

export async function createSubmission({ assignmentId, studentId, submissionText = '', file, status = 'Submitted' }) {
  const assignment = await getAssignment(assignmentId);
  if (assignment?.completed) {
    throw new Error('Cannot submit to a completed assignment.');
  }

  const id = doc(collection(db, SUBMISSIONS_COLLECTION)).id;
  const docRef = doc(db, SUBMISSIONS_COLLECTION, id);
  let fileUrl = null;
  let fileName = null;

  if (file) {
    // `file` should be an object with `uri` and `name` when using Expo DocumentPicker / ImagePicker
    const storagePath = `submissions/${assignmentId}/${id}/${file.name || 'upload'}`;
    const ref = storageRef(storage, storagePath);
    try {
      // file should be a blob/ArrayBuffer; callers are responsible for converting URI to blob if needed
      await uploadBytes(ref, file.blob || file);
      fileUrl = await getDownloadURL(ref);
      fileName = file.name || null;
    } catch (err) {
      console.warn('File upload failed', err);
      throw err;
    }
  }

  const payload = {
    id,
    assignmentId,
    studentId,
    submissionText: submissionText || '',
    fileUrl: fileUrl || null,
    fileName: fileName || null,
    status,
    grade: null,
    feedback: null,
    submittedAt: new Date().toISOString(),
  };

  try {
    console.log('createSubmission payload:', payload);
    await setDoc(docRef, payload);
    console.log('createSubmission success for id:', id);
    return payload;
  } catch (err) {
    console.error('createSubmission failed', err);
    throw err;
  }
}

export async function deleteSubmission(submissionId) {
  const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return;
  const data = snap.data();

  // delete storage file if present
  try {
    if (data?.fileName && data?.assignmentId) {
      const storagePath = `submissions/${data.assignmentId}/${submissionId}/${data.fileName}`;
      const ref = storageRef(storage, storagePath);
      await deleteObject(ref).catch((err) => {
        console.warn('Failed to delete submission file from storage', err);
      });
    }
  } catch (err) {
    console.warn('deleteSubmission storage cleanup failed', err);
  }

  await deleteDoc(docRef);
}

export async function listSubmissionsByAssignment(assignmentId) {
  try {
    if (!auth.currentUser) {
      console.warn('listSubmissionsByAssignment: no authenticated user; returning empty list to avoid permission error');
      return [];
    }
    const snap = await getDocs(collection(db, SUBMISSIONS_COLLECTION));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => s.assignmentId === assignmentId);
    items.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : a.submittedAt > b.submittedAt ? -1 : 0));
    return items;
  } catch (err) {
    console.warn('listSubmissionsByAssignment failed', err);
    throw err;
  }
}

export async function listSubmissionsByStudent(studentId) {
  try {
    if (!auth.currentUser) {
      console.warn('listSubmissionsByStudent: no authenticated user; returning empty list to avoid permission error');
      return [];
    }
    const snap = await getDocs(collection(db, SUBMISSIONS_COLLECTION));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => s.studentId === studentId);
    items.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : a.submittedAt > b.submittedAt ? -1 : 0));
    return items;
  } catch (err) {
    console.warn('listSubmissionsByStudent failed', err);
    throw err;
  }
}

export async function gradeSubmission(submissionId, { grade, feedback, graderId }) {
  const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);
  await updateDoc(docRef, { grade, feedback, status: 'Graded', gradedAt: new Date().toISOString(), graderId });
}
