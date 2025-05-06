const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const chokidar = require('chokidar');
const WebSocket = require('ws');
const { hexSignatures } = require('./utils/hexSignatures');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const QUARANTINE_DIR = path.join(__dirname, 'quarantine');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);
if (!fs.existsSync(QUARANTINE_DIR)) fs.mkdirSync(QUARANTINE_DIR);

const upload = multer({ dest: UPLOAD_DIR });

function toHex(buffer, length = 4) {
    return buffer.toString('hex', 0, length).toUpperCase();
}

function analyzeFile(filePath) {
    const buffer = fs.readFileSync(filePath);
    const hex = toHex(buffer);
    const isSuspicious = hexSignatures.some(sig => hex.startsWith(sig));

    if (isSuspicious) {
        const quarantinePath = path.join(QUARANTINE_DIR, path.basename(filePath));
        fs.renameSync(filePath, quarantinePath);
        return { file: path.basename(filePath), hex, status: 'Suspicious' };
    }

    return { file: path.basename(filePath), hex, status: 'Safe' };
}

function broadcast(data) {
    const msg = JSON.stringify(data);
    wss.clients.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(msg);
        }
    });
}

// Watch the uploads folder for new files
chokidar.watch(UPLOAD_DIR, { ignoreInitial: true }).on('add', path => {
    const result = analyzeFile(path);
    broadcast(result);
});

// Handle file uploads
app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).send("No file uploaded.");
    res.send("✅ File uploaded and under analysis.");
});

wss.on('connection', ws => console.log('🟢 WebSocket client connected'));

app.use(express.static(path.join(__dirname, 'public')));

server.listen(3000, () => {
    console.log("🚀 HexGuardian running at http://localhost:3000");
});
