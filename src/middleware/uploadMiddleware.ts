import multer from 'multer'

// PENTING: pindah dari diskStorage ke memoryStorage.
// Vercel serverless functions nggak punya folder permanen buat nyimpen file —
// jadi file ditampung sementara di memory (req.files[i].buffer), lalu langsung
// diupload ke Supabase Storage di controller (lihat uploadProductPhotos).

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Hanya file JPG, PNG, atau WEBP yang diizinkan'))
  }
}

export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maksimal 5MB per foto
})
