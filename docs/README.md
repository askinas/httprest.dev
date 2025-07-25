# HTTPRest.dev Documentation

Welcome to the HTTPRest.dev documentation! This directory contains comprehensive guides and references for developing, deploying, and contributing to the project.

## 📚 Documentation Index

### Getting Started
- [Main README](../README.md) - Project overview, setup, and usage
- [Installation Guide](../README.md#installation) - Step-by-step setup instructions
- [Quick Start](../README.md#quick-start) - Get up and running in minutes

### Development
- [Development Setup](../README.md#development) - Local development environment
- [Architecture Overview](../README.md#architecture) - System design and components
- [API Documentation](API.md) - Backend API reference

### Deployment
- [Deployment Guide](DEPLOYMENT.md) - Production deployment instructions
- [Docker Setup](../README.md#docker) - Containerized deployment
- [Environment Configuration](../README.md#environment-variables) - Configuration options

### Reference
- [API Reference](API.md) - Complete API documentation
- [Troubleshooting](../README.md#troubleshooting) - Common issues and solutions
- [FAQ](../README.md#faq) - Frequently asked questions

## 🚀 Quick Links

- **New to HTTPRest.dev?** Start with the [Main README](../README.md)
- **Need to deploy?** See the [Deployment Guide](DEPLOYMENT.md)
- **API developer?** Read the [API Documentation](API.md)

## 📖 Documentation Structure

```
docs/
├── README.md          # This file - documentation index
├── API.md             # Backend API documentation
├── DEPLOYMENT.md      # Deployment and production guide
└── ...                # Additional documentation files
```

## 🤝 Contributing to Documentation

Documentation improvements are always welcome! Please:

1. Follow the existing documentation style
2. Use clear, concise language
3. Include examples where helpful
4. Test any code examples
5. Update the index when adding new files


## 📧 Support

If you can't find what you're looking for:

1. Check the [troubleshooting guide](../README.md#troubleshooting)
2. Search existing [GitHub issues](https://github.com/yourusername/httprest.dev/issues)
3. Open a new issue with the `documentation` label

## 📥 Collections Import

The Collections Import feature allows you to easily bring your API collections from other sources or previous exports into HTTPRest.dev. This is particularly useful for migrating existing work, sharing collections with team members, or restoring backups.

### Supported Formats

HTTPRest.dev supports the following collection formats:

*   **HTTPRest Export Format**: This is the native export format from HTTPRest.dev. It ensures a seamless import experience, retaining all specific features and configurations.
*   **Standard API Collection v2.1**: This format is widely used and compatible with tools like Postman. It allows you to import collections created in other popular API development environments.
    *   *Note*: While efforts are made to ensure compatibility, some advanced features or specific configurations from other tools might not be fully supported or may be converted to their closest HTTPRest.dev equivalents.

### How to Use

Follow these steps to import an API collection:

1.  **Open the Import Modal**: In the application sidebar, locate the "Import Collection" button (usually represented by an import icon or similar). Click it to open the import modal.
2.  **Select Your File**:
    *   **Drag and Drop**: Drag your `.json` collection file directly into the designated area in the modal.
    *   **Browse**: Click the "click to browse" link within the modal to open your file explorer and select the `.json` file.
3.  **Choose Conflict Resolution (if applicable)**: If a collection with the same name already exists in your workspace, you will be presented with conflict resolution options:
    *   **Rename new collection (e.g., "My Collection (Copy)")**: The imported collection will be renamed to avoid conflicts. This is the default and safest option.
    *   **Skip new collection**: The import of the conflicting collection will be entirely skipped.
    *   **Overwrite existing collection**: The existing collection in your workspace will be permanently replaced by the new, imported one. **Warning: This action cannot be undone and will result in the loss of the original collection's data.**
4.  **Initiate Import**: Once your file is selected and conflict resolution is chosen (if needed), click the "Import" button.
5.  **Monitor Progress**: A progress indicator will show the current phase and percentage of the import process.
6.  **Review Results**: Upon completion, a message will indicate whether the import was successful. If there were any renamed, skipped, or overwritten items due to conflicts, these will be listed in the success message.

### Error Handling

The import process includes robust error handling to guide you through any issues. Common error messages and their resolutions include:

*   **"The selected file is empty."**: Ensure you are selecting a `.json` file that contains valid collection data.
*   **"Invalid file type. Please select a JSON file."**: The importer only accepts `.json` files. Verify the file extension.
*   **"File size exceeds the maximum allowed limit of 5MB."**: The imported file is too large. Collections must be under 5MB. Consider splitting large collections if possible.
*   **"Failed to parse file content as JSON."**: The selected file is not a valid JSON document or is corrupted. Check the file's content for syntax errors.
*   **"The imported file does not contain a valid JSON object as its root."** or **"The imported file is missing required top-level properties: 'info' or 'item'."**: The JSON structure does not conform to the expected collection formats (HTTPRest Export or Standard API Collection v2.1).
*   **"The Standard API collection has structural or data validation errors."** or **"The HTTPRest export has structural or data validation errors."**: Specific fields within the collection (e.g., missing HTTP method for a request, invalid URL format) are incorrect. Detailed validation errors will often be listed, pointing to the exact field causing the issue.

### Limitations and Known Issues

*   **Maximum File Size**: Currently, imported collection files are limited to **5MB**.
*   **Standard API Collection v2.1 Fidelity**: While the core structure (requests, folders, basic headers, body types, and common authentication) is supported, highly specific or non-standard features from other tools (e.g., custom Postman scripts, advanced test configurations, specific variable scopes beyond collection level) may not be fully translated or supported.
*   **Environment Variables**: The current implementation focuses on importing the collection structure itself. Importing associated environment variables is a future enhancement.
*   **Pre/Post-request Scripts**: Basic pre-request and post-response (test) scripts are imported, but complex JavaScript logic might require manual adjustments after import.
*   **Merging Collections**: The current conflict resolution handles renaming, skipping, or overwriting entire collections. Merging the contents of two collections (e.g., adding new requests to an existing collection) is not yet supported.
