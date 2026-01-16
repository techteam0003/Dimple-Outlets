'use client';

import {
  collection,
  addDoc,
  writeBatch,
  doc,
  Firestore,
} from 'firebase/firestore';
import type { Vehicle } from '@/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export const addVehicle = (
  db: Firestore,
  userId: string,
  vehicle: Omit<Vehicle, 'id' | 'creatorId'>
): Promise<any> => {
  const vehicleWithCreator: Omit<Vehicle, 'id'> = {
    ...vehicle,
    creatorId: userId,
  };
  const vehiclesCollection = collection(db, 'vehicles');
  
  const promise = addDoc(vehiclesCollection, vehicleWithCreator);
  promise.catch(error => {
    if (error.code === 'permission-denied') {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: vehiclesCollection.path,
            operation: 'create',
            requestResourceData: vehicleWithCreator,
          })
        );
    }
  });
  return promise;
};

export const addVehicles = (
  db: Firestore,
  userId: string,
  newVehiclesData: Omit<Vehicle, 'id' | 'creatorId'>[]
): Promise<void> => {
  const vehiclesCollection = collection(db, 'vehicles');
  const batchSize = 500;
  const chunks: Omit<Vehicle, 'id' | 'creatorId'>[][] = [];

  for (let i = 0; i < newVehiclesData.length; i += batchSize) {
    chunks.push(newVehiclesData.slice(i, i + batchSize));
  }

  // Sequentially commit batches to avoid overwhelming the client-side write stream.
  const reducer = (promise: Promise<any>, chunk: Omit<Vehicle, 'id' | 'creatorId'>[]) => {
    return promise.then(() => {
      const batch = writeBatch(db);
      chunk.forEach(vehicleData => {
        const newDocRef = doc(vehiclesCollection);
        const vehicleWithCreator: Omit<Vehicle, 'id'> = {
          ...vehicleData,
          creatorId: userId,
        };
        batch.set(newDocRef, vehicleWithCreator);
      });
      const batchPromise = batch.commit();
      batchPromise.catch(error => {
         if (error.code === 'permission-denied') {
            errorEmitter.emit(
              'permission-error',
              new FirestorePermissionError({
                path: vehiclesCollection.path,
                operation: 'write',
                requestResourceData: { note: `Batch write failed for a chunk of ${chunk.length} documents.` }
              })
            );
         }
      });
      return batchPromise;
    });
  };

  return chunks.reduce(reducer, Promise.resolve());
};
