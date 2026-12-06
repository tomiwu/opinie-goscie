export const en = {
  pageTitle: "Your opinion",
  questionStay: "How was your stay?",
  starLabel1: "Very poor",
  starLabel2: "Poor",
  starLabel3: "Okay",
  starLabel4: "Good",
  starLabel5: "Excellent",
  starAria1: "1 star",
  starAria2: "2 stars",
  starAria3: "3 stars",
  starAria4: "4 stars",
  starAria5: "5 stars",
  gdprSummary: "Data protection",
  thanksFive: "Thank you! We are glad you enjoyed your stay.",
  thanksFour: "Thank you! Your feedback helps us improve.",
  thanksLow: "Thank you. We are sorry something went wrong. We will look into it.",
  improveQuestion: "What can we do better?",
  roomLabel: "Room number (optional)",
  categoryRoom: "Room",
  categoryCleanliness: "Cleanliness",
  categoryRestaurant: "Restaurant",
  categoryStaff: "Staff",
  categoryNoise: "Noise",
  categoryOther: "Other",
  detailsLabel: "Details (optional)",
  contactLabel: "Phone or email (optional)",
  consentText:
    "I agree that the hotel may contact me about this feedback. I have read the data protection note below.",
  sendButton: "Send",
  backToStars: "Back to stars",
  reviewGoogle: "Post a review on Google",
  reviewFacebook: "Post a review on Facebook",
  publicLinkHint: "You may also leave a public review:",
  gdprNote:
    "Data controller: Gościniec Uniejów, ul. Sienkiewicza 137, 99-210 Uniejów. " +
    "Purpose: improve the stay. We keep feedback for 24 months and contact details for 12 months. " +
    "Ask for deletion at reception.",
  testModeBadge: "Test mode — answers stay on this device only",
  sendError: "Could not send. We saved your answer and will try again.",
} as const;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
