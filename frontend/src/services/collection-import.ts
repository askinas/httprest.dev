import { ImportFormat, ImportResult, ImportOptions, ImportErrorCode, ImportError, ImportProgress, ImportPhase, ConflictResolution, ImportRenamedItem, ImportSkippedItem, ImportOverwrittenItem } from '../types/collection-import';
import { Collection, Request, Folder, Header, Param, FormDataEntry, UrlEncodedFormEntry } from '../types/index';
import { HTTPRestCollection, ExportRequest, CollectionItem, RequestBody, RequestHeader } from '../types/collection-export';
import { ImportValidationError, ValidationErrorCode } from '../types/collection-import';
import { db } from './db';

/**
 * Detects the import format of the provided JSON data.
 * @param data The JSON data to analyze.
 * @returns The detected ImportFormat or null if not recognized.
 */
export function detectImportFormat(data: any): ImportFormat | null {
  // Standard API Collection v2.1 format (Postman compatible)
  // Check for the specific schema URL
  if (data?.info?.schema === "https://schema.getpostman.com/json/collection/v2.1.0/collection.json") {
    return ImportFormat.StandardAPI;
  }

  // HTTPRest native export format
  // This format is also Postman-compatible, but may lack the explicit schema or have other indicators.
  // We'll check for the presence of 'info' and 'item' array, which are common to both.
  // If it wasn't caught by the StandardAPI check, and it has these, we'll assume HTTPRest.
  if (data?.info && Array.isArray(data?.item)) {
    // Further checks could be added here to differentiate from other Postman-like formats
    // if a need arises (e.g., checking for specific custom properties unique to HTTPRest exports).
    return ImportFormat.HTTPRest;
  }

  return null;
}

/**
 * Converts a standard API collection object to the internal Collection type.
 * @param standardCollection The parsed standard API collection object.
 * @returns An ImportResult containing the converted internal Collection object or validation errors.
 */
function convertStandardApiCollectionToInternal(standardCollection: any): ImportResult<Collection> {
  const validationErrors: ImportValidationError[] = [];

  if (!standardCollection || typeof standardCollection !== 'object') {
    validationErrors.push({
      field: '',
      code: ValidationErrorCode.INVALID_TYPE,
      message: 'Root object is not a valid collection.',
      value: standardCollection,
    });
    return {
      success: false,
      error: {
        code: ImportErrorCode.VALIDATION_FAILED,
        message: 'Input data is not a valid object.',
      },
      validationErrors: validationErrors,
    };
  }

  if (!standardCollection.info || typeof standardCollection.info !== 'object') {
    validationErrors.push({
      field: 'info',
      code: ValidationErrorCode.REQUIRED,
      message: 'Missing or invalid "info" object.',
    });
  } else if (!standardCollection.info.name) {
    validationErrors.push({
      field: 'info.name',
      code: ValidationErrorCode.REQUIRED,
      message: 'Missing collection name in "info" object.',
    });
  }

  if (!Array.isArray(standardCollection.item)) {
    validationErrors.push({
      field: 'item',
      code: ValidationErrorCode.INVALID_TYPE,
      message: 'Missing or invalid "item" array (collection items).',
    });
  }

  if (validationErrors.length > 0) {
    return {
      success: false,
      error: {
        code: ImportErrorCode.VALIDATION_FAILED,
        message: 'The Standard API collection has structural or data validation errors.',
      },
      validationErrors: validationErrors,
    };
  }

  const collectionId = self.crypto.randomUUID();
  const requests: Request[] = [];
  const folders: Folder[] = [];

  const processItems = (items: CollectionItem[], parentId?: string, path: string = 'item') => {
    items.forEach((item, index) => {
      const currentPath = `${path}[${index}]`;
      if (!item || typeof item !== 'object') {
        validationErrors.push({
          field: currentPath,
          code: ValidationErrorCode.INVALID_TYPE,
          message: 'Collection item is not a valid object.',
          value: item,
        });
        return;
      }

      if (!item.name) {
        validationErrors.push({
          field: `${currentPath}.name`,
          code: ValidationErrorCode.REQUIRED,
          message: 'Missing name for collection item.',
        });
      }

      if (item.request) {
        // This is a request
        if (typeof item.request !== 'object') {
          validationErrors.push({
            field: `${currentPath}.request`,
            code: ValidationErrorCode.INVALID_TYPE,
            message: 'Request object is invalid.',
            value: item.request,
          });
          return;
        }

        if (!item.request.method) {
          validationErrors.push({
            field: `${currentPath}.request.method`,
            code: ValidationErrorCode.REQUIRED,
            message: 'Missing HTTP method for request.',
          });
        } else if (typeof item.request.method !== 'string' || !['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].includes(item.request.method.toUpperCase())) {
          validationErrors.push({
            field: `${currentPath}.request.method`,
            code: ValidationErrorCode.INVALID_ENUM,
            message: 'Invalid HTTP method.',
            value: item.request.method,
            expected: 'GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS',
          });
        }

        if (!item.request.url) {
          validationErrors.push({
            field: `${currentPath}.request.url`,
            code: ValidationErrorCode.REQUIRED,
            message: 'Missing URL for request.',
          });
        } else if (typeof item.request.url !== 'string' && typeof item.request.url.raw !== 'string') {
          validationErrors.push({
            field: `${currentPath}.request.url`,
            code: ValidationErrorCode.INVALID_TYPE,
            message: 'Invalid URL format for request.',
            value: item.request.url,
          });
        }

        const requestId = self.crypto.randomUUID();
        requests.push({
          id: requestId,
          name: item.name || `Unnamed Request ${requestId.substring(0, 4)}`,
          collectionId: collectionId,
          method: (item.request.method || 'GET').toUpperCase(),
          url: typeof item.request.url === 'string' ? item.request.url : item.request.url?.raw || '',
          headers: item.request.header?.map(h => ({
            key: h.key || '',
            value: h.value || '',
            enabled: h.disabled === undefined ? true : !h.disabled,
          })) || [],
          params: typeof item.request.url !== 'string' && item.request.url?.query ? item.request.url.query.map(p => ({
            key: p.key || '',
            value: p.value || '',
            enabled: p.disabled === undefined ? true : !p.disabled,
          })) : [],
          body: mapRequestBody(item.request.body),
          bodyType: mapBodyType(item.request.body),
          authType: (item.request as any).auth?.type || 'noauth',
          authConfig: mapAuthConfig((item.request as any).auth),
          preScript: item.event?.find(e => e.listen === 'prerequest')?.script?.exec?.join('\n') || '',
          postScript: item.event?.find(e => e.listen === 'test')?.script?.exec?.join('\n') || '',
          parentId: parentId,
        });
      } else if (item.item) {
        // This is a folder
        if (!Array.isArray(item.item)) {
          validationErrors.push({
            field: `${currentPath}.item`,
            code: ValidationErrorCode.INVALID_TYPE,
            message: 'Folder "item" property is not an array.',
            value: item.item,
          });
          return;
        }
        const folderId = self.crypto.randomUUID();
        folders.push({
          id: folderId,
          name: item.name || `Unnamed Folder ${folderId.substring(0, 4)}`,
          collectionId: collectionId,
          parentId: parentId,
          isExpanded: true,
        });
        processItems(item.item, folderId, `${currentPath}.item`);
      } else {
        validationErrors.push({
          field: currentPath,
          code: ValidationErrorCode.INVALID_FORMAT,
          message: 'Collection item is neither a request nor a folder.',
          value: item,
        });
      }
    });
  };

  if (standardCollection.item) {
    processItems(standardCollection.item);
  }

  if (validationErrors.length > 0) {
    return {
      success: false,
      error: {
        code: ImportErrorCode.VALIDATION_FAILED,
        message: 'The HTTPRest export has structural or data validation errors.',
        validationErrors: validationErrors,
      },
    };
  }

  return {
    success: true,
    data: {
      id: collectionId,
      name: standardCollection.info.name || 'Imported Collection',
      requests: requests,
      folders: folders,
    },
  };
}

/**
 * Helper to map Postman request body to internal format.
 * @param body Postman request body.
 * @returns Mapped body content.
 */
function mapRequestBody(body?: RequestBody): Request['body'] {
  if (!body) return null;

  switch (body.mode) {
    case 'raw':
      return body.raw || '';
    case 'urlencoded':
      return body.urlencoded?.map(entry => ({
        key: entry.key,
        value: entry.value,
        enabled: entry.enabled ?? true,
      })) || [];
    case 'formdata':
      return body.formdata?.map(entry => ({
        key: entry.key,
        value: entry.value,
        type: entry.type || 'text',
        enabled: entry.enabled ?? true,
      })) || [];
    // Add other cases like 'file', 'graphql' if needed, mapping to binary or raw
    default:
      return null;
  }
}

/**
 * Helper to map Postman body mode to internal bodyType.
 * @param body Postman request body.
 * @returns Internal bodyType.
 */
function mapBodyType(body?: RequestBody): Request['bodyType'] {
  if (!body) return 'raw'; // Default to raw if no body

  switch (body.mode) {
    case 'raw':
      return 'raw';
    case 'urlencoded':
      return 'x-www-form-urlencoded';
    case 'formdata':
      return 'form-data';
    case 'file':
      return 'binary';
    case 'graphql':
        return 'raw'; // GraphQL is essentially raw JSON
    default:
      return 'raw';
  }
}

/**
 * Helper to map Postman auth config to internal authConfig.
 * @param auth Postman auth object.
 * @returns Internal authConfig.
 */
function mapAuthConfig(auth?: any): Record<string, string> {
  const config: Record<string, string> = {};
  if (!auth) return config;

  switch (auth.type) {
    case 'bearer':
      auth.bearer?.forEach((param: { key: string; value: string; }) => {
        config[param.key] = param.value;
      });
      break;
    case 'basic':
      auth.basic?.forEach((param: { key: string; value: string; }) => {
        config[param.key] = param.value;
      });
      break;
    case 'apikey':
      auth.apikey?.forEach((param: { key: string; value: string; }) => {
        config[param.key] = param.value;
      });
      break;
    // Add other auth types as they become relevant
  }
  return config;
}

/**
 * Converts an HTTPRest export object to the internal Collection type.
 * This should be a more straightforward mapping since the schema is already designed for compatibility.
 * @param httpRestExport The HTTPRest export object.
 * @returns An ImportResult containing the converted internal Collection object or validation errors.
 */
function convertHTTPRestExportToInternal(httpRestExport: HTTPRestCollection): ImportResult<Collection> {
  const validationErrors: ImportValidationError[] = [];

  if (!httpRestExport || typeof httpRestExport !== 'object') {
    validationErrors.push({
      field: '',
      code: ValidationErrorCode.INVALID_TYPE,
      message: 'Root object is not a valid HTTPRest collection export.',
      value: httpRestExport,
    });
    return {
      success: false,
      error: {
        code: ImportErrorCode.VALIDATION_FAILED,
        message: 'Root object is not a valid HTTPRest collection export.',
      },
      validationErrors: validationErrors,
    };
  }

  if (!httpRestExport.info || typeof httpRestExport.info !== 'object') {
    validationErrors.push({
      field: 'info',
      code: ValidationErrorCode.REQUIRED,
      message: 'Missing or invalid "info" object.',
    });
  } else if (!httpRestExport.info.name) {
    validationErrors.push({
      field: 'info.name',
      code: ValidationErrorCode.REQUIRED,
      message: 'Missing collection name in "info" object.',
    });
  }

  if (!Array.isArray(httpRestExport.item)) {
    validationErrors.push({
      field: 'item',
      code: ValidationErrorCode.INVALID_TYPE,
      message: 'Missing or invalid "item" array (collection items).',
    });
  }

  if (validationErrors.length > 0) {
    return {
      success: false,
      error: {
        code: ImportErrorCode.VALIDATION_FAILED,
        message: 'The HTTPRest export has structural or data validation errors.',
      },
      validationErrors: validationErrors,
    };
  }

  const collectionId = self.crypto.randomUUID();
  const requests: Request[] = [];
  const folders: Folder[] = [];

  const processItems = (items: CollectionItem[], parentId?: string, path: string = 'item') => {
    items.forEach((item, index) => {
      const currentPath = `${path}[${index}]`;
      if (!item || typeof item !== 'object') {
        validationErrors.push({
          field: currentPath,
          code: ValidationErrorCode.INVALID_TYPE,
          message: 'Collection item is not a valid object.',
          value: item,
        });
        return;
      }

      if (!item.name) {
        validationErrors.push({
          field: `${currentPath}.name`,
          code: ValidationErrorCode.REQUIRED,
          message: 'Missing name for collection item.',
        });
      }

      if (item.request) {
        // This is a request
        if (typeof item.request !== 'object') {
          validationErrors.push({
            field: `${currentPath}.request`,
            code: ValidationErrorCode.INVALID_TYPE,
            message: 'Request object is invalid.',
            value: item.request,
          });
          return;
        }

        if (!item.request.method) {
          validationErrors.push({
            field: `${currentPath}.request.method`,
            code: ValidationErrorCode.REQUIRED,
            message: 'Missing HTTP method for request.',
          });
        } else if (typeof item.request.method !== 'string' || !['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].includes(item.request.method.toUpperCase())) {
          validationErrors.push({
            field: `${currentPath}.request.method`,
            code: ValidationErrorCode.INVALID_ENUM,
            message: 'Invalid HTTP method.',
            value: item.request.method,
            expected: 'GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS',
          });
        }

        if (!item.request.url) {
          validationErrors.push({
            field: `${currentPath}.request.url`,
            code: ValidationErrorCode.REQUIRED,
            message: 'Missing URL for request.',
          });
        } else if (typeof item.request.url !== 'string' && typeof item.request.url.raw !== 'string') {
          validationErrors.push({
            field: `${currentPath}.request.url`,
            code: ValidationErrorCode.INVALID_TYPE,
            message: 'Invalid URL format for request.',
            value: item.request.url,
          });
        }

        const requestId = self.crypto.randomUUID();
        requests.push({
          id: requestId,
          name: item.name || `Unnamed Request ${requestId.substring(0, 4)}`,
          collectionId: collectionId,
          method: (item.request.method || 'GET').toUpperCase(),
          url: typeof item.request.url === 'string' ? item.request.url : item.request.url?.raw || '',
          headers: item.request.header?.map(h => ({
            key: h.key || '',
            value: h.value || '',
            enabled: h.disabled === undefined ? true : !h.disabled,
          })) || [],
          params: typeof item.request.url !== 'string' && item.request.url?.query ? item.request.url.query.map(p => ({
            key: p.key || '',
            value: p.value || '',
            enabled: p.disabled === undefined ? true : !p.disabled,
          })) : [],
          body: mapRequestBody(item.request.body),
          bodyType: mapBodyType(item.request.body),
          authType: (item.request as any).auth?.type || 'noauth',
          authConfig: mapAuthConfig((item.request as any).auth),
          preScript: item.event?.find(e => e.listen === 'prerequest')?.script?.exec?.join('\n') || '',
          postScript: item.event?.find(e => e.listen === 'test')?.script?.exec?.join('\n') || '',
          parentId: parentId,
        });
      } else if (item.item) {
        // This is a folder
        if (!Array.isArray(item.item)) {
          validationErrors.push({
            field: `${currentPath}.item`,
            code: ValidationErrorCode.INVALID_TYPE,
            message: 'Folder "item" property is not an array.',
            value: item.item,
          });
          return;
        }
        const folderId = self.crypto.randomUUID();
        folders.push({
          id: folderId,
          name: item.name || `Unnamed Folder ${folderId.substring(0, 4)}`,
          collectionId: collectionId,
          parentId: parentId,
          isExpanded: true,
        });
        processItems(item.item, folderId, `${currentPath}.item`);
      } else {
        validationErrors.push({
          field: currentPath,
          code: ValidationErrorCode.INVALID_FORMAT,
          message: 'Collection item is neither a request nor a folder.',
          value: item,
        });
      }
    });
  };

  if (httpRestExport.item) {
    processItems(httpRestExport.item);
  }

  if (validationErrors.length > 0) {
    return { success: false, validationErrors: validationErrors };
  }

  return {
    success: true,
    data: {
      id: collectionId,
      name: httpRestExport.info.name || 'Imported HTTPRest Collection',
      requests: requests,
      folders: folders,
    },
  };
}


/**
 * The main import function that orchestrates the entire import process.
 * @param data The JSON data to import.
 * @param options Optional import options.
 * @returns A Promise that resolves to an ImportResult.
 */
export async function importCollection(data: any, options?: ImportOptions): Promise<ImportResult> {
  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
  const startTime = Date.now();

  const importedCollections: Collection[] = [];
  const renamedItems: ImportRenamedItem[] = [];
  const skippedItems: ImportSkippedItem[] = [];
  const overwrittenItems: ImportOverwrittenItem[] = [];

  let progress: ImportProgress = {
    phase: ImportPhase.INITIALIZING,
    message: 'Initializing import...',
    percentage: 0,
    processed: 0,
    total: 0,
    successCount: 0,
    errorCount: 0,
    skippedCount: 0,
  };

  const reportProgress = (
    newPhase: ImportPhase,
    newMessage: string,
    newPercentage?: number,
    processedCount?: number,
    totalCount?: number
  ) => {
    progress = {
      ...progress,
      phase: newPhase,
      message: newMessage,
      percentage: newPercentage !== undefined ? newPercentage : progress.percentage,
      processed: processedCount !== undefined ? processedCount : progress.processed,
      total: totalCount !== undefined ? totalCount : progress.total,
    };
    options?.onProgress?.(progress);
  };

  reportProgress(ImportPhase.INITIALIZING, 'Starting import process...');

  if (typeof data === 'string') {
    reportProgress(ImportPhase.READING_FILE, 'Reading file content...');
    if (new TextEncoder().encode(data).length > MAX_FILE_SIZE_BYTES) {
      reportProgress(ImportPhase.FAILED, 'File too large.', 100);
      return {
        success: false,
        error: {
          code: ImportErrorCode.FILE_TOO_LARGE,
          message: `File size exceeds the maximum allowed limit of ${MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB.`,
        },
      };
    }
  }

  let parsedData: any;
  try {
    reportProgress(ImportPhase.PARSING_CONTENT, 'Parsing file content...');
    // Attempt to parse the data as JSON. If it's already an object, this will just return it.
    parsedData = typeof data === 'string' ? JSON.parse(data) : data;
  } catch (jsonError: any) {
    reportProgress(ImportPhase.FAILED, 'Failed to parse file.', 100);
    return {
      success: false,
      error: {
        code: ImportErrorCode.PARSE_ERROR,
        message: `Failed to parse file content as JSON: ${jsonError.message}`,
        details: { originalError: jsonError.message },
      },
    };
  }

  // Ensure the parsed JSON object is actually an object
  if (typeof parsedData !== 'object' || parsedData === null || Array.isArray(parsedData)) {
    reportProgress(ImportPhase.FAILED, 'Invalid file structure.', 100);
    return {
      success: false,
      error: {
        code: ImportErrorCode.INVALID_FILE_STRUCTURE,
        message: 'The imported file does not contain a valid JSON object as its root.',
      },
    };
  }

  // Add a check to ensure the imported data contains at least the `info` and `item` properties
  if (!parsedData.info || !Array.isArray(parsedData.item)) {
    reportProgress(ImportPhase.FAILED, 'Missing required properties in file.', 100);
    return {
      success: false,
      error: {
        code: ImportErrorCode.INVALID_FILE_STRUCTURE,
        message: 'The imported file is missing required top-level properties: "info" or "item".',
      },
    };
  }

  try {
    reportProgress(ImportPhase.DETECTING_FORMAT, 'Detecting collection format...');
    const format = detectImportFormat(parsedData);

    if (!format) {
      reportProgress(ImportPhase.FAILED, 'Unrecognized file format.', 100);
      return {
        success: false,
        error: {
          code: ImportErrorCode.INVALID_FORMAT,
          message: 'The provided file is not a recognized collection format. Please ensure it is a valid HTTPRest export or Postman v2.1 collection.',
        },
      };
    }

    let result: ImportResult<Collection>;

    reportProgress(ImportPhase.CONVERTING_DATA, `Converting data from ${format} format...`);
    switch (format) {
      case ImportFormat.StandardAPI:
        result = convertStandardApiCollectionToInternal(parsedData);
        break;
      case ImportFormat.HTTPRest:
        result = convertHTTPRestExportToInternal(parsedData);
        break;
      default:
        reportProgress(ImportPhase.FAILED, 'Unexpected import format.', 100);
        return {
          success: false,
          error: {
            code: ImportErrorCode.UNKNOWN_ERROR,
            message: 'An unexpected import format was detected. This should not happen.',
          },
        };
    }

    if (!result.success) {
      reportProgress(ImportPhase.FAILED, 'Data validation failed.', 100);
      // If conversion failed due to validation, propagate validation errors
      return {
        success: false,
        error: {
          code: ImportErrorCode.VALIDATION_FAILED,
          message: 'The collection has structural or data validation errors.',
          details: { format: format },
        },
        validationErrors: result.validationErrors,
      };
    }

    reportProgress(ImportPhase.SAVING_TO_DATABASE, 'Saving collection to database...');

    const newCollection = result.data!;
    const existingCollection = await db.collections.where({ name: newCollection.name }).first();

    if (existingCollection) {
      switch (options?.onConflict) {
        case ConflictResolution.RENAME_NEW:
          let newName = newCollection.name;
          let counter = 1;
          while (await db.collections.where({ name: newName }).first()) {
            newName = `${newCollection.name} (${counter})`;
            counter++;
          }
          renamedItems.push({
            type: 'collection',
            originalName: newCollection.name,
            newName: newName,
            reason: 'Name conflict resolved by renaming'
          });
          newCollection.name = newName;
          await db.collections.add(newCollection);
          importedCollections.push(newCollection);
          break;
        case ConflictResolution.OVERWRITE:
          overwrittenItems.push({
            type: 'collection',
            name: newCollection.name,
            originalItem: existingCollection.id!,
            path: newCollection.name
          });
          await db.collections.delete(existingCollection.id!);
          await db.collections.add(newCollection);
          importedCollections.push(newCollection);
          break;
        case ConflictResolution.SKIP:
          skippedItems.push({
            type: 'collection',
            name: newCollection.name,
            reason: 'Name conflict resolved by skipping',
            path: newCollection.name
          });
          break;
        default:
          // Default to renaming if no explicit option is provided or recognized
          let defaultNewName = newCollection.name;
          let defaultCounter = 1;
          while (await db.collections.where({ name: defaultNewName }).first()) {
            defaultNewName = `${newCollection.name} (${defaultCounter})`;
            defaultCounter++;
          }
          renamedItems.push({
            type: 'collection',
            originalName: newCollection.name,
            newName: defaultNewName,
            reason: 'Name conflict resolved by default renaming'
          });
          newCollection.name = defaultNewName;
          await db.collections.add(newCollection);
          importedCollections.push(newCollection);
          break;
      }
    } else {
      await db.collections.add(newCollection);
      importedCollections.push(newCollection);
    }

    reportProgress(ImportPhase.COMPLETED, 'Import completed successfully!', 100, importedCollections.length, importedCollections.length + skippedItems.length);

    return {
      success: true,
      data: importedCollections.length > 0 ? importedCollections[0] : undefined, // Return the first imported collection if any
      warnings: result.warnings,
      metadata: {
        ...result.metadata,
        importedCollectionName: newCollection.name,
        renamedItems: renamedItems,
        skippedItems: skippedItems,
        overwrittenItems: overwrittenItems,
        mergedItems: [], // Ensure this is always an array
        duration: Date.now() - startTime,
        startedAt: new Date(startTime).toISOString(),
        completedAt: new Date().toISOString(),
      },
      collectionId: importedCollections.length > 0 ? importedCollections[0].id : undefined, // Add this line
    };
  } catch (error: any) {
    reportProgress(ImportPhase.FAILED, `Import failed: ${error.message || 'Unknown error'}`, 100);
    // Catch any unexpected errors during format detection or conversion
    return {
      success: false,
      error: {
        code: ImportErrorCode.UNKNOWN_ERROR,
        message: `An unexpected error occurred during import: ${error.message || 'Unknown error'}`,
        details: { originalError: error.message },
      },
    };
  }
}