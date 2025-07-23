import AsyncStorage from '@react-native-async-storage/async-storage';

interface CacheItem<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
  version: string;
}

interface CacheConfig {
  defaultTTL: number;
  maxItems: number;
  compressionEnabled: boolean;
  autoCleanup: boolean;
}

class SmartCache {
  private config: CacheConfig;
  private memoryCache: Map<string, CacheItem<any>> = new Map();
  private static instance: SmartCache;

  private constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      defaultTTL: 5 * 60 * 1000, // 5 minutes default
      maxItems: 100,
      compressionEnabled: true,
      autoCleanup: true,
      ...config,
    };

    if (this.config.autoCleanup) {
      this.startCleanupTimer();
    }
  }

  static getInstance(config?: Partial<CacheConfig>): SmartCache {
    if (!SmartCache.instance) {
      SmartCache.instance = new SmartCache(config);
    }
    return SmartCache.instance;
  }

  private generateKey(key: string, userId?: string): string {
    return userId ? `${userId}:${key}` : `global:${key}`;
  }

  private startCleanupTimer(): void {
    setInterval(() => {
      this.cleanup();
    }, 60000); // Cleanup every minute
  }

  private cleanup(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    this.memoryCache.forEach((item, key) => {
      if (now - item.timestamp > item.ttl) {
        expiredKeys.push(key);
      }
    });

    expiredKeys.forEach(key => {
      this.memoryCache.delete(key);
    });

    // Remove oldest items if cache is too large
    if (this.memoryCache.size > this.config.maxItems) {
      const entries = Array.from(this.memoryCache.entries());
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
      
      const itemsToRemove = entries.slice(0, this.memoryCache.size - this.config.maxItems);
      itemsToRemove.forEach(([key]) => {
        this.memoryCache.delete(key);
      });
    }
  }

  async get<T>(key: string, userId?: string): Promise<T | null> {
    const cacheKey = this.generateKey(key, userId);
    
    // Check memory cache first
    const memoryItem = this.memoryCache.get(cacheKey);
    if (memoryItem) {
      const now = Date.now();
      if (now - memoryItem.timestamp <= memoryItem.ttl) {
        return memoryItem.data as T;
      } else {
        this.memoryCache.delete(cacheKey);
      }
    }

    // Check persistent storage
    try {
      const stored = await AsyncStorage.getItem(cacheKey);
      if (stored) {
        const item: CacheItem<T> = JSON.parse(stored);
        const now = Date.now();
        
        if (now - item.timestamp <= item.ttl) {
          // Move to memory cache for faster access
          this.memoryCache.set(cacheKey, item);
          return item.data;
        } else {
          // Remove expired item
          await AsyncStorage.removeItem(cacheKey);
        }
      }
    } catch (error) {
      console.error('Cache get error:', error);
    }

    return null;
  }

  async set<T>(key: string, data: T, ttl?: number, userId?: string): Promise<void> {
    const cacheKey = this.generateKey(key, userId);
    const item: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.config.defaultTTL,
      version: '1.0',
    };

    // Store in memory cache
    this.memoryCache.set(cacheKey, item);

    // Store in persistent storage
    try {
      await AsyncStorage.setItem(cacheKey, JSON.stringify(item));
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  async invalidate(key: string, userId?: string): Promise<void> {
    const cacheKey = this.generateKey(key, userId);
    
    // Remove from memory cache
    this.memoryCache.delete(cacheKey);
    
    // Remove from persistent storage
    try {
      await AsyncStorage.removeItem(cacheKey);
    } catch (error) {
      console.error('Cache invalidate error:', error);
    }
  }

  async clear(userId?: string): Promise<void> {
    if (userId) {
      // Clear user-specific cache
      const prefix = `${userId}:`;
      const keysToRemove: string[] = [];
      
      this.memoryCache.forEach((_, key) => {
        if (key.startsWith(prefix)) {
          keysToRemove.push(key);
        }
      });
      
      keysToRemove.forEach(key => {
        this.memoryCache.delete(key);
      });
      
      // Clear from persistent storage
      try {
        const allKeys = await AsyncStorage.getAllKeys();
        const userKeys = allKeys.filter(key => key.startsWith(prefix));
        await AsyncStorage.multiRemove(userKeys);
      } catch (error) {
        console.error('Cache clear error:', error);
      }
    } else {
      // Clear all cache
      this.memoryCache.clear();
      try {
        await AsyncStorage.clear();
      } catch (error) {
        console.error('Cache clear error:', error);
      }
    }
  }

  async getMultiple<T>(keys: string[], userId?: string): Promise<Map<string, T | null>> {
    const result = new Map<string, T | null>();
    
    await Promise.all(
      keys.map(async (key) => {
        const value = await this.get<T>(key, userId);
        result.set(key, value);
      })
    );
    
    return result;
  }

  async setMultiple<T>(items: Array<{ key: string; data: T; ttl?: number }>, userId?: string): Promise<void> {
    await Promise.all(
      items.map(async (item) => {
        await this.set(item.key, item.data, item.ttl, userId);
      })
    );
  }

  getStats(): {
    memorySize: number;
    maxItems: number;
    hitRate: number;
    cleanupEnabled: boolean;
  } {
    return {
      memorySize: this.memoryCache.size,
      maxItems: this.config.maxItems,
      hitRate: 0, // TODO: Implement hit rate tracking
      cleanupEnabled: this.config.autoCleanup,
    };
  }

  // Smart cache patterns for specific data types
  async getCachedOrFetch<T>(
    key: string,
    fetchFunction: () => Promise<T>,
    ttl?: number,
    userId?: string
  ): Promise<T> {
    const cached = await this.get<T>(key, userId);
    if (cached !== null) {
      return cached;
    }

    const fresh = await fetchFunction();
    await this.set(key, fresh, ttl, userId);
    return fresh;
  }

  async getWithStaleWhileRevalidate<T>(
    key: string,
    fetchFunction: () => Promise<T>,
    maxStaleTime: number = 60000, // 1 minute
    userId?: string
  ): Promise<T> {
    const cached = await this.get<T>(key, userId);
    const now = Date.now();
    
    if (cached !== null) {
      // Check if data is stale
      const cacheKey = this.generateKey(key, userId);
      const memoryItem = this.memoryCache.get(cacheKey);
      
      if (memoryItem && now - memoryItem.timestamp > maxStaleTime) {
        // Return stale data immediately, but refresh in background
        this.refreshInBackground(key, fetchFunction, userId);
      }
      
      return cached;
    }

    // No cache, fetch fresh data
    const fresh = await fetchFunction();
    await this.set(key, fresh, undefined, userId);
    return fresh;
  }

  private async refreshInBackground<T>(
    key: string,
    fetchFunction: () => Promise<T>,
    userId?: string
  ): Promise<void> {
    try {
      const fresh = await fetchFunction();
      await this.set(key, fresh, undefined, userId);
    } catch (error) {
      console.error('Background refresh error:', error);
    }
  }
}

export default SmartCache.getInstance({
  defaultTTL: 5 * 60 * 1000, // 5 minutes
  maxItems: 200,
  compressionEnabled: true,
  autoCleanup: true,
});

// Cache key constants
export const CACHE_KEYS = {
  DASHBOARD_STATS: 'dashboard_stats',
  PROFILE_COMPLETION: 'profile_completion',
  USER_PROFILE: 'user_profile',
  CREATORS_POPULAR: 'creators_popular',
  CREATORS_SEARCH: 'creators_search',
  CAMPAIGNS: 'campaigns',
  RFPS: 'rfps',
  CONTRACTS: 'contracts',
  WALLET_BALANCE: 'wallet_balance',
  TRANSACTIONS: 'transactions',
  CAMPAIGN_LISTS: 'campaign_lists',
  NOTIFICATIONS: 'notifications',
};