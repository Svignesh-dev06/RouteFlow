// ============================================================
// Backend/controllers/customerController.js
//
// Purpose: Contains the business logic for every customer
//          operation. Each exported function maps to one route.
//
// Architecture reminder:
//   Route (what URL + method) → Controller (what to do)
//                             → Model     (how to touch the DB)
//
// Error strategy:
//   - Validation / known errors  → res.status(4xx) + json message
//   - Unexpected server errors   → next(error) which forwards to
//     the global errorHandler middleware in middleware/errorHandler.js
// ============================================================

const mongoose = require('mongoose');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Shipment = require('../models/Shipment');
const { logActivity } = require('../utils/platformHelpers');

// ── Helper: check if a string is a valid MongoDB ObjectId ───
// MongoDB IDs look like: 507f1f77bcf86cd799439011 (24-hex chars)
// Querying with a malformed ID causes Mongoose to throw a
// CastError — we catch that early and return a clean 400.
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);


// ── 1. GET /api/customers ────────────────────────────────────
/**
 * getAllCustomers
 * Returns every customer document, newest first.
 */
const getAllCustomers = async (req, res, next) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count:   customers.length,  // handy for the frontend to know totals
      data:    customers,
    });
  } catch (error) {
    next(error); // hand off to global error handler
  }
};


// ── 2. GET /api/customers/:id ────────────────────────────────
/**
 * getCustomerById
 * Returns a single customer document matching the MongoDB _id.
 */
const getCustomerById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate the ID format before hitting the database
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: `'${id}' is not a valid customer ID`,
      });
    }

    const customer = await Customer.findById(id);

    // findById returns null when no document matches — 404
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    res.status(200).json({
      success: true,
      data:    customer,
    });
  } catch (error) {
    next(error);
  }
};


// ── 3. POST /api/customers ───────────────────────────────────
/**
 * createCustomer
 * Creates a new customer from the JSON body.
 * Required fields: name, email, phone
 * Optional fields: company, address
 */
const createCustomer = async (req, res, next) => {
  try {
    const { name, email, phone, company, address } = req.body;

    // Check that every required field was actually sent
    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'name, email, and phone are required fields',
      });
    }

    // new Customer(...) + .save() runs Mongoose schema validation
    // If validation fails, Mongoose throws a ValidationError
    const customer = await Customer.create({ name, email, phone, company, address });

    // 201 Created is the correct status for a successful resource creation
    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data:    customer,
    });
  } catch (error) {
    // Duplicate email: MongoDB error code 11000 means unique-key violation
    if (error.code === 11000) {
      return res.status(409).json({   // 409 Conflict
        success: false,
        message: 'A customer with this email address already exists',
      });
    }

    // Mongoose schema validation failure (e.g. invalid email format)
    if (error.name === 'ValidationError') {
      // Collect all validation messages into a single readable string
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join('. '),
      });
    }

    next(error); // anything else → global error handler
  }
};


// ── 4. PUT /api/customers/:id ────────────────────────────────
/**
 * updateCustomer
 * Updates only the fields that are present in the request body.
 * Fields not sent are left unchanged.
 */
const updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: `'${id}' is not a valid customer ID`,
      });
    }

    // Whitelist the fields that are allowed to be updated.
    // This prevents a caller from changing _id or timestamps.
    const { name, email, phone, company, address } = req.body;
    const updateData = {};
    if (name    !== undefined) updateData.name    = name;
    if (email   !== undefined) updateData.email   = email;
    if (phone   !== undefined) updateData.phone   = phone;
    if (company !== undefined) updateData.company = company;
    if (address !== undefined) updateData.address = address;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided to update',
      });
    }

    const customer = await Customer.findByIdAndUpdate(
      id,
      updateData,
      {
        new:            true,   // return the UPDATED document (not the old one)
        runValidators:  true,   // re-run schema validation on the new values
      }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Customer updated successfully',
      data:    customer,
    });
  } catch (error) {
    // Duplicate email on update (someone tried to change email to one that exists)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A customer with this email address already exists',
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join('. '),
      });
    }

    next(error);
  }
};


// ── 5. DELETE /api/customers/:id ─────────────────────────────
/**
 * deleteCustomer
 * Permanently removes a customer document from the database.
 */
const deleteCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: `'${id}' is not a valid customer ID`,
      });
    }

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    // Prevent deletion when shipments are still linked to this customer
    const shipmentCount = await Shipment.countDocuments({ customer: customer._id });
    if (shipmentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete customer. ${shipmentCount} shipment(s) are linked to this customer. Reassign or remove the shipments first.`,
      });
    }

    const customerName = customer.name;
    const customerEmail = customer.email;
    const linkedUserId = customer.user;

    // Remove the customer profile first
    await Customer.findByIdAndDelete(id);

    // Remove the linked User account so the deleted customer can no longer sign in
    if (linkedUserId) {
      await User.findByIdAndDelete(linkedUserId);
    }

    await logActivity({
      actor: req.user,
      action: 'customer_deleted',
      entityType: 'Customer',
      entityId: id,
      details: `Permanently deleted customer ${customerName} (${customerEmail})`,
    });

    res.status(200).json({
      success: true,
      message: 'Customer deleted successfully',
      data:    { id },
    });
  } catch (error) {
    next(error);
  }
};


// ── Export all controller functions ──────────────────────────
module.exports = {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
