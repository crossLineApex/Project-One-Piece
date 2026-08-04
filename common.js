export function cleanMeshName(rawName) {
  return rawName
    .toLowerCase()                   // Convert "Elbaph" to "elbaph"
    .replace(/_\d+$/, '')             // Strip trailing "_1", "_2", etc.
    .replace(/_/g, '-');              // Convert underscores back to hyphens
}