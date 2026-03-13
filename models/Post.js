const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  authorUid: { type: String, required: true },
  authorName: { type: String, default: 'User' },
  authorPhoto: { type: String, default: '' },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const postSchema = new mongoose.Schema({
  authorUid: { type: String, required: true },
  authorName: { type: String, default: 'User' },
  authorPhoto: { type: String, default: '' },
  authorHeadline: { type: String, default: '' },
  caption: { type: String, required: true },
  imageURL: { type: String, default: '' },
  likes: [{ type: String }], // array of UIDs
  comments: [commentSchema],
}, { timestamps: true });

module.exports = mongoose.model('Post', postSchema);
