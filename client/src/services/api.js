// One place for every request from React to the Express server.
async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include", // sends the session cookie
    ...options,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    // the response had no JSON body
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) =>
    request(path, { method: "POST", body: JSON.stringify(body) }),
  put: (path, body) =>
    request(path, { method: "PUT", body: JSON.stringify(body) }),
  // For file uploads: headers is empty so the browser sets the correct type itself
  postForm: (path, formData) =>
    request(path, { method: "POST", body: formData, headers: {} }),
};