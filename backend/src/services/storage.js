import crypto from "crypto";

// Mock IPFS/Filecoin storage for hackathon. Replace with actual IPFS (Pinata, web3.storage) for production.
const store = new Map(); // cid -> { owner, category, data, createdAt, hash }
const ownerIndex = new Map(); // owner -> [cid, ...]

export async function storeEncrypted(owner, category, data) {
  const ownerAddress = owner.toLowerCase();
  const rawPayload = data.raw ? (typeof data.raw === "string" ? data.raw : JSON.stringify(data.raw)) : JSON.stringify(data);
  const hash = crypto.createHash("sha256").update(rawPayload).digest("hex");

  const existingCids = ownerIndex.get(ownerAddress) || [];
  for (const existingCid of existingCids) {
    const record = store.get(existingCid);
    if (record && record.hash === hash) {
      throw new Error("Duplicate data detected");
    }
  }

  const cid = `ipfs://${Buffer.from(hash).toString("base64url").slice(0, 46)}`;
  const entry = { owner: ownerAddress, category, data, hash, createdAt: new Date().toISOString() };
  store.set(cid, entry);
  
  // if existingCids was a new array (no prior uploads), we must update the map
  if (existingCids.length === 0) {
    ownerIndex.set(ownerAddress, existingCids);
  }
  existingCids.push(cid);
  
  return cid;
}

export async function getByCid(cid) {
  return store.get(cid) || null;
}

getByCid.listByOwner = async (address) => {
  const cids = ownerIndex.get(address.toLowerCase()) || [];
  return cids.map((cid) => ({ cid, ...store.get(cid) }));
};

export async function storeMedia(owner, category, file) {
  const ownerAddress = owner.toLowerCase();
  const hash = crypto.createHash("sha256").update(file.buffer).digest("hex");

  const existingCids = ownerIndex.get(ownerAddress) || [];
  for (const existingCid of existingCids) {
    const record = store.get(existingCid);
    if (record && record.hash === hash) {
      throw new Error("Duplicate media detected");
    }
  }

  const cid = `ipfs://${Buffer.from(hash).toString("base64url").slice(0, 46)}`;
  const entry = {
    owner: ownerAddress,
    category,
    hash,
    data: {
      kind: "media",
      mime: file.mimetype,
      originalName: file.originalname,
      size: file.size,
      base64: file.buffer.toString("base64"),
    },
    createdAt: new Date().toISOString(),
  };

  store.set(cid, entry);
  
  // if existingCids was a new array (no prior uploads), we must update the map
  if (existingCids.length === 0) {
    ownerIndex.set(ownerAddress, existingCids);
  }
  existingCids.push(cid);
  
  return cid;
}
