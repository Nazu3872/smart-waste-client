import { api } from "./api";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type UploadFolder = "categories" | "profiles" | "waste" | "proof";

/** Client-side validation — the server and the image host validate again. */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Invalid file type. Please choose a JPG, PNG or WebP image.";
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return "Image is too large. Maximum size is 5 MB.";
  }
  return null;
}

export async function uploadImage(file: File, folder: UploadFolder): Promise<{ url: string; publicId: string }> {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);
  return api<{ url: string; publicId: string }>("/api/uploads", { method: "POST", formData });
}
