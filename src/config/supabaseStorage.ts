import { createClient } from '@supabase/supabase-js'

// SUPABASE_URL & SUPABASE_SERVICE_KEY diambil dari Supabase Dashboard -> Project Settings -> API
// Pakai Service Role Key (bukan yang publishable/anon) karena upload dilakukan dari backend, bukan browser
const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_KEY || ''
)

const BUCKET_NAME = 'product-photos'

// Upload satu file (buffer dari multer memoryStorage) ke Supabase Storage, balikin URL publiknya
export async function uploadPhotoToSupabase(file: Express.Multer.File): Promise<string> {
  const ext = file.originalname.split('.').pop()
  const fileName = `product-${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    })

  if (error) {
    throw new Error(`Gagal upload foto ke Supabase Storage: ${error.message}`)
  }

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(fileName)
  return data.publicUrl
}

// Hapus satu file dari Supabase Storage berdasarkan URL publiknya
export async function deletePhotoFromSupabase(photoUrl: string): Promise<void> {
  const fileName = photoUrl.split(`${BUCKET_NAME}/`).pop()
  if (!fileName) return

  const { error } = await supabase.storage.from(BUCKET_NAME).remove([fileName])
  if (error) {
    console.error('Gagal hapus foto dari Supabase Storage:', error.message)
  }
}
