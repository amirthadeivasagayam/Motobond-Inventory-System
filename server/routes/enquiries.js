import { Router } from 'express';
import Enquiry from '../models/Enquiry.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const ipHits = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const list = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    return false;
  }
  list.push(now);
  ipHits.set(ip, list);
  return true;
}

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      throw new AppError(429, 'Too many enquiries submitted. Please try again in a few minutes.');
    }

    const { name, company, email, phone, message, website } = req.body;

    // Honeypot trap: bots filling hidden "website" field get a silent 200 without DB write
    if (website && String(website).trim() !== '') {
      return res.status(200).json({ message: 'Thank you. Your enquiry has been received.' });
    }

    const errors = {};
    if (!name || !String(name).trim()) errors.name = 'Name is required.';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      errors.email = 'A valid email address is required.';
    }
    if (!message || String(message).trim().length < 5) {
      errors.message = 'Please enter a brief message (at least 5 characters).';
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const enquiry = await Enquiry.create({
      name: String(name).trim(),
      company: company ? String(company).trim() : undefined,
      email: String(email).trim().toLowerCase(),
      phone: phone ? String(phone).trim() : undefined,
      message: String(message).trim(),
    });

    return res.status(201).json({
      message: 'Thank you. Our Motobond Industries team will respond shortly.',
      enquiryId: enquiry._id,
    });
  })
);

export default router;
