export interface VideoItem {
  _id?: string;
  urlYouTube: string;
  titulo: string;
  categoriaId?: string | { _id: string; nombre: string } | null;
  categoriaNombre?: string;
}


