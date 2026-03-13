const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientUid: { type: String, required: true },
  senderUid: { type: String, required: true },
  senderName: { type: String, default: 'Someone' },
  senderPhoto: { type: String, default: '' },
  type: { type: String, default: 'skill_match' },
  skill: { type: String, default: '' },
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
  message: { type: String, default: '' },
  read: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
