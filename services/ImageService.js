const fs = require("fs");
const { createClient } = require("@supabase/supabase-js");
const { v4: uuidv4 } = require("uuid");
require("dotenv").config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY,
);
const BUCKET = process.env.STORAGE_BUCKET;

exports.uploadImage = async (file, folder) => {
  // Ktor logic compresses images, here we assume 'file' is handled by multer
  // and is a buffer. compression libraries like 'sharp' can be used if needed.

  const extension = file.originalname.split(".").pop();
  const fileName = `${folder}/image_${Date.now()}_${uuidv4().substring(0, 8)}.${extension}`;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
    });

  if (error) throw new Error(error.message);

  const { data: publicData } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(fileName);

  return publicData.publicUrl;
};

exports.deleteImage = async (imageUrl) => {
  // Extract filename from URL
  const parts = imageUrl.split(`${BUCKET}/`);
  if (parts.length < 2) return;
  const fileName = parts[1];

  const { error } = await supabase.storage.from(BUCKET).remove([fileName]);

  if (error) throw new Error(error.message);
};
