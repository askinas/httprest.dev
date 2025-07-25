/**
 * @file This service provides functionality to convert HTTPRest collections
 * into a Postman v2.1 compatible format for export.
 */

import { Collection, Request, Folder, Header, Param, FormDataEntry, UrlEncodedFormEntry } from '../types/index';
import {
  HTTPRestCollection,
  CollectionInfo,
  CollectionItem,
  ExportRequest,
  CollectionAuth,
  CollectionEvent,
  RequestBody,
  RequestHeader,
  QueryParam,
} from '../types/collection-export';
import { v4 as uuidv4 } from 'uuid';

/**
 * @function exportCollectionToHTTPRestFormat
 * @description Converts an internal HTTPRest Collection to a Postman v2.1 compatible HTTPRestCollection format.
 * This function handles the root collection metadata and recursively builds the item
 * hierarchy (folders and requests).
 * @param {Collection} collection - The internal HTTPRest Collection object to convert.
 * @returns {Promise<HTTPRestCollection>} A promise that resolves with the converted HTTPRestCollection.
 */
export async function exportCollectionToHTTPRestFormat(
  collection: Collection
): Promise<HTTPRestCollection> {
  const httpRestCollection: HTTPRestCollection = {
    info: {
      _postman_id: uuidv4(),
      name: collection.name,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    item: [],
  };

  const allItems: (Request | Folder)[] = [...collection.folders, ...collection.requests];

  /**
   * @function buildItemTree
   * @description Recursively builds the hierarchical structure of collection items (folders and requests).
   * Items are nested based on their `parentId`. Folders appear before requests at the same level.
   * @param {(Request | Folder)[]} items - An array of all requests and folders in the collection.
   * @param {string} [parentId] - The ID of the parent folder for which to find children.
   * @returns {CollectionItem[]} An array of `CollectionItem`s representing the nested structure.
   */
  function buildItemTree(
    items: (Request | Folder)[],
    parentId: string | undefined = undefined
  ): CollectionItem[] {
    const result: CollectionItem[] = [];

    const children = items.filter((item) => item.parentId === parentId);

    // Sort children: folders first, then requests by name
    children.sort((a, b) => {
      const isAFolder = !('method' in a);
      const isBFolder = !('method' in b);

      if (isAFolder && !isBFolder) return -1; // a is folder, b is request, a comes first
      if (!isAFolder && isBFolder) return 1;  // a is request, b is folder, b comes first
      
      // If both are same type, sort by name
      return a.name.localeCompare(b.name);
    });

    for (const child of children) {
      if ('method' in child) { // It's a Request
        result.push(convertRequestToCollectionItem(child as Request));
      } else { // It's a Folder
        const folderItem: CollectionItem = {
          name: child.name,
          description: `Folder for ${child.name}`,
          item: buildItemTree(items, child.id), // Recursively build items inside this folder
          protocolProfileBehavior: {},
        };
        result.push(folderItem);
      }
    }
    return result;
  }

  httpRestCollection.item = buildItemTree(allItems);

  return httpRestCollection;
}

/**
 * @function convertRequestToCollectionItem
 * @description Converts an internal HTTPRest Request to a Postman compatible CollectionItem.
 * This function maps request details such as method, headers, URL, query parameters,
 * body content (raw, form-data, urlencoded, binary), authentication, and scripts.
 * @param {Request} request - The internal HTTPRest Request object to convert.
 * @returns {CollectionItem} The converted CollectionItem.
 */
function convertRequestToCollectionItem(request: Request): CollectionItem {
  const exportRequest: ExportRequest = {
    method: request.method,
    header: request.headers
      .filter((h) => h.enabled)
      .map((h) => ({ key: h.key, value: h.value })),
    url: {
      raw: request.url,
      query: request.params
        .filter((p) => p.enabled)
        .map((p) => ({ key: p.key, value: p.value })),
    },
  };

  // Handle request body
  if (request.bodyType) {
    const requestBody: RequestBody = { mode: 'raw' }; // Default mode

    switch (request.bodyType) {
      case 'raw':
        requestBody.mode = 'raw';
        requestBody.raw = typeof request.body === 'string' ? request.body : '';
        requestBody.options = { raw: { language: 'json' } }; // Assuming JSON for raw
        break;
      case 'form-data':
        requestBody.mode = 'formdata';
        requestBody.formdata = (request.body as FormDataEntry[])
          .filter((entry) => entry.enabled)
          .map((entry) => ({
            key: entry.key,
            value: entry.value,
            type: entry.type === 'file' ? 'file' : 'text', // Postman type for file/text
            ...(entry.type === 'file' && { src: '' }), // Empty src for file type
          }));
        break;
      case 'x-www-form-urlencoded':
        requestBody.mode = 'urlencoded';
        requestBody.urlencoded = (request.body as UrlEncodedFormEntry[])
          .filter((entry) => entry.enabled)
          .map((entry) => ({ key: entry.key, value: entry.value }));
        break;
      case 'binary':
        requestBody.mode = 'file';
        requestBody.file = { src: '', content: '' }; // Placeholder for binary
        break;
    }
    exportRequest.body = requestBody;
  }

  // Handle authentication
  const auth: CollectionAuth = { type: 'noauth' };
  switch (request.authType) {
    case 'No Auth':
      auth.type = 'noauth';
      break;
    case 'Bearer Token':
      auth.type = 'bearer';
      auth.bearer = [{ key: 'token', value: request.authConfig.token || '' }];
      break;
    case 'Basic Auth':
      auth.type = 'basic';
      auth.basic = [
        { key: 'username', value: request.authConfig.username || '' },
        { key: 'password', value: request.authConfig.password || '' },
      ];
      break;
    case 'API Key':
      auth.type = 'apikey';
      auth.apikey = [
        {
          key: request.authConfig.key || '',
          value: request.authConfig.value || '',
          in: (request.authConfig.in as "header" | "query") || 'header',
        },
      ];
      break;
  }
  if (auth.type !== 'noauth') {
    (exportRequest as any).auth = auth; // Add auth to exportRequest if not 'noauth'
  }

  // Handle scripts
  const events: CollectionEvent[] = [];
  if (request.preScript) {
    events.push({
      listen: 'prerequest',
      script: {
        type: 'text/javascript',
        exec: request.preScript.split('\n'),
      },
    });
  }
  if (request.postScript) {
    events.push({
      listen: 'test',
      script: {
        type: 'text/javascript',
        exec: request.postScript.split('\n'),
      },
    });
  }

  const collectionItem: CollectionItem = {
    name: request.name,
    description: `Request for ${request.name}`,
    request: exportRequest,
    event: events.length > 0 ? events : undefined,
    protocolProfileBehavior: {},
  };

  return collectionItem;
}