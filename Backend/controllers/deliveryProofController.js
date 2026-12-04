const path = require('path');
const multer = require('multer');
const Shipment = require('../models/Shipment');
const { sendEmail } = require('../utils/emailService');

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const extname = allowedTypes.test(file.originalname.toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  if (extname && mimetype) cb(null, true);
  else cb(new Error('Only JPEG, PNG, and PDF files are allowed'));
};

// Memory storage — Vercel compatible (no disk writes)
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
}).single('deliveryProof');

const uploadDeliveryProof = (req, res, next) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    try {
      const { id } = req.params;
      const shipment = await Shipment.findById(id);
      if (!shipment) {
        return res.status(404).json({ success: false, message: 'Shipment not found' });
      }

      // Convert file buffer to base64 for MongoDB storage (Vercel compatible)
      const base64Data = req.file.buffer.toString('base64');

      shipment.deliveryProof = {
        fileName: `delivery-proof-${Date.now()}${path.extname(req.file.originalname)}`,
        originalName: req.file.originalname,
        filePath: '', // not used on Vercel
        fileSize: req.file.size,
        uploadedAt: new Date(),
        mimetype: req.file.mimetype,
        data: base64Data,
      };

      if (shipment.status !== 'delivered') {
        shipment.status = 'delivered';
        shipment.deliveredDate = new Date();
        shipment.timeline.push({
          status: 'delivered',
          title: 'Delivered with Proof',
          note: 'Delivery proof uploaded by provider',
          location: shipment.currentLocation || shipment.deliveryAddress,
          actorRole: 'provider',
          timestamp: new Date(),
        });
      }

      await shipment.save();

      const customerDoc = await require('../models/Customer').findById(shipment.customer);
      const recipientUserId = shipment.bookedBy || customerDoc?.user;

      if (recipientUserId) {
        const User = require('../models/User');
        const user = await User.findById(recipientUserId);
        if (user) {
          await sendEmail({
            to: user.email,
            subject: `Shipment ${shipment.trackingId} Delivered - RouteFlow`,
            text: `Hello ${user.name},\n\nYour shipment ${shipment.trackingId} has been delivered. Delivery proof is available.\n\nThank you for using RouteFlow!`,
            html: `<h2>Shipment Delivered</h2><p>Hello ${user.name},</p><p>Your shipment <strong>${shipment.trackingId}</strong> has been delivered.</p><p>Delivery proof has been uploaded and is available for review.</p><p>Thank you for using RouteFlow!</p>`,
          });
        }
      }

      res.status(200).json({
        success: true,
        message: 'Delivery proof uploaded successfully',
        data: {
          shipmentId: shipment._id,
          trackingId: shipment.trackingId,
          deliveryProof: {
            fileName: shipment.deliveryProof.fileName,
            originalName: shipment.deliveryProof.originalName,
            fileSize: shipment.deliveryProof.fileSize,
            uploadedAt: shipment.deliveryProof.uploadedAt,
            mimetype: shipment.deliveryProof.mimetype,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  });
};

const getDeliveryProof = async (req, res, next) => {
  try {
    const { id } = req.params;
    const shipment = await Shipment.findById(id).select('deliveryProof trackingId status');
    if (!shipment || !shipment.deliveryProof || !shipment.deliveryProof.data) {
      return res.status(404).json({ success: false, message: 'Delivery proof not found' });
    }
    res.status(200).json({
      success: true,
      data: {
        fileName: shipment.deliveryProof.fileName,
        originalName: shipment.deliveryProof.originalName,
        fileSize: shipment.deliveryProof.fileSize,
        uploadedAt: shipment.deliveryProof.uploadedAt,
        mimetype: shipment.deliveryProof.mimetype,
        data: shipment.deliveryProof.data, // base64 string
      },
    });
  } catch (error) {
    next(error);
  }
};

const downloadDeliveryProof = async (req, res, next) => {
  try {
    const shipment = await Shipment.findById(req.params.id).select('deliveryProof');
    const proof = shipment?.deliveryProof;
    if (!proof || !proof.data) {
      return res.status(404).json({ success: false, message: 'Delivery proof not found' });
    }

    const buffer = Buffer.from(proof.data, 'base64');
    res.setHeader('Content-Type', proof.mimetype || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${proof.originalName || proof.fileName}"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

module.exports = { upload, uploadDeliveryProof, getDeliveryProof, downloadDeliveryProof };