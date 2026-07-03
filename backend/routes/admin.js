const express = require('express');
const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET environment variable is not set.");
  process.exit(1);
}

module.exports = (app) => {
  const router = express.Router();

  // 0. Admin Login
  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const adminRes = await db.query('SELECT * FROM admins WHERE email = $1', [email]);
      
      if (adminRes.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const admin = adminRes.rows[0];
      const isMatch = await bcrypt.compare(password, admin.password_hash);
      
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      await db.query('UPDATE admins SET last_login = NOW() WHERE id = $1', [admin.id]);

      const token = jwt.sign({ id: admin.id, role: 'SUPER_ADMIN' }, JWT_SECRET, { expiresIn: '24h' });
      res.status(200).json({ token });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Middleware: Verify Admin JWT
  router.use((req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.admin = decoded;
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
  });

  // 0.1 Admin Profile Data
  router.get('/me', async (req, res) => {
    try {
      const adminRes = await db.query('SELECT id, email, full_name, dob, sex, address, created_at, last_login, last_logout FROM admins WHERE id = $1', [req.admin.id]);
      if (adminRes.rows.length === 0) return res.status(404).json({ error: 'Admin not found' });
      res.status(200).json(adminRes.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch admin profile' });
    }
  });

  // 0.2 Update Admin Profile
  router.put('/me', async (req, res) => {
    try {
      const { full_name, dob, sex, address } = req.body;
      await db.query(`
        UPDATE admins 
        SET full_name = $1, dob = $2, sex = $3, address = $4
        WHERE id = $5
      `, [full_name, dob, sex, address, req.admin.id]);
      res.status(200).json({ message: 'Profile updated' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  });

  // 0.3 Admin Logout
  router.post('/logout', async (req, res) => {
    try {
      await db.query('UPDATE admins SET last_logout = NOW() WHERE id = $1', [req.admin.id]);
      res.status(200).json({ message: 'Logged out successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to record logout' });
    }
  });

  // 1. Dashboard Metrics
  router.get('/dashboard', async (req, res) => {
    try {
      const ownersResult = await db.query('SELECT COUNT(*) FROM owners');
      const doctorsResult = await db.query('SELECT COUNT(*) FROM doctors');
      
      const unreviewedDoctors = await db.query("SELECT COUNT(*) FROM doctors WHERE reviewed = FALSE");
      const pendingLicenses = await db.query("SELECT COUNT(*) FROM doctors_licenses WHERE verification_status = 'PENDING'");
      const pendingQuals = await db.query("SELECT COUNT(*) FROM doctors_qualifications WHERE verification_status = 'PENDING'");
      const totalPendingVerifications = parseInt(unreviewedDoctors.rows[0].count) + parseInt(pendingLicenses.rows[0].count) + parseInt(pendingQuals.rows[0].count);

      const consultationsResult = await db.query('SELECT COUNT(*) FROM doctors_appointments WHERE status IN (\'COMPLETED\', \'CONFIRMED\')');

      res.status(200).json({
        totalOwners: parseInt(ownersResult.rows[0].count),
        registeredDoctors: parseInt(doctorsResult.rows[0].count),
        pendingVerifications: totalPendingVerifications,
        totalConsultations: parseInt(consultationsResult.rows[0].count)
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch dashboard metrics' });
    }
  });

  // 2. Pending Verifications (Licenses & Qualifications)
  router.get('/pending-verifications', async (req, res) => {
    try {
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query(`
        SELECT (
          SELECT COUNT(*) FROM doctors_licenses WHERE verification_status = 'PENDING'
        ) + (
          SELECT COUNT(*) FROM doctors_qualifications WHERE verification_status = 'PENDING'
        ) + (
          SELECT COUNT(*) FROM doctors WHERE reviewed = FALSE
        ) AS total
      `);
      const total = parseInt(countResult.rows[0].total);

      const items = await db.query(`
        SELECT l.id, l.license_photo as doc_url, l.type as doc_type, l.created_at,
               d.full_name as doctor_name, d.id as doctor_id, 'LICENSE' as verification_type
        FROM doctors_licenses l
        JOIN doctors d ON l.doctor_id = d.id
        WHERE l.verification_status = 'PENDING'

        UNION ALL

        SELECT q.id, q.proof_document as doc_url, q.degree_qualification as doc_type, q.created_at,
               d.full_name as doctor_name, d.id as doctor_id, 'QUALIFICATION' as verification_type
        FROM doctors_qualifications q
        JOIN doctors d ON q.doctor_id = d.id
        WHERE q.verification_status = 'PENDING'

        UNION ALL

        SELECT id, '' as doc_url, 'Doctor Profile' as doc_type, created_at,
               full_name as doctor_name, id as doctor_id, 'DOCTOR_PROFILE' as verification_type
        FROM doctors
        WHERE reviewed = FALSE

        ORDER BY created_at DESC
        LIMIT $1 OFFSET $2
      `, [limit, offset]);

      res.status(200).json({
        data: items.rows,
        total,
        page,
        limit
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch pending verifications' });
    }
  });

  // 3. Verify a license or qualification
  router.put('/verify', async (req, res) => {
    const { id, type, status } = req.body; // status: 'VERIFIED' or 'REJECTED'
    
    if (!['VERIFIED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    try {
      if (type === 'LICENSE') {
        await db.query(
          "UPDATE doctors_licenses SET verification_status = $1, verified_on = NOW() WHERE id = $2",
          [status, id]
        );
      } else if (type === 'QUALIFICATION') {
        await db.query(
          "UPDATE doctors_qualifications SET verification_status = $1, verified_on = NOW() WHERE id = $2",
          [status, id]
        );
      } else if (type === 'DOCTOR_PROFILE') {
        await db.query(
          "UPDATE doctors SET reviewed = $1 WHERE id = $2",
          [status === 'VERIFIED' ? true : false, id]
        );
      } else {
        return res.status(400).json({ error: 'Invalid verification type' });
      }

      res.status(200).json({ message: 'Verification status updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update verification status' });
    }
  });

  // 4. Get all Owners (Paginated + Search)
  router.get('/owners', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const search = req.query.search || '';
      const offset = (page - 1) * limit;

      let countQuery = 'SELECT COUNT(*) FROM owners o LEFT JOIN owners_mobile_numbers m ON o.id = m.owner_id';
      let dataQuery = `
        SELECT o.id, o.full_name, o.email, o.total_cattles, o.address, o.created_at, m.mobile_number 
        FROM owners o 
        LEFT JOIN owners_mobile_numbers m ON o.id = m.owner_id
      `;
      let queryParams = [];

      if (search) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search);
        
        if (isUuid) {
          countQuery += ' WHERE o.id = $1';
          dataQuery += ' WHERE o.id = $1';
          queryParams.push(search);
        } else {
          countQuery += ' WHERE o.full_name ILIKE $1 OR m.mobile_number ILIKE $1';
          dataQuery += ' WHERE o.full_name ILIKE $1 OR m.mobile_number ILIKE $1';
          queryParams.push(`%${search}%`);
        }
      }

      dataQuery += ` ORDER BY o.created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
      
      const countParams = [...queryParams];
      queryParams.push(limit, offset);

      const countResult = await db.query(countQuery, countParams);
      const owners = await db.query(dataQuery, queryParams);
      
      res.status(200).json({
        total: parseInt(countResult.rows[0].count),
        page,
        limit,
        owners: owners.rows
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch owners' });
    }
  });

  // 5. Get all Doctors (Paginated + Search)
  router.get('/doctors', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const search = req.query.search || '';
      const offset = (page - 1) * limit;

      let countQuery = 'SELECT COUNT(*) FROM doctors d LEFT JOIN doctors_mobile_numbers m ON d.id = m.doctor_id';
      let dataQuery = `
        SELECT d.id, d.full_name, d.email, d.is_vd, d.is_ait, d.is_vp, d.reviewed, d.rating, d.created_at, m.mobile_number 
        FROM doctors d 
        LEFT JOIN doctors_mobile_numbers m ON d.id = m.doctor_id
      `;
      let queryParams = [];

      if (search) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search);
        
        if (isUuid) {
          countQuery += ' WHERE d.id = $1';
          dataQuery += ' WHERE d.id = $1';
          queryParams.push(search);
        } else {
          countQuery += ' WHERE d.full_name ILIKE $1 OR m.mobile_number ILIKE $1';
          dataQuery += ' WHERE d.full_name ILIKE $1 OR m.mobile_number ILIKE $1';
          queryParams.push(`%${search}%`);
        }
      }

      dataQuery += ` ORDER BY d.created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
      
      const countParams = [...queryParams];
      queryParams.push(limit, offset);

      const countResult = await db.query(countQuery, countParams);
      const doctors = await db.query(dataQuery, queryParams);
      
      res.status(200).json({
        total: parseInt(countResult.rows[0].count),
        page,
        limit,
        doctors: doctors.rows
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch doctors' });
    }
  });

  // 6. Get Doctor Profile
  router.get('/doctors/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const profile = await db.query(`
        SELECT d.*, m.mobile_number 
        FROM doctors d 
        LEFT JOIN doctors_mobile_numbers m ON d.id = m.doctor_id 
        WHERE d.id = $1
      `, [id]);
      
      if (profile.rows.length === 0) return res.status(404).json({ error: 'Doctor not found' });
      
      const licenses = await db.query('SELECT * FROM doctors_licenses WHERE doctor_id = $1', [id]);
      const qualifications = await db.query('SELECT * FROM doctors_qualifications WHERE doctor_id = $1', [id]);
      const ratings = await db.query('SELECT * FROM doctors_ratings WHERE doctor_id = $1 ORDER BY created_at DESC', [id]);

      res.status(200).json({
        profile: profile.rows[0],
        licenses: licenses.rows,
        qualifications: qualifications.rows,
        ratings: ratings.rows
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch doctor profile' });
    }
  });

  // 6.1 Update Doctor
  router.put('/doctors/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { full_name, email, address, dob, is_vd, is_vp, is_ait } = req.body;
      await db.query(`
        UPDATE doctors 
        SET full_name = $1, email = $2, address = $3, dob = $4, is_vd = $5, is_vp = $6, is_ait = $7
        WHERE id = $8
      `, [full_name, email, address, dob, is_vd, is_vp, is_ait, id]);
      res.status(200).json({ message: 'Doctor updated' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update doctor' });
    }
  });

  // 6.2 Delete Doctor
  router.delete('/doctors/:id', async (req, res) => {
    try {
      await db.query('DELETE FROM doctors WHERE id = $1', [req.params.id]);
      res.status(200).json({ message: 'Doctor deleted' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to delete doctor' });
    }
  });

  // 6.3 Unverify Doctor
  router.put('/doctors/:id/unverify', async (req, res) => {
    try {
      await db.query('UPDATE doctors SET reviewed = FALSE WHERE id = $1', [req.params.id]);
      res.status(200).json({ message: 'Doctor unverified' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to unverify doctor' });
    }
  });

  // 7. Get Doctor Appointments (Paginated)
  router.get('/doctors/:id/appointments', async (req, res) => {
    try {
      const { id } = req.params;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query('SELECT COUNT(*) FROM doctors_appointments WHERE doctor_id = $1', [id]);
      const total = parseInt(countResult.rows[0].count);

      const appointments = await db.query(`
        SELECT a.*, o.full_name as owner_name 
        FROM doctors_appointments a
        JOIN owners o ON a.owner_id = o.id
        WHERE a.doctor_id = $1
        ORDER BY a.created_at DESC
        LIMIT $2 OFFSET $3
      `, [id, limit, offset]);

      res.status(200).json({ data: appointments.rows, total, page, limit });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch doctor appointments' });
    }
  });

  // 8. Get Doctor Treatments (Paginated)
  router.get('/doctors/:id/treatments', async (req, res) => {
    try {
      const { id } = req.params;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query('SELECT COUNT(*) FROM med_logs WHERE doctor_id = $1', [id]);
      const total = parseInt(countResult.rows[0].count);

      const treatments = await db.query(`
        SELECT m.*, c.tag_id, c.name as cattle_name 
        FROM med_logs m
        JOIN cattles c ON m.cattle_id = c.id
        WHERE m.doctor_id = $1
        ORDER BY m.consultation_date DESC
        LIMIT $2 OFFSET $3
      `, [id, limit, offset]);

      res.status(200).json({ data: treatments.rows, total, page, limit });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch doctor treatments' });
    }
  });

  // 9. Get Owner Profile
  router.get('/owners/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const profile = await db.query(`
        SELECT o.*, m.mobile_number 
        FROM owners o 
        LEFT JOIN owners_mobile_numbers m ON o.id = m.owner_id 
        WHERE o.id = $1
      `, [id]);
      
      if (profile.rows.length === 0) return res.status(404).json({ error: 'Owner not found' });
      
      res.status(200).json({ profile: profile.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch owner profile' });
    }
  });

  // 9.1 Update Owner
  router.put('/owners/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { full_name, email, address, dob, aadhar } = req.body;
      await db.query(`
        UPDATE owners 
        SET full_name = $1, email = $2, address = $3, dob = $4, aadhar = $5
        WHERE id = $6
      `, [full_name, email, address, dob, aadhar, id]);
      res.status(200).json({ message: 'Owner updated' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update owner' });
    }
  });

  // 9.2 Delete Owner
  router.delete('/owners/:id', async (req, res) => {
    try {
      await db.query('DELETE FROM owners WHERE id = $1', [req.params.id]);
      res.status(200).json({ message: 'Owner deleted' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to delete owner' });
    }
  });

  // 10. Get Owner Cattles (Paginated)
  router.get('/owners/:id/cattles', async (req, res) => {
    try {
      const { id } = req.params;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query('SELECT COUNT(*) FROM cattles WHERE owner_id = $1', [id]);
      const total = parseInt(countResult.rows[0].count);

      const cattles = await db.query('SELECT * FROM cattles WHERE owner_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [id, limit, offset]);

      res.status(200).json({ data: cattles.rows, total, page, limit });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch owner cattles' });
    }
  });

  // 11. Get Owner Appointments (Paginated)
  router.get('/owners/:id/appointments', async (req, res) => {
    try {
      const { id } = req.params;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query('SELECT COUNT(*) FROM doctors_appointments WHERE owner_id = $1', [id]);
      const total = parseInt(countResult.rows[0].count);

      const appointments = await db.query(`
        SELECT a.*, d.full_name as doctor_name 
        FROM doctors_appointments a
        JOIN doctors d ON a.doctor_id = d.id
        WHERE a.owner_id = $1
        ORDER BY a.created_at DESC
        LIMIT $2 OFFSET $3
      `, [id, limit, offset]);

      res.status(200).json({ data: appointments.rows, total, page, limit });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch owner appointments' });
    }
  });

  // 12. Full Appointment Deep-Dive
  router.get('/appointments/:id', async (req, res) => {
    try {
      const { id } = req.params;
      // Core Appointment + Doctor + Owner Details
      const appt = await db.query(`
        SELECT a.*, 
               d.full_name as doctor_name, d.profile_photo as doctor_photo,
               o.full_name as owner_name, o.profile_photo as owner_photo, o.address as owner_address
        FROM doctors_appointments a
        JOIN doctors d ON a.doctor_id = d.id
        JOIN owners o ON a.owner_id = o.id
        WHERE a.id = $1
      `, [id]);

      if (appt.rows.length === 0) return res.status(404).json({ error: 'Appointment not found' });

      // Cattles treated in this appointment
      const cattles = await db.query(`
        SELECT c.id, c.tag_id, c.name, c.type, c.photo
        FROM cattles_in_appointments cia
        JOIN cattles c ON cia.cattle_id = c.id
        WHERE cia.appointment_id = $1
      `, [id]);

      // Treatment Logs (Med)
      const medLogs = await db.query(`
        SELECT m.*, c.name as cattle_name 
        FROM med_logs m
        JOIN cattles c ON m.cattle_id = c.id
        WHERE m.appointment_id = $1
      `, [id]);

      // Preg Logs
      const pregLogs = await db.query(`
        SELECT p.*, c.name as cattle_name
        FROM preg_logs p
        JOIN cattles c ON p.cattle_id = c.id
        WHERE p.appointment_id = $1
      `, [id]);

      // Vax Logs
      const vaxLogs = await db.query(`
        SELECT v.*, c.name as cattle_name
        FROM vaccination_logs v
        JOIN cattles c ON v.cattle_id = c.id
        WHERE v.appointment_id = $1
      `, [id]);

      res.status(200).json({
        appointment: appt.rows[0],
        cattles: cattles.rows,
        logs: {
          medical: medLogs.rows,
          pregnancy: pregLogs.rows,
          vaccination: vaxLogs.rows
        }
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch appointment details' });
    }
  });

  // 13. Get all Cattles (Paginated + Search)
  router.get('/cattles', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const search = req.query.search || '';
      const offset = (page - 1) * limit;

      let countQuery = 'SELECT COUNT(*) FROM cattles c JOIN owners o ON c.owner_id = o.id';
      let dataQuery = `
        SELECT c.*, o.full_name as owner_name 
        FROM cattles c
        JOIN owners o ON c.owner_id = o.id
      `;
      let queryParams = [];

      if (search) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search);
        
        if (isUuid) {
          countQuery += ' WHERE c.id = $1';
          dataQuery += ' WHERE c.id = $1';
          queryParams.push(search);
        } else {
          countQuery += ' WHERE c.name ILIKE $1 OR c.tag_id ILIKE $1 OR o.full_name ILIKE $1';
          dataQuery += ' WHERE c.name ILIKE $1 OR c.tag_id ILIKE $1 OR o.full_name ILIKE $1';
          queryParams.push(`%${search}%`);
        }
      }

      dataQuery += ` ORDER BY c.created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
      
      const countParams = [...queryParams];
      queryParams.push(limit, offset);

      const countResult = await db.query(countQuery, countParams);
      const cattles = await db.query(dataQuery, queryParams);
      
      res.status(200).json({
        total: parseInt(countResult.rows[0].count),
        page,
        limit,
        cattles: cattles.rows
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch cattles' });
    }
  });

  // 14. Get Cattle Profile
  router.get('/cattles/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const profile = await db.query(`
        SELECT c.*, o.full_name as owner_name, o.id as owner_uuid, m.mobile_number as owner_mobile
        FROM cattles c 
        JOIN owners o ON c.owner_id = o.id
        LEFT JOIN owners_mobile_numbers m ON o.id = m.owner_id
        WHERE c.id = $1
      `, [id]);
      
      if (profile.rows.length === 0) return res.status(404).json({ error: 'Cattle not found' });
      
      res.status(200).json({ profile: profile.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch cattle profile' });
    }
  });

  // 15. Get Cattle Feeding Logs
  router.get('/cattles/:id/feeding_logs', async (req, res) => {
    try {
      const { id } = req.params;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query('SELECT COUNT(*) FROM feeding_logs WHERE cattle_id = $1', [id]);
      const total = parseInt(countResult.rows[0].count);

      const logs = await db.query(`
        SELECT f.*, c.name as category_name
        FROM feeding_logs f
        JOIN feed_categories c ON f.feed_category_id = c.id
        WHERE f.cattle_id = $1
        ORDER BY f.log_date DESC, f.time_of_day ASC
        LIMIT $2 OFFSET $3
      `, [id, limit, offset]);

      res.status(200).json({ data: logs.rows, total, page, limit });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch feeding logs' });
    }
  });

  // 16. Get Cattle Milking Logs
  router.get('/cattles/:id/milking_logs', async (req, res) => {
    try {
      const { id } = req.params;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query('SELECT COUNT(*) FROM milk_extraction_logs WHERE cattle_id = $1', [id]);
      const total = parseInt(countResult.rows[0].count);

      const logs = await db.query(`
        SELECT *
        FROM milk_extraction_logs
        WHERE cattle_id = $1
        ORDER BY log_date DESC, time_of_day ASC
        LIMIT $2 OFFSET $3
      `, [id, limit, offset]);

      res.status(200).json({ data: logs.rows, total, page, limit });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch milking logs' });
    }
  });

  // 17. Get Cattle Appointments
  router.get('/cattles/:id/appointments', async (req, res) => {
    try {
      const { id } = req.params;
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
      const offset = (page - 1) * limit;

      const countResult = await db.query('SELECT COUNT(*) FROM cattles_in_appointments WHERE cattle_id = $1', [id]);
      const total = parseInt(countResult.rows[0].count);

      const appointments = await db.query(`
        SELECT a.*, d.full_name as doctor_name 
        FROM cattles_in_appointments cia
        JOIN doctors_appointments a ON cia.appointment_id = a.id
        JOIN doctors d ON a.doctor_id = d.id
        WHERE cia.cattle_id = $1
        ORDER BY a.created_at DESC
        LIMIT $2 OFFSET $3
      `, [id, limit, offset]);

      res.status(200).json({ data: appointments.rows, total, page, limit });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch cattle appointments' });
    }
  });

  app.use('/api/admin', router);
};
