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
export const facebookReviewUrl = "https://example.invalid/facebook-review";

export const showPublicLinksAfterLowScore = true;

export const AREAS = ["room", "cleanliness", "restaurant", "staff", "spa", "noise"] as const;

export type Area = (typeof AREAS)[number];

const AREAS_FOR_PLACE: Record<PlaceId, readonly Area[]> = {
  reception: AREAS,
  restaurant: ["restaurant", "staff", "cleanliness", "noise"],
};

export function areasForPlace(place: string): readonly Area[] {
  if (!Object.hasOwn(AREAS_FOR_PLACE, place)) return AREAS;
  return AREAS_FOR_PLACE[place as PlaceId];
}
