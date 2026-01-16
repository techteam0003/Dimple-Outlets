'use client';

import {
  collection,
  addDoc,
  writeBatch,
  doc,
  Firestore,
} from 'firebase/firestore';
import type { Vehicle } from '@/types';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';


export const addVehicle = async (
  db: Firestore,
  userId: string,
  vehicle: Omit<Vehicle, 'id' | 'creatorId'>
): Promise<void> => {
  const vehicleWithCreator: Omit<Vehicle, 'id'> = {
    ...vehicle,
    creatorId: userId,
  };
  const vehiclesCollection = collection(db, 'vehicles');
  // We can await here if we want to wait for completion before giving user feedback.
  // The non-blocking version is good for fire-and-forget.
  await addDoc(vehiclesCollection, vehicleWithCreator);
};


export const addVehicles = async (
  db: Firestore,
  userId: string,
  newVehiclesData: Omit<Vehicle, 'id' | 'creatorId'>[]
): Promise<void> => {
  const vehiclesCollection = collection(db, 'vehicles');
  const batch = writeBatch(db);

  newVehiclesData.forEach(vehicleData => {
    const newDocRef = doc(vehiclesCollection);
    const vehicleWithCreator: Omit<Vehicle, 'id'> = {
      ...vehicleData,
      creatorId: userId,
    };
    batch.set(newDocRef, vehicleWithCreator);
  });

  await batch.commit();
};
