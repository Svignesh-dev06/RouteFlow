const path = require('path');
const fs = require('fs');
const os = require('os');
const multer = require('multer');
const Shipment = require('../models/Shipment');
const { sendEmail } = require('../utils/emailService');

const uploadDir = process.env.UPLOAD_DIR
  || path.join(process.env.VERCEL ? os.tmpdir() : path.join(__dirname, '../uploads'), 'delivery-proofs');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `delivery-proof-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  if (extname && mimetype) cb(null, true);
  else cb(new Error('Only JPEG, PNG, and PDF files are allowed'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
}).single('deliveryProof');

const uploadDeliveryProof = (req, res, next) => {
  upload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const saveDeliveryProof = async () => {
      const { id } = req.params;
      const shipment = await Shipment.findById(id);
      if (!shipment) {
        return res.status(404).json({ success: false, message: 'Shipment not found' });
      }

      shipment.deliveryProof = {
        fileName: req.file.filename,
        originalName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        uploadedAt: new Date(),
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
          deliveryProof: shipment.deliveryProof,
        },
      });
    };

    saveDeliveryProof().catch(next);
  });
};

const getDeliveryProof = async (req, res, next) => {
  try {
    const { id } = req.params;
    const shipment = await Shipment.findById(id).select('deliveryProof trackingId status');
    if (!shipment || !shipment.deliveryProof) {
      return res.status(404).json({ success: false, message: 'Delivery proof not found' });
    }
    res.status(200).json({ success: true, data: shipment.deliveryProof });
  } catch (error) {
    next(error);
  }
};

const downloadDeliveryProof = async (req, res, next) => {
  try {
    const shipment = await Shipment.findById(req.params.id).select('deliveryProof');
    const proof = shipment?.deliveryProof;
    if (!proof?.fileName) {
      return res.status(404).json({ success: false, message: 'Delivery proof not found' });
    }

    const filePath = path.join(uploadDir, path.basename(proof.fileName));
    try {
      await fs.promises.access(filePath, fs.constants.R_OK);
    } catch (error) {
      if (error.code === 'ENOENT') {
        return res.status(404).json({ success: false, message: 'Delivery proof file not found' });
      }
      return next(error);
    }

    res.download(filePath, proof.originalName || path.basename(filePath), (error) => {
      if (error && !res.headersSent) next(error);
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { upload, uploadDeliveryProof, getDeliveryProof, downloadDeliveryProof };