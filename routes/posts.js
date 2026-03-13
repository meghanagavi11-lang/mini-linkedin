const express = require('express');
const router = express.Router();
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');
const Post = require('../models/Post');
const User = require('../models/User');
const verifyToken = require('../middleware/auth');
const { runSkillMatch } = require('../utils/skillMatch');

// Use memory storage so we can stream to Cloudinary
const upload = multer({ storage: multer.memoryStorage() });

// Helper: upload buffer to Cloudinary
const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'minilinkedin/posts' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

// GET all posts (public feed) - newest first
router.get('/', async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET posts by a specific user
router.get('/user/:uid', async (req, res) => {
  try {
    const posts = await Post.find({ authorUid: req.params.uid }).sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create a new post
router.post('/', verifyToken, upload.single('image'), async (req, res) => {
  try {
    const { caption } = req.body;
    if (!caption || !caption.trim()) {
      return res.status(400).json({ error: 'Caption is required' });
    }

    // Fetch author info
    const author = await User.findOne({ uid: req.user.uid });
    const authorName = author?.displayName || req.user.name || 'User';
    const authorPhoto = author?.photoURL || req.user.picture || '';
    const authorHeadline = author?.headline || '';

    let imageURL = '';
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer);
      imageURL = result.secure_url;
    }

    const post = await Post.create({
      authorUid: req.user.uid,
      authorName,
      authorPhoto,
      authorHeadline,
      caption,
      imageURL,
    });

    // Trigger skill match in background
    runSkillMatch(post);

    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT toggle like on a post
router.put('/:id/like', verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const uid = req.user.uid;
    const alreadyLiked = post.likes.includes(uid);
    if (alreadyLiked) {
      post.likes = post.likes.filter(u => u !== uid);
    } else {
      post.likes.push(uid);
    }
    await post.save();
    res.json({ likes: post.likes.length, liked: !alreadyLiked });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add a comment
router.post('/:id/comment', verifyToken, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ error: 'Comment text required' });

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const author = await User.findOne({ uid: req.user.uid });
    const comment = {
      authorUid: req.user.uid,
      authorName: author?.displayName || 'User',
      authorPhoto: author?.photoURL || '',
      text,
    };
    post.comments.push(comment);
    await post.save();
    res.json(post.comments[post.comments.length - 1]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a post (own only)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.authorUid !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
