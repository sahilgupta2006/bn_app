const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const express = require("express");
const fs = require("fs");
const fileType = require("file-type");
const firebaseAuth = require("../middlewares/firebaseAuth");
const { generateDocToken, docAuth } = require("../middlewares/docAuth");

/**
 * @param {import("express").Express} app
 */
module.exports = (app) => {
    app.use("/uploads/profile-photos", express.static("uploads/profile-photos"));
    app.use("/uploads/cattle-photos", express.static("uploads/cattle-photos"));

    app.post("/api/documents/generate-view-token", firebaseAuth, (req, res) => {
      const { url } = req.body;
      if (!url) return res.status(400).json({ error: "URL is required" });
      
      try {
        const parsed = new URL(url);
        const docPath = parsed.pathname; // e.g. /api/documents/license-docs/123.pdf
        const token = generateDocToken(docPath);
        res.json({ token });
      } catch (err) {
        res.status(400).json({ error: "Invalid URL" });
      }
    });

    app.get("/api/documents/:type/:filename", docAuth, (req, res) => {
      const { type, filename } = req.params;
      if (type !== "license-docs" && type !== "qualification-docs") {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      
      const safeFilename = path.basename(filename);
      const filePath = path.resolve(__dirname, "../uploads", type, safeFilename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: "NOT_FOUND" });
      }

      res.sendFile(filePath);
    });

  // Multer storage config
  const profilePhotoStorage = multer.diskStorage({
    destination: "uploads/profile-photos",
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${uuidv4()}${ext}`);
    },
  });

  const profilePhotoUpload = multer({
    storage: profilePhotoStorage,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.startsWith("image/")) {
        return cb(new Error("ONLY_IMAGE_FILES_ALLOWED"));
      }
      cb(null, true);
    },
  });

  const cattlePhotoStorage = multer.diskStorage({
    destination: "uploads/cattle-photos",
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${uuidv4()}${ext}`);
    },
  });

  const cattlePhotoUpload = multer({
    storage: cattlePhotoStorage,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.startsWith("image/")) {
        return cb(new Error("ONLY_IMAGE_FILES_ALLOWED"));
      }
      cb(null, true);
    },
  });

  const licenseDocStorage = multer.diskStorage({
    destination: "uploads/license-docs",
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${uuidv4()}${ext}`);
    },
  });

  const qualificationDocStorage = multer.diskStorage({
    destination: "uploads/qualification-docs",
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${uuidv4()}${ext}`);
    },
  });

  const licenseDocUpload = multer({
    storage: licenseDocStorage,
    limits: {
      fileSize: 10*1024*1024 // 10MB
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype !== "application/pdf") {
        return cb(new Error("ONLY_PDF_DOCUMENT_FILES_ALLOWED"));
      }
      cb(null, true);
    },
  });

  const qualificationDocUpload = multer({
    storage: qualificationDocStorage,
    limits: {
      fileSize: 10*1024*1024 // 10MB
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype !== "application/pdf") {
        return cb(new Error("ONLY_PDF_DOCUMENT_FILES_ALLOWED"));
      }
      cb(null, true);
    },
  });

  /**
   * POST /api/uploads/profile-photo
   * multipart/form-data
   * field name: photo
   */
  app.post(
    "/api/uploads/profile-photo",
    firebaseAuth,
    profilePhotoUpload.single("photo"),
    (req, res) => {

        console.log("someone tryna upload profile photo");
      if (!req.file) {
        return res.status(400).json({
          error: "PHOTO_REQUIRED",
        });
      }

      fileType.fromFile(req.file.path).then((type) => {
        if (!type || !type.mime.startsWith("image/")) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        const photoUrl = `${req.protocol}://${req.get("host")}/uploads/profile-photos/${req.file.filename}`;
        console.log(photoUrl);
        return res.status(201).json({
          photo_url: photoUrl,
        });
      }).catch((err) => {
        fs.unlinkSync(req.file.path);
        return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
      });
    }
  );

  app.post("/api/uploads/cattle-photo",
    firebaseAuth,
    cattlePhotoUpload.single("photo"),
    (req, res) => {
      console.log("someone tryna upload cattle photo");

      if (!req.file) {
        return res.status(400).json({
          error: "PHOTO_REQUIRED",
        });
      }

      fileType.fromFile(req.file.path).then((type) => {
        if (!type || !type.mime.startsWith("image/")) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        const photoUrl = `${req.protocol}://${req.get("host")}/uploads/cattle-photos/${req.file.filename}`;
        return res.status(201).json({
          photo_url: photoUrl,
        });
      }).catch((err) => {
        fs.unlinkSync(req.file.path);
        return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
      });
    }
  );

  app.post("/api/license-doc", 
    firebaseAuth,
    licenseDocUpload.single("document"),
    (req, res) => {
      console.log("someone tryna upload license document");

      if (!req.file) {
        return res.status(400).json({
          error: "DOCUMENT_REQUIRED",
        });
      }

      fileType.fromFile(req.file.path).then((type) => {
        if (!type || type.mime !== "application/pdf") {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        // We now point the client to the authenticated endpoint to view the document
        const docUrl = `${req.protocol}://${req.get("host")}/api/documents/license-docs/${req.file.filename}`;
        return res.status(201).json({
          doc_url: docUrl,
        });
      }).catch((err) => {
        fs.unlinkSync(req.file.path);
        return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
      });
    }
  );

  app.post("/api/qualification-doc", 
    firebaseAuth,
    qualificationDocUpload.single("document"),
    (req, res) => {
      console.log("someone tryna upload qualification document");

      if (!req.file) {
        return res.status(400).json({
          error: "DOCUMENT_REQUIRED",
        });
      }

      fileType.fromFile(req.file.path).then((type) => {
        if (!type || type.mime !== "application/pdf") {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        // We now point the client to the authenticated endpoint to view the document
        const docUrl = `${req.protocol}://${req.get("host")}/api/documents/qualification-docs/${req.file.filename}`;
        return res.status(201).json({
          doc_url: docUrl,
        });
      }).catch((err) => {
        fs.unlinkSync(req.file.path);
        return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
      });
    }
  );
};
