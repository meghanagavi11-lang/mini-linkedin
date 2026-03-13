const express = require('express');
const router = express.Router();
const User = require('../models/User');
const verifyToken = require('../middleware/auth');
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');

// Multer memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Helper: upload buffer to Cloudinary
const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'minilinkedin/avatars' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

// GET all users (for skill matching / people discovery)
router.get('/', verifyToken, async (req, res) => {
  try {
    const users = await User.find({}, '-__v').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET user profile by UID
router.get('/:uid', async (req, res) => {
  try {
    let user = await User.findOne({ uid: req.params.uid });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update own profile
router.put('/:uid', verifyToken, async (req, res) => {
  if (req.user.uid !== req.params.uid) {
    return res.status(403).json({ error: 'Unauthorized: Cannot edit another user\'s profile' });
  }
  try {
    const { displayName, headline, bio, skills, location, photoURL } = req.body;
    const update = {};
    if (displayName !== undefined) update.displayName = displayName;
    if (headline !== undefined) update.headline = headline;
    if (bio !== undefined) update.bio = bio;
    if (skills !== undefined) update.skills = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim()).filter(Boolean);
    if (location !== undefined) update.location = location;
    if (photoURL !== undefined) update.photoURL = photoURL;

    const user = await User.findOneAndUpdate(
      { uid: req.params.uid },
      { $set: update },
      { new: true, upsert: true }
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST upload profile picture (avatar)
router.post('/upload-avatar', verifyToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image file provided' });
    
    const result = await uploadToCloudinary(req.file.buffer);
    const photoURL = result.secure_url;
    
    // Update user in DB
    const user = await User.findOneAndUpdate(
      { uid: req.user.uid },
      { $set: { photoURL } },
      { new: true, upsert: true }
    );
    
    res.json({ photoURL, user });
  } catch (err) {
    console.error('Avatar upload error:', err.message);
    res.status(500).json({ error: 'Failed to upload profile picture' });
  }
});

// POST create or sync user on first login
router.post('/sync', verifyToken, async (req, res) => {
  try {
    const { uid, displayName, email, photoURL } = req.user;
    let user = await User.findOne({ uid });
    if (!user) {
      user = await User.create({ uid, displayName: displayName || '', email: email || '', photoURL: photoURL || '' });
      console.log(`New user synced: ${uid}`);
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
