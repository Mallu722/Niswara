/**
 * Standalone Test Script for Niswara n8n WhatsApp Automated Dispatch
 * 
 * Usage:
 *   node server/test-n8n-webhook.js [OPTIONAL_WEBHOOK_URL]
 * 
 * If no URL is provided, it reads from N8N_WEBHOOK_URL environment variable or local config.
 */

import http from 'http';
import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const webhookUrl = process.argv[2] || process.env.N8N_WEBHOOK_URL || 'http://localhost:5678/webhook/niswara-sos';

const testEmergencyPayload = {
  event: 'NISWARA_EMERGENCY_TRIGGER',
  victimName: 'Ananya Sharma',
  victimPhone: '+91 98231 44521',
  contactName: 'Maa (Emergency Contact)',
  contactPhone: '+91 98231 00000',
  covertTriggerPhrase: 'Papa, laal wali chabi table pe rakhi hai',
  bloodGroup: 'B+',
  location: {
    lat: 18.5204,
    lng: 73.8567,
    address: 'Shivaji Nagar, Pune, Maharashtra, India',
  },
  cellTower: {
    carrierName: 'Jio 5G / Airtel 4G (TRAI Node)',
    towerName: 'BTS-PUN-CENTRAL-7281',
    cellId: 49204,
    locationAreaCode: 14220,
    distanceMeters: 280,
  },
  timestamp: new Date().toISOString(),
  bsa63CertificatePrefix: 'a7f3e829bc14',
};

console.log(`\n======================================================`);
console.log(`🚀 Dispatching Niswara Emergency Test to n8n Webhook:`);
console.log(`   URL: ${webhookUrl}`);
console.log(`======================================================\n`);

async function dispatch() {
  const urlObj = new URL(webhookUrl);
  const client = urlObj.protocol === 'https:' ? https : http;
  const payloadStr = JSON.stringify(testEmergencyPayload);

  const req = client.request(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payloadStr),
    },
    timeout: 10000,
  }, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      console.log(`✅ Webhook Response Code: ${res.statusCode}`);
      console.log(`Response Body: ${body || '(empty ok)'}`);
      console.log(`\n🎯 n8n received the emergency packet! If configured, WhatsApp message has been dispatched.`);
    });
  });

  req.on('error', (err) => {
    console.error(`❌ Webhook dispatch error:`, err.message);
    console.log(`\nTip: Make sure your n8n workflow is Active and listening on: ${webhookUrl}`);
  });

  req.write(payloadStr);
  req.end();
}

dispatch();
