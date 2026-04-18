# MWR VAULT - Architecture & Storage Guidelines

This private archive is built using NextJS, Firestore, and Genkit AI.

## ⚠️ Firestore Storage Limits
The vault currently stores media as **Base64 strings** directly inside Firestore documents. This leads to a strict **1MB physical limit** per file.

- **Image Assets**: Automatically compressed to stay under 800KB.
- **Video Assets**: Stored as metadata + thumbnail only if the source exceeds 1MB.
- **Daily Quotas**: The Firebase Free Tier allows 50,000 reads and 20,000 writes per day.

## 🚀 Recommended Cloud Extensions
To scale beyond these limits, we recommend enabling the following **Firebase Extensions** in your console:

1. **Resize Images**: Automatically generates thumbnails when you upload to Firebase Storage.
2. **Extract Image Metadata**: Automatically pulls EXIF data (GPS, camera info) to enhance your vault's search.
3. **Delete User Data**: Ensures that if an artist or album is deleted, all associated binary files are wiped automatically.

## 🛠 Pro Tip: Moving to Firebase Storage
If you frequently hit the 1MB limit, the best path is to enable **Firebase Storage**. This allows you to upload raw, uncompressed 4K images and videos while using Firestore only for the "index" or "pointer" to those files.
