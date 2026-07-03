const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const express = require("express");
const fs = require("fs");
const fileType = require("file-type");
const firebaseAuth = require("../middlewares/firebaseAuth");
const { generateDocToken, docAuth } = require("../middlewares/docAuth");
const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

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

      try {
        const publicId = `${type}/${safeFilename}`;
        const signedUrl = cloudinary.utils.private_download_url(publicId, "", {
          resource_type: "raw",
          type: "authenticated",
          expires_at: Math.floor(Date.now() / 1000) + 600
        });

        res.redirect(signedUrl);
      } catch (err) {
        console.error("Failed to generate signed document URL:", err);
        res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
      }
    });

  // Multer storage config
  const storage = multer.memoryStorage();

  const profilePhotoUpload = multer({
    storage: storage,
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

  const cattlePhotoUpload = multer({
    storage: storage,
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

  const licenseDocUpload = multer({
    storage: storage,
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
    storage: storage,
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

  // Helper stream upload function
  const uploadToCloudinary = (fileBuffer, folder, isPdf = false, originalName = "") => {
    return new Promise((resolve, reject) => {
      const ext = originalName ? path.extname(originalName) : ".pdf";
      const filename = isPdf ? `${uuidv4()}${ext}` : uuidv4();

      const uploadOptions = {
        folder: folder,
        public_id: filename,
      };
      if (isPdf) {
        uploadOptions.resource_type = "raw";
        uploadOptions.type = "authenticated"; // Mark PDF files as authenticated (private)
      }

      const stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (result) {
            resolve(result);
          } else {
            reject(error);
          }
        }
      );
      stream.write(fileBuffer);
      stream.end();
    });
  };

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

      fileType.fromBuffer(req.file.buffer).then((type) => {
        if (!type || !type.mime.startsWith("image/")) {
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        uploadToCloudinary(req.file.buffer, "profile-photos", false, req.file.originalname).then((result) => {
          console.log("Uploaded profile photo to Cloudinary:", result.secure_url);
          return res.status(201).json({
            photo_url: result.secure_url,
          });
        }).catch((err) => {
          console.error("Cloudinary upload failed:", err);
          return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        });
      }).catch((err) => {
        console.error("File type check failed:", err);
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

      fileType.fromBuffer(req.file.buffer).then((type) => {
        if (!type || !type.mime.startsWith("image/")) {
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        uploadToCloudinary(req.file.buffer, "cattle-photos", false, req.file.originalname).then((result) => {
          console.log("Uploaded cattle photo to Cloudinary:", result.secure_url);
          return res.status(201).json({
            photo_url: result.secure_url,
          });
        }).catch((err) => {
          console.error("Cloudinary upload failed:", err);
          return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        });
      }).catch((err) => {
        console.error("File type check failed:", err);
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

      fileType.fromBuffer(req.file.buffer).then((type) => {
        if (!type || type.mime !== "application/pdf") {
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        uploadToCloudinary(req.file.buffer, "license-docs", true, req.file.originalname).then((result) => {
          console.log("Uploaded license document to Cloudinary:", result.secure_url);
          const docUrl = `${req.protocol}://${req.get("host")}/api/documents/license-docs/${result.public_id.split("/").pop()}`;
          return res.status(201).json({
            doc_url: docUrl,
          });
        }).catch((err) => {
          console.error("Cloudinary upload failed:", err);
          return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        });
      }).catch((err) => {
        console.error("File type check failed:", err);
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

      fileType.fromBuffer(req.file.buffer).then((type) => {
        if (!type || type.mime !== "application/pdf") {
          return res.status(400).json({ error: "INVALID_FILE_TYPE" });
        }
        
        uploadToCloudinary(req.file.buffer, "qualification-docs", true, req.file.originalname).then((result) => {
          console.log("Uploaded qualification document to Cloudinary:", result.secure_url);
          const docUrl = `${req.protocol}://${req.get("host")}/api/documents/qualification-docs/${result.public_id.split("/").pop()}`;
          return res.status(201).json({
            doc_url: docUrl,
          });
        }).catch((err) => {
          console.error("Cloudinary upload failed:", err);
          return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        });
      }).catch((err) => {
        console.error("File type check failed:", err);
        return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
      });
    }
  );
};
