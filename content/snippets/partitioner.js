// Messages with the same key always land in the same partition
const PARTITIONS = 3;

function partitionFor(key) {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % PARTITIONS;
}

for (const key of ["order-1", "order-2", "order-3", "order-1"]) {
  console.log(key, "-> partition", partitionFor(key));
}
