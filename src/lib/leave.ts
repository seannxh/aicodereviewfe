/** Loads another page from the server, so nothing from this one survives. */
export const leave = (url: string) => window.location.assign(url)
