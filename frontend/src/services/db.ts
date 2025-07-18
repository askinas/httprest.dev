import Dexie, { Table } from 'dexie';
import { Environment } from '../types';

export class DB extends Dexie {
  environments!: Table<Environment>;

  constructor() {
    super('HTTPRestDev');
    this.version(1).stores({
      environments: '++id, name',
    });
  }
}

export const db = new DB();

export const getEnvironments = () => db.environments.toArray();

export const getEnvironmentById = (id: string) => db.environments.get(id);

export const createEnvironment = (environment: Omit<Environment, 'id'>) => {
  const newId = crypto.randomUUID();
  const newEnvironment = { ...environment, id: newId };
  return db.environments.add(newEnvironment);
};

export const updateEnvironment = (
  id: string,
  updates: Partial<Environment>
) => {
  return db.environments.update(id, updates);
};

export const deleteEnvironment = (id: string) => {
  return db.environments.delete(id);
};