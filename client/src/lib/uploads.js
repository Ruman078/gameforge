export const MAX_HOSTED_BODY_BYTES = 4 * 1024 * 1024;
export const MAX_HOSTED_ASSET_BYTES = MAX_HOSTED_BODY_BYTES - 64 * 1024;
const multipartPartOverhead = 512;

export function assertHostedAssetSize(file) {
  if (!Number.isFinite(file?.size) || file.size < 0) throw new Error('The selected file size could not be read.');
  if (file.size > MAX_HOSTED_ASSET_BYTES) {
    throw new Error('Hosted uploads must be below 3.9 MiB per asset. This keeps the request under Vercel’s 4 MiB safety limit; compress or split larger files.');
  }
}

export function assertHostedImportSize(document, files = []) {
  const manifestBytes = new TextEncoder().encode(JSON.stringify(document)).byteLength;
  const uploadBytes = files.reduce((total, entry) => total + (entry?.file?.size || 0), 0);
  const estimatedBodyBytes = manifestBytes + uploadBytes + multipartPartOverhead * (files.length + 2);
  if (estimatedBodyBytes > MAX_HOSTED_BODY_BYTES) {
    throw new Error('This project import is too large for the hosted upload endpoint (4 MiB per request). Remove large assets or import a smaller project.');
  }
}
