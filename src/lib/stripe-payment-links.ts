export type DonationFrequency = "once" | "monthly";

const CLIENT_REFERENCE_IDS: Record<DonationFrequency, string> = {
  once: "atlas-donation-once",
  monthly: "atlas-donation-monthly",
};

export function donationFrequencyFromClientReference(
  reference: string | null,
): DonationFrequency | null {
  if (reference === CLIENT_REFERENCE_IDS.once) return "once";
  if (reference === CLIENT_REFERENCE_IDS.monthly) return "monthly";
  return null;
}

export function stripeDonationPaymentLink(
  configuredUrl: string | undefined,
  frequency: DonationFrequency,
): string | null {
  if (!configuredUrl?.trim()) return null;

  try {
    const url = new URL(configuredUrl.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    url.searchParams.set("client_reference_id", CLIENT_REFERENCE_IDS[frequency]);
    return url.toString();
  } catch {
    return null;
  }
}
