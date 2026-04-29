export function asExternalId(id: bigint | number) {
  return Number(id);
}

export function asHeaderId(id: bigint | number | string) {
  return id.toString();
}
