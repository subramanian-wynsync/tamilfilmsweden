import SeatLock from '../Models/SeatLock.js';

export const startLockCleanup = () => {
  console.log('🧹 Starting seat lock cleanup job...');
  
  // Run every 30 seconds for faster cleanup
  const CLEANUP_INTERVAL = 30 * 1000; // 30 seconds
  
  const cleanupExpiredLocks = async () => {
    try {
      const now = new Date();
      
      // Delete locks that have expired
      const result = await SeatLock.deleteMany({
        expiresAt: { $lte: now }
      });
      
      if (result.deletedCount > 0) {
        console.log(`🧹 Cleaned up ${result.deletedCount} expired seat locks at ${now.toISOString()}`);
      }
    } catch (error) {
      console.error('❌ Error cleaning up expired locks:', error);
    }
  };
  
  // Run immediately on startup
  cleanupExpiredLocks();
  
  // Then run at intervals
  setInterval(cleanupExpiredLocks, CLEANUP_INTERVAL);
  
  console.log(`✅ Lock cleanup job started - running every ${CLEANUP_INTERVAL/1000} seconds`);
};