import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import type { Db } from '../db/db';
import { openAppDb } from '../db/expoDb';
import { migrate } from '../db/migrate';

const DbContext = createContext<Db | null>(null);

let shared: Promise<Db> | null = null;

/** Abre o banco uma vez por processo (o app e as tarefas em segundo plano usam o mesmo). */
export function getAppDb(): Promise<Db> {
  if (!shared) {
    shared = openAppDb().then(async (db) => {
      await migrate(db);
      return db;
    });
  }
  return shared;
}

export function DbProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAppDb().then(setDb, (e: Error) => setError(e.message));
  }, []);

  if (error) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 16, textAlign: 'center' }}>Não foi possível abrir os dados do app: {error}</Text>
      </View>
    );
  }
  if (!db) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  return <DbContext.Provider value={db}>{children}</DbContext.Provider>;
}

export function useDb(): Db {
  const db = useContext(DbContext);
  if (!db) throw new Error('useDb fora do DbProvider');
  return db;
}
