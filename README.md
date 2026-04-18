# MWR VAULT - Architecture & Storage Guidelines

This private archive is built using NextJS, Firestore, and Genkit AI.

## ⚠️ Firestore vs. Firebase Storage
The vault currently stores media as **Base64 strings** directly inside Firestore documents. Understanding the limits is key to a stable archive.

| Feature | Firestore (Current) | Firebase Storage (Recommended) |
| :--- | :--- | :--- |
| **Total Free Space** | 1 GB (Database Total) | 5 GB (Bucket Total) |
| **Max Size Per File** | **1 MB** (Hard Limit) | **5 TB** (Individual File) |
| **Best For** | Text, Names, Dates | Photos, 4K Video, PDFs |
| **Current Impact** | Images are compressed | No compression needed |

## 🚀 Recommended Extensions
If you enable **Firebase Storage**, we recommend these extensions:

1. **Resize Images**: Automatically generates thumbnails (e.g., 200x200) when you upload a raw image to Storage.
2. **Extract Image Metadata**: Automatically pulls EXIF data (GPS, camera info) to enhance your vault's search.
3. **Delete User Data**: Ensures that if an artist or album is deleted, all associated binary files in Storage are wiped automatically.

## 🛠 Pro Tip: Handling the 1MB Limit
Until you move to Storage, the app uses **Strict Guardian Compression**. If an image still exceeds 1MB after multiple compression passes, the app will reject the upload to prevent database errors. This is usually why files "disappear" after a reload—they were never saved because they were too large for the database.
