export type GenerationStyle =
  | "premium"
  | "clean"
  | "livestream"
  | "guochao"
  | "tech"
  | "baby";

export type GenerationForm = {
  productName: string;
  category: string;
  brandName: string;
  priceRange: string;
  specs: string;
  materials: string;
  audience: string;
  usageScenarios: string;
  sellingPoints: string[];
  negativePrompt: string;
  style: GenerationStyle;
};

export type GenerationStatus = "queued" | "processing" | "succeeded" | "failed";

export type GeneratedImage = {
  id: string;
  section: string;
  url: string;
  prompt: string;
};

export type GenerationRecord = {
  id: string;
  status: GenerationStatus;
  form: GenerationForm;
  originalImageUrl?: string;
  images: GeneratedImage[];
  error?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
};

export type ValidationResult =
  | { ok: true; data: GenerationForm }
  | { ok: false; fieldErrors: Record<string, string> };
