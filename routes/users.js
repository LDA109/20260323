var express = require("express");
var router = express.Router();
let { postUserValidator, validateResult } = require('../utils/validatorHandler')
let userController = require('../controllers/users')
let cartModel = require('../schemas/cart');
let { checkLogin, checkRole } = require('../utils/authHandler.js')
let { generateRandomPassword, parseUsersData } = require('../utils/importUsersHandler')
let { sendPasswordEmail } = require('../utils/sendMailHandler')

let userModel = require("../schemas/users");
let roleModel = require("../schemas/roles");
const { default: mongoose } = require("mongoose");
//- Strong password

router.get("/", checkLogin,
  checkRole("ADMIN", "MODERATOR"), async function (req, res, next) {
    let users = await userModel
      .find({ isDeleted: false })
      .populate({
        'path': 'role',
        'select': "name"
      })
    res.send(users);
  });

router.get("/:id", checkLogin, async function (req, res, next) {
  try {
    let result = await userModel
      .find({ _id: req.params.id, isDeleted: false })
    if (result.length > 0) {
      res.send(result);
    }
    else {
      res.status(404).send({ message: "id not found" });
    }
  } catch (error) {
    res.status(404).send({ message: "id not found" });
  }
});

router.post("/",  postUserValidator, validateResult,
  async function (req, res, next) {
    let session = await mongoose.startSession()
    let transaction = session.startTransaction()
    try {
      let newItem = await userController.CreateAnUser(
        req.body.username,
        req.body.password,
        req.body.email,
        req.body.role,
        session
      )
      let newCart = new cartModel({
        user: newItem._id
      })
      let result = await newCart.save({ session })
      result = await result.populate('user')
      session.commitTransaction();
      session.endSession()
      res.send(result)
    } catch (err) {
      session.abortTransaction()
      session.endSession()
      res.status(400).send({ message: err.message });
    }
  });

router.put("/:id", async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await userModel.findById(id);
    for (const key of Object.keys(req.body)) {
      updatedItem[key] = req.body[key];
    }
    await updatedItem.save();

    if (!updatedItem) return res.status(404).send({ message: "id not found" });

    let populated = await userModel
      .findById(updatedItem._id)
    res.send(populated);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.delete("/:id", async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await userModel.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );
    if (!updatedItem) {
      return res.status(404).send({ message: "id not found" });
    }
    res.send(updatedItem);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

// Import users from data
router.post("/import", async function (req, res, next) {
  let session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    // Parse user data from request
    const usersData = parseUsersData(req.body.data);
    
    if (!usersData || usersData.length === 0) {
      return res.status(400).send({ message: "No valid user data provided" });
    }

    // Get user role from database
    const userRole = await roleModel.findOne({ name: "user" });
    if (!userRole) {
      session.abortTransaction();
      session.endSession();
      return res.status(400).send({ message: "User role not found in database" });
    }

    const results = {
      success: [],
      errors: []
    };

    // Import each user
    for (const userData of usersData) {
      try {
        // Generate random password
        const randomPassword = generateRandomPassword(16);

        // Create user
        const newUser = await userController.CreateAnUser(
          userData.username,
          randomPassword,
          userData.email,
          userRole._id,
          session
        );

        // Create cart for user
        const newCart = new cartModel({
          user: newUser._id
        });
        await newCart.save({ session });

        // Send password email
        try {
          await sendPasswordEmail(userData.email, userData.username, randomPassword);
        } catch (emailError) {
          console.error(`Failed to send email to ${userData.email}:`, emailError);
          // Don't fail the whole operation if email fails
        }

        results.success.push({
          username: userData.username,
          email: userData.email,
          message: "User created successfully and email sent"
        });

      } catch (userError) {
        results.errors.push({
          username: userData.username,
          email: userData.email,
          error: userError.message
        });
      }
    }

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    res.send({
      message: `Import completed: ${results.success.length} users created, ${results.errors.length} errors`,
      data: results
    });

  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).send({ 
      message: "Import failed",
      error: err.message 
    });
  }
});

module.exports = router;