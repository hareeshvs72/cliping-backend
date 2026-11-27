/**
 * ClipForge AI - Phase 6 Complete End-to-End System Integration Test
 * Verifies the entire MVC SaaS workflow from registration to clip generation and download.
 * Uses native Node 20 fetch with zero extra test dependencies.
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const http = require('http');

const app = require('../src/app');
const { MONGODB_URI, INTERNAL_SERVICE_SECRET, PROCESSED_DIR } = require('../src/config/environment');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Clip = require('../src/models/Clip');
const ProcessingJob = require('../src/models/ProcessingJob');

const TEST_EMAIL = `phase6_tester_${Date.now()}@clipforge.local`;
const TEST_PASSWORD = 'Password123!';

async function runEndToEndTests() {
  console.log('--- Starting ClipForge AI Phase 6 Complete End-to-End System Tests ---');
  const results = [];

  function assertTest(condition, testName) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      results.push({ name: testName, status: 'PASSED' });
    } else {
      console.log(`❌ FAIL: ${testName}`);
      results.push({ name: testName, status: 'FAILED' });
    }
  }

  const server = http.createServer(app);
  let baseUrl;

  try {
    // 1. Database Connection
    await mongoose.connect(MONGODB_URI);
    assertTest(mongoose.connection.readyState === 1, 'Connected to MongoDB for E2E Suite');

    // Start ephemeral local server
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    // 2. User Registration
    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Phase6 Tester',
        email: TEST_EMAIL,
        password: TEST_PASSWORD
      })
    });
    const regData = await regRes.json();

    assertTest(
      regRes.status === 201 && regData.data && regData.data.token,
      'User Registration (POST /api/v1/auth/register) returns JWT token'
    );

    const token = regData.data.token;
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    };

    // 3. User Login
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEST_EMAIL,
        password: TEST_PASSWORD
      })
    });
    const loginData = await loginRes.json();

    assertTest(
      loginRes.status === 200 && loginData.data.user.email === TEST_EMAIL,
      'User Login (POST /api/v1/auth/login) returns valid session'
    );

    // 4. Create Project with URL
    const createProjectRes = await fetch(`${baseUrl}/api/v1/projects`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Phase 6 Master Video Test',
        sourceType: 'url',
        videoUrl: 'https://archive.org/download/sample_video/sample_1080p.mp4'
      })
    });
    const projectData = await createProjectRes.json();

    const project = projectData.data;
    assertTest(
      createProjectRes.status === 201 && project && project._id,
      'Create Project (POST /api/v1/projects) creates project record'
    );

    const projectId = project._id;

    // 5. Start Processing Job
    const startJobRes = await fetch(`${baseUrl}/api/v1/projects/${projectId}/process`, {
      method: 'POST',
      headers: authHeaders
    });
    const jobData = await startJobRes.json();

    assertTest(
      startJobRes.status === 202 && jobData.data && jobData.data._id,
      'Start Processing Job (POST /api/v1/projects/:id/process) initiates processing job'
    );

    const jobId = jobData.data._id;

    // 6. Internal Webhook: Python Microservice updates job status
    const statusUpdateRes = await fetch(`${baseUrl}/api/v1/jobs/${jobId}/internal-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-service-secret': INTERNAL_SERVICE_SECRET
      },
      body: JSON.stringify({
        status: 'processing',
        progress: 55,
        currentStep: 'Analyzing highlights'
      })
    });
    const statusData = await statusUpdateRes.json();

    assertTest(
      statusUpdateRes.status === 200 && statusData.data.progress === 55,
      'Internal Status Webhook (PATCH /api/v1/jobs/:jobId/internal-status) updates progress'
    );

    // 7. Internal Webhook: Python Microservice pushes detected highlight clips
    const clipsWebhookRes = await fetch(`${baseUrl}/api/v1/jobs/${jobId}/internal-clips`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-service-secret': INTERNAL_SERVICE_SECRET
      },
      body: JSON.stringify({
        projectId: projectId,
        clips: [
          {
            title: 'Hook Moment 1',
            description: 'Powerful conversational opening',
            startTime: 2.0,
            endTime: 22.5,
            highlightScore: 0.94,
            aspectRatio: '9:16',
            subtitles: [
              { start: 0.0, end: 3.0, text: 'Welcome to ClipForge AI' },
              { start: 3.5, end: 7.0, text: 'Transforming video creation forever' }
            ]
          },
          {
            title: 'Key Takeaway 2',
            description: 'Actionable insight',
            startTime: 30.0,
            endTime: 55.0,
            highlightScore: 0.88,
            aspectRatio: '9:16',
            subtitles: [
              { start: 0.0, end: 4.0, text: 'Here is the secret strategy' }
            ]
          }
        ]
      })
    });
    const clipsData = await clipsWebhookRes.json();

    assertTest(
      clipsWebhookRes.status === 201 && clipsData.data.length === 2,
      'Internal Clips Webhook (POST /api/v1/jobs/:jobId/internal-clips) persists suggested clips'
    );

    const createdClips = clipsData.data;
    const clip1Id = createdClips[0]._id;

    // 7. Client queries project clips
    const getClipsRes = await fetch(`${baseUrl}/api/v1/projects/${projectId}/clips`, {
      headers: authHeaders
    });
    const fetchedClipsData = await getClipsRes.json();

    assertTest(
      getClipsRes.status === 200 && fetchedClipsData.data.length === 2,
      'Get Project Clips (GET /api/v1/projects/:projectId/clips) returns clips to authenticated owner'
    );

    // 8. Studio Editor: Update clip timing and subtitle lines
    const updateClipRes = await fetch(`${baseUrl}/api/v1/clips/${clip1Id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Refined Hook Moment 1',
        startTime: 2.5,
        endTime: 21.0,
        aspectRatio: '9:16',
        captionSettings: {
          style: 'highlight',
          fontSize: 26
        },
        subtitles: [
          { start: 0.0, end: 2.5, text: 'Customized subtitle text line 1' }
        ]
      })
    });
    const updateData = await updateClipRes.json();

    assertTest(
      updateClipRes.status === 200 &&
      updateData.data.title === 'Refined Hook Moment 1' &&
      updateData.data.captionSettings.style === 'highlight',
      'Update Clip Studio Settings (PATCH /api/v1/clips/:clipId) stores customized parameters'
    );

    // 9. Simulate rendered video file existence for download verification
    const mockProcessedVideo = path.join(PROCESSED_DIR, `e2e_test_clip_${clip1Id}.mp4`);
    fs.writeFileSync(mockProcessedVideo, 'ClipForge AI Mock Rendered MP4 Video Content');

    const renderCompleteRes = await fetch(`${baseUrl}/api/v1/clips/${clip1Id}/internal-rendered`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-service-secret': INTERNAL_SERVICE_SECRET
      },
      body: JSON.stringify({
        processedPath: mockProcessedVideo
      })
    });
    const renderData = await renderCompleteRes.json();

    assertTest(
      renderCompleteRes.status === 200 && renderData.data.status === 'ready',
      'Clip Render Callback (PATCH /api/v1/clips/:clipId/internal-rendered) sets clip status to ready'
    );

    // 10. Download Clip Verification (Bearer token)
    const downloadRes = await fetch(`${baseUrl}/api/v1/clips/${clip1Id}/download`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const downloadText = await downloadRes.text();

    assertTest(
      downloadRes.status === 200 &&
      downloadRes.headers.get('content-type').includes('video/mp4') &&
      downloadText.includes('ClipForge AI Mock Rendered MP4 Video Content'),
      'Download Clip (GET /api/v1/clips/:clipId/download with Bearer token) streams MP4 file'
    );

    // 11. Download Clip Verification (Query token for browser window.open)
    const downloadQueryRes = await fetch(`${baseUrl}/api/v1/clips/${clip1Id}/download?token=${token}`);
    const downloadQueryText = await downloadQueryRes.text();

    assertTest(
      downloadQueryRes.status === 200 &&
      downloadQueryRes.headers.get('content-type').includes('video/mp4') &&
      downloadQueryText.includes('ClipForge AI Mock Rendered MP4 Video Content'),
      'Download Clip (GET /api/v1/clips/:clipId/download?token=...) supports direct browser navigation'
    );

    // 12. Security Test: Unauthorized access without token
    const unauthDownloadRes = await fetch(`${baseUrl}/api/v1/clips/${clip1Id}/download`);

    assertTest(
      unauthDownloadRes.status === 401,
      'Download Clip rejects unauthenticated requests with 401 Unauthorized'
    );

    // Clean up mock file
    if (fs.existsSync(mockProcessedVideo)) {
      fs.unlinkSync(mockProcessedVideo);
    }

    // 13. Delete Clip
    const deleteClipRes = await fetch(`${baseUrl}/api/v1/clips/${clip1Id}`, {
      method: 'DELETE',
      headers: authHeaders
    });

    assertTest(
      deleteClipRes.status === 200,
      'Delete Clip (DELETE /api/v1/clips/:clipId) removes clip successfully'
    );

    // 14. Delete Project
    const deleteProjectRes = await fetch(`${baseUrl}/api/v1/projects/${projectId}`, {
      method: 'DELETE',
      headers: authHeaders
    });

    assertTest(
      deleteProjectRes.status === 200,
      'Delete Project (DELETE /api/v1/projects/:projectId) cascades project cleanup'
    );

    // Clean up test user
    await User.deleteOne({ email: TEST_EMAIL });

    console.log('\n--- Phase 6 End-to-End Test Summary ---');
    console.log(`Total tests: ${results.length}`);
    console.log(`Passed: ${results.filter((r) => r.status === 'PASSED').length}`);
    console.log(`Failed: ${results.filter((r) => r.status === 'FAILED').length}`);
  } catch (err) {
    console.error('E2E Test Suite Error:', err);
  } finally {
    if (server) {
      server.close();
    }
    await mongoose.disconnect();
  }
}

runEndToEndTests();
