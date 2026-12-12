declare module 'pg' {
  export class Client {
    constructor(config: {
      host?: string;
      port?: number;
      user?: string;
      password?: string;
      database?: string;
    });
    connect(): Promise<void>;
    query(text: string, values?: unknown[]): Promise<{ rowCount: number | null; rows: unknown[] }>;
    end(): Promise<void>;
  }
}
