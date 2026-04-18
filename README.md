# MWR VAULT - Architecture & Storage Guidelines

This private archive is built using NextJS, Firestore, and Genkit AI.

## ⚠️ Firestore vs. Firebase Storage
The vault currently stores media as **Base64 strings** directly inside Firestore documents. This is a "Database-Only" approach suitable for small prototypes.

### 1. Firestore (Current)
- **Purpose**: Stores text, numbers, and small strings.
- **Limit**: Strictly **1MB per document**.
- **Impact**: Images are compressed significantly, and videos may be rejected if too large.

### 2. Firebase Storage (Recommended for Scaling)
- **Purpose**: A dedicated "Cloud Bucket" for binary files (Images, Videos, PDFs).
- **Limit**: Up to **5TB per file**.
- **Strategy**: You upload the file to Storage, and store only the "Download URL" in Firestore.

## 🚀 Recommended Extensions
If you enable **Firebase Storage**, we recommend these extensions:

1. **Resize Images**: Automatically generates thumbnails (e.g., 200x200) when you upload a raw image to Storage.
2. **Extract Image Metadata**: Automatically pulls EXIF data (GPS, camera info) to enhance your vault's search.
3. **Delete User Data**: Ensures that if an artist or album is deleted, all associated binary files in Storage are wiped automatically.

## 🛠 Pro Tip: Handling the 1MB Limit
Until you move to Storage, the app uses **Strict Guardian Compression**. If an image still exceeds 1MB after multiple compression passes, the app will reject the upload to prevent database errors.
