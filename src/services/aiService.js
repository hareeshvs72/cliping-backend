const { PYTHON_AI_URL, INTERNAL_SERVICE_SECRET } = require('../config/environment');

class AIService {
  /**
   * Health check for Python AI FastAPI service
   */
  async checkHealth() {
    try {
      const response = await fetch(`${PYTHON_AI_URL}/health`, {
        headers: {
          'x-service-secret': INTERNAL_SERVICE_SECRET
        }
      });
      return response.ok;
    } catch (err) {
      return false;
    }
  }

  /**
   * Request Python service to start processing a video
   */
  async submitProcessingJob({ jobId, projectId, videoPath }) {
    try {
      const response = await fetch(`${PYTHON_AI_URL}/api/v1/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-service-secret': INTERNAL_SERVICE_SECRET
        },
        body: JSON.stringify({
          job_id: jobId.toString(),
          project_id: projectId.toString(),
          video_path: videoPath
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`AI Service error: ${errorText}`);
      }

      return await response.json();
    } catch (err) {
      console.error('[AIService] Failed to trigger Python processing:', err.message);
      throw err;
    }
  }

  /**
   * Request Python service to render clip with custom captions and timings
   */
  async renderClip({ clipId, videoPath, startTime, endTime, aspectRatio, captionSettings, subtitles }) {
    try {
      const response = await fetch(`${PYTHON_AI_URL}/api/v1/clips/render`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-service-secret': INTERNAL_SERVICE_SECRET
        },
        body: JSON.stringify({
          clip_id: clipId.toString(),
          video_path: videoPath,
          start_time: startTime,
          end_time: endTime,
          aspect_ratio: aspectRatio || '9:16',
          caption_settings: captionSettings,
          subtitles: subtitles || []
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`AI Render error: ${errorText}`);
      }

      return await response.json();
    } catch (err) {
      console.error('[AIService] Failed to trigger Python clip rendering:', err.message);
      throw err;
    }
  }
}

module.exports = new AIService();

