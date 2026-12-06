export const HOTEL_NAME = "Gościniec Uniejów";

export type PlaceLabels = { pl: string; en: string; de: string; uk: string };

export type PlaceId = "reception" | "restaurant";

export type PlacesConfig = Record<PlaceId, PlaceLabels>;

export const places: PlacesConfig = {
  reception: {
    pl: "Recepcja",
    en: "Reception",
    de: "Rezeption",
    uk: "Рецепція",
  },
  restaurant: {
    pl: "Restauracja",
    en: "Restaurant",
    de: "Restaurant",
    uk: "Ресторан",
  },
};

// TODO(O6): replace with real review URLs from Tomasz.
export const googleReviewUrl = "https://example.invalid/google-review";
// TODO(O6): replace with real review URLs from Tomasz.
export const facebookReviewUrl = "https://example.invalid/facebook-review";

export const showPublicLinksAfterLowScore = true;

const meta = import.meta as ImportMeta & { env?: { VITE_FEEDBACK_ENDPOINT?: string } };

export const endpoint =
  typeof meta.env?.VITE_FEEDBACK_ENDPOINT === "string" ? meta.env.VITE_FEEDBACK_ENDPOINT : "";
