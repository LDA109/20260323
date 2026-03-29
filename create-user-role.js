const mongoose = require('mongoose');
const roleModel = require('./schemas/roles');

async function createUserRole() {
  try {
    await mongoose.connect('mongodb://localhost:27017/NNPTUD-C2');
    console.log('✅ Connected to MongoDB');
    
    // Check if user role exists
    const existingRole = await roleModel.findOne({ name: "user" });
    
    if (existingRole) {
      console.log('✅ Role "user" already exists');
      console.log(`   ID: ${existingRole._id}`);
    } else {
      console.log('📝 Creating role "user"...');
      const newRole = new roleModel({
        name: "user",
        permissions: []
      });
      await newRole.save();
      console.log(`✅ Role "user" created successfully!`);
      console.log(`   ID: ${newRole._id}`);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

createUserRole();
