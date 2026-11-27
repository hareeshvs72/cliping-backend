const mongoose = require('mongoose');

const clipSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Clip title is required'],
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    startTime: {
      type: Number,
      required: true,
      min: 0
    },
    endTime: {
      type: Number,
      required: true,
      min: 0
    },
    highlightScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    originalPath: {
      type: String,
      default: ''
    },
    processedPath: {
      type: String,
      default: ''
    },
    aspectRatio: {
      type: String,
      enum: ['9:16', '1:1', '16:9'],
      default: '9:16'
    },
    captionSettings: {
      style: {
        type: String,
        enum: ['classic', 'bold', 'highlight', 'minimal'],
        default: 'bold'
      },
      fontSize: {
        type: Number,
        default: 24
      },
      fontColor: {
        type: String,
        default: '#FFFFFF'
      },
      highlightColor: {
        type: String,
        default: '#8B5CF6' // ClipForge Purple
      },
      position: {
        type: String,
        enum: ['top', 'middle', 'bottom'],
        default: 'middle'
      }
    },
    subtitles: [
      {
        start: Number,
        end: Number,
        text: String
      }
    ],
    status: {
      type: String,
      enum: ['suggested', 'rendering', 'ready', 'failed'],
      default: 'suggested',
      index: true
    }
  },
  {
    timestamps: true
  }
);

clipSchema.index({ projectId: 1, createdAt: -1 });
clipSchema.index({ userId: 1, createdAt: -1 });

const Clip = mongoose.model('Clip', clipSchema);
module.exports = Clip;

