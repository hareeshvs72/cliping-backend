const mongoose = require('mongoose');

const processingJobSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
      default: 'pending',
      index: true
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    currentStep: {
      type: String,
      default: 'queued'
    },
    errorMessage: {
      type: String,
      default: ''
    },
    startedAt: {
      type: Date
    },
    completedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

processingJobSchema.index({ userId: 1, createdAt: -1 });

const ProcessingJob = mongoose.model('ProcessingJob', processingJobSchema);
module.exports = ProcessingJob;

