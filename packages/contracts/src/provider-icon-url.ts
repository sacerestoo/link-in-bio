const providerIconBaseUrl = "https://cdn.foundly.cc/provider-icons/v1";
const providerIdPattern = /^[a-z0-9]+(?:_[a-z0-9]+)*$/u;

export const getProviderIconUrl = (provider: string): string | undefined => {
  if (provider === "generic" || !providerIdPattern.test(provider))
    return undefined;
  const fileName = `${provider.replaceAll("_", "-")}.svg`;
  return `${providerIconBaseUrl}/${fileName}`;
};
