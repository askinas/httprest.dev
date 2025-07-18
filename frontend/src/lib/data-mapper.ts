import { Collection as DbCollection, SavedRequest as DbRequest, Environment as DbEnvironment } from './db';
import { Collection, Request, Environment } from '@/types';

export const mapDbCollectionToUi = (dbCollection: DbCollection, requests: DbRequest[]): Collection => {
  return {
    id: dbCollection.id!.toString(),
    name: dbCollection.name,
    requests: requests.map(mapDbRequestToUi),
    folders: [], // Folder mapping needs to be implemented
  };
};

export const mapDbRequestToUi = (dbRequest: DbRequest): Request => {
  return {
    id: dbRequest.id!.toString(),
    name: dbRequest.name,
    method: dbRequest.method,
    url: dbRequest.url,
    parentId: dbRequest.collection_id.toString(),
  };
};

export const mapDbEnvironmentToUi = (dbEnvironment: DbEnvironment): Environment => {
  return {
    id: dbEnvironment.id!.toString(),
    name: dbEnvironment.name,
    variables: dbEnvironment.variables,
  };
};
