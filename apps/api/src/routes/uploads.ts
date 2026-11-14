import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { config } from '../config';
import { asyncHandler, created } from '../lib/http';
import { ApiError } from '../lib/errors';
import { ensureUploadDirectory } from '../lib/fcm';
import { requireAuth } from '../middleware/auth';

const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const VIDEO_TYPES: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    ensureUploadDirectory();
    callback(null, path.join(config.uploadDir, 'media'));
  },
  filename: (_req, file, callback) => {
    const extension = IMAGE_TYPES[file.mimetype] ?? VIDEO_TYPES[file.mimetype] ?? '.bin';
    callback(null, `${crypto.randomBytes(20).toString('hex')}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxVideoBytes, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (IMAGE_TYPES[file.mimetype] || VIDEO_TYPES[file.mimetype]) callback(null, true);
    else callback(new ApiError(422, 'UNSUPPORTED_FILE', 'Upload a JPG, PNG, WebP, GIF, MP4, MOV or WebM file.'));
  },
});

export const uploadsRouter = Router();
uploadsRouter.use(requireAuth);

uploadsRouter.post(
  '/',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw ApiError.validation('Choose a file to upload.', { field: 'file' });
    const isImage = Boolean(IMAGE_TYPES[req.file.mimetype]);
    if (isImage && req.file.size > config.maxImageBytes) {
      fs.unlink(req.file.path, () => undefined);
      throw new ApiError(413, 'FILE_TOO_LARGE', 'Images must be 8 MB or smaller.');
    }
    const url = `${config.publicBaseUrl}/uploads/media/${req.file.filename}`;
    created(res, {
      url,
      path: `/uploads/media/${req.file.filename}`,
      type: isImage ? 'image' : 'video',
      mimeType: req.file.mimetype,
      fileName: req.file.originalname,
      size: req.file.size,
    });
  }),
);
