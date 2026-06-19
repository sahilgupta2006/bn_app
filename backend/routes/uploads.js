const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const express = require("express");
const firebaseAuth = require("../middlewares/firebaseAuth");

/**
 * @param {import("express").Express} app
 */
module.exports = (app) => {

    app.use("/uploads", express.static("uploads"));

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

      const photoUrl = `${req.protocol}://${req.get("host")}/uploads/profile-photos/${req.file.filename}`;
      console.log(photoUrl);
      return res.status(201).json({
        photo_url: photoUrl,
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

      const photoUrl = `${req.protocol}://${req.get("host")}/uploads/cattle-photos/${req.file.filename}`;

      return res.status(201).json({
        photo_url: photoUrl,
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

      const docUrl = `${req.protocol}://${req.get("host")}/uploads/license-docs/${req.file.filename}`;

      return res.status(201).json({
        doc_url: docUrl,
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

      const docUrl = `${req.protocol}://${req.get("host")}/uploads/qualification-docs/${req.file.filename}`;

      return res.status(201).json({
        doc_url: docUrl,
      });
    }
  );
};
