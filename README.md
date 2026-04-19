# MWR VAULT - Architecture & Storage Guidelines

This private archive is built using NextJS, Firebase Storage, and Genkit AI.

## ⚠️ Cloud Architecture
The vault now uses **Firebase Storage** for all media assets. 

### 1. Firebase Storage (Active)
- **Purpose**: Dedicated "Cloud Bucket" for binary files (Images, Videos).
- **Limit**: 5GB Total Free Tier / Up to 5TB per individual file.
- **Strategy**: Files are uploaded to `artists/{artistId}/albums/{albumId}/`.

### 2. Google Drive Sync (New)
If you have installed the **Export to Google Drive** extension:
- **How it works**: It monitors your Storage bucket and copies every upload to a Google Drive folder.
- **Configuration Path**: 
    1. Go to Firebase Console > Extensions.
    2. Click 'Configure' on Export to Google Drive.
    3. Set 'Cloud Storage paths to watch' to `artists`.
    4. Ensure you have provided the **OAuth Client ID** and **Secret** in the extension settings.

## 🚀 Active Extensions
1. **Resize Images**: Automatically generates thumbnails in Storage.
2. **Export to Google Drive**: Mirrors the vault to a secondary backup on Drive.
3. **Delete User Data**: Wipes Storage files when an artist is deleted from Firestore.

## 🛠 Storage Maintenance
If thumbnails are not appearing, ensure the **Resize Images** extension is configured to output to the same directory as the input with a suffix like `_thumb`.
