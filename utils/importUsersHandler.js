const crypto = require('crypto');

/**
 * Generate random password with specified length
 * @param {number} length - Password length (default 16)
 * @returns {string} Random password
 */
function generateRandomPassword(length = 16) {
    return crypto.randomBytes(Math.ceil(length / 2))
        .toString('hex')
        .slice(0, length);
}

/**
 * Parse user data from string format
 * Format: username, email (one user per line)
 * @param {string} dataString - Raw user data
 * @returns {array} Array of {username, email}
 */
function parseUsersData(dataString) {
    const lines = dataString.trim().split('\n');
    const users = [];

    // Skip header line if exists
    let startIndex = 0;
    if (lines[0].toLowerCase().includes('username')) {
        startIndex = 1;
    }

    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.split('\t');
        if (parts.length >= 2) {
            users.push({
                username: parts[0].trim(),
                email: parts[1].trim()
            });
        }
    }

    return users;
}

module.exports = {
    generateRandomPassword,
    parseUsersData
}
