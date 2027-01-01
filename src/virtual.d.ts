declare module 'virtual:photos' {
  type Photo = { url: string; cutout: string | null; width: number; height: number }
  /** Имя файла в папке photos/ → подготовленное фото. */
  const photos: Record<string, Photo>
  export default photos
}
