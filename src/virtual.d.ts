declare module 'virtual:photos' {
  type Photo = { url: string; cutout: string | null; width: number; height: number; /** Ещё не прошло сборку: показываем сам файл из репозитория. */ fresh?: boolean }
  /** Имя файла в папке photos/ → подготовленное фото. */
  const photos: Record<string, Photo>
  export default photos
}
