const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters']
    },
    originalVideo: {
      type: String,
      required: [true, 'Original video source or file path is required']
    },
    sourceUrl: {
      type: String,
      default: ''
    },
    localVideoPath: {
      type: String,
      default: ''
    },
    sourceType: {
      type: String,
      enum: ['upload', 'url'],
      default: 'upload'
    },
    duration: {
      type: Number,
      default: 0
    },
    fileSize: {
      type: Number,
      default: 0
    },
    mimeType: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['created', 'processing', 'completed', 'failed'],
      default: 'created',
      index: true
    },
    metadata: {
      width: Number,
      height: Number,
      fps: Number,
      codec: String
    }
  },
  {
    timestamps: true
  }
);

// Compound index for user query performance
projectSchema.index({ userId: 1, createdAt: -1 });

const Project = mongoose.model('Project', projectSchema);
module.exports = Project;

