const fs = require('fs');
const path = require('path');

/**
 * Safely deletes an uploaded file given its relative path (e.g. '/uploads/berita/img.jpg').
 * Silently does nothing if the path is falsy or the file doesn't exist.
 *
 * @param {string|null} relativePath - The path stored in DB (relative to backend root)
 */
function deleteUploadedFile(relativePath) {
  if (!relativePath) return;
  const fullPath = path.join(__dirname, '..', relativePath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

module.exports = { deleteUploadedFile };
