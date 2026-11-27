const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

class VideoService {
  /**
   * Probe video file duration and stream details via ffprobe
   */
  async probeVideo(filePath) {
    try {
      const cmd = `ffprobe -v error -show_entries format=duration,size,bit_rate:stream=width,height,codec_name -of json "${filePath}"`;
      const { stdout } = await execPromise(cmd);
      const data = JSON.parse(stdout);

      const duration = data.format && data.format.duration ? parseFloat(data.format.duration) : 0;
      const videoStream = data.streams && data.streams.find((s) => s.width && s.height);

      return {
        duration: Math.round(duration),
        width: videoStream ? videoStream.width : null,
        height: videoStream ? videoStream.height : null,
        codec: videoStream ? videoStream.codec_name : null
      };
    } catch (err) {
      // If ffprobe is not yet installed in local PATH or fails, return safe defaults
      return {
        duration: 0,
        width: null,
        height: null,
        codec: null
      };
    }
  }
}

module.exports = new VideoService();

