
# MWR VAULT - Local Base64 Architecture

This private archive is built using NextJS, Firestore, and Genkit AI.

## ⚠️ Database Architecture
The vault uses **Firestore** for both metadata and media storage via Base64 strings.

### 1. The Pipeline
- **Upload**: Files are read locally and converted to Data URIs.
- **Compression**: The client-side "Strict Guardian" engine resizes and optimizes images to stay under the 1MB Firestore document limit.
- **Persistence**: Assets are stored directly in the `media` subcollection.

### 2. Constraints
- **Document Limit**: Firestore has a strict 1,048,576 byte limit per document.
- **Optimization**: All images are automatically resized to a maximum dimension of 1600px and JPEG quality is adjusted dynamically to ensure successful archiving.
- **Videos**: Large videos are incompatible with this storage mode. Only small clips (<800KB) should be archived.

## 🛠 Maintenance
If uploads fail with "insufficient permissions" or "size exceeded", ensure the file isn't a large video and that the project's Firestore rules allow writes.
