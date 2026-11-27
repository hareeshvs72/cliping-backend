const fs = require('fs');
const path = require('path');
const { UPLOAD_DIR, PROCESSED_DIR } = require('../config/environment');

class StorageService {
  /**
   * Safely delete a file from local storage
   */
  async deleteFile(filePath) {
    if (!filePath) return false;

    try {
      const resolvedPath = path.resolve(filePath);

      // Security check: ensure path is inside UPLOAD_DIR or PROCESSED_DIR
      const isInsideUploads = resolvedPath.startsWith(path.resolve(UPLOAD_DIR));
      const isInsideProcessed = resolvedPath.startsWith(path.resolve(PROCESSED_DIR));

      if (!isInsideUploads && !isInsideProcessed) {
        console.warn(`[StorageService] Refusing to delete path outside storage bounds: ${filePath}`);
        return false;
      }

      if (fs.existsSync(resolvedPath)) {
        await fs.promises.unlink(resolvedPath);
        return true;
      }
    } catch (err) {
      console.error(`[StorageService] Error deleting file ${filePath}:`, err.message);
    }
    return false;
  }

  /**
   * Check if file exists and return size
   */
  getFileStats(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        return {
          exists: true,
          size: stats.size,
          createdAt: stats.birthtime
        };
      }
    } catch (err) {
      // ignore
    }
    return { exists: false, size: 0 };
  }
}

module.exports = new StorageService();

