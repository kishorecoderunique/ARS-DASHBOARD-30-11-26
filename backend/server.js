const express = require('express');
const cors = require('cors');
const http = require('http');
const crypto = require('crypto');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// ============================================
// IN-MEMORY STORAGE
// ============================================

const sosData = [];

const rescuers = [
  { id: 'rescuer_1', name: 'Rescuer One', phone: '555-0101' },
  { id: 'rescuer_2', name: 'Rescuer Two', phone: '555-0102' }
];

const rescuerLocations = {};

// ============================================
// RESCUER AVAILABILITY HELPER
// ============================================

function hasActiveAssignments(rescuerId) {
  return sosData.some((entry) =>
    (entry.assignedRescuer === rescuerId ||
      entry.assignedTo === rescuerId) &&
    String(entry.status || '').toUpperCase() !== 'RESOLVED'
  );
}

function updateRescuerAvailability(rescuerId) {
  const location = rescuerLocations[rescuerId];

  if (!location) return;

  const newStatus = hasActiveAssignments(rescuerId)
    ? 'BUSY'
    : 'ONLINE';

  location.status = newStatus;
  location.timestamp = new Date().toISOString();

  io.emit('rescuerLocationUpdate', location);

  console.log(`Rescuer ${rescuerId} status updated: ${newStatus}`);
}

// ============================================
// ENCRYPTION
// ============================================

const SHARED_SECRET_KEY = 'sos-backend-secret-key-2026-strong';

function deriveAesKey(secret) {
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptAES256(plainText) {
  const iv = crypto.randomBytes(16);
  const key = deriveAesKey(SHARED_SECRET_KEY);

  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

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
    console.log('Received encrypted SOS');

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

      const decryptedMessage = decryptAES256(encryptedData.message);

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
        decryptedMessage.trim() === ''
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted message'
        });
      }

      if (
        typeof decryptedTimestamp !== 'string' ||
        decryptedTimestamp.trim() === ''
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
      };

      console.log('Decrypted SOS');
      decrypted = true;

    } catch (error) {
      console.error('SOS decryption error:', error);

      return res.status(400).json({
        success: false,
        error: 'Failed to decrypt encryptedData'
      });
    }

  } else {
    console.log('Received normal SOS');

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
      timestamp
    };
  }

  sosData.push(sosEntry);

  io.emit('newSOS', sosEntry);

  res.json({
    success: true,
    decrypted,
    data: sosEntry,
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

  res.json({
    id,
    encryptedData: {
      latitude: encryptAES256(latitude),
      longitude: encryptAES256(longitude),
      message: encryptAES256(message),
      battery: encryptAES256(battery),
      timestamp: encryptAES256(timestamp),
    },
    metadata: {
      compression: 'ollama-keyword-compression',
      encryption: 'AES-256',
      version: '1.0',
    },
  });
});

// ============================================
// GET /sos
// ============================================

app.get('/sos', (req, res) => {
  res.json(sosData);
});

// ============================================
// GET /rescuers
// ============================================

app.get('/rescuers', (req, res) => {
  res.json(rescuers);
});

// ============================================
// POST /assign - ASSIGN RESCUER
// ============================================

app.post('/assign', (req, res) => {
  const { sosId, rescuerId } = req.body;

  if (
    typeof sosId !== 'string' ||
    typeof rescuerId !== 'string'
  ) {
    return res.status(400).json({
      success: false,
      error: 'sosId and rescuerId are required'
    });
  }

  let sosEntry = sosData.find(
    (entry) => entry.id === sosId
  );

  if (!sosEntry) {
    const parts = sosId.split('-');

    if (parts.length >= 5 && parts[0] === 'SOS') {
      const latPart = parts[parts.length - 3];
      const lonPart = parts[parts.length - 2];

      const timestampPart = parts
        .slice(1, parts.length - 3)
        .join('-');

      sosEntry = sosData.find((entry) =>
        entry.latitude.toFixed(4) === latPart &&
        entry.longitude.toFixed(4) === lonPart &&
        entry.timestamp === timestampPart
      );
    }
  }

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
      message: 'This emergency is already resolved'
    });
  }

  const rescuerExists = rescuers.some(
    (rescuer) => rescuer.id === rescuerId
  );

  if (!rescuerExists) {
    return res.status(404).json({
      success: false,
      message: 'Rescuer not registered'
    });
  }

  sosEntry.assignedRescuer = rescuerId;
  sosEntry.status = 'ASSIGNED';

  // Record the first assignment time only once.
  if (!sosEntry.respondedAt) {
    const responseAt = new Date();
    const sosCreatedAt = new Date(sosEntry.timestamp).getTime();

    sosEntry.respondedAt = responseAt.toISOString();
    sosEntry.responseTimeSeconds =
      Number.isFinite(sosCreatedAt) && responseAt.getTime() >= sosCreatedAt
        ? Math.floor((responseAt.getTime() - sosCreatedAt) / 1000)
        : null;
  }

  io.emit('sosAssigned', sosEntry);

  updateRescuerAvailability(rescuerId);

  res.json({
    success: true,
    message: 'Rescuer assigned successfully',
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
      error: 'sosId is required'
    });
  }

  let sosEntry = sosData.find(
    (entry) => entry.id === sosId
  );

  if (!sosEntry) {
    const parts = sosId.split('-');

    if (parts.length >= 5 && parts[0] === 'SOS') {
      const latPart = parts[parts.length - 3];
      const lonPart = parts[parts.length - 2];

      const timestampPart = parts
        .slice(1, parts.length - 3)
        .join('-');

      sosEntry = sosData.find((entry) =>
        entry.latitude.toFixed(4) === latPart &&
        entry.longitude.toFixed(4) === lonPart &&
        entry.timestamp === timestampPart
      );
    }
  }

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

  res.json({
    success: true,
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
          responseTimeSeconds: Number.isFinite(entry.responseTimeSeconds)
            ? entry.responseTimeSeconds
            : null,
          message: entry.message,
          latitude: entry.latitude,
          longitude: entry.longitude,
          status: 'RESOLVED'
        };
      });

    res.json(history);

  } catch (error) {
    console.error('History fetch error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch emergency history'
    });
  }
});

// ============================================
// POST /rescuer-location
// REGISTER RESCUER + UPDATE LIVE LOCATION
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
  const name = rescuerName || 'Unknown Rescuer';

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
    : (status || 'ONLINE');

  rescuerLocations[cleanRescuerId] = {
    rescuerId: cleanRescuerId,
    rescuerName: name,
    latitude,
    longitude,
    status: finalStatus,
    timestamp: timestamp || new Date().toISOString(),
  };

  console.log(
    `Updated location for ${cleanRescuerId}: (${latitude}, ${longitude}) - ${finalStatus}`
  );

  io.emit(
    'rescuerLocationUpdate',
    rescuerLocations[cleanRescuerId]
  );

  res.json({
    success: true,
    message: 'Rescuer registered and location updated',
    location: rescuerLocations[cleanRescuerId]
  });
});

// ============================================
// GET /rescuer-locations
// ============================================

app.get('/rescuer-locations', (req, res) => {
  res.json(Object.values(rescuerLocations));
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((err, req, res, next) => {
  console.error(err.stack);

  res.status(500).json({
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