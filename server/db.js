import { MongoClient } from "mongodb";
import { execFileSync } from "node:child_process";
import { config } from "./config.js";

let client;
let db;

export class MongoNotConfiguredError extends Error {
  constructor() {
    super("MONGODB_URI is not set");
    this.name = "MongoNotConfiguredError";
    this.code = "MONGO_NOT_CONFIGURED";
  }
}

function getSrvHostFromUri(uri) {
  const parsed = new URL(uri);
  return parsed.hostname;
}

function resolveAtlasHostsWithNslookup(srvHost) {
  const output = execFileSync("nslookup", ["-type=SRV", `_mongodb._tcp.${srvHost}`], {
    encoding: "utf8",
  });

  const hosts = [...output.matchAll(/svr hostname\s*=\s*([^\s]+)/g)].map((match) => match[1]);

  if (hosts.length === 0) {
    throw new Error(`Could not resolve Atlas hosts from SRV lookup for ${srvHost}`);
  }

  return hosts;
}

function buildAtlasSeedlistUri(srvUri, hosts) {
  const parsed = new URL(srvUri);
  const username = encodeURIComponent(decodeURIComponent(parsed.username));
  const password = encodeURIComponent(decodeURIComponent(parsed.password));
  const dbNameFromUri = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname.slice(1) : config.mongoDbName;

  const search = new URLSearchParams(parsed.search);
  if (!search.has("tls")) search.set("tls", "true");
  if (!search.has("authSource")) search.set("authSource", "admin");

  const hostList = hosts.map((host) => `${host}:27017`).join(",");
  return `mongodb://${username}:${password}@${hostList}/${dbNameFromUri}?${search.toString()}`;
}

async function connectMongoWithAtlasDnsRecovery(uri) {
  try {
    const directClient = new MongoClient(uri);
    await directClient.connect();
    return directClient;
  } catch (error) {
    const isSrvUri = uri.startsWith("mongodb+srv://");
    const isSrvDnsError = error instanceof Error && "hostname" in error && String(error.hostname).startsWith("_mongodb._tcp.");

    if (!isSrvUri || !isSrvDnsError) {
      throw error;
    }

    const srvHost = getSrvHostFromUri(uri);
    const atlasHosts = resolveAtlasHostsWithNslookup(srvHost);
    const seedlistUri = buildAtlasSeedlistUri(uri, atlasHosts);

    const recoveredClient = new MongoClient(seedlistUri);
    await recoveredClient.connect();
    return recoveredClient;
  }
}

export async function getDb() {
  if (!config.mongoUri) {
    throw new MongoNotConfiguredError();
  }

  if (db) {
    return db;
  }

  let newClient;
  try {
    newClient = await connectMongoWithAtlasDnsRecovery(config.mongoUri);
    const newDb = newClient.db(config.mongoDbName);

    const existingIndexes = await newDb.collection("users").indexes();
    if (existingIndexes.some((index) => index.name === "supabaseUserId_1")) {
      await newDb.collection("users").dropIndex("supabaseUserId_1");
    }

    await newDb.collection("users").createIndex({ email: 1 }, { unique: true });
    await newDb.collection("users").createIndex({ sessionToken: 1 }, { sparse: true });

    client = newClient;
    db = newDb;
    return db;
  } catch (e) {
    if (newClient) {
      try {
        await newClient.close();
      } catch {
        
      }
    }
    throw e;
  }
}

export async function closeDb() {
  if (client) {
    await client.close();
    client = undefined;
    db = undefined;
  }
}
