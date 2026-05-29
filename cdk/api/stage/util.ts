function getResponseHeaders() {
  return {
    "Content-Type": "application/json",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Origin": "*",
  };
}

function isBodyMissingKey(body: unknown, key: string) {
  const keyExistsOnBody = Object.prototype.hasOwnProperty.call(body, key);

  return !keyExistsOnBody;
}

export { getResponseHeaders, isBodyMissingKey };
