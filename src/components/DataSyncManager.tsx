import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

interface DataSyncState {
  isOnline: boolean;
  isSyncing: boolean;
  lastSync: number;
  syncError: string | null;
  pendingUpdates: number;
  syncStats: {
    successCount: number;
    errorCount: number;
    totalAttempts: number;
  };
}

interface DataSyncContextType {
  syncState: DataSyncState;
  forceSync: () => Promise<void>;
  registerSyncHandler: (key: string, handler: () => Promise<void>) => void;
  unregisterSyncHandler: (key: string) => void;
  updateSyncStatus: (status: Partial<DataSyncState>) => void;
}

const DataSyncContext = createContext<DataSyncContextType | undefined>(undefined);

export const useDataSync = () => {
  const context = useContext(DataSyncContext);
  if (!context) {
    throw new Error('useDataSync must be used within a DataSyncProvider');
  }
  return context;
};

interface DataSyncProviderProps {
  children: React.ReactNode;
}

export const DataSyncProvider: React.FC<DataSyncProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [syncState, setSyncState] = useState<DataSyncState>({
    isOnline: true,
    isSyncing: false,
    lastSync: Date.now(),
    syncError: null,
    pendingUpdates: 0,
    syncStats: {
      successCount: 0,
      errorCount: 0,
      totalAttempts: 0,
    },
  });
  
  const [syncHandlers, setSyncHandlers] = useState<Map<string, () => Promise<void>>>(new Map());

  const updateSyncStatus = useCallback((status: Partial<DataSyncState>) => {
    setSyncState(prev => ({ ...prev, ...status }));
  }, []);

  const registerSyncHandler = useCallback((key: string, handler: () => Promise<void>) => {
    setSyncHandlers(prev => new Map(prev).set(key, handler));
  }, []);

  const unregisterSyncHandler = useCallback((key: string) => {
    setSyncHandlers(prev => {
      const newMap = new Map(prev);
      newMap.delete(key);
      return newMap;
    });
  }, []);

  const forceSync = useCallback(async () => {
    if (!user || syncState.isSyncing) return;

    setSyncState(prev => ({
      ...prev,
      isSyncing: true,
      syncError: null,
      syncStats: {
        ...prev.syncStats,
        totalAttempts: prev.syncStats.totalAttempts + 1,
      },
    }));

    try {
      // Execute all registered sync handlers
      const syncPromises = Array.from(syncHandlers.values()).map(handler => handler());
      await Promise.all(syncPromises);

      setSyncState(prev => ({
        ...prev,
        isSyncing: false,
        lastSync: Date.now(),
        isOnline: true,
        pendingUpdates: 0,
        syncStats: {
          ...prev.syncStats,
          successCount: prev.syncStats.successCount + 1,
        },
      }));
    } catch (error) {
      console.error('Data sync error:', error);
      setSyncState(prev => ({
        ...prev,
        isSyncing: false,
        isOnline: false,
        syncError: error instanceof Error ? error.message : 'Sync failed',
        syncStats: {
          ...prev.syncStats,
          errorCount: prev.syncStats.errorCount + 1,
        },
      }));
    }
  }, [user, syncState.isSyncing, syncHandlers]);

  // Auto-sync on app state changes
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active' && user) {
        // Check if we need to sync (last sync > 30 seconds ago)
        const shouldSync = Date.now() - syncState.lastSync > 30000;
        if (shouldSync) {
          forceSync();
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [user, syncState.lastSync, forceSync]);

  // Periodic sync check
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (user && !syncState.isSyncing) {
        const timeSinceLastSync = Date.now() - syncState.lastSync;
        // Auto-sync every 5 minutes
        if (timeSinceLastSync > 300000) {
          forceSync();
        }
      }
    }, 60000); // Check every minute

    return () => clearInterval(intervalId);
  }, [user, syncState.isSyncing, syncState.lastSync, forceSync]);

  // Connection health monitoring
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await fetch('https://trendcollab.replit.app/api/health', {
          method: 'GET',
          timeout: 5000,
        });
        
        const isOnline = response.ok;
        if (isOnline !== syncState.isOnline) {
          setSyncState(prev => ({ ...prev, isOnline }));
        }
      } catch (error) {
        setSyncState(prev => ({ ...prev, isOnline: false }));
      }
    };

    // Check connection every 30 seconds
    const intervalId = setInterval(checkConnection, 30000);
    checkConnection(); // Initial check

    return () => clearInterval(intervalId);
  }, [syncState.isOnline]);

  const contextValue: DataSyncContextType = {
    syncState,
    forceSync,
    registerSyncHandler,
    unregisterSyncHandler,
    updateSyncStatus,
  };

  return (
    <DataSyncContext.Provider value={contextValue}>
      {children}
    </DataSyncContext.Provider>
  );
};