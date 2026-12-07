
const express = require('express');
const cors = require('cors');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT']
  }
});

app.use(cors());
app.use(express.json());

// ============================================
// IN-MEMORY STORAGE
// ============================================

// No demo SOS records.
const sosData = [];

// Only real rescuers are registered here.
const rescuers = [];

// Live locations of registered rescuers.
const rescuerLocations = {};

// ============================================
// RESCUER PROFILE STORAGE
// ============================================

const PROFILE_FILE = path.join(
  __dirname,
  'rescuerProfiles.json'
);

let rescuerProfiles = {};

try {
  if (fs.existsSync(PROFILE_FILE)) {
    const savedProfiles = fs.readFileSync(
      PROFILE_FILE,
      'utf8'
    );

    rescuerProfiles = savedProfiles.trim()
      ? JSON.parse(savedProfiles)
      : {};
  }
} catch (error) {
  console.error('Error loading rescuer profiles:', error);
  rescuerProfiles = {};
}

function saveRescuerProfiles() {
  fs.writeFileSync(
    PROFILE_FILE,
    JSON.stringify(rescuerProfiles, null, 2),
    'utf8'
  );
}

// ============================================
// RESCUER AVAILABILITY
// ============================================

function hasActiveAssignments(rescuerId) {
  return sosData.some((entry) => {
    const assignedId =
      entry.assignedRescuer || entry.assignedTo;

    const assignmentStatus = String(
      entry.assignmentStatus || ''
    ).toUpperCase();

    const status = String(
      entry.status || ''
    ).toUpperCase();

    return (
      assignedId === rescuerId &&
      status !== 'RESOLVED' &&
      (
        assignmentStatus === 'ACCEPTED' ||
        (!entry.assignmentStatus && status === 'ASSIGNED')
      )
    );
  });
}

function hasPendingRequest(rescuerId, excludedSOSId = null) {
  return sosData.some((entry) =>
    entry.id !== excludedSOSId &&
    entry.assignedRescuer === rescuerId &&
    entry.assignmentStatus === 'REQUEST_SENT'
  );
}

function updateRescuerAvailability(rescuerId) {
  const location = rescuerLocations[rescuerId];

  if (!location) return;

  location.status = hasActiveAssignments(rescuerId)
    ? 'BUSY'
    : 'ONLINE';

  location.timestamp = new Date().toISOString();

  io.emit('rescuerLocationUpdate', location);

  console.log(
    `Rescuer ${rescuerId} status updated: ${location.status}`
  );
}

// ============================================
// SOS FINDER
// ============================================

function findSOS(sosId) {
  let sosEntry = sosData.find(
    (entry) => entry.id === sosId
  );

  if (sosEntry) return sosEntry;

  const parts = sosId.split('-');

  if (parts.length >= 5 && parts[0] === 'SOS') {
    const latPart = parts[parts.length - 3];
    const lonPart = parts[parts.length - 2];

    const timestampPart = parts
      .slice(1, parts.length - 3)
      .join('-');

    sosEntry = sosData.find((entry) =>
      Number(entry.latitude).toFixed(4) === latPart &&
      Number(entry.longitude).toFixed(4) === lonPart &&
      entry.timestamp === timestampPart
    );
  }

  return sosEntry;
}

// ============================================
// ENCRYPTION
// ============================================

const SHARED_SECRET_KEY =
  'sos-backend-secret-key-2026-strong';

function deriveAesKey(secret) {
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptAES256(plainText) {
  const iv = crypto.randomBytes(16);
  const key = deriveAesKey(SHARED_SECRET_KEY);

  const cipher = crypto.createCipheriv(
    'aes-256-cbc',
    key,
    iv
  );

  const encrypted = Buffer.concat([
    cipher.update(String(plainText), 'utf8'),
    cipher.final()
  ]);

  return Buffer.concat([iv, encrypted]).toString('base64');
}

function decryptAES256(encryptedText) {
  const data = Buffer.from(encryptedText, 'base64');

  if (data.length <= 16) {
    throw new Error('Invalid encrypted payload');
  }

  const iv = data.slice(0, 16);
  const ciphertext = data.slice(16);
  const key = deriveAesKey(SHARED_SECRET_KEY);

  const decipher = crypto.createDecipheriv(
    'aes-256-cbc',
    key,
    iv
  );

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]).toString('utf8');
}

// ============================================
// POST /sos - RECEIVE EMERGENCY SOS
// ============================================

app.post('/sos', (req, res) => {
  const {
    id,
    latitude,
    longitude,
    message,
    battery,
    timestamp,
    encryptedData
  } = req.body;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid id'
    });
  }

  let sosEntry;
  let decrypted = false;

  if (encryptedData) {
    const requiredFields = [
      'latitude',
      'longitude',
      'message',
      'battery',
      'timestamp'
    ];

    for (const field of requiredFields) {
      if (
        !encryptedData[field] ||
        typeof encryptedData[field] !== 'string'
      ) {
        return res.status(400).json({
          success: false,
          error: `Missing encryptedData.${field}`
        });
      }
    }

    try {
      const decryptedLatitude = Number(
        decryptAES256(encryptedData.latitude)
      );

      const decryptedLongitude = Number(
        decryptAES256(encryptedData.longitude)
      );

      const decryptedMessage = decryptAES256(
        encryptedData.message
      );

      const decryptedBattery = Number(
        decryptAES256(encryptedData.battery)
      );

      const decryptedTimestamp = decryptAES256(
        encryptedData.timestamp
      );

      if (
        !Number.isFinite(decryptedLatitude) ||
        decryptedLatitude < -90 ||
        decryptedLatitude > 90
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted latitude'
        });
      }

      if (
        !Number.isFinite(decryptedLongitude) ||
        decryptedLongitude < -180 ||
        decryptedLongitude > 180
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted longitude'
        });
      }

      if (
        !Number.isFinite(decryptedBattery) ||
        decryptedBattery < 0 ||
        decryptedBattery > 100
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted battery'
        });
      }

      if (
        typeof decryptedMessage !== 'string' ||
        !decryptedMessage.trim()
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted message'
        });
      }

      if (
        typeof decryptedTimestamp !== 'string' ||
        !decryptedTimestamp.trim()
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted timestamp'
        });
      }

      sosEntry = {
        id,
        latitude: decryptedLatitude,
        longitude: decryptedLongitude,
        message: decryptedMessage,
        battery: decryptedBattery,
        timestamp: decryptedTimestamp,
        status: 'ACTIVE',
        assignmentStatus: 'NONE'
      };

      decrypted = true;

    } catch (error) {
      console.error('SOS decryption error:', error);

      return res.status(400).json({
        success: false,
        error: 'Failed to decrypt encryptedData'
      });
    }

  } else {
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      typeof message !== 'string' ||
      typeof battery !== 'number' ||
      typeof timestamp !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        error: 'Invalid payload format'
      });
    }

    sosEntry = {
      id,
      latitude,
      longitude,
      message,
      battery,
      timestamp,
      status: 'ACTIVE',
      assignmentStatus: 'NONE'
    };
  }

  sosData.push(sosEntry);

  io.emit('newSOS', sosEntry);

  return res.json({
    success: true,
    decrypted,
    data: sosEntry
  });
});

// ============================================
// POST /encrypt-test
// ============================================

app.post('/encrypt-test', (req, res) => {
  const {
    id,
    latitude,
    longitude,
    message,
    battery,
    timestamp
  } = req.body;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid id'
    });
  }

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    typeof message !== 'string' ||
    typeof battery !== 'number' ||
    typeof timestamp !== 'string'
  ) {
    return res.status(400).json({
      success: false,
      error: 'Invalid plain payload format'
    });
  }

  return res.json({
    id,
    encryptedData: {
      latitude: encryptAES256(latitude),
      longitude: encryptAES256(longitude),
      message: encryptAES256(message),
      battery: encryptAES256(battery),
      timestamp: encryptAES256(timestamp)
    },
    metadata: {
      compression: 'ollama-keyword-compression',
      encryption: 'AES-256',
      version: '1.0'
    }
  });
});

// ============================================
// GET /sos
// ============================================

app.get('/sos', (req, res) => {
  return res.json(sosData);
});

// ============================================
// GET /rescuers
// ONLY REAL REGISTERED RESCUERS
// ============================================

app.get('/rescuers', (req, res) => {
  return res.json(rescuers);
});

// ============================================
// GET RESCUER PROFILE
// ============================================

app.get('/rescuers/:rescuerId/profile', (req, res) => {
  const { rescuerId } = req.params;

  const rescuer = rescuers.find(
    (item) => item.id === rescuerId
  );

  if (!rescuer) {
    return res.status(404).json({
      success: false,
      message: 'Rescuer not found'
    });
  }

  const savedProfile = rescuerProfiles[rescuerId] || {};

  return res.json({
    success: true,
    profile: {
      id: rescuer.id,
      name: rescuer.name,
      phone: rescuer.phone,
      email: savedProfile.email || ''
    }
  });
});

// ============================================
// PUT RESCUER PROFILE - SAVE EMAIL
// ============================================

app.put('/rescuers/:rescuerId/profile', (req, res) => {
  const { rescuerId } = req.params;
  const { email, name, phone } = req.body;

  if (
    typeof rescuerId !== 'string' ||
    !rescuerId.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: 'Valid rescuer ID is required'
    });
  }

  if (
    typeof email !== 'string' ||
    !email.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: 'Email address is required'
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid email address'
    });
  }

  let rescuer = rescuers.find(
    (item) => item.id === rescuerId
  );

  if (!rescuer) {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof phone !== 'string' ||
      !phone.trim()
    ) {
      return res.status(404).json({
        success: false,
        message: 'Rescuer not found. Name and phone are required.'
      });
    }

    rescuer = {
      id: rescuerId,
      name: name.trim(),
      phone: phone.trim()
    };

    rescuers.push(rescuer);
  }

  rescuerProfiles[rescuerId] = {
    email: cleanEmail,
    updatedAt: new Date().toISOString()
  };

  try {
    saveRescuerProfiles();

    return res.json({
      success: true,
      message: 'Rescuer profile updated successfully',
      profile: {
        id: rescuer.id,
        name: rescuer.name,
        phone: rescuer.phone,
        email: cleanEmail
      }
    });
  } catch (error) {
    console.error('Profile save error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to save rescuer profile'
    });
  }
});

// ============================================
// POST /assign - SEND ASSIGNMENT REQUEST
// ============================================

app.post('/assign', (req, res) => {
  const { sosId, rescuerId } = req.body;

  if (
    typeof sosId !== 'string' ||
    typeof rescuerId !== 'string'
  ) {
    return res.status(400).json({
      success: false,
      message: 'sosId and rescuerId are required'
    });
  }

  const sosEntry = findSOS(sosId);

  if (!sosEntry) {
    return res.status(404).json({
      success: false,
      message: 'SOS alert not found'
    });
  }

  if (
    String(sosEntry.status || '').toUpperCase() === 'RESOLVED'
  ) {
    return res.status(400).json({
      success: false,
      message: 'Emergency already resolved'
    });
  }

  const rescuer = rescuers.find(
    (item) => item.id === rescuerId
  );

  if (!rescuer) {
    return res.status(404).json({
      success: false,
      message: 'Rescuer not registered'
    });
  }

  const location = rescuerLocations[rescuerId];

  if (
    !location ||
    String(location.status || '').toUpperCase() !== 'ONLINE'
  ) {
    return res.status(400).json({
      success: false,
      message: 'Only ONLINE rescuers can receive requests'
    });
  }

  if (hasActiveAssignments(rescuerId)) {
    return res.status(400).json({
      success: false,
      message: 'Rescuer is already BUSY'
    });
  }

  if (hasPendingRequest(rescuerId, sosId)) {
    return res.status(400).json({
      success: false,
      message: 'Rescuer already has a pending request'
    });
  }

  sosEntry.assignedRescuer = rescuerId;
  sosEntry.assignmentStatus = 'REQUEST_SENT';
  sosEntry.status = 'ACTIVE';
  sosEntry.requestSentAt = new Date().toISOString();
  sosEntry.rejectedBy = null;
  sosEntry.rejectedAt = null;

  io.emit('assignmentRequest', sosEntry);
  io.emit('sosAssigned', sosEntry);

  return res.json({
    success: true,
    message: 'Assignment request sent successfully',
    alert: sosEntry
  });
});

// ============================================
// POST /assignment-response
// ACCEPT OR REJECT ASSIGNMENT REQUEST
// ============================================

app.post('/assignment-response', (req, res) => {
  const { sosId, rescuerId, response } = req.body;

  const normalizedResponse = String(
    response || ''
  ).toUpperCase();

  if (
    typeof sosId !== 'string' ||
    typeof rescuerId !== 'string' ||
    !['ACCEPT', 'REJECT'].includes(normalizedResponse)
  ) {
    return res.status(400).json({
      success: false,
      message: 'sosId, rescuerId and response (ACCEPT/REJECT) are required'
    });
  }

  const sosEntry = findSOS(sosId);

  if (!sosEntry) {
    return res.status(404).json({
      success: false,
      message: 'SOS alert not found'
    });
  }

  if (
    sosEntry.assignedRescuer !== rescuerId ||
    sosEntry.assignmentStatus !== 'REQUEST_SENT'
  ) {
    return res.status(400).json({
      success: false,
      message: 'No pending assignment request found for this rescuer'
    });
  }

  if (normalizedResponse === 'ACCEPT') {
    if (hasActiveAssignments(rescuerId)) {
      return res.status(400).json({
        success: false,
        message: 'Rescuer already has another active task'
      });
    }

    sosEntry.assignmentStatus = 'ACCEPTED';
    sosEntry.status = 'ASSIGNED';
    sosEntry.acceptedAt = new Date().toISOString();

    const responseAt = new Date();
    const createdAt = new Date(sosEntry.timestamp).getTime();

    sosEntry.respondedAt = responseAt.toISOString();

    sosEntry.responseTimeSeconds =
      Number.isFinite(createdAt) &&
      responseAt.getTime() >= createdAt
        ? Math.floor(
            (responseAt.getTime() - createdAt) / 1000
          )
        : null;

    updateRescuerAvailability(rescuerId);

    io.emit('assignmentAccepted', sosEntry);
    io.emit('sosAssigned', sosEntry);

    return res.json({
      success: true,
      message: 'Assignment accepted successfully',
      alert: sosEntry
    });
  }

  // REJECT: release SOS for reassignment.
  sosEntry.assignmentStatus = 'REJECTED';
  sosEntry.rejectedBy = rescuerId;
  sosEntry.rejectedAt = new Date().toISOString();
  sosEntry.assignedRescuer = null;
  sosEntry.status = 'ACTIVE';

  updateRescuerAvailability(rescuerId);

  io.emit('assignmentRejected', sosEntry);

  return res.json({
    success: true,
    message: 'Assignment rejected. SOS is available for reassignment.',
    alert: sosEntry
  });
});

// ============================================
// POST /resolve - RESOLVE EMERGENCY
// ============================================

app.post('/resolve', (req, res) => {
  const { sosId } = req.body;

  if (typeof sosId !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'sosId is required'
    });
  }

  const sosEntry = findSOS(sosId);

  if (!sosEntry) {
    return res.status(404).json({
      success: false,
      message: 'SOS alert not found'
    });
  }

  if (
    String(sosEntry.status || '').toUpperCase() === 'RESOLVED'
  ) {
    return res.json({
      success: true,
      message: 'Emergency already resolved',
      alert: sosEntry
    });
  }

  const assignedRescuerId =
    sosEntry.assignedRescuer || sosEntry.assignedTo;

  sosEntry.status = 'RESOLVED';
  sosEntry.assignmentStatus = 'RESOLVED';
  sosEntry.resolvedAt = new Date().toISOString();

  const startTime = new Date(sosEntry.timestamp).getTime();
  const endTime = new Date(sosEntry.resolvedAt).getTime();

  if (
    Number.isFinite(startTime) &&
    Number.isFinite(endTime) &&
    endTime >= startTime
  ) {
    sosEntry.responseDurationSeconds = Math.floor(
      (endTime - startTime) / 1000
    );
  } else {
    sosEntry.responseDurationSeconds = null;
  }

  io.emit('sosResolved', sosEntry);

  if (assignedRescuerId) {
    updateRescuerAvailability(assignedRescuerId);
  }

  return res.json({
    success: true,
    message: 'Emergency resolved successfully',
    alert: sosEntry
  });
});

// ============================================
// GET /history
// ============================================

app.get('/history', (req, res) => {
  try {
    const history = sosData
      .filter(
        (entry) =>
          String(entry.status || '').toUpperCase() === 'RESOLVED'
      )
      .map((entry) => {
        const assignedId =
          entry.assignedRescuer || entry.assignedTo;

        const rescuer = rescuers.find(
          (person) => person.id === assignedId
        );

        const seconds = entry.responseDurationSeconds;

        let duration = '—';

        if (Number.isFinite(seconds)) {
          const minutes = Math.floor(seconds / 60);
          const remainingSeconds = seconds % 60;

          duration = `${minutes}m ${remainingSeconds}s`;
        }

        return {
          id: entry.id,
          alertId: entry.id,
          rescuerName: rescuer
            ? rescuer.name
            : assignedId || 'Not assigned',
          resolvedAt: entry.resolvedAt,
          duration,
          responseTimeSeconds: Number.isFinite(
            entry.responseTimeSeconds
          )
            ? entry.responseTimeSeconds
            : null,
          message: entry.message,
          latitude: entry.latitude,
          longitude: entry.longitude,
          status: 'RESOLVED'
        };
      });

    return res.json(history);

  } catch (error) {
    console.error('History fetch error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch emergency history'
    });
  }
});

// ============================================
// POST /rescuer-location
// REGISTER REAL RESCUER + UPDATE LIVE LOCATION
// ============================================

app.post('/rescuer-location', (req, res) => {
  const {
    rescuerId,
    rescuerName,
    latitude,
    longitude,
    status,
    timestamp
  } = req.body;

  if (
    typeof rescuerId !== 'string' ||
    !rescuerId.trim() ||
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({
      success: false,
      error: 'Valid rescuerId, latitude and longitude are required'
    });
  }

  const cleanRescuerId = rescuerId.trim();
  const name =
    typeof rescuerName === 'string' && rescuerName.trim()
      ? rescuerName.trim()
      : 'Unknown Rescuer';

  let existingRescuer = rescuers.find(
    (rescuer) => rescuer.id === cleanRescuerId
  );

  if (!existingRescuer) {
    existingRescuer = {
      id: cleanRescuerId,
      name,
      phone: ''
    };

    rescuers.push(existingRescuer);

    console.log(
      `New rescuer registered: ${cleanRescuerId} (${name})`
    );
  } else {
    existingRescuer.name = name;
  }

  const activeAssignment = hasActiveAssignments(cleanRescuerId);

  const finalStatus = activeAssignment
    ? 'BUSY'
    : (
        String(status || '').toUpperCase() === 'OFFLINE'
          ? 'OFFLINE'
          : 'ONLINE'
      );

  rescuerLocations[cleanRescuerId] = {
    rescuerId: cleanRescuerId,
    rescuerName: name,
    latitude,
    longitude,
    status: finalStatus,
    timestamp: timestamp || new Date().toISOString()
  };

  console.log(
    `Updated location for ${cleanRescuerId}: (${latitude}, ${longitude}) - ${finalStatus}`
  );

  io.emit(
    'rescuerLocationUpdate',
    rescuerLocations[cleanRescuerId]
  );

  return res.json({
    success: true,
    message: 'Rescuer registered and location updated',
    location: rescuerLocations[cleanRescuerId]
  });
});

// ============================================
// GET /rescuer-locations
// ============================================

app.get('/rescuer-locations', (req, res) => {
  return res.json(Object.values(rescuerLocations));
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((err, req, res, next) => {
  console.error(err.stack);

  return res.status(500).json({
    success: false,
    error: 'Internal Server Error'
  });
});

// ============================================
// START SERVER
// ============================================

const PORT = 5000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
