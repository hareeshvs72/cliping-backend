const fs = require('fs');
const path = require('path');
const connectDB = require('../src/config/database');
const app = require('../src/app');
const mongoose = require('mongoose');

async function runTests() {
  console.log('--- Starting ClipForge AI Phase 1 Automated Tests ---');

  // Connect to DB
  await connectDB();

  const PORT = 5001;
  const server = app.listen(PORT, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${PORT}/api/v1`;

  const results = [];
  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      results.push({ test: message, status: 'PASSED' });
    } else {
      console.error(`❌ FAIL: ${message}`);
      results.push({ test: message, status: 'FAILED' });
    }
  }

  try {
    // 1. Health check
    const healthRes = await fetch(`http://127.0.0.1:${PORT}/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200 && healthData.status === 'healthy', 'GET /health returns healthy');

    // Clean up previous test user if exists
    const testEmail = `phase1_test_${Date.now()}@example.com`;
    const testPassword = 'Password123!';

    // 2. User registration
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Phase1 Tester',
        email: testEmail,
        password: testPassword
      })
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.data.token, 'POST /auth/register creates user and returns token');

    const token = regData.data.token;

    // 3. Duplicate registration should fail with 409
    const dupRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate Tester',
        email: testEmail,
        password: testPassword
      })
    });
    assert(dupRes.status === 409, 'POST /auth/register prevents duplicate email with 409 Conflict');

    // 4. User login
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword
      })
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200 && loginData.data.token, 'POST /auth/login returns token for valid credentials');

    // 5. Protected route without token should return 401
    const unauthRes = await fetch(`${baseUrl}/auth/me`);
    assert(unauthRes.status === 401, 'GET /auth/me rejects unauthenticated request with 401');

    // 6. Protected route with valid token
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const meData = await meRes.json();
    assert(meRes.status === 200 && meData.data.email === testEmail, 'GET /auth/me returns authenticated user profile');

    // 7. Video Upload & Project Creation
    // Create a mock video sample file
    const sampleVideoDir = path.resolve(__dirname, '../tests/sample');
    if (!fs.existsSync(sampleVideoDir)) {
      fs.mkdirSync(sampleVideoDir, { recursive: true });
    }
    const sampleVideoPath = path.join(sampleVideoDir, 'test_sample.mp4');
    fs.writeFileSync(sampleVideoPath, Buffer.from('Mock MP4 video content for test purposes'));

    const formData = new FormData();
    formData.append('title', 'My First AI ClipForge Project');
    formData.append('sourceType', 'upload');
    const fileBlob = new Blob([fs.readFileSync(sampleVideoPath)], { type: 'video/mp4' });
    formData.append('video', fileBlob, 'test_sample.mp4');

    const projectCreateRes = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });
    const projectCreateData = await projectCreateRes.json();
    assert(projectCreateRes.status === 201 && projectCreateData.data._id, 'POST /projects creates project with uploaded video');

    const projectId = projectCreateData.data._id;

    // 8. List Projects
    const listRes = await fetch(`${baseUrl}/projects`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listData = await listRes.json();
    assert(
      listRes.status === 200 && Array.isArray(listData.data.projects) && listData.data.projects.length >= 1,
      'GET /projects lists created projects for authenticated user'
    );

    // 9. Dashboard stats
    const statsRes = await fetch(`${baseUrl}/projects/dashboard/stats`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const statsData = await statsRes.json();
    assert(
      statsRes.status === 200 && statsData.data.stats.totalProjects >= 1,
      'GET /projects/dashboard/stats returns real project counts'
    );

    // 10. Get Single Project
    const singleRes = await fetch(`${baseUrl}/projects/${projectId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const singleData = await singleRes.json();
    assert(
      singleRes.status === 200 && singleData.data.project.title === 'My First AI ClipForge Project',
      'GET /projects/:id returns single project details'
    );

    // 11. Trigger Processing Job
    const procRes = await fetch(`${baseUrl}/projects/${projectId}/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    const procData = await procRes.json();
    assert(procRes.status === 202 && procData.data._id, 'POST /projects/:id/process creates processing job');

    const jobId = procData.data._id;

    // 12. Save Internal AI Suggested Clips (Phase 3 Integration)
    const { INTERNAL_SERVICE_SECRET } = require('../src/config/environment');
    const saveClipsRes = await fetch(`${baseUrl}/jobs/${jobId}/internal-clips`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-service-secret': INTERNAL_SERVICE_SECRET
      },
      body: JSON.stringify({
        projectId,
        clips: [
          {
            title: 'Why Founders Make This Mistake',
            description: 'AI model efficiency breakdown',
            start_time: 32.5,
            end_time: 58.0,
            highlight_score: 97.1,
            subtitles: [
              { start: 0.0, end: 11.5, text: 'Why do founders make this mistake?' },
              { start: 12.0, end: 25.5, text: 'Quantizing down to int8 changes everything!' }
            ]
          }
        ]
      })
    });
    const saveClipsData = await saveClipsRes.json();
    assert(
      saveClipsRes.status === 201 && Array.isArray(saveClipsData.data) && saveClipsData.data.length === 1,
      'POST /jobs/:jobId/internal-clips persists suggested clips into MongoDB'
    );

    // 13. Verify Clips Retrieved for Project
    const getClipsRes = await fetch(`${baseUrl}/projects/${projectId}/clips`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const getClipsData = await getClipsRes.json();
    assert(
      getClipsRes.status === 200 && getClipsData.data.length === 1 && getClipsData.data[0].highlightScore === 97.1,
      'GET /projects/:id/clips retrieves saved AI highlight clips with scores'
    );

    console.log('\n--- Test Summary ---');
    console.log(`Total tests: ${results.length}`);
    console.log(`Passed: ${results.filter(r => r.status === 'PASSED').length}`);
    console.log(`Failed: ${results.filter(r => r.status === 'FAILED').length}`);

  } catch (error) {
    console.error('Test execution error:', error);
  } finally {
    server.close();
    await mongoose.disconnect();
    console.log('Test server and database connection closed.');
  }
}

runTests();
