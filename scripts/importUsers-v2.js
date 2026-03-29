/**
 * Script to import users from text file (without transaction)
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

    let startIndex = 0;
    if (lines[0].toLowerCase().includes('username')) {
        startIndex = 1;
    }

    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.split(/\s+/);
        if (parts.length >= 2) {
            users.push({
                username: parts[0],
                email: parts[1]
            });
        }
    }

    return users;
}

async function importUsers() {
    const filePath = process.argv[2];

    if (!filePath) {
        console.error('❌ Usage: node importUsers.js <file-path>');
        process.exit(1);
    }

    if (!fs.existsSync(filePath)) {
        console.error(`❌ File not found: ${filePath}`);
        process.exit(1);
    }

    try {
        await mongoose.connect('mongodb://localhost:27017/NNPTUD-C2');
        console.log('✅ Connected to MongoDB\n');

        // Parse users
        const usersData = parseUsersFromFile(filePath);
        console.log(`📋 Found ${usersData.length} users to import\n`);

        if (usersData.length === 0) {
            console.error('❌ No valid user data found');
            process.exit(1);
        }

        // Get user role
        const userRole = await roleModel.findOne({ name: "user" });
        if (!userRole) {
            console.error('❌ Role "user" not found');
            process.exit(1);
        }

        let successCount = 0;
        let errorCount = 0;

        // Import each user (no transaction)
        for (const userData of usersData) {
            try {
                const randomPassword = generateRandomPassword(16);

                // Create user
                const newUser = new userModel({
                    username: userData.username,
                    password: randomPassword,
                    email: userData.email,
                    role: userRole._id
                });
                await newUser.save();

                // Create cart
                const newCart = new cartModel({ user: newUser._id });
                await newCart.save();

                // Send email
                try {
                    await sendPasswordEmail(userData.email, userData.username, randomPassword);
                    console.log(`✅ ${userData.username} - Email sent`);
                } catch (err) {
                    console.log(`⚠️  ${userData.username} - User created, email failed: ${err.message}`);
                }

                successCount++;

            } catch (err) {
                console.error(`❌ ${userData.username} - ${err.message}`);
                errorCount++;
            }
        }

        // Summary
        console.log('\n' + '='.repeat(50));
        console.log(`✅ Import completed!`);
        console.log(`   📊 Success: ${successCount}`);
        console.log(`   ❌ Errors: ${errorCount}`);
        console.log('='.repeat(50));

    } catch (err) {
        console.error('❌ Failed:', err.message);
    } finally {
        await mongoose.disconnect();
        console.log('\n✅ Disconnected\n');
        process.exit(0);
    }
}

importUsers();
