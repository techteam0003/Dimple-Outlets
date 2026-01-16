'use client';

import {
  collection,
  addDoc,
  writeBatch,
  doc,
  Firestore,
} from 'firebase/firestore';
import type { Vehicle } from '@/types';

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
  await addDoc(vehiclesCollection, vehicleWithCreator);
};

export const addVehicles = async (
  db: Firestore,
  userId: string,
  newVehiclesData: Omit<Vehicle, 'id' | 'creatorId'>[]
): Promise<void> => {
  const vehiclesCollection = collection(db, 'vehicles');
  const batchSize = 500; // Firestore batch write limit

  for (let i = 0; i < newVehiclesData.length; i += batchSize) {
    const batch = writeBatch(db);
    const chunk = newVehiclesData.slice(i, i + batchSize);
    
    chunk.forEach(vehicleData => {
      const newDocRef = doc(vehiclesCollection);
      const vehicleWithCreator: Omit<Vehicle, 'id'> = {
        ...vehicleData,
        creatorId: userId,
      };
      batch.set(newDocRef, vehicleWithCreator);
    });

    await batch.commit();
  }
};
