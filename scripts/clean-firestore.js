#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');

function loadServiceAccount() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT || '';
  const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.SERVICE_ACCOUNT_PATH || '';

  if (rawJson) {
    try {
      return JSON.parse(rawJson);
    } catch (err) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.');
    }
  }

  if (filePath) {
    const resolvedPath = path.resolve(process.cwd(), filePath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Service account file not found: ${resolvedPath}`);
    }
    return JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
  }

  throw new Error('No Firebase service account provided. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH.');
}

async function deleteQueryBatch(db, query, batchSize = 500) {
  const snapshot = await query.get();
  if (snapshot.size === 0) {
    return 0;
  }

  const batch = db.batch();
  snapshot.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();

  return snapshot.size;
}

async function deleteCollection(db, collectionPath) {
  const collectionRef = db.collection(collectionPath);
  let deletedCount = 0;
  let totalDeleted = 0;
  do {
    deletedCount = await deleteQueryBatch(db, collectionRef.limit(500));
    totalDeleted += deletedCount;
    console.log(`Deleted ${deletedCount} documents from ${collectionPath}`);
  } while (deletedCount > 0);
  return totalDeleted;
}

async function deleteDocumentWithSubcollections(db, docRef) {
  const subcollections = await docRef.listCollections();
  for (const subcol of subcollections) {
    await deleteCollection(db, `${docRef.path}/${subcol.id}`);
  }
  await docRef.delete();
}

async function deleteUsersCollection(db) {
  const usersRef = db.collection('users');
  const snapshot = await usersRef.get();
  let deleted = 0;
  for (const userDoc of snapshot.docs) {
    console.log(`Cleaning user document: ${userDoc.id}`);
    await deleteDocumentWithSubcollections(db, userDoc.ref);
    deleted += 1;
  }
  console.log(`Deleted ${deleted} user documents and their subcollections.`);
  return deleted;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  console.log('Firebase cleanup script started');
  if (dryRun) {
    console.log('Running in dry-run mode; no documents will be deleted.');
  }

  const serviceAccount = loadServiceAccount();
  const app = admin.apps.length
    ? admin.app()
    : admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });

  const db = app.firestore();

  const collectionsToClear = ['assignments', 'submissions'];
  console.log('Collections to clear:', collectionsToClear.join(', '));

  if (dryRun) {
    console.log('Dry run complete. No cleanup performed.');
    process.exit(0);
  }

  for (const collectionPath of collectionsToClear) {
    await deleteCollection(db, collectionPath);
  }

  await deleteUsersCollection(db);

  console.log('Firebase cleanup complete.');
}

main().catch((err) => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});
