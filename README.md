# MWR VAULT - Architecture & Storage Guidelines

This private archive is built using NextJS, Firebase Storage, and Genkit AI.

## ⚠️ Cloud Architecture
The vault now uses **Firebase Storage** as the primary engine, which syncs directly to **Google Drive**.

### 1. The Pipeline
- **Upload**: Files are uploaded to Firebase Storage (Artists -> Albums).
- **Processing**: The "Resize Images" extension creates thumbnails automatically.
- **Sync**: The "Export to Google Drive" extension mirrors every file to your Drive.

### 2. Google Drive Configuration
To ensure your files appear in Google Drive:
1.  Go to **Firebase Console** > **Extensions**.
2.  Select **Export to Google Drive**.
3.  **Cloud Storage paths to watch**: Set this to `artists`.
4.  **Destination Folder**: Choose your folder name (e.g., `MWR_VAULT_ARCHIVE`).
5.  **OAuth Setup**: Ensure you have completed the Google Cloud Console steps (Client ID/Secret) as required by the extension.

## 🛠 Maintenance
If files aren't appearing in Drive, check the "Extension Logs" in the Firebase Console to ensure the OAuth token is valid.
