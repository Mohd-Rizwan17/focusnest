// Access token sirf memory mein rehta hai (localStorage ya cookie mein kabhi nahi)
let accessToken: string | null = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
