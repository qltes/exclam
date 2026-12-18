// message is written for the user
export class ImportError extends Error {}

export class RateLimitError extends ImportError {
  constructor(site: string) {
    super(`${site} is limiting requests. Try again in a minute.`);
  }
}

// 404 comes back as a normal response because what it means depends on what you asked for
export async function request(site: string, url: string, accept?: string) {
  let response: Response;
  try {
    response = await fetch(url, accept ? { headers: { Accept: accept } } : {});
  } catch {
    throw new ImportError(
      `Couldn’t reach ${site}. Check your connection and try again.`,
    );
  }

  if (response.status === 429) throw new RateLimitError(site);
  if (!response.ok && response.status !== 404) {
    throw new ImportError(
      `${site} answered with an error (${response.status}). Try again in a minute.`,
    );
  }
  return response;
}
