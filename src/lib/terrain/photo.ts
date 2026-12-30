// Photo d'index compressée sur le téléphone (environ 200 Ko) avant d'être
// gardée en attente : moins de données mobiles, envoi plus sûr sur réseau faible.
export async function compresserPhoto(fichier: File): Promise<Blob> {
  const image = await createImageBitmap(fichier);
  const essais: [number, number][] = [
    [1280, 0.7],
    [1024, 0.6],
    [800, 0.5],
  ];
  let dernier: Blob | null = null;
  for (const [taille, qualite] of essais) {
    const echelle = Math.min(1, taille / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * echelle);
    canvas.height = Math.round(image.height * echelle);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    dernier = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", qualite));
    if (dernier && dernier.size <= 250_000) break;
  }
  image.close();
  if (!dernier) throw new Error("Photo illisible.");
  return dernier;
}
