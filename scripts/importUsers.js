/**
 * Script to import users from text file
 * Usage: node scripts/importUsers.js <file-path>
 * 
 * File format:
 * username email
 * user01 user01@haha.com
 * user02 user02@haha.com
 * ...
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const userModel = require('../schemas/users');
const roleModel = require('../schemas/roles');
const cartModel = require('../schemas/cart');
const { sendPasswordEmail } = require('../utils/sendMailHandler');

// Generate random password
function generateRandomPassword(length = 16) {
    return crypto.randomBytes(Math.ceil(length / 2))
        .toString('hex')
        .slice(0, length);
}

// Parse user data from file
function parseUsersFromFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.trim().split('\n');
    const users = [];

    // Skip header if exists
    let startIndex = 0;
    if (lines[0].toLowerCase().includes('username')) {
        startIndex = 1;
    }

    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.split(/\s+/); // Split by whitespace
        if (parts.length >= 2) {
            users.push({
                username: parts[0],
                email: parts[1]
            });
        }
    }

    return users;
}

// Main import function
async function importUsers() {
    const filePath = process.argv[2];

    if (!filePath) {
        console.error('❌ Error: Please provide file path');
        console.log('Usage: node scripts/importUsers.js <file-path>');
        process.exit(1);
    }

    if (!fs.existsSync(filePath)) {
        console.error(`❌ Error: File not found: ${filePath}`);
        process.exit(1);
    }

    // Connect to MongoDB
    try {
        await mongoose.connect('mongodb://localhost:27017/NNPTUD-C2');
        console.log('✅ Connected to MongoDB');
    } catch (err) {
        console.error('❌ Failed to connect to MongoDB:', err.message);
        process.exit(1);
    }

    try {
        // Parse users from file
        console.log(`📂 Reading file: ${filePath}`);
        const usersData = parseUsersFromFile(filePath);
        console.log(`📋 Found ${usersData.length} users to import\n`);

        if (usersData.length === 0) {
            console.error('❌ No valid user data found in file');
            process.exit(1);
        }

        // Get user role from database
        const userRole = await roleModel.findOne({ name: "user" });
        if (!userRole) {
            console.error('❌ User role not found. Please create "user" role first');
            process.exit(1);
        }

        const results = {
            success: [],
            errors: []
        };

        // Import each user (without transaction for local MongoDB)
        for (const userData of usersData) {
            try {
                // Generate random password
                const randomPassword = generateRandomPassword(16);

                // Create user
                const newUser = new userModel({
                    username: userData.username,
                    password: randomPassword,
                    email: userData.email,
                    role: userRole._id
                });
                await newUser.save();

                // Create cart for user
                const newCart = new cartModel({
                    user: newUser._id
                });
                await newCart.save();

                // Send password email
                try {
                    await sendPasswordEmail(userData.email, userData.username, randomPassword);
                    console.log(`✅ ${userData.username} (${userData.email}) - Password sent`);
                } catch (emailError) {
                    console.warn(`⚠️  ${userData.username} - User created but email failed: ${emailError.message}`);
                }

                results.success.push({
                    username: userData.username,
                    email: userData.email,
                    password: randomPassword
                });

            } catch (userError) {
                console.error(`❌ ${userData.username} - ${userError.message}`);
                results.errors.push({
                    username: userData.username,
                    email: userData.email,
                    error: userError.message
                });
            }
        }

        // Print summary
        console.log('\n' + '='.repeat(50));
        console.log(`✅ Import completed!`);
        console.log(`   - Success: ${results.success.length}`);
        console.log(`   - Errors: ${results.errors.length}`);
        console.log('='.repeat(50));

        if (results.errors.length > 0) {
            console.log('\n❌ Errors:');
            results.errors.forEach(err => {
                console.log(`   - ${err.username}: ${err.error}`);
            });
        }

    } catch (err) {
        console.error('❌ Import failed:', err.message);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        console.log('\n✅ Disconnected from MongoDB');
    }
}

importUsers();
